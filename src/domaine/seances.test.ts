import { describe, expect, it } from 'vitest';
import { derniereSeance, seanceEnCours } from './seances';

const seance = (siteId: string, date: string, heure = '10:00') => ({
  siteId,
  date,
  creeLe: `${date}T${heure}:00.000Z`,
});

describe('seanceEnCours', () => {
  const matin = seance('salle', '2026-12-21', '09:00');
  const soir = seance('bloc', '2026-12-21', '18:00');
  const hier = seance('salle', '2026-12-20');

  it('reprend la dernière commencée du jour', () => {
    expect(seanceEnCours([matin, soir, hier], '2026-12-21')).toBe(soir);
    expect(seanceEnCours([soir, matin, hier], '2026-12-21')).toBe(soir);
  });

  it('se limite au site demandé', () => {
    expect(seanceEnCours([matin, soir, hier], '2026-12-21', 'salle')).toBe(matin);
    expect(seanceEnCours([matin, soir, hier], '2026-12-21', 'falaise')).toBeUndefined();
  });

  it('ne reprend pas la séance de la veille', () => {
    expect(seanceEnCours([hier], '2026-12-21')).toBeUndefined();
  });
});

describe('derniereSeance', () => {
  it('suit la date de la séance, pas celle de la saisie', () => {
    const recopiee = { siteId: 'falaise', date: '2026-05-02', creeLe: '2026-12-21T20:00:00.000Z' };
    const hier = seance('salle', '2026-12-20');
    expect(derniereSeance([recopiee, hier])).toBe(hier);
  });

  it('ne trouve rien dans un carnet vide', () => {
    expect(derniereSeance([])).toBeUndefined();
  });
});
