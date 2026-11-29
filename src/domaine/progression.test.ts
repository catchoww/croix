import { describe, expect, it } from 'vitest';
import { rang } from './cotations';
import { premieresCroix, pyramide, type TentativeCotee } from './progression';

let compteur = 0;

const voie = (
  ligneId: string,
  cotation: string,
  date: string,
  options: Partial<TentativeCotee> = {},
): TentativeCotee => ({
  ligneId,
  cotation,
  rang: rang('VOIE', cotation) ?? null,
  enchainee: true,
  style: 'APRES_TRAVAIL',
  mode: 'TETE',
  date: new Date(date),
  seanceCreeeLe: new Date(`${date}T18:00:${String(compteur++ % 60).padStart(2, '0')}Z`),
  ...options,
});

describe('premieresCroix', () => {
  it('garde le premier enchaînement de chaque ligne', () => {
    const croix = premieresCroix([
      voie('pilier', '6b', '2026-11-08'),
      voie('pilier', '6b', '2026-11-01'),
      voie('dalle', '6a', '2026-11-03'),
    ]);
    expect(croix.map((c) => [c.ligneId, c.date.toISOString().slice(0, 10)])).toEqual([
      ['pilier', '2026-11-01'],
      ['dalle', '2026-11-03'],
    ]);
  });

  it('ignore les essais pas enchaînés', () => {
    expect(premieresCroix([voie('pilier', '6b', '2026-11-01', { enchainee: false })])).toEqual([]);
  });
});

describe('pyramide', () => {
  it('compte chaque ligne une seule fois, répétitions comprises', () => {
    const etages = pyramide([
      voie('pilier', '6b', '2026-11-01'),
      voie('pilier', '6b', '2026-11-08'),
      voie('pilier', '6b', '2026-11-15'),
    ]);
    expect(etages).toEqual([
      { cotation: '6b', rang: rang('VOIE', '6b'), flash: 0, apresTravail: 1 },
    ]);
  });

  it('sépare flash et à vue de l’après travail', () => {
    const etages = pyramide([
      voie('a', '6b', '2026-11-01', { style: 'A_VUE' }),
      voie('b', '6b', '2026-11-01', { style: 'FLASH' }),
      voie('c', '6b', '2026-11-01'),
    ]);
    expect(etages[0]).toMatchObject({ cotation: '6b', flash: 2, apresTravail: 1 });
  });

  it('range les étages de la plus dure à la plus facile', () => {
    const etages = pyramide([
      voie('a', '6a', '2026-11-01'),
      voie('b', '7a', '2026-11-01'),
      voie('c', '6c+', '2026-11-01'),
    ]);
    expect(etages.map((e) => e.cotation)).toEqual(['7a', '6c+', '6a']);
  });

  it('exclut la moulinette par défaut', () => {
    expect(pyramide([voie('a', '7a', '2026-11-01', { mode: 'MOULINETTE' })])).toEqual([]);
    expect(
      pyramide([voie('a', '7a', '2026-11-01', { mode: 'MOULINETTE' })], {
        inclureMoulinette: true,
      }),
    ).toHaveLength(1);
  });

  it('prend le style de la tête quand la voie a d’abord été faite en moulinette', () => {
    const etages = pyramide([
      voie('a', '7a', '2026-11-01', { mode: 'MOULINETTE', style: 'FLASH' }),
      voie('a', '7a', '2026-11-08', { mode: 'TETE', style: 'APRES_TRAVAIL' }),
    ]);
    expect(etages[0]).toMatchObject({ flash: 0, apresTravail: 1 });
  });

  it('laisse de côté les lignes sans cotation', () => {
    expect(pyramide([voie('a', '6a', '2026-11-01', { cotation: null, rang: null })])).toEqual([]);
  });
});
