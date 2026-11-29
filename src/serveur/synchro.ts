import { operationSchema, type Operation, type Resultat } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';

const ordre: Record<Operation['type'], number> = { site: 0, seance: 1 };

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
    case 'seance':
      return creerSeance(utilisateurId, operation);
  }
}

async function creerSite(
  utilisateurId: string,
  { id, donnees, modifieLe }: Extract<Operation, { type: 'site' }>,
): Promise<Resultat> {
  const { count } = await prisma.site.createMany({
    data: [{ ...donnees, id, utilisateurId, modifieLe: new Date(modifieLe) }],
    skipDuplicates: true,
  });
  if (count === 1) return { id, statut: 'ok' };

  const existant = await prisma.site.findUnique({ where: { id }, select: { utilisateurId: true } });
  return doublon(id, existant?.utilisateurId === utilisateurId);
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
        modifieLe: new Date(modifieLe),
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

// la création a été ignorée : soit un renvoi du même téléphone, soit l'identifiant d'un autre
function doublon(id: string, memeProprietaire: boolean): Resultat {
  return memeProprietaire
    ? { id, statut: 'deja_recu' }
    : { id, statut: 'refusee', raison: 'Identifiant déjà utilisé' };
}
