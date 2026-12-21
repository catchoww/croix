import { cotationsVoie, echelle, laPlusDure, type Discipline } from './cotations';
import { ecrireCsv, lireCsv } from './csv';
import {
  nomSecteurGeneral,
  tentativeSchema,
  type CouleurPrises,
  type Mode,
  type Ressenti,
  type Style,
  type TypeSite,
} from './schemas';

// Une ligne du fichier : une ligne essayée pendant une séance, comme dans l'app
export type Passage = {
  date: string;
  site: string;
  typeSite: TypeSite;
  secteur: string;
  ligne: string;
  discipline: Discipline;
  cotation: string | null;
  // les cotations d'une grande voie, longueur par longueur ; vide sinon
  longueurs: string[];
  prises: CouleurPrises | null;
  essais: number;
  enchainee: boolean;
  style: Style | null;
  mode: Mode | null;
  ressenti: Ressenti | null;
};

// Le type du site peut manquer : il ne sert qu'à créer un site encore inconnu
export type PassageImporte = Omit<Passage, 'typeSite'> & {
  typeSite: TypeSite | null;
  numero: number;
};

export type ErreurImport = { ligne: number; message: string };

export const TAILLE_MAX_IMPORT = 2 * 1024 * 1024;
export const LIGNES_MAX_IMPORT = 3000;

const colonnes = [
  'date',
  'site',
  'type de site',
  'secteur',
  'ligne',
  'discipline',
  'cotation',
  'longueurs',
  'prises',
  'essais',
  'enchaînée',
  'style',
  'mode',
  'ressenti',
] as const;

type Colonne = (typeof colonnes)[number];

const obligatoires: Colonne[] = ['date', 'site', 'ligne', 'discipline'];

// Les mots du fichier, en français et en minuscules, lisibles dans un tableur
const mots = {
  typeSite: { FALAISE: 'falaise', BLOC: 'bloc', SALLE: 'salle' },
  discipline: { BLOC: 'bloc', VOIE: 'voie' },
  style: { A_VUE: 'à vue', FLASH: 'flash', APRES_TRAVAIL: 'après travail' },
  mode: { TETE: 'tête', MOULINETTE: 'moulinette' },
  ressenti: { PLUS_FACILE: 'plus facile', JUSTE: 'juste', PLUS_DUR: 'plus dur' },
  prises: {
    JAUNE: 'jaune',
    ORANGE: 'orange',
    ROUGE: 'rouge',
    ROSE: 'rose',
    VIOLET: 'violet',
    BLEU: 'bleu',
    VERT: 'vert',
    MARRON: 'marron',
    GRIS: 'gris',
    NOIR: 'noir',
    BLANC: 'blanc',
  },
} satisfies Record<string, Record<string, string>>;

export function exporterCarnet(passages: Passage[]) {
  return ecrireCsv([
    [...colonnes],
    ...passages.map((passage) => [
      passage.date,
      passage.site,
      mots.typeSite[passage.typeSite],
      passage.secteur,
      passage.ligne,
      mots.discipline[passage.discipline],
      passage.cotation,
      passage.longueurs.join(' '),
      passage.prises && mots.prises[passage.prises],
      passage.essais,
      passage.enchainee ? 'oui' : 'non',
      passage.style && mots.style[passage.style],
      passage.mode && mots.mode[passage.mode],
      passage.ressenti && mots.ressenti[passage.ressenti],
    ]),
  ]);
}

// « Après_travail », « APRES TRAVAIL » et « après travail » se valent : un fichier retouché à la
// main ou venu d'ailleurs n'a pas toujours les accents ni la casse
const simplifier = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim();

function motDe<K extends string>(
  table: Record<K, string>,
  valeur: string,
  autres: Record<string, K> = {},
) {
  const cherche = simplifier(valeur);
  const correspondances: Record<string, K> = { ...autres };
  for (const cle of Object.keys(table) as K[]) {
    correspondances[simplifier(table[cle])] = cle;
    correspondances[simplifier(cle)] = cle;
  }
  return correspondances[cherche];
}

const oui = new Set(['oui', 'o', 'x', '1', 'vrai', 'true', 'yes']);
const non = new Set(['non', 'n', '0', 'faux', 'false', 'no']);

function date(valeur: string) {
  const francaise = valeur.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const iso = francaise
    ? `${francaise[3]}-${francaise[2].padStart(2, '0')}-${francaise[1].padStart(2, '0')}`
    : valeur;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  // le 31/02 devient le 3 mars pour Date : on le refuse
  const jour = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(jour.getTime()) && jour.toISOString().startsWith(iso) ? iso : null;
}

class LigneInvalide extends Error {}

// Les règles d'une tentative ne regardent pas les identifiants
const SANS_ID = '00000000-0000-4000-8000-000000000000';

function lirePassage(cellules: Map<Colonne, string>, numero: number, limite: string) {
  const valeur = (colonne: Colonne) => cellules.get(colonne)?.trim() ?? '';
  const refuser = (message: string): never => {
    throw new LigneInvalide(message);
  };
  const nom = (colonne: Colonne, libelle: string) => {
    const texte = valeur(colonne);
    if (!texte) refuser(`${libelle} manquant`);
    if (texte.length > 100) refuser(`${libelle} trop long`);
    return texte;
  };

  const jour = date(valeur('date')) ?? refuser(`date illisible « ${valeur('date')} »`);
  if (jour > limite) refuser(`date dans le futur (${jour})`);

  const discipline =
    motDe(mots.discipline, valeur('discipline')) ??
    refuser(`discipline inconnue « ${valeur('discipline')} », bloc ou voie`);

  const typeSite = valeur('type de site')
    ? (motDe(mots.typeSite, valeur('type de site')) ??
      refuser(`type de site inconnu « ${valeur('type de site')} »`))
    : null;

  const cotationLue = valeur('cotation')
    ? (echelle(discipline).find((c) => c.toLowerCase() === valeur('cotation').toLowerCase()) ??
      refuser(`cotation inconnue en ${mots.discipline[discipline]} « ${valeur('cotation')} »`))
    : null;

  // « 6a 6b+ 6a », du bas vers le haut ; virgules et barres passent aussi
  const longueurs = valeur('longueurs')
    .split(/[\s,/]+/)
    .filter(Boolean)
    .map(
      (lue) =>
        cotationsVoie.find((c) => c.toLowerCase() === lue.toLowerCase()) ??
        refuser(`cotation de longueur inconnue « ${lue} »`),
    );
  if (longueurs.length > 0 && discipline === 'BLOC') refuser('un bloc n’a pas de longueurs');
  if (longueurs.length === 1) refuser('une grande voie a au moins deux longueurs');
  if (longueurs.length > 30) refuser('trente longueurs au plus');
  // une grande voie prend la cotation de sa longueur la plus dure, qu'on peut taire
  const plusDure = laPlusDure('VOIE', longueurs);
  if (plusDure && cotationLue && cotationLue !== plusDure) {
    refuser(
      `cotation ${cotationLue} pour une grande voie dont la longueur la plus dure est en ${plusDure}`,
    );
  }
  const cotation = plusDure ?? cotationLue;

  const prises = valeur('prises')
    ? (motDe(mots.prises, valeur('prises')) ??
      refuser(`couleur de prises inconnue « ${valeur('prises')} »`))
    : null;

  const essais = valeur('essais') ? Number(valeur('essais')) : 1;
  if (!Number.isInteger(essais) || essais < 1 || essais > 999) {
    refuser(`nombre d’essais illisible « ${valeur('essais')} »`);
  }

  const texteEnchainee = simplifier(valeur('enchaînée'));
  const enchainee = texteEnchainee === '' || oui.has(texteEnchainee);
  if (!enchainee && !non.has(texteEnchainee)) {
    refuser(`« ${valeur('enchaînée')} » pour enchaînée, oui ou non`);
  }

  // Sans style, une croix est notée après travail : la plus prudente. Une ligne pas enchaînée
  // n'en a pas.
  const style = !enchainee
    ? null
    : valeur('style')
      ? (motDe(mots.style, valeur('style')) ?? refuser(`style inconnu « ${valeur('style')} »`))
      : 'APRES_TRAVAIL';

  const mode =
    discipline === 'BLOC'
      ? null
      : valeur('mode')
        ? (motDe(mots.mode, valeur('mode'), { 'en tete': 'TETE' }) ??
          refuser(`mode inconnu « ${valeur('mode')} », tête ou moulinette`))
        : 'TETE';

  const ressenti = valeur('ressenti')
    ? (motDe(mots.ressenti, valeur('ressenti')) ??
      refuser(`ressenti inconnu « ${valeur('ressenti')} »`))
    : null;

  // Les règles de l'app, à vue en bloc ou flash en plusieurs essais par exemple
  const regles = tentativeSchema(discipline).safeParse({
    id: SANS_ID,
    seanceId: SANS_ID,
    ligneId: SANS_ID,
    essais,
    enchainee,
    style,
    mode,
    ressenti,
  });
  if (!regles.success) refuser(regles.error.issues[0].message.toLowerCase());

  return {
    numero,
    date: jour,
    site: nom('site', 'nom du site'),
    typeSite,
    secteur: valeur('secteur') ? nom('secteur', 'nom du secteur') : nomSecteurGeneral,
    ligne: nom('ligne', 'nom de la ligne'),
    discipline,
    cotation,
    longueurs,
    prises,
    essais,
    enchainee,
    style,
    mode,
    ressenti,
  } satisfies PassageImporte;
}

// Lit tout le fichier et garde les lignes valides : une faute de frappe ligne 40 n'empêche pas
// d'importer les 39 autres. `limite` est le dernier jour accepté.
export function analyserImport(
  texte: string,
  limite: string,
): { erreur: string } | { passages: PassageImporte[]; erreurs: ErreurImport[] } {
  const toutes = lireCsv(texte);
  const vide = (cellules: string[]) => cellules.every((cellule) => cellule.trim() === '');
  const debut = toutes.findIndex((cellules) => !vide(cellules));
  if (debut === -1) return { erreur: 'Le fichier est vide' };
  const entete = toutes[debut];
  const lignes = toutes.slice(debut + 1);
  if (lignes.filter((cellules) => !vide(cellules)).length > LIGNES_MAX_IMPORT) {
    return { erreur: `Trop de lignes : ${LIGNES_MAX_IMPORT} au plus par fichier` };
  }

  const positions = new Map<Colonne, number>();
  entete.forEach((titre, position) => {
    const colonne = colonnes.find(
      (nom) =>
        simplifier(nom) === simplifier(titre) ||
        (nom === 'type de site' && simplifier(titre) === 'type'),
    );
    if (colonne && !positions.has(colonne)) positions.set(colonne, position);
  });
  const manquantes = obligatoires.filter((colonne) => !positions.has(colonne));
  if (manquantes.length > 0) {
    return {
      erreur: `Colonne${manquantes.length > 1 ? 's' : ''} manquante${manquantes.length > 1 ? 's' : ''} : ${manquantes.join(', ')}`,
    };
  }

  const passages: PassageImporte[] = [];
  const erreurs: ErreurImport[] = [];
  lignes.forEach((cellules, index) => {
    if (vide(cellules)) return;
    // le numéro de la ligne dans le tableur, en-tête compris
    const numero = debut + index + 2;
    const parColonne = new Map(
      [...positions].map(([colonne, position]) => [colonne, cellules[position] ?? '']),
    );
    try {
      passages.push(lirePassage(parColonne, numero, limite));
    } catch (erreur) {
      if (!(erreur instanceof LigneInvalide)) throw erreur;
      erreurs.push({ ligne: numero, message: erreur.message });
    }
  });
  return { passages, erreurs };
}
