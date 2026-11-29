import { rang } from '@/domaine/cotations';
import { ligneSchema } from '@/domaine/schemas';
import { operationSchema, type Operation, type Resultat } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';

const ordre: Record<Operation['type'], number> = { site: 0, secteur: 1, ligne: 2, seance: 3 };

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
  const [sites, secteurs, lignes, seances] = await Promise.all([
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
      select: { id: true, siteId: true, date: true, notes: true },
    }),
  ]);

  return {
    sites,
    secteurs,
    lignes,
    seances: seances.map((seance) => ({ ...seance, date: seance.date.toISOString().slice(0, 10) })),
  };
}

export type Donnees = Awaited<ReturnType<typeof donneesDe>>;
