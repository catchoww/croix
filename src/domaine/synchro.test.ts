import { describe, expect, it } from 'vitest';
import { operationSchema } from './synchro';

const siteId = '3d6b9e21-7a4c-4f8e-b2d5-1c9a6e3f7b40';
const secteurId = '8f2a5d13-4b7e-4c9a-a6f1-2e8d5b9c3a70';
const ligneId = '6c1e9b47-2d5a-4e8f-9b3c-7a4d1f6e2b90';
const seanceId = '1f7d3b95-8e2c-4a6b-b4d9-5c3e8a1f7d20';
const tentativeId = '4a9c2e68-3b1d-4f7a-8e5c-9d2b6f4a1c30';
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

const tentative = (action: string) => ({
  type: 'tentative',
  action,
  id: tentativeId,
  donnees: {
    id: tentativeId,
    seanceId,
    ligneId,
    essais: 3,
    enchainee: true,
    style: 'APRES_TRAVAIL',
    mode: null,
    ressenti: 'PLUS_DUR',
  },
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

  it('accepte la création et la modification d’une tentative', () => {
    expect(operationSchema.safeParse(tentative('creer')).success).toBe(true);
    expect(operationSchema.safeParse(tentative('modifier')).success).toBe(true);
  });

  it('refuse la suppression d’une tentative', () => {
    expect(operationSchema.safeParse(tentative('supprimer')).success).toBe(false);
  });

  it('refuse la modification d’un site', () => {
    const site = { type: 'site', action: 'modifier', id: siteId, modifieLe };
    expect(
      operationSchema.safeParse({ ...site, donnees: { id: siteId, nom: 'Cuvier', type: 'BLOC' } })
        .success,
    ).toBe(false);
  });

  it('refuse un type inconnu', () => {
    expect(operationSchema.safeParse({ ...secteur, type: 'topo' }).success).toBe(false);
  });
});
