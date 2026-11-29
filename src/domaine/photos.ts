import { z } from 'zod';

export const PHOTOS_PAR_LIGNE = 6;
// le téléphone envoie au plus ce côté, le serveur réduit encore à COTE_PHOTO
export const COTE_ENVOI = 2048;
export const COTE_PHOTO = 1600;
export const COTE_MINIATURE = 400;
export const TAILLE_MAX_ENVOI = 8 * 1024 * 1024;

const coordonnee = z.number().min(0).max(1);

export const traceSchema = z
  .array(z.tuple([coordonnee, coordonnee]))
  .min(2, 'Le tracé doit avoir au moins deux points')
  .max(500, 'Tracé trop long');

export type Trace = z.infer<typeof traceSchema>;

type Point = Trace[number];

function distanceAuSegment([x, y]: Point, [x1, y1]: Point, [x2, y2]: Point) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const longueur = dx * dx + dy * dy;
  if (longueur === 0) return Math.hypot(x - x1, y - y1);
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / longueur));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

// Le doigt donne un point à chaque image affichée, des centaines pour un bloc : on ne garde
// que ceux qui s'écartent du trait (algorithme de Douglas-Peucker)
export function simplifierTrace(points: Trace, tolerance = 0.004): Trace {
  if (points.length <= 2) return points;
  const debut = points[0];
  const fin = points[points.length - 1];
  let plusLoin = 0;
  let indice = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = distanceAuSegment(points[i], debut, fin);
    if (distance > plusLoin) {
      plusLoin = distance;
      indice = i;
    }
  }
  if (plusLoin <= tolerance) return [debut, fin];
  return [
    ...simplifierTrace(points.slice(0, indice + 1), tolerance).slice(0, -1),
    ...simplifierTrace(points.slice(indice), tolerance),
  ];
}

// Position du doigt dans la photo, de 0 à 1, arrondie : quatre décimales suffisent à l'écran
export function pointDans(
  x: number,
  y: number,
  cadre: { left: number; top: number; width: number; height: number },
): Point {
  const borne = (valeur: number) => Math.round(Math.min(1, Math.max(0, valeur)) * 10_000) / 10_000;
  return [borne((x - cadre.left) / cadre.width), borne((y - cadre.top) / cadre.height)];
}

export function dimensionsReduites(largeur: number, hauteur: number, coteMax: number) {
  const echelle = Math.min(1, coteMax / Math.max(largeur, hauteur));
  return { largeur: Math.round(largeur * echelle), hauteur: Math.round(hauteur * echelle) };
}
