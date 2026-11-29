import type { Style } from './schemas';

export type Moment = {
  date: Date;
  seanceCreeeLe: Date;
};

// Deux séances le même jour : la première saisie passe avant
export function chronologique(a: Moment, b: Moment) {
  return (
    a.date.getTime() - b.date.getTime() || a.seanceCreeeLe.getTime() - b.seanceCreeeLe.getTime()
  );
}

// Ce qui précède une séance sur une ligne : s'il y en a, à vue et flash ne sont plus possibles
export function tentativesAvant<T extends Moment>(tentativesDeLaLigne: T[], seance: Moment): T[] {
  return tentativesDeLaLigne
    .filter((tentative) => chronologique(tentative, seance) < 0)
    .sort(chronologique);
}

export type TentativeDatee = Moment & {
  id: string;
  style: Style | null;
};

// Tentatives d'une même ligne notées à vue ou flash alors qu'il y a déjà eu un essai avant.
// Couvre aussi la séance plus ancienne saisie après coup : c'est alors le flash suivant qui tombe.
export function aRequalifier(tentativesDeLaLigne: TentativeDatee[]): string[] {
  return [...tentativesDeLaLigne]
    .sort(chronologique)
    .slice(1)
    .filter((tentative) => tentative.style === 'A_VUE' || tentative.style === 'FLASH')
    .map((tentative) => tentative.id);
}
