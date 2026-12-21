import { rang } from '@/domaine/cotations';
import { aRequalifier } from '@/domaine/historique';
import { ligneSchema, nomSecteurGeneral, tentativeSchema } from '@/domaine/schemas';
import {
  operationSchema,
  rangDeTraitement,
  type Operation,
  type Resultat,
} from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';

type Op<T extends Operation['type'], A extends Operation['action']> = Extract<
  Operation,
  { type: T; action: A }
>;

// Les résultats reviennent dans l'ordre du lot reçu, même si le traitement suit les dépendances
export async function traiterLot(utilisateurId: string, operations: unknown[]) {
  const resultats: Resultat[] = new Array(operations.length);
  const valides: { index: number; operation: Operation }[] = [];

  operations.forEach((brute, index) => {
    const analyse = operationSchema.safeParse(brute);
    if (analyse.success) {
      valides.push({ index, operation: analyse.data });
    } else {
      resultats[index] = { id: idDe(brute), statut: 'refusee', raison: 'Format invalide' };
    }
  });

  valides.sort((a, b) => rangDeTraitement(a.operation) - rangDeTraitement(b.operation));
  for (const { index, operation } of valides) {
    resultats[index] = await traiter(utilisateurId, operation);
  }
  return resultats;
}

// Un compte en lecture seule reçoit un refus par opération : rien n'est enregistré, et le
// téléphone range ces opérations avec les autres refus au lieu de les renvoyer sans fin
export function refuserLot(operations: unknown[], raison: string): Resultat[] {
  return operations.map((brute) => ({ id: idDe(brute), statut: 'refusee', raison }));
}

function idDe(brute: unknown) {
  const id = (brute as { id?: unknown } | null)?.id;
  return typeof id === 'string' ? id : null;
}

export async function traiter(utilisateurId: string, operation: Operation): Promise<Resultat> {
  if (operation.action === 'supprimer') return supprimer(utilisateurId, operation);
  switch (operation.type) {
    case 'site':
      return operation.action === 'creer'
        ? creerSite(utilisateurId, operation)
        : modifierSite(utilisateurId, operation);
    case 'secteur':
      return operation.action === 'creer'
        ? creerSecteur(utilisateurId, operation)
        : modifierSecteur(utilisateurId, operation);
    case 'ligne':
      return operation.action === 'creer'
        ? creerLigne(utilisateurId, operation)
        : modifierLigne(utilisateurId, operation);
    case 'seance':
      return operation.action === 'creer'
        ? creerSeance(utilisateurId, operation)
        : modifierSeance(utilisateurId, operation);
    case 'tentative':
      return operation.action === 'creer'
        ? creerTentative(utilisateurId, operation)
        : modifierTentative(utilisateurId, operation);
  }
}

const ok = (id: string): Resultat => ({ id, statut: 'ok' });
const dejaRecu = (id: string): Resultat => ({ id, statut: 'deja_recu' });
const refuser = (id: string, raison: string): Resultat => ({ id, statut: 'refusee', raison });

async function creerSite(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'site', 'creer'>,
): Promise<Resultat> {
  const { count } = await prisma.site.createMany({
    data: [{ ...donnees, id, utilisateurId, ...horodatage(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return ok(id);

  const existant = await prisma.site.findUnique({ where: { id }, select: { utilisateurId: true } });
  return doublon(id, existant?.utilisateurId === utilisateurId);
}

export async function creerSecteur(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'secteur', 'creer'>,
): Promise<Resultat> {
  const site = await prisma.site.findFirst({
    where: { id: donnees.siteId, utilisateurId, supprimeLe: null },
    select: { id: true },
  });
  if (!site) return refuser(id, 'Site inconnu');

  const { count } = await prisma.secteur.createMany({
    data: [{ ...donnees, id, ...horodatage(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return ok(id);

  const existant = await prisma.secteur.findUnique({
    where: { id },
    select: { site: { select: { utilisateurId: true } } },
  });
  return doublon(id, existant?.site.utilisateurId === utilisateurId);
}

export async function creerLigne(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'ligne', 'creer'>,
): Promise<Resultat> {
  const secteur = await prisma.secteur.findFirst({
    where: { id: donnees.secteurId, supprimeLe: null, site: { utilisateurId, supprimeLe: null } },
    select: { site: { select: { type: true } } },
  });
  if (!secteur) return refuser(id, 'Secteur inconnu');

  const ligne = ligneSchema(secteur.site.type).safeParse(donnees);
  if (!ligne.success) return refuser(id, ligne.error.issues[0].message);

  const { cotation, discipline } = ligne.data;
  const { count } = await prisma.ligne.createMany({
    data: [
      {
        ...ligne.data,
        id,
        rang: cotation ? rang(discipline, cotation) : null,
        ...horodatage(modifieLe),
      },
    ],
    skipDuplicates: true,
  });
  if (count === 1) return ok(id);

  const existante = await prisma.ligne.findUnique({
    where: { id },
    select: { secteur: { select: { site: { select: { utilisateurId: true } } } } },
  });
  return doublon(id, existante?.secteur.site.utilisateurId === utilisateurId);
}

async function creerSeance(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'seance', 'creer'>,
): Promise<Resultat> {
  const site = await prisma.site.findFirst({
    where: { id: donnees.siteId, utilisateurId, supprimeLe: null },
    select: { id: true },
  });
  if (!site) return refuser(id, 'Site inconnu');

  const { count } = await prisma.seance.createMany({
    data: [
      {
        ...donnees,
        id,
        utilisateurId,
        date: new Date(donnees.date),
        ...horodatage(modifieLe),
      },
    ],
    skipDuplicates: true,
  });
  if (count === 1) return ok(id);

  const existante = await prisma.seance.findUnique({
    where: { id },
    select: { utilisateurId: true },
  });
  return doublon(id, existante?.utilisateurId === utilisateurId);
}

async function creerTentative(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'tentative', 'creer'>,
): Promise<Resultat> {
  const [seance, ligne] = await Promise.all([
    prisma.seance.findFirst({
      where: { id: donnees.seanceId, utilisateurId, supprimeLe: null },
      select: { siteId: true },
    }),
    prisma.ligne.findFirst({
      where: {
        id: donnees.ligneId,
        supprimeLe: null,
        secteur: { supprimeLe: null, site: { utilisateurId, supprimeLe: null } },
      },
      select: { discipline: true, secteur: { select: { siteId: true } } },
    }),
  ]);
  if (!seance) return refuser(id, 'Séance inconnue');
  if (ligne?.secteur.siteId !== seance.siteId) return refuser(id, 'Ligne inconnue sur ce site');

  const tentative = tentativeSchema(ligne.discipline).safeParse(donnees);
  if (!tentative.success) return refuser(id, tentative.error.issues[0].message);

  // une ligne retirée de la séance puis remise : l'ancienne tentative supprimée lui laisse la place
  await prisma.tentative.deleteMany({
    where: { seanceId: donnees.seanceId, ligneId: donnees.ligneId, supprimeLe: { not: null } },
  });
  const { count } = await prisma.tentative.createMany({
    data: [{ ...tentative.data, id, ...horodatage(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return requalifier(utilisateurId, donnees.ligneId, id);

  const existante = await prisma.tentative.findUnique({
    where: { id },
    select: { seance: { select: { utilisateurId: true } } },
  });
  // rien sous cet identifiant : c'est l'unicité (séance, ligne) qui a bloqué la création
  if (!existante) return refuser(id, 'Ligne déjà notée dans cette séance');
  return doublon(id, existante.seance.utilisateurId === utilisateurId);
}

type Etat = { modifieLe: Date; supprimeLe: Date | null };

// Une suppression l'emporte toujours ; entre deux modifications, la plus récente gagne
function depassee(id: string, existant: Etat, modifieLe: string, supprime: string) {
  if (existant.supprimeLe) return refuser(id, supprime);
  if (existant.modifieLe >= new Date(modifieLe)) return dejaRecu(id);
  return null;
}

async function modifierSite(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'site', 'modifier'>,
): Promise<Resultat> {
  const existant = await prisma.site.findFirst({
    where: { id, utilisateurId },
    select: { type: true, modifieLe: true, supprimeLe: true },
  });
  if (!existant) return refuser(id, 'Site inconnu');
  const ecart = depassee(id, existant, modifieLe, 'Site supprimé entre-temps');
  if (ecart) return ecart;
  // une salle accepte des lignes sans cotation, pas les autres sites
  if (donnees.type !== existant.type) return refuser(id, 'Le type d’un site ne change pas');

  await prisma.site.update({
    where: { id },
    data: {
      nom: donnees.nom,
      adresse: donnees.adresse,
      lat: donnees.lat,
      lng: donnees.lng,
      favori: donnees.favori,
      modifieLe: new Date(modifieLe),
    },
  });
  return ok(id);
}

async function modifierSecteur(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'secteur', 'modifier'>,
): Promise<Resultat> {
  const existant = await prisma.secteur.findFirst({
    where: { id, site: { utilisateurId } },
    select: { siteId: true, nom: true, modifieLe: true, supprimeLe: true },
  });
  if (!existant) return refuser(id, 'Secteur inconnu');
  const ecart = depassee(id, existant, modifieLe, 'Secteur supprimé entre-temps');
  if (ecart) return ecart;
  if (donnees.siteId !== existant.siteId) return refuser(id, 'Un secteur ne change pas de site');
  // le secteur Général reçoit les lignes créées sans secteur précis : il se reconnaît à son nom
  if (existant.nom === nomSecteurGeneral) return refuser(id, 'Le secteur Général garde son nom');
  if (donnees.nom === nomSecteurGeneral) {
    return refuser(id, 'Ce nom est réservé au secteur Général');
  }

  await prisma.secteur.update({
    where: { id },
    data: { nom: donnees.nom, modifieLe: new Date(modifieLe) },
  });
  return ok(id);
}

async function modifierLigne(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'ligne', 'modifier'>,
): Promise<Resultat> {
  const existante = await prisma.ligne.findFirst({
    where: { id, secteur: { site: { utilisateurId } } },
    select: {
      discipline: true,
      secteurId: true,
      modifieLe: true,
      supprimeLe: true,
      secteur: { select: { siteId: true, site: { select: { type: true } } } },
    },
  });
  if (!existante) return refuser(id, 'Ligne inconnue');
  const ecart = depassee(id, existante, modifieLe, 'Ligne supprimée entre-temps');
  if (ecart) return ecart;

  const ligne = ligneSchema(existante.secteur.site.type).safeParse(donnees);
  if (!ligne.success) return refuser(id, ligne.error.issues[0].message);
  // les tentatives déjà notées dépendent de la discipline : à vue et mode n'existent qu'en voie
  if (ligne.data.discipline !== existante.discipline) {
    return refuser(id, 'Une ligne ne change pas de discipline');
  }
  const secteur = await prisma.secteur.findFirst({
    where: { id: ligne.data.secteurId, siteId: existante.secteur.siteId, supprimeLe: null },
    select: { id: true },
  });
  if (!secteur) return refuser(id, 'Secteur inconnu sur ce site');

  const { cotation, discipline } = ligne.data;
  // sa place sur la photo de l'ancien secteur ne veut plus rien dire dans le nouveau
  const quitteSaPhoto = ligne.data.secteurId !== existante.secteurId && ligne.data.photoX == null;
  await prisma.ligne.update({
    where: { id },
    data: {
      ...ligne.data,
      ...(quitteSaPhoto && { photoX: null, photoY: null }),
      id: undefined,
      discipline: undefined,
      rang: cotation ? rang(discipline, cotation) : null,
      retireeLe: donnees.retireeLe ? new Date(donnees.retireeLe) : null,
      modifieLe: new Date(modifieLe),
    },
  });
  return ok(id);
}

async function modifierSeance(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'seance', 'modifier'>,
): Promise<Resultat> {
  const existante = await prisma.seance.findFirst({
    where: { id, utilisateurId },
    select: { siteId: true, date: true, modifieLe: true, supprimeLe: true },
  });
  if (!existante) return refuser(id, 'Séance inconnue');
  const ecart = depassee(id, existante, modifieLe, 'Séance supprimée entre-temps');
  if (ecart) return ecart;
  if (donnees.siteId !== existante.siteId) return refuser(id, 'Une séance ne change pas de site');

  const date = new Date(donnees.date);
  await prisma.seance.update({
    where: { id },
    data: { date, notes: donnees.notes, modifieLe: new Date(modifieLe) },
  });
  if (date.getTime() === existante.date.getTime()) return ok(id);

  // déplacée dans le temps, la séance change ce qui précède chacune de ses lignes
  const tentatives = await prisma.tentative.findMany({
    where: { seanceId: id, supprimeLe: null },
    select: { ligneId: true },
  });
  let requalifiees = 0;
  for (const { ligneId } of tentatives) {
    requalifiees += (await requalifierLigne(utilisateurId, ligneId)).length;
  }
  if (requalifiees === 0) return ok(id);
  return {
    id,
    statut: 'requalifiee',
    raison:
      requalifiees > 1
        ? `avec la nouvelle date, ${requalifiees} croix passent en après travail`
        : 'avec la nouvelle date, une croix passe en après travail',
  };
}

async function modifierTentative(
  utilisateurId: string,
  { id, donnees, modifieLe }: Op<'tentative', 'modifier'>,
): Promise<Resultat> {
  const existante = await prisma.tentative.findFirst({
    where: { id, seanceId: donnees.seanceId, ligneId: donnees.ligneId, seance: { utilisateurId } },
    select: { modifieLe: true, supprimeLe: true, ligne: { select: { discipline: true } } },
  });
  if (!existante) return refuser(id, 'Tentative inconnue');
  const ecart = depassee(id, existante, modifieLe, 'Tentative supprimée entre-temps');
  if (ecart) return ecart;

  const tentative = tentativeSchema(existante.ligne.discipline).safeParse(donnees);
  if (!tentative.success) return refuser(id, tentative.error.issues[0].message);

  const { essais, enchainee, style, mode, ressenti } = tentative.data;
  await prisma.tentative.update({
    where: { id },
    data: { essais, enchainee, style, mode, ressenti, modifieLe: new Date(modifieLe) },
  });
  return requalifier(utilisateurId, donnees.ligneId, id);
}

// La suppression est logique et emporte ce qui dépend de l'élément supprimé. Un identifiant
// inconnu, déjà supprimé ou appartenant à un autre répond deja_recu : renvoyer un lot reste
// sans effet, et la réponse ne dit rien des données des autres.
async function supprimer(
  utilisateurId: string,
  { type, id, modifieLe }: Extract<Operation, { action: 'supprimer' }>,
): Promise<Resultat> {
  const le = new Date(modifieLe);
  const actif = { supprimeLe: null };
  const supprime = { supprimeLe: le };
  const lui = { supprimeLe: le, modifieLe: le };

  switch (type) {
    case 'site': {
      const site = await prisma.site.findFirst({ where: { id, utilisateurId, ...actif } });
      if (!site) return dejaRecu(id);
      await prisma.$transaction([
        prisma.tentative.updateMany({
          where: {
            ...actif,
            OR: [{ seance: { siteId: id } }, { ligne: { secteur: { siteId: id } } }],
          },
          data: supprime,
        }),
        prisma.seance.updateMany({ where: { siteId: id, ...actif }, data: supprime }),
        prisma.ligne.updateMany({ where: { secteur: { siteId: id }, ...actif }, data: supprime }),
        prisma.secteur.updateMany({ where: { siteId: id, ...actif }, data: supprime }),
        prisma.site.update({ where: { id }, data: lui }),
      ]);
      return ok(id);
    }
    case 'secteur': {
      const secteur = await prisma.secteur.findFirst({
        where: { id, ...actif, site: { utilisateurId } },
        select: { nom: true },
      });
      if (!secteur) return dejaRecu(id);
      if (secteur.nom === nomSecteurGeneral) {
        return refuser(id, 'Le secteur Général ne se supprime pas');
      }
      await prisma.$transaction([
        prisma.tentative.updateMany({
          where: { ...actif, ligne: { secteurId: id } },
          data: supprime,
        }),
        prisma.ligne.updateMany({ where: { secteurId: id, ...actif }, data: supprime }),
        prisma.secteur.update({ where: { id }, data: lui }),
      ]);
      return ok(id);
    }
    case 'ligne': {
      const ligne = await prisma.ligne.findFirst({
        where: { id, ...actif, secteur: { site: { utilisateurId } } },
      });
      if (!ligne) return dejaRecu(id);
      await prisma.$transaction([
        prisma.tentative.updateMany({ where: { ligneId: id, ...actif }, data: supprime }),
        prisma.ligne.update({ where: { id }, data: lui }),
      ]);
      return ok(id);
    }
    case 'seance': {
      const seance = await prisma.seance.findFirst({ where: { id, utilisateurId, ...actif } });
      if (!seance) return dejaRecu(id);
      await prisma.$transaction([
        prisma.tentative.updateMany({ where: { seanceId: id, ...actif }, data: supprime }),
        prisma.seance.update({ where: { id }, data: lui }),
      ]);
      return ok(id);
    }
    case 'tentative': {
      const tentative = await prisma.tentative.findFirst({
        where: { id, ...actif, seance: { utilisateurId } },
      });
      if (!tentative) return dejaRecu(id);
      await prisma.tentative.update({ where: { id }, data: lui });
      return ok(id);
    }
  }
}

// Repasse toute la ligne : un essai raté noté sur un autre téléphone, ou une séance plus ancienne
// saisie après coup, peut faire tomber un flash déjà enregistré
async function requalifierLigne(utilisateurId: string, ligneId: string) {
  const tentatives = await prisma.tentative.findMany({
    where: { ligneId, supprimeLe: null, seance: { utilisateurId, supprimeLe: null } },
    select: {
      id: true,
      style: true,
      modifieLe: true,
      seance: { select: { date: true, creeLe: true } },
    },
  });
  const ids = aRequalifier(
    tentatives.map(({ seance, ...tentative }) => ({
      ...tentative,
      date: seance.date,
      seanceCreeeLe: seance.creeLe,
    })),
  );

  // modifieLe ne bouge pas : la prochaine modification du téléphone doit toujours passer
  await prisma.$transaction(
    tentatives
      .filter((tentative) => ids.includes(tentative.id))
      .map((tentative) =>
        prisma.tentative.update({
          where: { id: tentative.id },
          data: { style: 'APRES_TRAVAIL', modifieLe: tentative.modifieLe },
        }),
      ),
  );
  return ids;
}

async function requalifier(utilisateurId: string, ligneId: string, id: string): Promise<Resultat> {
  const ids = await requalifierLigne(utilisateurId, ligneId);
  if (ids.length === 0) return ok(id);

  const ligne = await prisma.ligne.findUnique({ where: { id: ligneId }, select: { nom: true } });
  return {
    id,
    statut: 'requalifiee',
    raison: ids.includes(id)
      ? `${ligne?.nom} avait déjà été essayée, la croix passe en après travail`
      : `ta croix suivante sur ${ligne?.nom} passe en après travail`,
  };
}

// une création porte l'heure du téléphone : la séance notée hors ligne garde sa place
// parmi celles du même jour, même synchronisée plus tard
function horodatage(modifieLe: string) {
  const le = new Date(modifieLe);
  return { creeLe: le, modifieLe: le };
}

// la création a été ignorée : soit un renvoi du même téléphone, soit l'identifiant d'un autre
function doublon(id: string, memeProprietaire: boolean): Resultat {
  return memeProprietaire ? dejaRecu(id) : refuser(id, 'Identifiant déjà utilisé');
}

// copie complète pour IndexedDB : un carnet personnel pèse peu, pas besoin de synchro incrémentale
// Le compte voyage avec les données : le téléphone sait à qui elles appartiennent
export async function donneesDe(utilisateur: { id: string; lectureSeule: boolean }) {
  const utilisateurId = utilisateur.id;
  const siteActif = { utilisateurId, supprimeLe: null };
  const [sites, secteurs, lignes, seances, tentatives] = await Promise.all([
    prisma.site.findMany({
      where: siteActif,
      select: { id: true, nom: true, type: true, lat: true, lng: true },
    }),
    prisma.secteur.findMany({
      where: { supprimeLe: null, site: siteActif },
      select: {
        id: true,
        siteId: true,
        nom: true,
        // l'image reste à part, chargée quand on ouvre la photo
        photos: { select: { id: true, largeur: true, hauteur: true }, take: 1 },
      },
    }),
    prisma.ligne.findMany({
      where: { supprimeLe: null, secteur: { supprimeLe: null, site: siteActif } },
      select: {
        id: true,
        secteurId: true,
        discipline: true,
        nom: true,
        cotation: true,
        hauteur: true,
        departAssis: true,
        circuitCouleur: true,
        circuitNumero: true,
        couleurPrises: true,
        degaines: true,
        longueurs: true,
        photoX: true,
        photoY: true,
        retireeLe: true,
      },
    }),
    prisma.seance.findMany({
      where: { utilisateurId, supprimeLe: null },
      select: { id: true, siteId: true, date: true, notes: true, creeLe: true },
    }),
    prisma.tentative.findMany({
      where: { supprimeLe: null, seance: { utilisateurId, supprimeLe: null } },
      select: {
        id: true,
        seanceId: true,
        ligneId: true,
        essais: true,
        enchainee: true,
        style: true,
        mode: true,
        ressenti: true,
        creeLe: true,
      },
    }),
  ]);

  return {
    compte: { id: utilisateur.id, lectureSeule: utilisateur.lectureSeule },
    sites,
    secteurs: secteurs.map(({ photos, ...secteur }) => ({ ...secteur, photo: photos[0] ?? null })),
    // une ligne retirée reste sur le téléphone : les anciennes séances l'affichent toujours,
    // la recherche de la saisie l'écarte
    lignes: lignes.map((ligne) => ({
      ...ligne,
      retireeLe: ligne.retireeLe?.toISOString() ?? null,
    })),
    seances: seances.map((seance) => ({
      ...seance,
      date: seance.date.toISOString().slice(0, 10),
      creeLe: seance.creeLe.toISOString(),
    })),
    tentatives: tentatives.map((tentative) => ({
      ...tentative,
      creeLe: tentative.creeLe.toISOString(),
    })),
  };
}

export type Donnees = Awaited<ReturnType<typeof donneesDe>>;
