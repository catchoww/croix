import { describe, expect, it } from 'vitest';
import { ligneSchema, siteSchema, tentativeSchema } from './schemas';

const ids = {
  id: '0b9f6f2e-3c1d-4a5e-9f7b-2d8c6a4e1f30',
  secteurId: '5a7c2e91-8b3d-4f6a-a1c4-7e9d2b5f8a60',
  seanceId: '9c4e7a12-6d8f-4b3a-b5e1-3f7a9c2d6e80',
  ligneId: '2e8a5c74-1f9b-4d6e-8c3a-6b4f1e7d9a20',
};

describe('siteSchema', () => {
  const site = { id: ids.id, nom: 'Bas Cuvier', type: 'BLOC' };

  it('accepte un site sans adresse ni position', () => {
    expect(siteSchema.safeParse(site).success).toBe(true);
  });

  it('accepte une adresse et sa position', () => {
    const resultat = siteSchema.safeParse({
      ...site,
      adresse: '  Route du Bas Cuvier, Fontainebleau ',
      lat: 48.4466,
      lng: 2.6378,
    });
    expect(resultat.data?.adresse).toBe('Route du Bas Cuvier, Fontainebleau');
  });

  it('refuse une latitude sans longitude', () => {
    const resultat = siteSchema.safeParse({ ...site, lat: 48.4466 });
    expect(resultat.error?.issues[0].message).toBe('Position incomplète');
  });

  it('refuse une position hors de la Terre', () => {
    expect(siteSchema.safeParse({ ...site, lat: 91, lng: 2 }).success).toBe(false);
  });

  it('laisse l’étoile absente quand le téléphone ne l’envoie pas', () => {
    expect(siteSchema.parse(site)).not.toHaveProperty('favori');
    expect(siteSchema.parse({ ...site, favori: true }).favori).toBe(true);
    expect(siteSchema.safeParse({ ...site, favori: 'oui' }).success).toBe(false);
  });
});

describe('ligneSchema', () => {
  const bloc = { id: ids.id, secteurId: ids.secteurId, nom: 'La Marie-Rose', discipline: 'BLOC' };
  const voie = { id: ids.id, secteurId: ids.secteurId, nom: 'Le Pilier', discipline: 'VOIE' };

  it('accepte une cotation de l’échelle de la discipline', () => {
    expect(ligneSchema('BLOC').safeParse({ ...bloc, cotation: '6A+' }).success).toBe(true);
    expect(ligneSchema('FALAISE').safeParse({ ...voie, cotation: '6a+' }).success).toBe(true);
  });

  it('refuse une cotation de l’autre échelle', () => {
    expect(ligneSchema('BLOC').safeParse({ ...bloc, cotation: '6a+' }).success).toBe(false);
    expect(ligneSchema('FALAISE').safeParse({ ...voie, cotation: '6A+' }).success).toBe(false);
  });

  it('exige une cotation hors salle', () => {
    expect(ligneSchema('BLOC').safeParse({ ...bloc, cotation: null }).success).toBe(false);
  });

  it('accepte une ligne de salle sans cotation', () => {
    expect(ligneSchema('SALLE').safeParse({ ...bloc, cotation: null }).success).toBe(true);
  });

  it('ne note la couleur des prises qu’en salle', () => {
    const jaune = { ...bloc, cotation: '6A', couleurPrises: 'JAUNE' };
    expect(ligneSchema('SALLE').parse(jaune).couleurPrises).toBe('JAUNE');
    expect(ligneSchema('BLOC').safeParse(jaune).error?.issues[0].message).toBe(
      'La couleur des prises ne se note qu’en salle',
    );
    expect(ligneSchema('BLOC').safeParse({ ...jaune, couleurPrises: null }).success).toBe(true);
    expect(ligneSchema('SALLE').safeParse({ ...jaune, couleurPrises: 'KAKI' }).success).toBe(false);
  });

  it('laisse la couleur des prises absente quand le téléphone ne l’envoie pas', () => {
    expect(ligneSchema('SALLE').parse({ ...bloc, cotation: '6A' })).not.toHaveProperty(
      'couleurPrises',
    );
  });

  it('dit ce qui manque', () => {
    const resultat = ligneSchema('BLOC').safeParse({ ...bloc, nom: ' ', cotation: null });
    expect(resultat.error?.issues.map((issue) => issue.message)).toEqual([
      'Donne un nom à la ligne',
      'Choisis une cotation',
    ]);
  });

  describe('grande voie', () => {
    const grande = { ...voie, cotation: '6b', longueurs: ['6a', '6b', '5c'] };

    it('accepte des longueurs et la cotation de la plus dure', () => {
      expect(ligneSchema('FALAISE').parse(grande)).toMatchObject({ longueurs: ['6a', '6b', '5c'] });
    });

    it('refuse une cotation qui n’est pas celle de la longueur la plus dure', () => {
      const resultat = ligneSchema('FALAISE').safeParse({ ...grande, cotation: '6a' });
      expect(resultat.error?.issues.map((issue) => issue.message)).toEqual([
        'Une grande voie prend la cotation de sa longueur la plus dure',
      ]);
    });

    it('refuse une seule longueur', () => {
      const resultat = ligneSchema('FALAISE').safeParse({
        ...voie,
        cotation: '6a',
        longueurs: ['6a'],
      });
      expect(resultat.error?.issues.map((issue) => issue.message)).toEqual([
        'Une grande voie a au moins deux longueurs',
      ]);
    });

    it('refuse une longueur cotée en bloc', () => {
      expect(ligneSchema('FALAISE').safeParse({ ...grande, longueurs: ['6a', '6B'] }).success).toBe(
        false,
      );
    });

    it('laisse les longueurs absentes quand le téléphone ne les envoie pas', () => {
      expect(ligneSchema('FALAISE').parse({ ...voie, cotation: '6a' })).not.toHaveProperty(
        'longueurs',
      );
    });
  });

  it('place une ligne sur la carte, jamais à moitié', () => {
    const placee = { ...bloc, cotation: '6A', lat: 48.4467, lng: 2.6384 };
    expect(ligneSchema('BLOC').parse(placee)).toMatchObject({ lat: 48.4467, lng: 2.6384 });
    const resultat = ligneSchema('BLOC').safeParse({ ...placee, lng: null });
    expect(resultat.error?.issues.map((issue) => issue.message)).toEqual(['Position incomplète']);
  });

  it('refuse une position hors de la Terre', () => {
    expect(
      ligneSchema('FALAISE').safeParse({ ...voie, cotation: '6a', lat: 91, lng: 2 }).success,
    ).toBe(false);
  });

  it('place une ligne sur la photo du secteur, jamais à moitié', () => {
    const placee = { ...bloc, cotation: '6A', photoX: 0.42, photoY: 0.8 };
    expect(ligneSchema('BLOC').parse(placee)).toMatchObject({ photoX: 0.42, photoY: 0.8 });
    const resultat = ligneSchema('BLOC').safeParse({ ...placee, photoY: null });
    expect(resultat.error?.issues.map((issue) => issue.message)).toEqual([
      'Place sur la photo incomplète',
    ]);
  });

  it('accepte les bords de la photo, pas au-delà', () => {
    const coin = { ...voie, cotation: '6a', photoX: 0, photoY: 1 };
    expect(ligneSchema('FALAISE').safeParse(coin).success).toBe(true);
    expect(ligneSchema('FALAISE').safeParse({ ...coin, photoX: 1.2 }).success).toBe(false);
    expect(ligneSchema('FALAISE').safeParse({ ...coin, photoY: -0.1 }).success).toBe(false);
  });

  it('laisse la place sur la photo absente quand le téléphone ne l’envoie pas', () => {
    const ligne = ligneSchema('SALLE').parse({ ...bloc, cotation: null });
    expect(ligne).not.toHaveProperty('photoX');
    expect(ligne).not.toHaveProperty('photoY');
  });

  it('ignore les champs de bloc sur une voie', () => {
    const ligne = ligneSchema('FALAISE').parse({ ...voie, cotation: '7a', departAssis: true });
    expect(ligne).not.toHaveProperty('departAssis');
  });
});

describe('tentativeSchema', () => {
  const base = {
    id: ids.id,
    seanceId: ids.seanceId,
    ligneId: ids.ligneId,
    essais: 1,
    enchainee: true,
    style: 'FLASH',
    mode: null,
    ressenti: null,
  };

  const erreurs = (resultat: ReturnType<ReturnType<typeof tentativeSchema>['safeParse']>) =>
    resultat.success ? [] : resultat.error.issues.map((issue) => issue.message);

  it('accepte un flash en bloc', () => {
    expect(tentativeSchema('BLOC').safeParse(base).success).toBe(true);
  });

  it('refuse à vue en bloc', () => {
    expect(erreurs(tentativeSchema('BLOC').safeParse({ ...base, style: 'A_VUE' }))).toEqual([
      'À vue n’existe qu’en voie',
    ]);
  });

  it('accepte à vue en voie', () => {
    const tentative = { ...base, style: 'A_VUE', mode: 'TETE' };
    expect(tentativeSchema('VOIE').safeParse(tentative).success).toBe(true);
  });

  it('exige le mode en voie', () => {
    expect(erreurs(tentativeSchema('VOIE').safeParse(base))).toEqual([
      'Choisis tête ou moulinette',
    ]);
  });

  it('refuse un mode en bloc', () => {
    expect(erreurs(tentativeSchema('BLOC').safeParse({ ...base, mode: 'TETE' }))).toEqual([
      'Pas de mode en bloc',
    ]);
  });

  it('impose après travail quand il a fallu plusieurs essais', () => {
    expect(erreurs(tentativeSchema('BLOC').safeParse({ ...base, essais: 3 }))).toEqual([
      'Plusieurs essais pour réussir, c’est après travail',
    ]);
    expect(
      tentativeSchema('BLOC').safeParse({ ...base, essais: 3, style: 'APRES_TRAVAIL' }).success,
    ).toBe(true);
  });

  it('exige un style pour une croix', () => {
    expect(erreurs(tentativeSchema('BLOC').safeParse({ ...base, style: null }))).toEqual([
      'Choisis le style de la croix',
    ]);
  });

  it('refuse un style sans enchaînement', () => {
    expect(erreurs(tentativeSchema('BLOC').safeParse({ ...base, enchainee: false }))).toEqual([
      'Une ligne pas enchaînée n’a pas de style',
    ]);
    expect(
      tentativeSchema('BLOC').safeParse({ ...base, enchainee: false, essais: 4, style: null })
        .success,
    ).toBe(true);
  });

  it('refuse zéro essai', () => {
    expect(tentativeSchema('BLOC').safeParse({ ...base, essais: 0 }).success).toBe(false);
  });
});
