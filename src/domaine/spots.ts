import { z } from 'zod';
import { distance, type Point } from './distance';
import type { TypeSite } from './schemas';

export type Spot = Point & { id: string; nom: string; type: TypeSite };

// Le dixième de degré le plus proche, une dizaine de kilomètres : c'est tout ce qui quitte le
// téléphone, jamais l'endroit exact où l'on se trouve
export const arrondir = ({ lat, lng }: Point): Point => ({
  lat: Math.round(lat * 10) / 10,
  lng: Math.round(lng * 10) / 10,
});

// au-delà, un spot peut manquer d'un côté et pas de l'autre à cause de l'arrondi
export const RAYON = 20_000;

// Un rectangle autour du point arrondi, assez large pour contenir le rayon où qu'on soit dedans
export function zoneAutour({ lat, lng }: Point) {
  const hauteur = 0.24;
  const largeur = Math.min(hauteur / Math.max(Math.cos((lat * Math.PI) / 180), 0.2), 1);
  const bornes = [lat - hauteur, lng - largeur, lat + hauteur, lng + largeur];
  return bornes.map((borne) => borne.toFixed(2)).join(',');
}

const elementSchema = z.object({
  type: z.string(),
  id: z.number(),
  lat: z.number().optional(),
  lon: z.number().optional(),
  // le milieu d'une zone ou d'un bâtiment
  center: z.object({ lat: z.number(), lon: z.number() }).optional(),
  tags: z.record(z.string(), z.string()).default({}),
});

export const reponseOverpass = z.object({
  elements: z.array(elementSchema),
  // une requête interrompue répond 200, avec ce qu'elle a eu le temps de lire
  remark: z.string().optional(),
});

type Tags = Record<string, string>;

function typeDe(tags: Tags): TypeSite {
  const batiment = tags.building && tags.building !== 'no';
  if (tags.leisure === 'sports_centre' || tags.leisure === 'sports_hall') return 'SALLE';
  if (tags.indoor === 'yes' || tags['climbing:indoor'] === 'yes' || batiment) return 'SALLE';
  // un rocher n'a pas d'adresse
  if (tags.club || tags['addr:street']) return 'SALLE';
  if (tags.climbing === 'boulder' || tags.natural === 'stone' || tags.natural === 'rock') {
    return 'BLOC';
  }
  // un site peut mêler les deux : le bloc ne l'emporte que s'il est seul
  const cordes = ['sport', 'trad', 'multipitch', 'toprope'].some(
    (genre) => tags[`climbing:${genre}`] && tags[`climbing:${genre}`] !== 'no',
  );
  const bloc = tags['climbing:boulder'] && tags['climbing:boulder'] !== 'no';
  return bloc && !cordes ? 'BLOC' : 'FALAISE';
}

// Une voie, un bloc coté ou un rocher numéroté, dessinés un par un, ne sont pas des sites
const estDansUnSite = ({ climbing = '', name = '', ...tags }: Tags) =>
  climbing.startsWith('route') ||
  (climbing === 'boulder' && 'climbing:grade:french' in tags) ||
  /^\d+ ?(bis|ter|[a-z])?$/i.test(name.trim());

// OpenStreetMap peut dessiner un site deux fois, par un point et par son contour
const MEME_ENDROIT = 1000;

export function spotsDe({ elements }: z.infer<typeof reponseOverpass>): Spot[] {
  const spots: Spot[] = [];
  for (const { type, id, lat, lon, center, tags } of elements) {
    const nom = tags.name?.trim();
    const position = center ?? (lat !== undefined && lon !== undefined ? { lat, lon } : null);
    if (!nom || nom.length > 100 || !position || estDansUnSite(tags)) continue;
    const spot = {
      id: `${type}/${id}`,
      nom,
      type: typeDe(tags),
      lat: position.lat,
      lng: position.lon,
    };
    const double = spots.some(
      (autre) => cle(autre.nom) === cle(nom) && distance(autre, spot) < MEME_ENDROIT,
    );
    if (!double) spots.push(spot);
  }
  return spots;
}

const cle = (nom: string) => nom.trim().toLocaleLowerCase('fr');

// Du plus proche au plus loin, sans ceux qu'on a déjà
export function spotsProches(spots: Spot[], depuis: Point, dejaLa: string[]) {
  const connus = new Set(dejaLa.map(cle));
  return spots
    .filter((spot) => !connus.has(cle(spot.nom)))
    .map((spot) => ({ ...spot, distance: distance(depuis, spot) }))
    .filter((spot) => spot.distance <= RAYON)
    .toSorted((a, b) => a.distance - b.distance);
}
