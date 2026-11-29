import { adresseCourte, lieuDe, type ResultatNominatim } from '@/domaine/adresse';

const NOMINATIM = 'https://nominatim.openstreetmap.org';

// Le service d'OpenStreetMap demande peu de requêtes : une recherche part quand le grimpeur
// la lance, jamais pendant la frappe
async function demander<T>(chemin: string, parametres: Record<string, string>) {
  const requete = new URLSearchParams({
    ...parametres,
    format: 'jsonv2',
    addressdetails: '1',
    'accept-language': 'fr',
  });
  const reponse = await fetch(`${NOMINATIM}/${chemin}?${requete}`);
  if (!reponse.ok) throw new Error(`Nominatim a répondu ${reponse.status}`);
  return (await reponse.json()) as T;
}

export async function chercherAdresse(recherche: string) {
  const resultats = await demander<ResultatNominatim[]>('search', { q: recherche, limit: '5' });
  return resultats.map(lieuDe);
}

export async function adresseDe(lat: number, lng: number) {
  const resultat = await demander<ResultatNominatim | { error: string }>('reverse', {
    lat: String(lat),
    lon: String(lng),
    zoom: '17',
  });
  return 'error' in resultat ? null : adresseCourte(resultat);
}
