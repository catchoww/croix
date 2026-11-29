import { z } from 'zod';
import { ligneSchema, seanceSchema, secteurSchema, siteSchema } from './schemas';

export const VERSION_SYNCHRO = 1;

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
]);

// Chaque opération est validée à part : une seule opération invalide ne doit pas bloquer la file
export const lotSchema = z.object({
  version: z.literal(VERSION_SYNCHRO),
  operations: z.array(z.unknown()).max(500),
});

export type Operation = z.infer<typeof operationSchema>;

export type Resultat = {
  id: string | null;
  statut: 'ok' | 'deja_recu' | 'requalifiee' | 'refusee';
  raison?: string;
};
