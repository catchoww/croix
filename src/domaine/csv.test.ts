import { describe, expect, it } from 'vitest';
import { ecrireCsv, lireCsv } from './csv';

describe('ecrireCsv', () => {
  it('sépare les cellules par des points-virgules, avec le BOM pour Excel', () => {
    expect(
      ecrireCsv([
        ['date', 'site'],
        ['2026-11-29', 'Cuvier'],
      ]),
    ).toBe('\uFEFFdate;site\r\n2026-11-29;Cuvier\r\n');
  });

  it('entoure de guillemets une cellule qui contient un séparateur ou un guillemet', () => {
    expect(ecrireCsv([['Le « Toit »; droite', 'Dit "la Bête"']])).toBe(
      '\uFEFF"Le « Toit »; droite";"Dit ""la Bête"""\r\n',
    );
  });

  it('laisse vide une valeur absente', () => {
    expect(ecrireCsv([['6A', null, 2]])).toBe('\uFEFF6A;;2\r\n');
  });

  it('désamorce une cellule qu’un tableur prendrait pour une formule', () => {
    expect(ecrireCsv([['=HYPERLINK("x")', '@somme', '+33', '-1']])).toBe(
      '\uFEFF"\'=HYPERLINK(""x"")";\'@somme;\'+33;\'-1\r\n',
    );
  });
});

describe('lireCsv', () => {
  it('relit exactement ce qu’écrit ecrireCsv', () => {
    const lignes = [
      ['date', 'ligne', 'notes'],
      ['2026-11-29', '=Le Toit', 'deux lignes\net des "guillemets"; voilà'],
    ];
    expect(lireCsv(ecrireCsv(lignes))).toEqual(lignes);
  });

  it('reconnaît un fichier à virgules', () => {
    expect(lireCsv('date,site\n2026-11-29,"Cuvier, rempart"\n')).toEqual([
      ['date', 'site'],
      ['2026-11-29', 'Cuvier, rempart'],
    ]);
  });

  it('reconnaît un fichier à tabulations', () => {
    expect(lireCsv('date\tsite\n2026-11-29\tCuvier')).toEqual([
      ['date', 'site'],
      ['2026-11-29', 'Cuvier'],
    ]);
  });

  it('garde les lignes vides à leur place', () => {
    expect(lireCsv('a;b\r\n\r\n1;2\r\n')).toEqual([['a', 'b'], [''], ['1', '2']]);
  });

  it('lit une dernière ligne sans retour à la ligne', () => {
    expect(lireCsv('a;b\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });
});
