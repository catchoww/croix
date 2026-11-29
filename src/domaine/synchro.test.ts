import { describe, expect, it } from 'vitest';
import { operationSchema } from './synchro';

const siteId = '3d6b9e21-7a4c-4f8e-b2d5-1c9a6e3f7b40';
const secteurId = '8f2a5d13-4b7e-4c9a-a6f1-2e8d5b9c3a70';
const ligneId = '6c1e9b47-2d5a-4e8f-9b3c-7a4d1f6e2b90';
const modifieLe = '2026-11-28T09:30:00.000Z';

const secteur = {
  type: 'secteur',
  action: 'creer',
  id: secteurId,
  donnees: { id: secteurId, siteId, nom: 'Général' },
  modifieLe,
};

const ligne = (donnees: object) => ({
  type: 'ligne',
  action: 'creer',
  id: ligneId,
  donnees: { id: ligneId, secteurId, nom: 'La Marie-Rose', discipline: 'BLOC', ...donnees },
  modifieLe,
});

describe('operationSchema', () => {
  it('accepte la création d’un secteur', () => {
    expect(operationSchema.safeParse(secteur).success).toBe(true);
  });

  it('refuse un secteur sans site', () => {
    const sansSite = { ...secteur, donnees: { id: secteurId, nom: 'Général' } };
    expect(operationSchema.safeParse(sansSite).success).toBe(false);
  });

  it('accepte une ligne cotée dans l’échelle de sa discipline', () => {
    expect(operationSchema.safeParse(ligne({ cotation: '6A' })).success).toBe(true);
  });

  it('laisse passer une ligne sans cotation, revérifiée avec le type du site', () => {
    expect(operationSchema.safeParse(ligne({ cotation: null })).success).toBe(true);
  });

  it('refuse une cotation de l’autre échelle', () => {
    expect(operationSchema.safeParse(ligne({ cotation: '6a' })).success).toBe(false);
  });

  it('refuse un type inconnu', () => {
    expect(operationSchema.safeParse({ ...secteur, type: 'tentative' }).success).toBe(false);
  });
});
