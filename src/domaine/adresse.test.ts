import { describe, expect, it } from 'vitest';
import { adresseCourte, lieuDe, type ResultatNominatim } from './adresse';

const cuvier: ResultatNominatim = {
  name: 'Bas Cuvier',
  display_name:
    'Bas Cuvier, Route de Milly, Fontainebleau, Seine-et-Marne, Île-de-France, France métropolitaine, 77300, France',
  lat: '48.4466',
  lon: '2.6378',
  address: { road: 'Route de Milly', town: 'Fontainebleau' },
};

describe('adresseCourte', () => {
  it('garde le nom, la rue et la commune', () => {
    expect(adresseCourte(cuvier)).toBe('Bas Cuvier, Route de Milly, Fontainebleau');
  });

  it('met le numéro devant la rue', () => {
    const salle = {
      ...cuvier,
      name: '',
      address: { house_number: '12', road: 'Quai de la Loire', city: 'Paris' },
    };
    expect(adresseCourte(salle)).toBe('12 Quai de la Loire, Paris');
  });

  it('ne répète pas une rue qui porte le nom cherché', () => {
    const rue = { ...cuvier, name: 'Route de Milly' };
    expect(adresseCourte(rue)).toBe('Route de Milly, Fontainebleau');
  });

  it('se rabat sur le libellé complet sans détail', () => {
    expect(adresseCourte({ ...cuvier, address: undefined })).toBe(cuvier.display_name);
  });
});

describe('lieuDe', () => {
  it('convertit les coordonnées en nombres', () => {
    expect(lieuDe(cuvier)).toEqual({
      adresse: 'Bas Cuvier, Route de Milly, Fontainebleau',
      lat: 48.4466,
      lng: 2.6378,
    });
  });
});
