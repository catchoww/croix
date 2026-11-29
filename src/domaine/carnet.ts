import { z } from 'zod';
import { rang, type Discipline } from './cotations';
import { styles, type Style } from './schemas';

const JOUR = 24 * 60 * 60 * 1000;
export const periodes = { '30j': 30, '12m': 365 } as const;

const facultatif = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

// Les filtres viennent de l'URL : une valeur inconnue est ignorée plutôt que de casser la page
export const filtresSchema = z.object({
  discipline: facultatif(z.enum(['BLOC', 'VOIE'])),
  site: facultatif(z.uuid()),
  min: facultatif(z.string()),
  max: facultatif(z.string()),
  style: facultatif(z.enum(styles)),
  periode: facultatif(z.enum(['30j', '12m'])),
});

export type Filtres = z.infer<typeof filtresSchema>;

export type EntreeCarnet = {
  discipline: Discipline;
  siteId: string;
  rang: number | null;
  style: Style | null;
  date: Date;
};

// Les cotations ne se comparent que dans une même échelle : la plage exige une discipline
export function filtrerCarnet<T extends EntreeCarnet>(
  entrees: T[],
  filtres: Filtres,
  maintenant: Date,
): T[] {
  const { discipline } = filtres;
  const rangMin = discipline && filtres.min ? rang(discipline, filtres.min) : undefined;
  const rangMax = discipline && filtres.max ? rang(discipline, filtres.max) : undefined;
  const depuis = filtres.periode
    ? new Date(maintenant.getTime() - periodes[filtres.periode] * JOUR)
    : undefined;

  return entrees.filter(
    (entree) =>
      (!discipline || entree.discipline === discipline) &&
      (!filtres.site || entree.siteId === filtres.site) &&
      (!filtres.style || entree.style === filtres.style) &&
      (rangMin === undefined || (entree.rang !== null && entree.rang >= rangMin)) &&
      (rangMax === undefined || (entree.rang !== null && entree.rang <= rangMax)) &&
      (!depuis || entree.date >= depuis),
  );
}
