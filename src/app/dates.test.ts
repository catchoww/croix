import { describe, expect, it } from 'vitest';
import { ilYA } from './dates';

describe('ilYA', () => {
  it('parle en jours pendant une semaine', () => {
    expect(ilYA('2026-11-30', '2026-11-30')).toBe('aujourd’hui');
    expect(ilYA('2026-11-29', '2026-11-30')).toBe('hier');
    expect(ilYA('2026-11-24', '2026-11-30')).toBe('il y a 6 jours');
  });

  it('donne la date au-delà', () => {
    expect(ilYA('2026-11-23', '2026-11-30')).toMatch(/^le 23 nov/);
  });

  it('compte juste par-dessus le changement d’heure', () => {
    expect(ilYA('2026-10-24', '2026-10-26')).toBe('il y a 2 jours');
  });
});
