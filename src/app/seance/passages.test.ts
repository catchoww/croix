import { describe, expect, it } from 'vitest';
import type { SeanceLocale, TentativeLocale } from '@/hors-ligne/base';
import { compterParSeance } from './passages';

const seance = (id: string, date: string): SeanceLocale => ({
  id,
  siteId: 'site',
  date,
  creeLe: `${date}T18:00:00.000Z`,
});

const tentative = (seanceId: string, ligneId: string, enchainee: boolean): TentativeLocale => ({
  id: `${seanceId}-${ligneId}`,
  seanceId,
  ligneId,
  essais: 1,
  enchainee,
  style: enchainee ? 'APRES_TRAVAIL' : null,
  mode: null,
  ressenti: null,
  creeLe: '2026-12-01T18:00:00.000Z',
});

describe('compterParSeance', () => {
  const samedi = seance('samedi', '2026-12-05');
  const dimanche = seance('dimanche', '2026-12-06');

  it('compte une croix au premier enchaînement seulement', () => {
    const comptes = compterParSeance(
      [dimanche, samedi],
      [
        tentative('dimanche', 'fissure', true),
        tentative('dimanche', 'toit', true),
        tentative('samedi', 'fissure', true),
        tentative('samedi', 'toit', false),
      ],
    );
    expect(comptes.get('samedi')).toEqual({ lignes: 2, croix: 1 });
    expect(comptes.get('dimanche')).toEqual({ lignes: 2, croix: 1 });
  });

  it('laisse de côté une tentative dont la séance n’est pas sur l’appareil', () => {
    expect(compterParSeance([samedi], [tentative('ailleurs', 'fissure', true)]).size).toBe(0);
  });
});
