import { randomBytes } from 'node:crypto';
import { cache } from 'react';
import { premieresCroix } from '@/domaine/progression';
import { prisma } from '@/lib/prisma';

// 144 bits tirés au hasard : impossible à deviner, assez court pour tenir dans un message
export const nouveauJeton = () => randomBytes(18).toString('base64url');

// Ce que montre un lien partagé : le site, la date, les lignes et ce qui s'y est passé. Ni les
// notes, ni l'adresse du site, ni le compte qui l'a notée.
// Mis en cache le temps d'une requête : la page et ses métadonnées lisent la même séance.
export const seancePartagee = cache(async (jeton: string) => {
  const partage = await prisma.partage.findUnique({
    where: { jeton },
    select: {
      seance: {
        select: {
          utilisateurId: true,
          date: true,
          supprimeLe: true,
          site: { select: { nom: true, type: true, supprimeLe: true } },
          tentatives: {
            where: { supprimeLe: null, ligne: { supprimeLe: null } },
            orderBy: { creeLe: 'asc' },
            select: {
              id: true,
              ligneId: true,
              essais: true,
              enchainee: true,
              style: true,
              mode: true,
              ligne: {
                select: { nom: true, discipline: true, cotation: true, couleurPrises: true },
              },
            },
          },
        },
      },
    },
  });
  const seance = partage?.seance;
  if (!seance || seance.supprimeLe || seance.site.supprimeLe) return null;

  // croix ou répétition : la réponse est dans les autres séances du grimpeur sur ces lignes
  const enchainements = await prisma.tentative.findMany({
    where: {
      enchainee: true,
      supprimeLe: null,
      ligneId: { in: seance.tentatives.map((tentative) => tentative.ligneId) },
      seance: { utilisateurId: seance.utilisateurId, supprimeLe: null },
    },
    select: {
      id: true,
      ligneId: true,
      enchainee: true,
      style: true,
      mode: true,
      seance: { select: { date: true, creeLe: true } },
      ligne: { select: { cotation: true, rang: true } },
    },
  });
  const croix = new Set(
    premieresCroix(
      enchainements.map(({ seance, ligne, ...tentative }) => ({
        ...tentative,
        date: seance.date,
        seanceCreeeLe: seance.creeLe,
        cotation: ligne.cotation,
        rang: ligne.rang,
      })),
    ).map((tentative) => tentative.id),
  );

  return {
    date: seance.date.toISOString().slice(0, 10),
    site: { nom: seance.site.nom, type: seance.site.type },
    tentatives: seance.tentatives.map(({ id, ligne, essais, enchainee, style, mode }) => ({
      ...ligne,
      essais,
      enchainee,
      style,
      mode,
      croix: croix.has(id),
    })),
  };
});

export type SeancePartagee = NonNullable<Awaited<ReturnType<typeof seancePartagee>>>;
