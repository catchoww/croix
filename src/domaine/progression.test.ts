import { describe, expect, it } from 'vitest';
import { rang } from './cotations';
import {
  cotationMaxParMois,
  premieresCroix,
  pyramide,
  pyramideComplete,
  volumeParSeance,
  type TentativeCotee,
} from './progression';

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

describe('pyramideComplete', () => {
  it('garde à zéro les cotations sautées entre la plus facile et la plus dure', () => {
    const etages = pyramideComplete(
      pyramide([voie('a', '6b', '2026-11-01'), voie('b', '7a', '2026-11-01')]),
      'VOIE',
    );
    expect(etages.map((e) => [e.cotation, e.flash + e.apresTravail])).toEqual([
      ['7a', 1],
      ['6c+', 0],
      ['6c', 0],
      ['6b+', 0],
      ['6b', 1],
    ]);
  });

  it('reste vide sans croix', () => {
    expect(pyramideComplete([], 'BLOC')).toEqual([]);
  });
});

describe('cotationMaxParMois', () => {
  const maintenant = new Date('2026-11-29T12:00:00Z');
  const resume = (mois: ReturnType<typeof cotationMaxParMois>) =>
    mois.map((m) => [m.mois, m.cotation]);

  it('garde la croix la plus dure de chaque mois, depuis la première', () => {
    const mois = cotationMaxParMois(
      [voie('a', '6a', '2026-10-04'), voie('b', '6c', '2026-10-18'), voie('c', '7a', '2026-11-08')],
      maintenant,
    );
    expect(resume(mois)).toEqual([
      ['2026-10', '6c'],
      ['2026-11', '7a'],
    ]);
  });

  it('laisse vide un mois sans nouvelle croix, même avec des répétitions', () => {
    const mois = cotationMaxParMois(
      [voie('a', '7a', '2026-09-06'), voie('a', '7a', '2026-10-11')],
      maintenant,
    );
    expect(resume(mois)).toEqual([
      ['2026-09', '7a'],
      ['2026-10', null],
      ['2026-11', null],
    ]);
  });

  it('ne remonte pas au-delà du nombre de mois demandé', () => {
    const mois = cotationMaxParMois(
      [voie('a', '6a', '2025-01-12'), voie('b', '6b', '2026-11-08')],
      maintenant,
      { nombre: 12 },
    );
    expect(mois).toHaveLength(12);
    expect(mois[0].mois).toBe('2025-12');
    expect(mois.at(-1)).toMatchObject({ mois: '2026-11', cotation: '6b' });
  });

  it('compte une voie au mois de sa croix en tête plutôt qu’en moulinette', () => {
    const mois = cotationMaxParMois(
      [
        voie('a', '7a', '2026-10-04', { mode: 'MOULINETTE' }),
        voie('a', '7a', '2026-11-08', { mode: 'TETE' }),
      ],
      maintenant,
    );
    expect(resume(mois)).toEqual([['2026-11', '7a']]);
  });

  it('ignore les lignes sans cotation', () => {
    expect(
      cotationMaxParMois(
        [voie('a', '6a', '2026-11-01', { cotation: null, rang: null })],
        maintenant,
      ),
    ).toEqual([]);
  });
});

describe('volumeParSeance', () => {
  const dans = (seanceId: string, tentative: TentativeCotee) => ({ ...tentative, seanceId });

  it('compte les lignes enchaînées ou non de chaque séance, dans l’ordre', () => {
    const volumes = volumeParSeance([
      dans('dimanche', voie('c', '6c', '2026-11-08')),
      dans('samedi', voie('a', '6a', '2026-11-01')),
      dans('samedi', voie('b', '6b', '2026-11-01', { enchainee: false, style: null })),
    ]);
    expect(volumes.map((v) => [v.seanceId, v.enchainees, v.nonEnchainees])).toEqual([
      ['samedi', 1, 1],
      ['dimanche', 1, 0],
    ]);
  });

  it('écarte la moulinette par défaut et les lignes sans cotation', () => {
    const tentatives = [
      dans('samedi', voie('a', '6a', '2026-11-01', { mode: 'MOULINETTE' })),
      dans('samedi', voie('b', '6a', '2026-11-01', { cotation: null, rang: null })),
    ];
    expect(volumeParSeance(tentatives)).toEqual([]);
    expect(volumeParSeance(tentatives, { inclureMoulinette: true })).toMatchObject([
      { seanceId: 'samedi', enchainees: 1, nonEnchainees: 0 },
    ]);
  });
});
