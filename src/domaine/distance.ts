export type Point = { lat: number; lng: number };

// à vol d'oiseau en mètres, assez juste à l'échelle d'une région
export function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_000;
}
