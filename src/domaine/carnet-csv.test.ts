import { describe, expect, it } from 'vitest';
import { analyserImport, exporterCarnet, LIGNES_MAX_IMPORT, type Passage } from './carnet-csv';

const limite = '2026-11-30';
const entete =
  'date;site;type de site;secteur;ligne;discipline;cotation;essais;enchaînée;style;mode;ressenti';

function importer(...lignes: string[]) {
  const analyse = analyserImport([entete, ...lignes].join('\n'), limite);
  if ('erreur' in analyse) throw new Error(analyse.erreur);
  return analyse;
}

const passage: Passage = {
  date: '2026-11-22',
  site: 'Rochers des Granges',
  typeSite: 'BLOC',
  secteur: 'Le Cirque',
  ligne: 'La Baleine',
  discipline: 'BLOC',
  cotation: '5+',
  essais: 1,
  enchainee: true,
  style: 'FLASH',
  mode: null,
  ressenti: 'JUSTE',
};

describe('exporterCarnet', () => {
  it('écrit une ligne par passage, avec des mots lisibles dans un tableur', () => {
    const csv = exporterCarnet([passage]);
    expect(csv.split('\r\n')[1]).toBe(
      '2026-11-22;Rochers des Granges;bloc;Le Cirque;La Baleine;bloc;5+;1;oui;flash;;juste',
    );
  });

  it('se réimporte à l’identique', () => {
    const voie: Passage = {
      ...passage,
      typeSite: 'FALAISE',
      ligne: 'Dièdre "Jaune"; sortie',
      discipline: 'VOIE',
      cotation: '6b+',
      essais: 3,
      style: 'APRES_TRAVAIL',
      mode: 'MOULINETTE',
      ressenti: null,
    };
    const analyse = analyserImport(exporterCarnet([passage, voie]), limite);
    expect(analyse).toEqual({
      passages: [
        { ...passage, numero: 2 },
        { ...voie, numero: 3 },
      ],
      erreurs: [],
    });
  });
});

describe('analyserImport', () => {
  it('accepte un fichier réduit aux colonnes obligatoires', () => {
    const analyse = analyserImport(
      'date;site;ligne;discipline\n2026-11-22;Cuvier;Marie-Rose;bloc',
      limite,
    );
    expect(analyse).toEqual({
      passages: [
        {
          numero: 2,
          date: '2026-11-22',
          site: 'Cuvier',
          typeSite: null,
          secteur: 'Général',
          ligne: 'Marie-Rose',
          discipline: 'BLOC',
          cotation: null,
          essais: 1,
          enchainee: true,
          style: 'APRES_TRAVAIL',
          mode: null,
          ressenti: null,
        },
      ],
      erreurs: [],
    });
  });

  it('refuse un fichier sans les colonnes obligatoires', () => {
    expect(analyserImport('date;nom\n2026-11-22;Marie-Rose', limite)).toEqual({
      erreur: 'Colonnes manquantes : site, ligne, discipline',
    });
  });

  it('refuse un fichier vide', () => {
    expect(analyserImport('\n\n', limite)).toEqual({ erreur: 'Le fichier est vide' });
  });

  it('refuse un fichier trop long', () => {
    const lignes = Array.from({ length: LIGNES_MAX_IMPORT + 1 }, () => '2026-11-22;A;B;bloc');
    expect(analyserImport(['date;site;ligne;discipline', ...lignes].join('\n'), limite)).toEqual({
      erreur: `Trop de lignes : ${LIGNES_MAX_IMPORT} au plus par fichier`,
    });
  });

  it('lit les mots sans accents, en majuscules ou avec des tirets', () => {
    const [lu] = importer(
      '22/11/2026;Ceüse;FALAISE;;Berlin;Voie;7A;4;OUI;Apres_Travail;en tête;PLUS-DUR',
    ).passages;
    expect(lu).toMatchObject({
      date: '2026-11-22',
      typeSite: 'FALAISE',
      discipline: 'VOIE',
      cotation: '7a',
      style: 'APRES_TRAVAIL',
      mode: 'TETE',
      ressenti: 'PLUS_DUR',
    });
  });

  it('remet la cotation à la casse de son échelle', () => {
    const [bloc, voie] = importer(
      '2026-11-22;Cuvier;;;Marie-Rose;bloc;6a;;;;;',
      '2026-11-22;Ceüse;;;Berlin;voie;7A;;;;;',
    ).passages;
    expect([bloc.cotation, voie.cotation]).toEqual(['6A', '7a']);
  });

  it('met en tête une voie sans mode', () => {
    expect(importer('2026-11-22;Ceüse;;;Berlin;voie;7a;;;;;').passages[0].mode).toBe('TETE');
  });

  it('n’a pas de style pour une ligne pas enchaînée', () => {
    expect(
      importer('2026-11-22;Cuvier;;;Marie-Rose;bloc;6A;5;non;flash;;').passages[0],
    ).toMatchObject({
      enchainee: false,
      style: null,
    });
  });

  it('garde les lignes valides et dit ce qui ne va pas dans les autres, avec leur numéro', () => {
    const analyse = importer(
      '2026-11-22;Cuvier;;;Marie-Rose;bloc;6A;;;;;',
      '',
      '2026-13-01;Cuvier;;;Marie-Rose;bloc;6A;;;;;',
      '2026-11-22;Cuvier;;;Marie-Rose;bloc;9Z;;;;;',
      '2026-11-22;Cuvier;;;Marie-Rose;bloc;6A;3;oui;flash;;',
      '2026-11-22;Cuvier;;;Marie-Rose;bloc;6A;;;à vue;;',
      '2026-12-02;Cuvier;;;Marie-Rose;bloc;6A;;;;;',
      '2026-11-22;;;;Marie-Rose;bloc;6A;;;;;',
      '2026-11-22;Cuvier;;;Marie-Rose;trad;;;;;;',
    );
    expect(analyse.passages.map((lu) => lu.numero)).toEqual([2]);
    expect(analyse.erreurs).toEqual([
      { ligne: 4, message: 'date illisible « 2026-13-01 »' },
      { ligne: 5, message: 'cotation inconnue en bloc « 9Z »' },
      { ligne: 6, message: 'plusieurs essais pour réussir, c’est après travail' },
      { ligne: 7, message: 'à vue n’existe qu’en voie' },
      { ligne: 8, message: 'date dans le futur (2026-12-02)' },
      { ligne: 9, message: 'nom du site manquant' },
      { ligne: 10, message: 'discipline inconnue « trad », bloc ou voie' },
    ]);
  });

  it('refuse le 31 février', () => {
    expect(importer('31/02/2026;Cuvier;;;Marie-Rose;bloc;;;;;;').erreurs).toEqual([
      { ligne: 2, message: 'date illisible « 31/02/2026 »' },
    ]);
  });
});
