// date du téléphone et pas UTC : une séance commencée à 23 h reste sur le bon jour
export function aujourdhui() {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
}

// à midi, aucun fuseau horaire ne fait changer de jour
const midi = (date: string) => new Date(`${date}T12:00:00`);

export function jourDe(date: string) {
  const jour = midi(date);
  return {
    numero: jour.getDate(),
    mois: jour.toLocaleDateString('fr-FR', { month: 'short' }),
    semaine: jour.toLocaleDateString('fr-FR', { weekday: 'long' }),
  };
}

export function dateCourte(date: string) {
  return midi(date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

export function dateLongue(date: string) {
  return midi(date).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

// mois au format AAAA-MM : le 15 à midi tombe dans le bon mois quel que soit le fuseau
export function moisCourt(mois: string) {
  return midi(`${mois}-15`).toLocaleDateString('fr-FR', { month: 'short' });
}

export function nomDuMois(mois: string) {
  return midi(`${mois}-15`).toLocaleDateString('fr-FR', { month: 'long' });
}

export function moisLong(mois: string) {
  return midi(`${mois}-15`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

// « hier », « il y a 3 jours », puis la date : de quoi situer une sortie d'un coup d'œil
export function ilYA(date: string, ce: string) {
  const jours = Math.round((midi(ce).getTime() - midi(date).getTime()) / 86_400_000);
  if (jours <= 0) return 'aujourd’hui';
  if (jours === 1) return 'hier';
  if (jours < 7) return `il y a ${jours} jours`;
  return `le ${dateCourte(date)}`;
}
