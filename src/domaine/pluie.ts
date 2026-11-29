// Relevé horaire d'Open-Meteo : heures en secondes Unix, pluie de l'heure écoulée en mm.
// Une heure sans mesure arrive à null.
export type Releve = { heures: number[]; mm: (number | null)[] };

export const HEURES_SUIVIES = 48;

export type Pluie = {
  // en mm, au dixième
  total: number;
  // heures écoulées depuis la dernière heure pluvieuse, null s'il n'a pas plu
  derniere: number | null;
  // de la plus ancienne à la plus récente
  parHeure: number[];
};

export function pluieRecente({ heures, mm }: Releve, maintenant: Date): Pluie {
  const fin = maintenant.getTime() / 1000;
  const debut = fin - HEURES_SUIVIES * 3600;
  const passees = heures
    .map((heure, index) => ({ heure, mm: mm[index] ?? 0 }))
    .filter(({ heure }) => heure > debut && heure <= fin);
  const total = passees.reduce((somme, { mm }) => somme + mm, 0);
  const pluvieuse = passees.findLast(({ mm }) => mm > 0);

  return {
    total: Math.round(total * 10) / 10,
    derniere: pluvieuse ? Math.floor((fin - pluvieuse.heure) / 3600) : null,
    parHeure: passees.map(({ mm }) => mm),
  };
}
