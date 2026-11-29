import type { Discipline } from '@/domaine/cotations';
import { pyramide } from '@/domaine/progression';
import { prisma } from '@/lib/prisma';
import { carnetDe } from './carnet';

const CROIX_RECENTES = 5;

const mois = (date: Date) => date.toISOString().slice(0, 7);

export async function accueilDe(utilisateurId: string, maintenant: Date) {
  const [carnet, derniereSeance, sites, seances] = await Promise.all([
    carnetDe(utilisateurId),
    prisma.seance.findFirst({
      where: { utilisateurId, supprimeLe: null },
      orderBy: [{ date: 'desc' }, { creeLe: 'desc' }],
      select: {
        id: true,
        date: true,
        site: { select: { nom: true } },
        tentatives: { where: { supprimeLe: null }, select: { enchainee: true } },
      },
    }),
    prisma.site.count({ where: { utilisateurId, supprimeLe: null } }),
    prisma.seance.count({ where: { utilisateurId, supprimeLe: null } }),
  ]);

  const croix = carnet.filter((entree) => entree.croix);
  // même règle que la progression : la moulinette ne compte pas, la cotation max est en tête
  const max = (discipline: Discipline) =>
    pyramide(carnet.filter((entree) => entree.discipline === discipline))[0]?.cotation ?? null;

  return {
    sites,
    seances,
    mois: mois(maintenant),
    croixDuMois: croix.filter((entree) => mois(entree.date) === mois(maintenant)).reverse(),
    croixRecentes: croix.slice(0, CROIX_RECENTES),
    max: { BLOC: max('BLOC'), VOIE: max('VOIE') },
    derniereSeance: derniereSeance && {
      id: derniereSeance.id,
      date: derniereSeance.date,
      site: derniereSeance.site.nom,
      lignes: derniereSeance.tentatives.length,
      croix: derniereSeance.tentatives.filter((tentative) => tentative.enchainee).length,
    },
  };
}
