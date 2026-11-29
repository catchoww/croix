import { describe, expect, it } from 'vitest';
import { pluieRecente } from './pluie';

const maintenant = new Date('2026-11-29T21:20:00Z');
const heure = (decalage: number) => Date.UTC(2026, 10, 29, 21 - decalage) / 1000;
// de 49 heures avant à l'heure en cours, comme le renvoie Open-Meteo
const heures = Array.from({ length: 50 }, (_, index) => heure(49 - index));

function releve(pluie: Record<number, number | null>) {
  return { heures, mm: heures.map((_, index) => pluie[49 - index] ?? 0) };
}

describe('pluieRecente', () => {
  it('additionne la pluie des 48 dernières heures', () => {
    expect(pluieRecente(releve({ 3: 0.4, 4: 1.7, 30: 0.25 }), maintenant).total).toBe(2.4);
  });

  it('ignore ce qui est tombé avant', () => {
    expect(pluieRecente(releve({ 48: 5, 49: 3 }), maintenant).total).toBe(0);
  });

  it('dit depuis quand il ne pleut plus', () => {
    expect(pluieRecente(releve({ 6: 0.2, 20: 1 }), maintenant).derniere).toBe(6);
  });

  it('n’a pas de dernière pluie par temps sec', () => {
    expect(pluieRecente(releve({}), maintenant)).toMatchObject({ total: 0, derniere: null });
  });

  it('compte une heure sans mesure comme sèche', () => {
    expect(pluieRecente(releve({ 2: null, 5: 0.3 }), maintenant).total).toBe(0.3);
  });

  it('rend une valeur par heure suivie', () => {
    expect(pluieRecente(releve({}), maintenant).parHeure).toHaveLength(48);
  });
});
