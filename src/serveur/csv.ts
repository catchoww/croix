import type { Passage } from '@/domaine/carnet-csv';
import { prisma } from '@/lib/prisma';

// Toutes les lignes essayées, réussies ou non : de quoi tout retrouver en réimportant le fichier
export async function passagesDe(utilisateurId: string): Promise<Passage[]> {
  const tentatives = await prisma.tentative.findMany({
    where: {
      supprimeLe: null,
      seance: { utilisateurId, supprimeLe: null },
      ligne: { supprimeLe: null },
    },
    orderBy: [{ seance: { date: 'asc' } }, { seance: { creeLe: 'asc' } }, { creeLe: 'asc' }],
    select: {
      essais: true,
      enchainee: true,
      style: true,
      mode: true,
      ressenti: true,
      seance: { select: { date: true } },
      ligne: {
        select: {
          nom: true,
          discipline: true,
          cotation: true,
          secteur: { select: { nom: true, site: { select: { nom: true, type: true } } } },
        },
      },
    },
  });

  return tentatives.map(({ seance, ligne, ...tentative }) => ({
    ...tentative,
    date: seance.date.toISOString().slice(0, 10),
    site: ligne.secteur.site.nom,
    typeSite: ligne.secteur.site.type,
    secteur: ligne.secteur.nom,
    ligne: ligne.nom,
    discipline: ligne.discipline,
    cotation: ligne.cotation,
  }));
}
