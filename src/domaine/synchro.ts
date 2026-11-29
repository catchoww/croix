import { z } from 'zod';
import { champsTentative, ligneSchema, seanceSchema, secteurSchema, siteSchema } from './schemas';

export const VERSION_SYNCHRO = 1;
export const TAILLE_MAX_LOT = 500;

type Type = 'site' | 'secteur' | 'ligne' | 'seance' | 'tentative';

function operations<T extends Type, C extends z.ZodType, M extends z.ZodType>(
  type: T,
  creation: C,
  modification: M,
) {
  const commun = { type: z.literal(type), id: z.uuid(), modifieLe: z.iso.datetime() };
  return [
    z.object({ ...commun, action: z.literal('creer'), donnees: creation }),
    z.object({ ...commun, action: z.literal('modifier'), donnees: modification }),
    z.object({ ...commun, action: z.literal('supprimer') }),
  ] as const;
}

// Une ligne démontée garde son historique : la retirer est une modification, pas une suppression
const ligneModifiee = z.intersection(
  ligneSchema('SALLE'),
  z.object({ retireeLe: z.iso.datetime().nullable() }),
);

export const operationSchema = z.union([
  ...operations('site', siteSchema, siteSchema),
  ...operations('secteur', secteurSchema, secteurSchema),
  // cotation facultative ici : le serveur revalide la ligne quand il connaît le type du site
  ...operations('ligne', ligneSchema('SALLE'), ligneModifiee),
  ...operations('seance', seanceSchema, seanceSchema),
  // le serveur revalide la tentative avec la discipline de sa ligne
  ...operations('tentative', champsTentative, champsTentative),
]);

const dependances: Record<Type, number> = {
  site: 0,
  secteur: 1,
  ligne: 2,
  seance: 3,
  tentative: 4,
};

// Créations et modifications suivent les dépendances. Une suppression qui emporte ses enfants
// passe en dernier, des enfants vers les parents : une séance supprimée après y avoir noté des
// lignes ne fait pas refuser ces tentatives. Une tentative supprimée garde sa place dans le lot,
// pour qu'une ligne retirée de la séance puis remise passe dans le même ordre.
export function rangDeTraitement({ type, action }: { type: Type; action: string }) {
  return action === 'supprimer' && type !== 'tentative'
    ? 10 - dependances[type]
    : dependances[type];
}

// Chaque opération est validée à part : une seule opération invalide ne doit pas bloquer la file
export const lotSchema = z.object({
  version: z.literal(VERSION_SYNCHRO),
  operations: z.array(z.unknown()).max(TAILLE_MAX_LOT),
});

export type Operation = z.infer<typeof operationSchema>;

export type Resultat = {
  id: string | null;
  statut: 'ok' | 'deja_recu' | 'requalifiee' | 'refusee';
  raison?: string;
};
