import { describe, expect, it } from 'vitest';
import { distance } from './distance';
import { arrondir, RAYON, reponseOverpass, spotsDe, spotsProches, zoneAutour } from './spots';

const lire = (...elements: object[]) => spotsDe(reponseOverpass.parse({ elements }));
const point = (tags: Record<string, string>, id = 1) => ({
  type: 'node',
  id,
  lat: 48.44,
  lon: 2.63,
  tags: { sport: 'climbing', ...tags },
});

describe('zoneAutour', () => {
  it('ne laisse sortir qu’une position au dixième de degré', () => {
    expect(arrondir({ lat: 48.44663, lng: 2.63782 })).toEqual({ lat: 48.4, lng: 2.6 });
  });

  it('couvre tout le rayon, où que l’on soit dans la case arrondie', () => {
    for (const lat of [42.35, 48.45, 51.049]) {
      for (const lng of [-4.449, 2.55, 7.649]) {
        const [sud, ouest, nord, est] = zoneAutour(arrondir({ lat, lng })).split(',').map(Number);
        const ici = { lat, lng };
        expect(distance(ici, { lat: sud, lng })).toBeGreaterThan(RAYON);
        expect(distance(ici, { lat: nord, lng })).toBeGreaterThan(RAYON);
        expect(distance(ici, { lat, lng: ouest })).toBeGreaterThan(RAYON);
        expect(distance(ici, { lat, lng: est })).toBeGreaterThan(RAYON);
      }
    }
  });
});

describe('spotsDe', () => {
  it('devine le type du site', () => {
    const types = (tags: Record<string, string>) => lire(point({ name: 'X', ...tags }))[0].type;
    expect(types({ leisure: 'sports_centre' })).toBe('SALLE');
    expect(types({ building: 'yes' })).toBe('SALLE');
    expect(types({ club: 'sport', 'addr:street': 'Rue du Mur' })).toBe('SALLE');
    expect(types({ climbing: 'boulder' })).toBe('BLOC');
    expect(types({ climbing: 'area', 'climbing:boulder': 'yes' })).toBe('BLOC');
    expect(types({ climbing: 'crag', 'climbing:boulder': 'yes', 'climbing:sport': 'yes' })).toBe(
      'FALAISE',
    );
    expect(types({ natural: 'cliff' })).toBe('FALAISE');
  });

  it('laisse de côté les voies, et ce qui n’a pas de nom', () => {
    expect(
      lire(point({ name: 'La Directe', climbing: 'route_bottom' }), point({ climbing: 'crag' }, 2)),
    ).toEqual([]);
  });

  it('laisse de côté les blocs d’un circuit, mais pas un rocher connu', () => {
    const spots = lire(
      point({ name: 'La Croisée', climbing: 'boulder', 'climbing:grade:french': '3c' }),
      point({ name: '39', climbing: 'crag', 'climbing:boulder': 'yes' }, 2),
      point({ name: '12 bis', climbing: 'crag' }, 3),
      point({ name: 'Rocher de l’Éléphant', climbing: 'boulder' }, 4),
      point({ name: '95.2 Ouest', climbing: 'crag', 'climbing:boulder': 'yes' }, 5),
    );
    expect(spots.map(({ nom }) => nom)).toEqual(['Rocher de l’Éléphant', '95.2 Ouest']);
  });

  it('prend le milieu d’une zone, et ne garde qu’un site dessiné deux fois', () => {
    const zone = {
      type: 'way',
      id: 9,
      center: { lat: 48.441, lon: 2.631 },
      tags: { sport: 'climbing', name: 'bas cuvier' },
    };
    expect(lire(zone)[0]).toMatchObject({ id: 'way/9', lat: 48.441, lng: 2.631 });
    expect(lire(point({ name: 'Bas Cuvier' }), zone)).toHaveLength(1);
  });
});

describe('spotsProches', () => {
  const spot = (nom: string, lat: number) => ({
    id: nom,
    nom,
    type: 'BLOC' as const,
    lat,
    lng: 2.6,
  });

  it('va du plus proche au plus loin, sans les sites déjà notés ni les trop lointains', () => {
    const spots = [
      spot('Loin', 48.9),
      spot('Apremont', 48.5),
      spot('Cuvier', 48.45),
      spot('Déjà là', 48.41),
    ];
    const proches = spotsProches(spots, { lat: 48.4, lng: 2.6 }, ['déjà là ']);
    expect(proches.map(({ nom }) => nom)).toEqual(['Cuvier', 'Apremont']);
    expect(Math.round(proches[0].distance / 100)).toBe(56);
  });
});
