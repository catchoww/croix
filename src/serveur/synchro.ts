import { rang } from '@/domaine/cotations';
import { aRequalifier } from '@/domaine/historique';
import { ligneSchema, tentativeSchema } from '@/domaine/schemas';
import { operationSchema, type Operation, type Resultat } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';

const ordre: Record<Operation['type'], number> = {
  site: 0,
  secteur: 1,
  ligne: 2,
  seance: 3,
  tentative: 4,
};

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

  valides.sort((a, b) => ordre[a.operation.type] - ordre[b.operation.type]);
  for (const { index, operation } of valides) {
    resultats[index] = await traiter(utilisateurId, operation);
  }
  return resultats;
}

function idDe(brute: unknown) {
  const id = (brute as { id?: unknown } | null)?.id;
  return typeof id === 'string' ? id : null;
}

async function traiter(utilisateurId: string, operation: Operation): Promise<Resultat> {
  switch (operation.type) {
    case 'site':
      return creerSite(utilisateurId, operation);
    case 'secteur':
      return creerSecteur(utilisateurId, operation);
    case 'ligne':
      return creerLigne(utilisateurId, operation);
    case 'seance':
      return creerSeance(utilisateurId, operation);
    case 'tentative':
      return operation.action === 'creer'
        ? creerTentative(utilisateurId, operation)
        : modifierTentative(utilisateurId, operation);
  }
}

async function creerSite(
  utilisateurId: string,
  { id, donnees, modifieLe }: Extract<Operation, { type: 'site' }>,
): Promise<Resultat> {
  const { count } = await prisma.site.createMany({
    data: [{ ...donnees, id, utilisateurId, ...horodatage(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return { id, statut: 'ok' };

  const existant = await prisma.site.findUnique({ where: { id }, select: { utilisateurId: true } });
  return doublon(id, existant?.utilisateurId === utilisateurId);
}

export async function creerSecteur(
  utilisateurId: string,
  { id, donnees, modifieLe }: Extract<Operation, { type: 'secteur' }>,
): Promise<Resultat> {
  const site = await prisma.site.findFirst({
    where: { id: donnees.siteId, utilisateurId, supprimeLe: null },
    select: { id: true },
  });
  if (!site) return { id, statut: 'refusee', raison: 'Site inconnu' };

  const { count } = await prisma.secteur.createMany({
    data: [{ ...donnees, id, ...horodatage(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return { id, statut: 'ok' };

  const existant = await prisma.secteur.findUnique({
    where: { id },
    select: { site: { select: { utilisateurId: true } } },
  });
  return doublon(id, existant?.site.utilisateurId === utilisateurId);
}

export async function creerLigne(
  utilisateurId: string,
  { id, donnees, modifieLe }: Extract<Operation, { type: 'ligne' }>,
): Promise<Resultat> {
  const secteur = await prisma.secteur.findFirst({
    where: { id: donnees.secteurId, supprimeLe: null, site: { utilisateurId, supprimeLe: null } },
    select: { site: { select: { type: true } } },
  });
  if (!secteur) return { id, statut: 'refusee', raison: 'Secteur inconnu' };

  const ligne = ligneSchema(secteur.site.type).safeParse(donnees);
  if (!ligne.success) return { id, statut: 'refusee', raison: ligne.error.issues[0].message };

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
  if (count === 1) return { id, statut: 'ok' };

  const existante = await prisma.ligne.findUnique({
    where: { id },
    select: { secteur: { select: { site: { select: { utilisateurId: true } } } } },
  });
  return doublon(id, existante?.secteur.site.utilisateurId === utilisateurId);
}

async function creerSeance(
  utilisateurId: string,
  { id, donnees, modifieLe }: Extract<Operation, { type: 'seance' }>,
): Promise<Resultat> {
  const site = await prisma.site.findFirst({
    where: { id: donnees.siteId, utilisateurId, supprimeLe: null },
    select: { id: true },
  });
  if (!site) return { id, statut: 'refusee', raison: 'Site inconnu' };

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
  if (count === 1) return { id, statut: 'ok' };

  const existante = await prisma.seance.findUnique({
    where: { id },
    select: { utilisateurId: true },
  });
  return doublon(id, existante?.utilisateurId === utilisateurId);
}

type OperationTentative = Extract<Operation, { type: 'tentative' }>;

async function creerTentative(
  utilisateurId: string,
  { id, donnees, modifieLe }: OperationTentative,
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
  if (!seance) return { id, statut: 'refusee', raison: 'Séance inconnue' };
  if (ligne?.secteur.siteId !== seance.siteId) {
    return { id, statut: 'refusee', raison: 'Ligne inconnue sur ce site' };
  }

  const tentative = tentativeSchema(ligne.discipline).safeParse(donnees);
  if (!tentative.success) {
    return { id, statut: 'refusee', raison: tentative.error.issues[0].message };
  }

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
  if (!existante) return { id, statut: 'refusee', raison: 'Ligne déjà notée dans cette séance' };
  return doublon(id, existante.seance.utilisateurId === utilisateurId);
}

async function modifierTentative(
  utilisateurId: string,
  { id, donnees, modifieLe }: OperationTentative,
): Promise<Resultat> {
  const existante = await prisma.tentative.findFirst({
    where: {
      id,
      seanceId: donnees.seanceId,
      ligneId: donnees.ligneId,
      supprimeLe: null,
      seance: { utilisateurId, supprimeLe: null },
    },
    select: { modifieLe: true, ligne: { select: { discipline: true } } },
  });
  if (!existante) return { id, statut: 'refusee', raison: 'Tentative inconnue' };

  const tentative = tentativeSchema(existante.ligne.discipline).safeParse(donnees);
  if (!tentative.success) {
    return { id, statut: 'refusee', raison: tentative.error.issues[0].message };
  }

  // la version la plus récente gagne : celle-ci est arrivée après une plus récente
  const le = new Date(modifieLe);
  if (existante.modifieLe >= le) return { id, statut: 'deja_recu' };

  const { essais, enchainee, style, mode, ressenti } = tentative.data;
  await prisma.tentative.update({
    where: { id },
    data: { essais, enchainee, style, mode, ressenti, modifieLe: le },
  });
  return requalifier(utilisateurId, donnees.ligneId, id);
}

// Repasse toute la ligne : un essai raté noté sur un autre téléphone, ou une séance plus ancienne
// saisie après coup, peut faire tomber un flash déjà enregistré
async function requalifier(utilisateurId: string, ligneId: string, id: string): Promise<Resultat> {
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
  if (ids.length === 0) return { id, statut: 'ok' };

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
  return memeProprietaire
    ? { id, statut: 'deja_recu' }
    : { id, statut: 'refusee', raison: 'Identifiant déjà utilisé' };
}

// copie complète pour IndexedDB : un carnet personnel pèse peu, pas besoin de synchro incrémentale
export async function donneesDe(utilisateurId: string) {
  const siteActif = { utilisateurId, supprimeLe: null };
  const [sites, secteurs, lignes, seances, tentatives] = await Promise.all([
    prisma.site.findMany({
      where: siteActif,
      select: { id: true, nom: true, type: true, lat: true, lng: true },
    }),
    prisma.secteur.findMany({
      where: { supprimeLe: null, site: siteActif },
      select: { id: true, siteId: true, nom: true },
    }),
    prisma.ligne.findMany({
      where: { supprimeLe: null, retireeLe: null, secteur: { supprimeLe: null, site: siteActif } },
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
        degaines: true,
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
    sites,
    secteurs,
    lignes,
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
