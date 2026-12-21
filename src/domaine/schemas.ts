import { z } from 'zod';
import { cotationsBloc, cotationsVoie, laPlusDure, type Discipline } from './cotations';

export const typesSite = ['FALAISE', 'BLOC', 'SALLE'] as const;
export const styles = ['A_VUE', 'FLASH', 'APRES_TRAVAIL'] as const;
export const modes = ['TETE', 'MOULINETTE'] as const;
export const ressentis = ['PLUS_FACILE', 'JUSTE', 'PLUS_DUR'] as const;
// En salle, une ligne se suit à la couleur de ses prises
export const couleursPrises = [
  'JAUNE',
  'ORANGE',
  'ROUGE',
  'ROSE',
  'VIOLET',
  'BLEU',
  'VERT',
  'MARRON',
  'GRIS',
  'NOIR',
  'BLANC',
] as const;

export const nomSecteurGeneral = 'Général';

export type TypeSite = (typeof typesSite)[number];
export type Style = (typeof styles)[number];
export type Mode = (typeof modes)[number];
export type Ressenti = (typeof ressentis)[number];
export type CouleurPrises = (typeof couleursPrises)[number];

export const siteSchema = z
  .object({
    id: z.uuid(),
    nom: z.string().trim().min(1, 'Donne un nom au site').max(100),
    type: z.enum(typesSite),
    adresse: z.string().trim().max(300, 'Adresse trop longue').nullish(),
    lat: z.number().min(-90).max(90).nullish(),
    lng: z.number().min(-180).max(180).nullish(),
    // absent : le site garde son étoile, comme pour un renommage
    favori: z.boolean().optional(),
  })
  // un point sur la carte, ou rien : jamais une latitude seule
  .refine((site) => (site.lat == null) === (site.lng == null), 'Position incomplète');

export const secteurSchema = z.object({
  id: z.uuid(),
  siteId: z.uuid(),
  nom: z.string().trim().min(1, 'Donne un nom au secteur').max(100),
});

const champsLigne = {
  id: z.uuid(),
  secteurId: z.uuid(),
  nom: z.string().trim().min(1, 'Donne un nom à la ligne').max(100),
  hauteur: z.int().positive().max(1000).nullish(),
  // absente : la ligne garde sa place sur la carte, que la saisie de séance ignore
  lat: z.number().min(-90).max(90).nullish(),
  lng: z.number().min(-180).max(180).nullish(),
  // absente aussi : sa place sur la photo du secteur, de 0 à 1 depuis le coin en haut à gauche
  photoX: z.number().min(0).max(1).nullish(),
  photoY: z.number().min(0).max(1).nullish(),
};

const positionComplete = (ligne: { lat?: number | null; lng?: number | null }) =>
  (ligne.lat == null) === (ligne.lng == null);

const placeComplete = (ligne: { photoX?: number | null; photoY?: number | null }) =>
  (ligne.photoX == null) === (ligne.photoY == null);
const placeIncomplete = { path: ['photoX'], message: 'Place sur la photo incomplète' };

// En salle, certaines lignes ne sont cotées que par une couleur
export function ligneSchema(typeSite: TypeSite) {
  const cotation = <T extends readonly [string, ...string[]]>(valeurs: T) =>
    typeSite === 'SALLE'
      ? z.enum(valeurs, 'Choisis une cotation').nullable()
      : z.enum(valeurs, 'Choisis une cotation');
  // absente : la ligne garde la sienne
  const couleurPrises =
    typeSite === 'SALLE'
      ? z.enum(couleursPrises, 'Couleur de prises inconnue').nullish()
      : z.null('La couleur des prises ne se note qu’en salle').optional();

  return z.discriminatedUnion('discipline', [
    z
      .object({
        ...champsLigne,
        couleurPrises,
        discipline: z.literal('BLOC'),
        cotation: cotation(cotationsBloc),
        departAssis: z.boolean().default(false),
        circuitCouleur: z.string().trim().max(30).nullish(),
        circuitNumero: z.string().trim().max(10).nullish(),
      })
      .refine(positionComplete, { path: ['lat'], message: 'Position incomplète' })
      .refine(placeComplete, placeIncomplete),
    z
      .object({
        ...champsLigne,
        couleurPrises,
        discipline: z.literal('VOIE'),
        cotation: cotation(cotationsVoie),
        degaines: z.int().positive().max(200).nullish(),
        // absent : la ligne garde ses longueurs, comme l'envoie un téléphone qui les ignore
        longueurs: z
          .array(z.enum(cotationsVoie, 'Choisis la cotation de chaque longueur'))
          .max(30, 'Trente longueurs au plus')
          .optional(),
      })
      .refine(positionComplete, { path: ['lat'], message: 'Position incomplète' })
      .refine(placeComplete, placeIncomplete)
      .refine((voie) => voie.longueurs?.length !== 1, {
        path: ['longueurs'],
        message: 'Une grande voie a au moins deux longueurs',
      })
      .refine(
        (voie) => !voie.longueurs?.length || voie.cotation === laPlusDure('VOIE', voie.longueurs),
        {
          path: ['cotation'],
          message: 'Une grande voie prend la cotation de sa longueur la plus dure',
        },
      ),
  ]);
}

export const seanceSchema = z.object({
  id: z.uuid(),
  siteId: z.uuid(),
  date: z.iso.date(),
  notes: z.string().trim().max(2000).nullish(),
});

// Le format seul : les règles qui dépendent de la discipline de la ligne sont dans tentativeSchema
export const champsTentative = z.object({
  id: z.uuid(),
  seanceId: z.uuid(),
  ligneId: z.uuid(),
  essais: z.int().min(1).max(999),
  enchainee: z.boolean(),
  style: z.enum(styles).nullable(),
  mode: z.enum(modes).nullable(),
  ressenti: z.enum(ressentis).nullable(),
});

export function tentativeSchema(discipline: Discipline) {
  return champsTentative.superRefine((tentative, ctx) => {
    const refuser = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });

    if (tentative.enchainee && !tentative.style) {
      refuser('style', 'Choisis le style de la croix');
    }
    if (!tentative.enchainee && tentative.style) {
      refuser('style', 'Une ligne pas enchaînée n’a pas de style');
    }
    if (discipline === 'BLOC' && tentative.style === 'A_VUE') {
      refuser('style', 'À vue n’existe qu’en voie');
    }
    if (tentative.enchainee && tentative.essais > 1 && tentative.style !== 'APRES_TRAVAIL') {
      refuser('style', 'Plusieurs essais pour réussir, c’est après travail');
    }
    if (discipline === 'VOIE' && !tentative.mode) {
      refuser('mode', 'Choisis tête ou moulinette');
    }
    if (discipline === 'BLOC' && tentative.mode) {
      refuser('mode', 'Pas de mode en bloc');
    }
  });
}

export type Tentative = z.infer<ReturnType<typeof tentativeSchema>>;
