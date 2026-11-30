import type { Discipline } from '@/domaine/cotations';
import { pyramide } from '@/domaine/progression';
import { prisma } from '@/lib/prisma';
import { carnetDe } from './carnet';

const LIEUX_RECENTS = 6;
const DERNIERS_PASSAGES = 5;
// au-delà, la carte du profil devient illisible : elle ne garde que les favoris
const SITES_SUR_LA_CARTE = 8;

const jour = (date: Date) => date.toISOString().slice(0, 10);

// Le profil : depuis quand on grimpe, ce qu'on a enchaîné, où, et les dernières lignes
export async function accueilDe(utilisateurId: string) {
  const actives = { utilisateurId, supprimeLe: null };
  const [carnet, premiere, sites, seances] = await Promise.all([
    carnetDe(utilisateurId),
    prisma.seance.findFirst({
      where: actives,
      orderBy: [{ date: 'asc' }, { creeLe: 'asc' }],
      select: { date: true },
    }),
    prisma.site.findMany({
      where: actives,
      select: {
        id: true,
        nom: true,
        type: true,
        lat: true,
        lng: true,
        favori: true,
        seances: {
          where: { supprimeLe: null },
          orderBy: [{ date: 'desc' }, { creeLe: 'desc' }],
          take: 1,
          select: { date: true },
        },
        _count: { select: { seances: { where: { supprimeLe: null } } } },
      },
    }),
    prisma.seance.count({ where: actives }),
  ]);

  // même règle que la progression : la moulinette ne compte pas, la cotation max est en tête
  const max = (discipline: Discipline) =>
    pyramide(carnet.filter((entree) => entree.discipline === discipline))[0]?.cotation ?? null;

  // une salle n'a rien à faire sur une carte
  const places = sites.filter(
    (site) => site.type !== 'SALLE' && site.lat !== null && site.lng !== null,
  );
  const favoris = places.filter((site) => site.favori);
  const tri = places.length > SITES_SUR_LA_CARTE && favoris.length > 0;

  return {
    sites: sites.length,
    seances,
    debut: premiere && jour(premiere.date),
    croix: carnet.filter((entree) => entree.croix).length,
    max: { BLOC: max('BLOC'), VOIE: max('VOIE') },
    carte: {
      reperes: (tri ? favoris : places).flatMap(({ id, nom, lat, lng }) =>
        lat !== null && lng !== null ? [{ id, nom, lat, lng, href: `/sites/${id}` }] : [],
      ),
      favoris: tri,
      // assez de sites pour qu'une étoile soit utile, mais aucune encore
      encombree: places.length > SITES_SUR_LA_CARTE && favoris.length === 0,
    },
    recents: sites
      .flatMap(({ id, nom, type, seances: [derniere], _count }) =>
        derniere ? [{ id, nom, type, derniere: jour(derniere.date), seances: _count.seances }] : [],
      )
      .sort((a, b) => b.derniere.localeCompare(a.derniere))
      .slice(0, LIEUX_RECENTS),
    derniers: carnet.slice(0, DERNIERS_PASSAGES),
  };
}
