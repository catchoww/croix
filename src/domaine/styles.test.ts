import { describe, expect, it } from 'vitest';
import { stylesPossibles } from './styles';

describe('stylesPossibles', () => {
  it('propose flash au premier essai d’un bloc', () => {
    expect(stylesPossibles('BLOC', 1, false)).toEqual(['FLASH', 'APRES_TRAVAIL']);
  });

  it('propose à vue et flash au premier essai d’une voie', () => {
    expect(stylesPossibles('VOIE', 1, false)).toEqual(['A_VUE', 'FLASH', 'APRES_TRAVAIL']);
  });

  it('impose après travail après plusieurs essais', () => {
    expect(stylesPossibles('BLOC', 2, false)).toEqual(['APRES_TRAVAIL']);
    expect(stylesPossibles('VOIE', 5, false)).toEqual(['APRES_TRAVAIL']);
  });

  it('impose après travail sur une ligne déjà essayée', () => {
    expect(stylesPossibles('VOIE', 1, true)).toEqual(['APRES_TRAVAIL']);
  });
});
