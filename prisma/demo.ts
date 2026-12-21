// Remplit le compte démo : huit mois de grimpe en salle, en bloc et en falaise, jusqu'à hier.
// Relancer le script efface les données du compte et les recrée avec des dates à jour.
import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { laPlusDure, rang, type Discipline } from '@/domaine/cotations';
import {
  couleursPrises,
  nomSecteurGeneral,
  tentativeSchema,
  type CouleurPrises,
  type Mode,
  type Ressenti,
  type Style,
} from '@/domaine/schemas';
import { emailDemo } from '@/lib/demo';
import type { Trace } from '@/domaine/photos';
import { prisma } from '@/lib/prisma';
import { preparerPhoto } from '@/serveur/photos';

const JOURS = 240;
const JOUR = 24 * 60 * 60 * 1000;

// toujours les mêmes tirages, pour que deux lancements donnent le même carnet
function generateur(graine: number) {
  return () => {
    graine = (graine + 0x6d2b79f5) | 0;
    let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const alea = generateur(2026);
const entre = (min: number, max: number) => min + Math.floor(alea() * (max - min + 1));
const auHasard = <T>(liste: T[]) => liste[Math.floor(alea() * liste.length)];
const melanger = <T>(liste: T[]) =>
  liste
    .map((element) => ({ element, tri: alea() }))
    .sort((a, b) => a.tri - b.tri)
    .map(({ element }) => element);

const maintenant = new Date();
const aujourdhui = Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
const ilYA = (jours: number) => new Date(aujourdhui - jours * JOUR);

type Ligne = {
  id: string;
  secteurId: string;
  discipline: Discipline;
  nom: string;
  cotation: string;
  rang: number;
  hauteur: number | null;
  departAssis: boolean;
  circuitCouleur: string | null;
  circuitNumero: string | null;
  couleurPrises: CouleurPrises | null;
  degaines: number | null;
  longueurs: string[];
  lat: number | null;
  lng: number | null;
  photoX: number | null;
  photoY: number | null;
  creeLe: Date;
  retireeLe: Date | null;
};

type Lieu = { adresse: string; lat: number; lng: number };
type Site = { [champ in keyof Lieu]: Lieu[champ] | null } & {
  id: string;
  nom: string;
  type: 'SALLE' | 'BLOC' | 'FALAISE';
  favori: boolean;
};
type Secteur = { id: string; siteId: string; nom: string };

const sites: Site[] = [];
const sansLieu = { adresse: null, lat: null, lng: null };
const secteurs: Secteur[] = [];
const lignes: Ligne[] = [];

// une salle n'a pas de lieu : on y va sans carte
function site(nom: string, type: Site['type'], lieu: Lieu | null, favori = false) {
  const nouveau: Site = { id: crypto.randomUUID(), nom, type, favori, ...(lieu ?? sansLieu) };
  sites.push(nouveau);
  return nouveau;
}

function secteur(lieu: Site, nom: string) {
  const nouveau = { id: crypto.randomUUID(), siteId: lieu.id, nom };
  secteurs.push(nouveau);
  return nouveau;
}

function ligne(
  dans: Secteur,
  discipline: Discipline,
  nom: string,
  cotation: string,
  details: Partial<Ligne> = {},
) {
  lignes.push({
    id: crypto.randomUUID(),
    secteurId: dans.id,
    discipline,
    nom,
    cotation,
    rang: rang(discipline, cotation)!,
    hauteur: null,
    departAssis: false,
    circuitCouleur: null,
    circuitNumero: null,
    couleurPrises: null,
    degaines: null,
    longueurs: [],
    lat: null,
    lng: null,
    photoX: null,
    photoY: null,
    creeLe: ilYA(JOURS + 1),
    retireeLe: null,
    ...details,
  });
}

// La salle : deux ouvertures, la première démontée au milieu de la période
const salle = site('La Salle du Canal', 'SALLE', null);
const generalSalle = secteur(salle, nomSecteurGeneral);
const blocsSalle = [
  '4',
  '4+',
  '5',
  '5+',
  '6A',
  '6A',
  '6A+',
  '6B',
  '6B+',
  '6C',
  '6C+',
  '7A',
  '7A+',
  '7B',
];
const voiesSalle = ['5c', '6a', '6a+', '6b', '6b+', '6c', '6c+', '7a'];
const nomsSalle = [
  ['Coup de Jarnac', 'Petit Pois', 'Moustache', 'La Sieste', 'Pas Chassé', 'Grand Écart'],
  ['Mille-Pattes', 'Le Hamac', 'Tête Brûlée', 'La Pince', 'Volte-Face', 'Nougat'],
  ['Équilibre', 'Le Bouquet', 'Pile ou Face', 'Gros Bras', 'La Bascule', 'Ricochet'],
  ['Turbulence', 'Le Funambule', 'Contrepied', 'La Loutre', 'Main Basse', 'Zigzag'],
];
const ouvertures = [
  { creeLe: ilYA(JOURS + 1), retireeLe: ilYA(110) as Date | null, noms: nomsSalle.slice(0, 2) },
  { creeLe: ilYA(111), retireeLe: null, noms: nomsSalle.slice(2) },
];
for (const ouverture of ouvertures) {
  const noms = ouverture.noms.flat();
  let numero = 0;
  // de pas en pas de quatre, deux lignes voisines n'ont jamais la même couleur
  const prises = () => couleursPrises[(numero * 4) % couleursPrises.length];
  for (const cotation of blocsSalle) {
    ligne(generalSalle, 'BLOC', noms[numero++ % noms.length], cotation, {
      couleurPrises: prises(),
      creeLe: ouverture.creeLe,
      retireeLe: ouverture.retireeLe,
    });
  }
  for (const cotation of voiesSalle) {
    ligne(generalSalle, 'VOIE', noms[numero++ % noms.length], cotation, {
      couleurPrises: prises(),
      degaines: entre(10, 13),
      hauteur: 15,
      creeLe: ouverture.creeLe,
      retireeLe: ouverture.retireeLe,
    });
  }
}

// Le bloc dehors
const granges = site(
  'Rochers des Granges',
  'BLOC',
  { adresse: 'Forêt de Fontainebleau, Larchant', lat: 48.2861, lng: 2.5927 },
  true,
);
const blocs: [Secteur, [string, string, Partial<Ligne>?][]][] = [
  [
    secteur(granges, nomSecteurGeneral),
    [
      ['Le Rognon', '5'],
      ['Bec d’Aigle', '6B'],
      ['La Chaise', '6C', { departAssis: true }],
    ],
  ],
  [
    secteur(granges, 'Le Cirque'),
    [
      ['La Baleine', '5+'],
      ['Coup de Pouce', '6A'],
      ['Le Pilier Rond', '6A+'],
      ['Petit Prince', '6A+', { departAssis: true }],
      ['L’Arête Sud', '6B'],
      ['Le Grattoir', '6B+'],
      ['Mains Sales', '6C'],
      ['Le Surplomb', '6C+', { departAssis: true }],
      ['Tire-Bouchon', '7A'],
      ['Bras de Fer', '7A+'],
    ],
  ],
  [
    secteur(granges, 'La Plaine'),
    [
      ['Les Réglettes', '5'],
      ['Fil d’Ariane', '5+'],
      ['La Vague', '6A'],
      ['Patte de Chat', '6A+'],
      ['Le Dièdre', '6B'],
      ['Sans les Pieds', '6B+'],
      ['Courant d’Air', '6C'],
      ['La Traversée', '6C+'],
      ['Petit Toit', '7A', { departAssis: true }],
      ['Le Bonnet', '7B'],
    ],
  ],
];
for (const [dans, liste] of blocs) {
  for (const [nom, cotation, details] of liste) {
    ligne(dans, 'BLOC', nom, cotation, { hauteur: entre(3, 5), ...details });
  }
}

// La falaise
const combe = site('Falaise de Combe Noire', 'FALAISE', {
  adresse: 'Val Suzon, Côte-d’Or',
  lat: 47.4113,
  lng: 4.8836,
});
const voies: [Secteur, [string, string][]][] = [
  [
    secteur(combe, nomSecteurGeneral),
    [
      ['Initiation', '4c'],
      ['Le Petit Mur', '5b'],
    ],
  ],
  [
    secteur(combe, 'Le Pilier'),
    [
      ['Chant du Merle', '5c'],
      ['Soleil Couchant', '6a'],
      ['Les Colonnettes', '6a+'],
      ['Vent Debout', '6b'],
      ['Pas de Panique', '6b+'],
      ['Le Grand Dièdre', '6c'],
      ['Ciel de Traîne', '6c+'],
      ['Fil Rouge', '7a'],
      ['Les Trous du Gruyère', '7a+'],
    ],
  ],
  [
    secteur(combe, 'Les Dalles'),
    [
      ['La Tranquille', '5b'],
      ['Douce Pente', '5c'],
      ['Adhérence', '6a'],
      ['Grain de Sel', '6a+'],
      ['Le Miroir', '6b'],
      ['Pied de Biche', '6b+'],
      ['Toboggan', '6c'],
      ['Grand Large', '7a'],
    ],
  ],
];
for (const [dans, liste] of voies) {
  for (const [nom, cotation] of liste) {
    ligne(dans, 'VOIE', nom, cotation, { degaines: entre(9, 16), hauteur: entre(18, 30) });
  }
}

// Les grandes voies du haut de la falaise : la cotation est celle de la longueur la plus dure
const grandeFace = secteur(combe, 'La Grande Face');
const grandesVoies: [string, string[], number][] = [
  ['Les Vires', ['5b', '5c', '5a'], 70],
  ['L’Arête aux Choucas', ['6a', '6b', '6a+', '5c'], 110],
];
for (const [nom, longueurs, hauteur] of grandesVoies) {
  ligne(grandeFace, 'VOIE', nom, laPlusDure('VOIE', longueurs)!, {
    longueurs,
    hauteur,
    degaines: 12,
  });
}

// Le pied de chaque bloc et de chaque voie dehors : chaque secteur dans son coin autour du point
// du site, les blocs par rochers de trois, les voies alignées le long de la falaise. Des tirages
// à part, pour ne pas changer les séances.
const auPied = generateur(48);
for (const lieu of sites) {
  if (lieu.lat === null || lieu.lng === null) continue;
  const centre = { lat: lieu.lat, lng: lieu.lng };
  const metre = { lat: 1 / 111_320, lng: 1 / (111_320 * Math.cos((centre.lat * Math.PI) / 180)) };
  const decaler = (point: { lat: number; lng: number }, metres: number, angle: number) => ({
    lat: point.lat + Math.sin(angle) * metres * metre.lat,
    lng: point.lng + Math.cos(angle) * metres * metre.lng,
  });
  const leurs = secteurs.filter((dans) => dans.siteId === lieu.id);
  leurs.forEach((dans, numero) => {
    const coin = decaler(centre, 60 + auPied() * 40, (numero / leurs.length) * 2 * Math.PI);
    const cap = auPied() * Math.PI;
    lignes
      .filter((placee) => placee.secteurId === dans.id)
      .forEach((placee, index) => {
        const point =
          lieu.type === 'BLOC'
            ? decaler(
                decaler(coin, 30 * Math.floor(index / 3), cap + auPied() - 0.5),
                7,
                (index % 3) * ((2 * Math.PI) / 3),
              )
            : decaler(coin, 9 * index, cap);
        placee.lat = Number(point.lat.toFixed(6));
        placee.lng = Number(point.lng.toFixed(6));
      });
  });
}

// Deux secteurs ont leur topo, un dessin plutôt qu’une photo : la démo ne montre le rocher de
// personne. Chaque ligne y a sa place, quelques-unes leur tracé.
type Topo = {
  fichier: string;
  places: Record<string, [number, number]>;
  traces: Record<string, Trace>;
};
const topos: Record<string, Topo> = {
  'Le Cirque': {
    fichier: 'cirque.svg',
    places: {
      'La Baleine': [0.21, 0.63],
      'Coup de Pouce': [0.3, 0.7],
      'Le Pilier Rond': [0.83, 0.5],
      'Petit Prince': [0.08, 0.74],
      'L’Arête Sud': [0.44, 0.45],
      'Le Grattoir': [0.51, 0.56],
      'Mains Sales': [0.54, 0.33],
      'Le Surplomb': [0.65, 0.49],
      'Tire-Bouchon': [0.92, 0.6],
      'Bras de Fer': [0.62, 0.72],
    },
    traces: {
      'L’Arête Sud': [
        [0.43, 0.84],
        [0.44, 0.7],
        [0.455, 0.58],
        [0.465, 0.45],
        [0.455, 0.36],
        [0.49, 0.26],
      ],
      'Le Surplomb': [
        [0.59, 0.84],
        [0.575, 0.72],
        [0.565, 0.61],
        [0.6, 0.53],
        [0.66, 0.46],
        [0.7, 0.41],
        [0.69, 0.33],
        [0.65, 0.24],
      ],
    },
  },
  'Le Pilier': {
    fichier: 'pilier.svg',
    places: {
      'Chant du Merle': [0.06, 0.58],
      'Soleil Couchant': [0.18, 0.34],
      'Les Colonnettes': [0.43, 0.5],
      'Vent Debout': [0.325, 0.48],
      'Pas de Panique': [0.22, 0.6],
      'Le Grand Dièdre': [0.65, 0.42],
      'Ciel de Traîne': [0.53, 0.24],
      'Fil Rouge': [0.55, 0.55],
      'Les Trous du Gruyère': [0.77, 0.58],
    },
    traces: {
      'Fil Rouge': [
        [0.53, 0.9],
        [0.545, 0.76],
        [0.54, 0.62],
        [0.555, 0.5],
        [0.55, 0.39],
        [0.535, 0.3],
        [0.55, 0.18],
        [0.54, 0.08],
      ],
    },
  },
};
for (const dans of secteurs) {
  const topo = topos[dans.nom];
  if (!topo) continue;
  for (const placee of lignes.filter((candidate) => candidate.secteurId === dans.id)) {
    [placee.photoX, placee.photoY] = topo.places[placee.nom] ?? [null, null];
  }
}

async function photosDesTopos() {
  const photos = [];
  for (const dans of secteurs) {
    const topo = topos[dans.nom];
    if (!topo) continue;
    const photo = await preparerPhoto(await readFile(`public/topos/${topo.fichier}`));
    photos.push({ ...photo, id: crypto.randomUUID(), secteurId: dans.id });
    for (const tracee of lignes.filter((candidate) => candidate.secteurId === dans.id)) {
      const trace = topo.traces[tracee.nom];
      if (trace) photos.push({ ...photo, id: crypto.randomUUID(), ligneId: tracee.id, trace });
    }
  }
  return photos;
}

// Le niveau monte avec le temps : de 6A+ à 7A en bloc, de 6a à 6c+ en voie
function niveau(discipline: Discipline, jour: number) {
  const progres = 1 - jour / JOURS;
  const [debut, fin] = discipline === 'BLOC' ? ['6A+', '7A'] : ['6a', '6c+'];
  const rangDebut = rang(discipline, debut)!;
  return rangDebut + progres * (rang(discipline, fin)! - rangDebut);
}

const notes = [
  'Conditions parfaites, rocher sec.',
  'Un peu humide le matin, ça a séché vers midi.',
  'Fatigué, séance courte.',
  'Grosse séance avec Léa et Sam.',
  'Nouvelle ouverture, beaucoup de monde.',
  'Doigts douloureux, à surveiller.',
  'Chaud, la gomme ne tenait pas.',
];

type Seance = { id: string; siteId: string; date: Date; notes: string | null; creeLe: Date };
type Tentative = {
  id: string;
  seanceId: string;
  ligneId: string;
  essais: number;
  enchainee: boolean;
  style: Style | null;
  mode: Mode | null;
  ressenti: Ressenti | null;
  creeLe: Date;
};

const seances: Seance[] = [];
const tentatives: Tentative[] = [];
const suivi = new Map<string, { seances: number; enchainee: boolean }>();

// Mardi et jeudi en salle, le samedi aux Granges, le dimanche en falaise quand il fait beau
function lieuDuJour(date: Date) {
  const mois = date.getUTCMonth();
  const beau = mois >= 3 && mois <= 9;
  switch (date.getUTCDay()) {
    case 2:
      return alea() < 0.85 ? salle : null;
    case 4:
      return alea() < 0.55 ? salle : null;
    case 6:
      return alea() < (beau ? 0.6 : 0.3) ? granges : null;
    case 0:
      return beau && alea() < 0.4 ? combe : null;
    default:
      return null;
  }
}

const siteDuSecteur = new Map(secteurs.map((dans) => [dans.id, dans.siteId]));

for (let jour = JOURS; jour >= 1; jour--) {
  const date = ilYA(jour);
  const lieu = lieuDuJour(date);
  if (!lieu) continue;

  const seance = {
    id: crypto.randomUUID(),
    siteId: lieu.id,
    date,
    notes: alea() < 0.2 ? auHasard(notes) : null,
    creeLe: new Date(date.getTime() + 18 * 60 * 60 * 1000),
  };
  const ouvertes = lignes.filter(
    (candidate) =>
      siteDuSecteur.get(candidate.secteurId) === lieu.id &&
      candidate.creeLe <= date &&
      (!candidate.retireeLe || candidate.retireeLe > date),
  );
  const ecart = (candidate: Ligne) => candidate.rang - niveau(candidate.discipline, jour);

  // un ou deux projets un peu au-dessus du niveau, en reprenant d'abord ceux déjà essayés
  const projets = ouvertes
    .filter((candidate) => !suivi.get(candidate.id)?.enchainee)
    .filter((candidate) => ecart(candidate) > 0 && ecart(candidate) <= 20)
    .sort(
      (a, b) => (suivi.get(b.id)?.seances ?? 0) - (suivi.get(a.id)?.seances ?? 0) || alea() - 0.5,
    )
    .slice(0, entre(1, 2));
  // du volume parmi les lignes les plus proches du niveau, sans le dépasser
  const volume = melanger(
    ouvertes
      .filter((candidate) => ecart(candidate) <= 0)
      .sort((a, b) => ecart(b) - ecart(a))
      .slice(0, 10),
  ).slice(0, lieu.type === 'FALAISE' ? entre(2, 4) : entre(3, 6));

  const duJour = [...volume, ...projets];
  if (duJour.length === 0) continue;
  seances.push(seance);

  duJour.forEach((choisie, index) => {
    const passe = suivi.get(choisie.id) ?? { seances: 0, enchainee: false };
    const dejaEssayee = passe.seances > 0;
    const difference = ecart(choisie);

    const chance = passe.enchainee
      ? 0.8
      : Math.min(0.85, 0.35 - difference * 0.015 + passe.seances * 0.1);
    const enchainee = alea() < chance;
    // les lignes sous le niveau partent souvent du premier coup, celles au niveau plus rarement
    const premierEssai =
      enchainee && !dejaEssayee && difference <= 0 && alea() < (difference <= -10 ? 0.75 : 0.35);
    let essais = entre(2, enchainee ? 5 : 8);
    if (premierEssai) essais = 1;
    else if (passe.enchainee || choisie.discipline === 'VOIE') essais = entre(1, 2);

    // à vue ou flash seulement du premier coup, sur une ligne jamais essayée
    let style: Style | null = null;
    if (premierEssai) style = choisie.discipline === 'VOIE' && alea() < 0.7 ? 'A_VUE' : 'FLASH';
    else if (enchainee) style = 'APRES_TRAVAIL';

    let ressenti: Ressenti | null = null;
    if (alea() < 0.3) {
      ressenti = difference < -10 ? 'PLUS_FACILE' : difference > 5 ? 'PLUS_DUR' : 'JUSTE';
    }

    const mode: Mode | null =
      choisie.discipline === 'VOIE' ? (enchainee || alea() < 0.6 ? 'TETE' : 'MOULINETTE') : null;
    // les règles de l'app valent aussi pour la démo
    const tentative = tentativeSchema(choisie.discipline).parse({
      id: crypto.randomUUID(),
      seanceId: seance.id,
      ligneId: choisie.id,
      essais,
      enchainee,
      style,
      mode,
      ressenti,
    });
    tentatives.push({
      ...tentative,
      creeLe: new Date(seance.creeLe.getTime() + index * 60 * 1000),
    });
    suivi.set(choisie.id, { seances: passe.seances + 1, enchainee: passe.enchainee || enchainee });
  });
}

async function main() {
  const utilisateur = await prisma.utilisateur.upsert({
    where: { email: emailDemo },
    create: {
      id: crypto.randomUUID(),
      name: 'Compte démo',
      email: emailDemo,
      emailVerified: true,
      lectureSeule: true,
    },
    update: { lectureSeule: true },
  });
  const utilisateurId = utilisateur.id;
  const photos = await photosDesTopos();

  await prisma.$transaction([
    // les tentatives et les séances bloquent la suppression des lignes et des sites
    prisma.tentative.deleteMany({ where: { seance: { utilisateurId } } }),
    prisma.seance.deleteMany({ where: { utilisateurId } }),
    prisma.site.deleteMany({ where: { utilisateurId } }),
    prisma.site.createMany({
      data: sites.map((lieu) => ({ ...lieu, utilisateurId, creeLe: ilYA(JOURS + 1) })),
    }),
    prisma.secteur.createMany({
      data: secteurs.map((dans) => ({ ...dans, creeLe: ilYA(JOURS + 1) })),
    }),
    prisma.ligne.createMany({ data: lignes }),
    prisma.photo.createMany({ data: photos }),
    prisma.seance.createMany({
      data: seances.map((seance) => ({ ...seance, utilisateurId, modifieLe: seance.creeLe })),
    }),
    prisma.tentative.createMany({
      data: tentatives.map((tentative) => ({ ...tentative, modifieLe: tentative.creeLe })),
    }),
  ]);

  const croix = tentatives.filter((tentative) => tentative.enchainee).length;
  console.log(
    `Compte démo prêt : ${sites.length} sites, ${lignes.length} lignes, ${seances.length} séances, ` +
      `${tentatives.length} tentatives dont ${croix} enchaînées.`,
  );
}

main().finally(() => prisma.$disconnect());
