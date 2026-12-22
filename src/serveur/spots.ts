import { cacheLife } from 'next/cache';
import type { Point } from '@/domaine/distance';
import { arrondir, reponseOverpass, spotsDe, zoneAutour, type Spot } from '@/domaine/spots';

// Des serveurs publics et gratuits, souvent en panne : si le premier ne répond pas, on essaie
// l'autre. overpass-api.de, le plus connu, demande aux apps de ne pas s'en servir.
const serveurs = process.env.OVERPASS_URL
  ? [process.env.OVERPASS_URL]
  : [
      'https://overpass.private.coffee/api/interpreter',
      'https://overpass.openstreetmap.fr/api/interpreter',
    ];

// Une même zone n'est demandée qu'une fois par jour : un rocher ne bouge pas
async function spotsEnCache(zone: string): Promise<Spot[]> {
  'use cache';
  cacheLife('days');

  // « climbing » en entier, sinon les accrobranches (climbing_adventure) viennent avec ; sans les
  // voies, qui prendraient toute la place autour de Fontainebleau
  const filtres = '["sport"~"(^|;) *climbing *(;|$)"]["climbing"!~"^route"]["name"]';
  const requete = `[out:json][timeout:8];nwr${filtres}(${zone});out center tags 2000;`;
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
