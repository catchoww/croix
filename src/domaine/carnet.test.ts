import { describe, expect, it } from 'vitest';
import { filtrerCarnet, filtresSchema, type EntreeCarnet } from './carnet';
import { rang } from './cotations';

const cuvier = '3d6b9e21-7a4c-4f8e-b2d5-1c9a6e3f7b40';
const buoux = '8f2a5d13-4b7e-4c9a-a6f1-2e8d5b9c3a70';
const maintenant = new Date('2026-11-29T12:00:00Z');

const bloc = (cotation: string | null, date = '2026-11-20', siteId = cuvier): EntreeCarnet => ({
  discipline: 'BLOC',
  siteId,
  rang: cotation ? (rang('BLOC', cotation) ?? null) : null,
  style: 'FLASH',
  date: new Date(date),
});

const voie = (cotation: string): EntreeCarnet => ({
  discipline: 'VOIE',
  siteId: buoux,
  rang: rang('VOIE', cotation) ?? null,
  style: 'A_VUE',
  date: new Date('2026-11-20'),
});

describe('filtrerCarnet', () => {
  it('garde tout sans filtre', () => {
    const entrees = [bloc('6A'), voie('6a')];
    expect(filtrerCarnet(entrees, {}, maintenant)).toEqual(entrees);
  });

  it('filtre par discipline, site et style', () => {
    const entrees = [bloc('6A'), voie('6a'), { ...bloc('6B'), style: 'APRES_TRAVAIL' as const }];
    expect(filtrerCarnet(entrees, { discipline: 'VOIE' }, maintenant)).toEqual([entrees[1]]);
    expect(filtrerCarnet(entrees, { site: cuvier }, maintenant)).toEqual([entrees[0], entrees[2]]);
    expect(filtrerCarnet(entrees, { style: 'APRES_TRAVAIL' }, maintenant)).toEqual([entrees[2]]);
  });

  it('garde la plage de cotations, bornes comprises, sans les lignes non cotées', () => {
    const entrees = [bloc('5+'), bloc('6A'), bloc('6C'), bloc('7A'), bloc('7A+'), bloc(null)];
    const filtres = { discipline: 'BLOC' as const, min: '6A', max: '7A' };
    expect(filtrerCarnet(entrees, filtres, maintenant)).toEqual([
      entrees[1],
      entrees[2],
      entrees[3],
    ]);
  });

  it('ignore la plage de cotations sans discipline', () => {
    const entrees = [bloc('5+'), voie('7a')];
    expect(filtrerCarnet(entrees, { min: '6A' }, maintenant)).toEqual(entrees);
  });

  it('garde les 30 derniers jours', () => {
    const entrees = [bloc('6A', '2026-11-20'), bloc('6A', '2026-10-15')];
    expect(filtrerCarnet(entrees, { periode: '30j' }, maintenant)).toEqual([entrees[0]]);
  });
});

describe('filtresSchema', () => {
  it('ignore les valeurs inconnues de l’URL', () => {
    const lus = filtresSchema.parse({ discipline: 'ESCALADE', site: 'cuvier', periode: '30j' });
    expect(lus).toEqual({ periode: '30j' });
  });

  it('ignore un paramètre répété', () => {
    expect(filtresSchema.parse({ style: ['FLASH', 'A_VUE'] })).toEqual({});
  });
});
