// Un résultat de Nominatim demandé avec addressdetails=1, réduit à ce qui sert ici
export type ResultatNominatim = {
  name?: string;
  display_name: string;
  lat: string;
  lon: string;
  address?: {
    house_number?: string;
    road?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    hamlet?: string;
  };
};

// « Bas Cuvier, Route de Milly, Fontainebleau » plutôt que les neuf niveaux administratifs
// du résultat brut, région et code postal compris
export function adresseCourte({ name, display_name, address }: ResultatNominatim) {
  if (!address) return display_name;
  const rue = [address.house_number, address.road].filter(Boolean).join(' ');
  const commune =
    address.city ?? address.town ?? address.village ?? address.municipality ?? address.hamlet;
  const morceaux = [name, rue, commune].filter((morceau): morceau is string => Boolean(morceau));
  const uniques = morceaux.filter((morceau, index) => morceaux.indexOf(morceau) === index);
  return uniques.length > 0 ? uniques.join(', ') : display_name;
}

export function lieuDe(resultat: ResultatNominatim) {
  return {
    adresse: adresseCourte(resultat),
    lat: Number(resultat.lat),
    lng: Number(resultat.lon),
  };
}
