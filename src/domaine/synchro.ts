import { z } from 'zod';
import { champsTentative, ligneSchema, seanceSchema, secteurSchema, siteSchema } from './schemas';

export const VERSION_SYNCHRO = 1;
export const TAILLE_MAX_LOT = 500;

function creation<T extends string, D extends z.ZodType>(type: T, donnees: D) {
  return z.object({
    type: z.literal(type),
    action: z.literal('creer'),
    id: z.uuid(),
    donnees,
    modifieLe: z.iso.datetime(),
  });
}

export const operationSchema = z.discriminatedUnion('type', [
  creation('site', siteSchema),
  creation('secteur', secteurSchema),
  // cotation facultative ici : le serveur revalide la ligne quand il connaît le type du site
  creation('ligne', ligneSchema('SALLE')),
  creation('seance', seanceSchema),
  // pendant la séance, chaque essai noté modifie la tentative ; le serveur la revalide
  // avec la discipline de sa ligne
  creation('tentative', champsTentative).extend({ action: z.enum(['creer', 'modifier']) }),
]);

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
