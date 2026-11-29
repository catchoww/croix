import { z } from 'zod';
import { seanceSchema, siteSchema } from './schemas';

export const VERSION_SYNCHRO = 1;

export const operationSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('site'),
    action: z.literal('creer'),
    id: z.uuid(),
    donnees: siteSchema,
    modifieLe: z.iso.datetime(),
  }),
  z.object({
    type: z.literal('seance'),
    action: z.literal('creer'),
    id: z.uuid(),
    donnees: seanceSchema,
    modifieLe: z.iso.datetime(),
  }),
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
