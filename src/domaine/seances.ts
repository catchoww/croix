type Seance = { siteId: string; date: string; creeLe: string };

const plusRecente = <S extends Seance>(seances: S[]) =>
  seances.reduce<S | undefined>(
    (retenue, seance) => (retenue && retenue.creeLe >= seance.creeLe ? retenue : seance),
    undefined,
  );

// Une séance reste en cours toute la journée : rouvrir l'app entre deux blocs la reprend au lieu
// d'en commencer une deuxième
export function seanceEnCours<S extends Seance>(seances: S[], jour: string, siteId?: string) {
  return plusRecente(
    seances.filter(
      (seance) => seance.date === jour && (siteId === undefined || seance.siteId === siteId),
    ),
  );
}

// Le jour compte avant l'heure de saisie : une vieille séance recopiée ce soir ne passe pas devant
export function derniereSeance<S extends Seance>(seances: S[]) {
  const dernierJour = seances.reduce(
    (jour, seance) => (seance.date > jour ? seance.date : jour),
    '',
  );
  return seanceEnCours(seances, dernierJour);
}
