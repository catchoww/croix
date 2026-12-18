import { describe, expect, it } from 'vitest';
import {
  bandeDe,
  cotationDuRang,
  cotationsBloc,
  cotationsVoie,
  laPlusDure,
  rang,
} from './cotations';

describe('rang', () => {
  it('suit l’ordre de l’échelle bloc', () => {
    const rangs = cotationsBloc.map((cotation) => rang('BLOC', cotation)!);
    expect(rangs).toEqual([...rangs].sort((a, b) => a - b));
    expect(rang('BLOC', '6A')!).toBeLessThan(rang('BLOC', '6A+')!);
    expect(rang('BLOC', '6C+')!).toBeLessThan(rang('BLOC', '7A')!);
  });

  it('suit l’ordre de l’échelle voie', () => {
    expect(rang('VOIE', '5c')!).toBeLessThan(rang('VOIE', '6a')!);
    expect(rang('VOIE', '6b+')!).toBeLessThan(rang('VOIE', '6c')!);
    expect(rang('VOIE', '9b+')!).toBeLessThan(rang('VOIE', '9c')!);
  });

  it('laisse de la place entre deux cotations', () => {
    expect(rang('VOIE', '6b+')! - rang('VOIE', '6b')!).toBe(10);
  });

  it('refuse une cotation de l’autre échelle', () => {
    expect(rang('BLOC', '6a')).toBeUndefined();
    expect(rang('VOIE', '6A')).toBeUndefined();
  });

  it('refuse une cotation inconnue', () => {
    expect(rang('BLOC', '6D')).toBeUndefined();
    expect(rang('VOIE', '')).toBeUndefined();
  });

  it('a une valeur différente pour chaque cotation', () => {
    expect(new Set(cotationsVoie.map((cotation) => rang('VOIE', cotation))).size).toBe(
      cotationsVoie.length,
    );
  });
});

describe('cotationDuRang', () => {
  it('retrouve la cotation d’un rang', () => {
    expect(cotationDuRang('BLOC', rang('BLOC', '7A')!)).toBe('7A');
    expect(cotationDuRang('VOIE', rang('VOIE', '6a+')!)).toBe('6a+');
  });

  it('ne trouve rien entre deux rangs', () => {
    expect(cotationDuRang('BLOC', rang('BLOC', '7A')! + 5)).toBeUndefined();
  });
});

describe('laPlusDure', () => {
  it('trouve la cotation la plus dure, où qu’elle soit', () => {
    expect(laPlusDure('VOIE', ['6a', '6b+', '5c', '6b'])).toBe('6b+');
    expect(laPlusDure('BLOC', ['7A', '6C+'])).toBe('7A');
  });

  it('ne trouve rien dans une liste vide', () => {
    expect(laPlusDure('VOIE', [])).toBeUndefined();
  });
});

describe('bandeDe', () => {
  it('range le bloc et la voie dans les mêmes tranches', () => {
    expect(['4+', '5', '5+', '5c'].map(bandeDe)).toEqual(['jaune', 'jaune', 'jaune', 'jaune']);
    expect(['6A', '6a+'].map(bandeDe)).toEqual(['orange', 'orange']);
    expect(['6B', '6b+'].map(bandeDe)).toEqual(['bleu', 'bleu']);
    expect(['6C+', '6c'].map(bandeDe)).toEqual(['rouge', 'rouge']);
    expect(['7A', '8b+', '9c'].map(bandeDe)).toEqual(['noir', 'noir', 'noir']);
  });

  it('couvre toute l’échelle, sans trou', () => {
    for (const cotation of [...cotationsBloc, ...cotationsVoie]) {
      expect(bandeDe(cotation)).toBeDefined();
    }
  });

  it('laisse sans tranche une cotation de salle hors de l’échelle', () => {
    expect(bandeDe('vert')).toBeUndefined();
    expect(bandeDe('V4')).toBeUndefined();
    expect(bandeDe('')).toBeUndefined();
  });
});
