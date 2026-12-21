import { prisma } from '@/lib/prisma';

const ligneProposee = { supprimeLe: null, retireeLe: null };

export async function sitesDe(utilisateurId: string) {
  const sites = await prisma.site.findMany({
    where: { utilisateurId, supprimeLe: null },
    orderBy: [{ favori: 'desc' }, { nom: 'asc' }],
    select: {
      id: true,
      nom: true,
      type: true,
      adresse: true,
      lat: true,
      lng: true,
      favori: true,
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

export function siteDe(utilisateurId: string, id: string) {
  return prisma.site.findFirst({
    where: { id, utilisateurId, supprimeLe: null },
    select: {
      id: true,
      nom: true,
      type: true,
      adresse: true,
      lat: true,
      lng: true,
      favori: true,
      _count: { select: { seances: { where: { supprimeLe: null } } } },
      secteurs: {
        where: { supprimeLe: null },
        orderBy: { creeLe: 'asc' },
        select: {
          id: true,
          nom: true,
          // une seule par secteur, celle où placer ses lignes
          photos: { take: 1, select: { id: true, largeur: true, hauteur: true } },
          // les lignes retirées restent consultables, rangées à part
          lignes: {
            where: { supprimeLe: null },
            orderBy: [{ rang: { sort: 'asc', nulls: 'last' } }, { nom: 'asc' }],
            select: {
              id: true,
              retireeLe: true,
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
              lat: true,
              lng: true,
              photoX: true,
              photoY: true,
              // la première fois qu'elle est passée : la croix et sa date
              tentatives: {
                where: { enchainee: true, supprimeLe: null, seance: { supprimeLe: null } },
                orderBy: { seance: { date: 'asc' } },
                take: 1,
                select: { seance: { select: { date: true } } },
              },
            },
          },
        },
      },
    },
  });
}

export function ligneDe(utilisateurId: string, id: string) {
  return prisma.ligne.findFirst({
    where: {
      id,
      supprimeLe: null,
      secteur: { supprimeLe: null, site: { utilisateurId, supprimeLe: null } },
    },
    select: {
      id: true,
      secteurId: true,
      nom: true,
      discipline: true,
      cotation: true,
      hauteur: true,
      departAssis: true,
      circuitCouleur: true,
      circuitNumero: true,
      couleurPrises: true,
      degaines: true,
      longueurs: true,
      lat: true,
      lng: true,
      photoX: true,
      photoY: true,
      retireeLe: true,
      secteur: {
        select: {
          nom: true,
          // la photo du secteur où placer la ligne, et ses voisines déjà dessus
          photos: { take: 1, select: { id: true, largeur: true, hauteur: true } },
          lignes: {
            where: { id: { not: id }, supprimeLe: null, retireeLe: null, photoX: { not: null } },
            select: { id: true, nom: true, cotation: true, photoX: true, photoY: true },
          },
          site: {
            select: {
              id: true,
              nom: true,
              type: true,
              lat: true,
              lng: true,
              secteurs: {
                where: { supprimeLe: null },
                orderBy: { creeLe: 'asc' },
                select: {
                  id: true,
                  nom: true,
                  // les voisines déjà placées, pour se repérer en plaçant celle-ci
                  lignes: {
                    where: { supprimeLe: null, lat: { not: null }, lng: { not: null } },
                    select: { id: true, nom: true, cotation: true, lat: true, lng: true },
                  },
                },
              },
            },
          },
        },
      },
      tentatives: {
        where: { supprimeLe: null, seance: { supprimeLe: null } },
        select: {
          id: true,
          essais: true,
          enchainee: true,
          style: true,
          mode: true,
          ressenti: true,
          seance: { select: { date: true, creeLe: true } },
        },
      },
      // les octets restent en base : la page n'a besoin que de quoi réserver la place des images
      photos: {
        orderBy: { creeLe: 'asc' },
        select: { id: true, largeur: true, hauteur: true, trace: true },
      },
    },
  });
}

// Les séances sur un site, de la plus récente à la plus ancienne
export async function seancesDuSite(utilisateurId: string, siteId: string) {
  const seances = await prisma.seance.findMany({
    where: { utilisateurId, siteId, supprimeLe: null },
    orderBy: [{ date: 'desc' }, { creeLe: 'desc' }],
    select: {
      id: true,
      date: true,
      tentatives: { where: { supprimeLe: null }, select: { enchainee: true } },
    },
  });

  return seances.map(({ tentatives, ...seance }) => ({
    ...seance,
    lignes: tentatives.length,
    croix: tentatives.filter((tentative) => tentative.enchainee).length,
  }));
}
