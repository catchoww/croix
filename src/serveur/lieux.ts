import { prisma } from '@/lib/prisma';

const ligneProposee = { supprimeLe: null, retireeLe: null };

export async function sitesDe(utilisateurId: string) {
  const sites = await prisma.site.findMany({
    where: { utilisateurId, supprimeLe: null },
    orderBy: { nom: 'asc' },
    select: {
      id: true,
      nom: true,
      type: true,
      secteurs: {
        where: { supprimeLe: null },
        select: { _count: { select: { lignes: { where: ligneProposee } } } },
      },
    },
  });

  return sites.map(({ secteurs, ...site }) => ({
    ...site,
    lignes: secteurs.reduce((total, secteur) => total + secteur._count.lignes, 0),
  }));
}
