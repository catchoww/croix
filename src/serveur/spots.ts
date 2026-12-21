import { cacheLife } from 'next/cache';
import type { Point } from '@/domaine/distance';
import { arrondir, reponseOverpass, spotsDe, zoneAutour, type Spot } from '@/domaine/spots';

// Des serveurs publics et gratuits, souvent saturés : si le premier ne répond pas, on essaie
// l'autre
const serveurs = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];

// Une même zone n'est demandée qu'une fois par jour : un rocher ne bouge pas
async function spotsEnCache(zone: string): Promise<Spot[]> {
  'use cache';
  cacheLife('days');

  const requete = `[out:json][timeout:8];nwr["sport"~"climbing"]["name"](${zone});out center tags 500;`;
  let derniere: unknown;
  for (const serveur of serveurs) {
    try {
      const reponse = await fetch(serveur, {
        method: 'POST',
        body: new URLSearchParams({ data: requete }),
        // Overpass refuse les clients qui ne se nomment pas
        headers: { 'User-Agent': 'carnet-escalade/1.0' },
        signal: AbortSignal.timeout(9000),
      });
      if (!reponse.ok) throw new Error(`Overpass a répondu ${reponse.status}`);
      const lue = reponseOverpass.parse(await reponse.json());
      if (lue.remark && lue.elements.length === 0) throw new Error(lue.remark);
      return spotsDe(lue);
    } catch (erreur) {
      derniere = erreur;
    }
  }
  throw derniere;
}

// null si OpenStreetMap ne répond pas : comme pour la pluie, un échec n'est pas gardé en cache
export async function spotsAutour(point: Point): Promise<Spot[] | null> {
  try {
    return await spotsEnCache(zoneAutour(arrondir(point)));
  } catch (erreur) {
    console.warn('Spots indisponibles :', erreur);
    return null;
  }
}
