import { cacheLife } from 'next/cache';
import { z } from 'zod';
import { HEURES_SUIVIES, type Releve } from '@/domaine/pluie';

const reponseSchema = z.object({
  hourly: z.object({
    time: z.array(z.number()),
    precipitation: z.array(z.number().nullable()),
  }),
});

// Un appel par demi-heure au plus pour un même point : la pluie ne change pas d'un rocher à
// l'autre, d'où les coordonnées arrondies à environ un kilomètre avant d'arriver ici
async function releveEnCache(lat: number, lng: number): Promise<Releve> {
  'use cache';
  cacheLife({ stale: 900, revalidate: 1800, expire: 7200 });

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    hourly: 'precipitation',
    past_hours: String(HEURES_SUIVIES),
    forecast_hours: '1',
    timeformat: 'unixtime',
    timezone: 'GMT',
  }).toString();

  const reponse = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!reponse.ok) throw new Error(`Open-Meteo a répondu ${reponse.status}`);
  const { hourly } = reponseSchema.parse(await reponse.json());
  return { heures: hourly.time, mm: hourly.precipitation };
}

// L'erreur part de la fonction en cache pour qu'un échec ne soit pas gardé une demi-heure ;
// ici elle devient null et la page du site s'affiche sans la pluie
export async function releveDePluie(lat: number, lng: number): Promise<Releve | null> {
  try {
    return await releveEnCache(Math.round(lat * 100) / 100, Math.round(lng * 100) / 100);
  } catch (erreur) {
    console.warn('Pluie indisponible :', erreur);
    return null;
  }
}
