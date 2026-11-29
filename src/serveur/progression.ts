import { prisma } from '@/lib/prisma';

// Toutes les tentatives, enchaînées ou non : le volume compte aussi les lignes pas enchaînées
export async function tentativesDe(utilisateurId: string) {
  const tentatives = await prisma.tentative.findMany({
    where: {
      supprimeLe: null,
      seance: { utilisateurId, supprimeLe: null },
      ligne: { supprimeLe: null },
    },
    select: {
      seanceId: true,
      ligneId: true,
      enchainee: true,
      style: true,
      mode: true,
      seance: { select: { date: true, creeLe: true } },
      ligne: { select: { discipline: true, cotation: true, rang: true } },
    },
  });

  return tentatives.map(({ seance, ligne, ...tentative }) => ({
    ...tentative,
    ...ligne,
    date: seance.date,
    seanceCreeeLe: seance.creeLe,
  }));
}
