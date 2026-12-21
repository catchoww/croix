import { chronologique } from '@/domaine/historique';
import { premieresCroix } from '@/domaine/progression';
import { prisma } from '@/lib/prisma';

// Toutes les lignes enchaînées : le premier enchaînement est la croix, les suivants des répétitions
export async function carnetDe(utilisateurId: string) {
  const tentatives = await prisma.tentative.findMany({
    where: {
      enchainee: true,
      supprimeLe: null,
      seance: { utilisateurId, supprimeLe: null },
      ligne: { supprimeLe: null },
    },
    select: {
      id: true,
      ligneId: true,
      essais: true,
      enchainee: true,
      style: true,
      mode: true,
      seance: { select: { date: true, creeLe: true } },
      ligne: {
        select: {
          nom: true,
          discipline: true,
          cotation: true,
          couleurPrises: true,
          rang: true,
          secteur: { select: { site: { select: { id: true, nom: true } } } },
        },
      },
    },
  });

  const entrees = tentatives.map(({ seance, ligne, ...tentative }) => ({
    ...tentative,
    date: seance.date,
    seanceCreeeLe: seance.creeLe,
    nom: ligne.nom,
    discipline: ligne.discipline,
    cotation: ligne.cotation,
    couleurPrises: ligne.couleurPrises,
    rang: ligne.rang,
    siteId: ligne.secteur.site.id,
    site: ligne.secteur.site.nom,
  }));
  const croix = new Set(premieresCroix(entrees).map((entree) => entree.id));

  return entrees
    .map((entree) => ({ ...entree, croix: croix.has(entree.id) }))
    .sort((a, b) => chronologique(b, a));
}

export type EntreeDuCarnet = Awaited<ReturnType<typeof carnetDe>>[number];
