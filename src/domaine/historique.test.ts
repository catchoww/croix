import { describe, expect, it } from 'vitest';
import { aRequalifier, tentativesAvant, type TentativeDatee } from './historique';

const tentative = (
  id: string,
  date: string,
  style: TentativeDatee['style'],
  seanceCreeeLe = `${date}T18:00:00Z`,
): TentativeDatee => ({
  id,
  style,
  date: new Date(date),
  seanceCreeeLe: new Date(seanceCreeeLe),
});

describe('aRequalifier', () => {
  it('garde un flash sans tentative avant lui', () => {
    expect(aRequalifier([tentative('a', '2026-11-01', 'FLASH')])).toEqual([]);
  });

  it('garde un flash suivi de répétitions', () => {
    const tentatives = [
      tentative('a', '2026-11-01', 'FLASH'),
      tentative('b', '2026-11-08', 'APRES_TRAVAIL'),
    ];
    expect(aRequalifier(tentatives)).toEqual([]);
  });

  it('requalifie un flash après un essai raté', () => {
    const tentatives = [tentative('a', '2026-11-01', null), tentative('b', '2026-11-08', 'FLASH')];
    expect(aRequalifier(tentatives)).toEqual(['b']);
  });

  it('requalifie une à vue après un essai raté', () => {
    const tentatives = [tentative('a', '2026-11-01', null), tentative('b', '2026-11-08', 'A_VUE')];
    expect(aRequalifier(tentatives)).toEqual(['b']);
  });

  it('requalifie le flash quand une séance plus ancienne est saisie après coup', () => {
    const flash = tentative('flash', '2026-11-08', 'FLASH', '2026-11-08T18:00:00Z');
    const saisieApresCoup = tentative('rate', '2026-11-01', null, '2026-11-20T18:00:00Z');
    expect(aRequalifier([flash, saisieApresCoup])).toEqual(['flash']);
  });

  it('départage deux séances du même jour par leur création', () => {
    const matin = tentative('matin', '2026-11-08', null, '2026-11-08T09:00:00Z');
    const soir = tentative('soir', '2026-11-08', 'FLASH', '2026-11-08T17:00:00Z');
    expect(aRequalifier([soir, matin])).toEqual(['soir']);
  });

  it('ne touche pas aux tentatives après travail', () => {
    const tentatives = [
      tentative('a', '2026-11-01', null),
      tentative('b', '2026-11-08', 'APRES_TRAVAIL'),
    ];
    expect(aRequalifier(tentatives)).toEqual([]);
  });
});

describe('tentativesAvant', () => {
  const seance = { date: new Date('2026-11-08'), seanceCreeeLe: new Date('2026-11-08T14:00:00Z') };

  it('garde les séances plus anciennes, de la plus ancienne à la plus récente', () => {
    const tentatives = [
      tentative('b', '2026-11-05', null),
      tentative('a', '2026-11-01', null),
      tentative('apres', '2026-11-12', 'FLASH'),
    ];
    expect(tentativesAvant(tentatives, seance).map((t) => t.id)).toEqual(['a', 'b']);
  });

  it('départage le même jour par la création de la séance', () => {
    const matin = tentative('matin', '2026-11-08', null, '2026-11-08T09:00:00Z');
    const soir = tentative('soir', '2026-11-08', null, '2026-11-08T19:00:00Z');
    expect(tentativesAvant([matin, soir], seance).map((t) => t.id)).toEqual(['matin']);
  });

  it('ne compte pas la tentative de la séance elle-même', () => {
    const memeSeance = tentative('ici', '2026-11-08', null, '2026-11-08T14:00:00Z');
    expect(tentativesAvant([memeSeance], seance)).toEqual([]);
  });
});
