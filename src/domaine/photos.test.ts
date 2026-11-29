import { describe, expect, it } from 'vitest';
import { dimensionsReduites, pointDans, simplifierTrace, traceSchema } from './photos';

describe('traceSchema', () => {
  it('accepte des points dans la photo', () => {
    expect(
      traceSchema.safeParse([
        [0.2, 0.9],
        [0.4, 0.1],
      ]).success,
    ).toBe(true);
  });

  it('refuse un point hors de la photo', () => {
    expect(
      traceSchema.safeParse([
        [0.2, 0.9],
        [1.2, 0.1],
      ]).success,
    ).toBe(false);
  });

  it('refuse un simple toucher', () => {
    expect(traceSchema.safeParse([[0.2, 0.9]]).error?.issues[0].message).toBe(
      'Le tracé doit avoir au moins deux points',
    );
  });
});

describe('simplifierTrace', () => {
  it('réduit une ligne droite à ses deux bouts', () => {
    const droite = Array.from({ length: 50 }, (_, i): [number, number] => [0.5, 1 - i / 49]);
    expect(simplifierTrace(droite)).toEqual([
      [0.5, 1],
      [0.5, 0],
    ]);
  });

  it('garde les virages', () => {
    const coude: [number, number][] = [
      [0.1, 0.9],
      [0.2, 0.7],
      [0.3, 0.5],
      [0.5, 0.45],
      [0.7, 0.4],
    ];
    expect(simplifierTrace(coude)).toEqual([
      [0.1, 0.9],
      [0.3, 0.5],
      [0.7, 0.4],
    ]);
  });

  it('laisse un trait de deux points tel quel', () => {
    expect(
      simplifierTrace([
        [0, 0],
        [1, 1],
      ]),
    ).toEqual([
      [0, 0],
      [1, 1],
    ]);
  });
});

describe('pointDans', () => {
  const cadre = { left: 20, top: 100, width: 400, height: 300 };

  it('ramène la position du doigt entre 0 et 1', () => {
    expect(pointDans(120, 250, cadre)).toEqual([0.25, 0.5]);
  });

  it('borne un doigt qui sort de la photo', () => {
    expect(pointDans(0, 500, cadre)).toEqual([0, 1]);
  });
});

describe('dimensionsReduites', () => {
  it('réduit le plus grand côté en gardant les proportions', () => {
    expect(dimensionsReduites(4032, 3024, 2048)).toEqual({ largeur: 2048, hauteur: 1536 });
  });

  it('n’agrandit jamais une petite photo', () => {
    expect(dimensionsReduites(800, 600, 2048)).toEqual({ largeur: 800, hauteur: 600 });
  });
});
