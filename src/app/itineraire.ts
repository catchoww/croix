// L'application de cartes du téléphone, qui guide jusqu'au point ou jusqu'à l'adresse
export const itineraire = (destination: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
