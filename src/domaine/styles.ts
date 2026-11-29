import type { Discipline } from './cotations';
import type { Style } from './schemas';

// Après plus d'un essai ou une tentative déjà notée, la croix est forcément après travail.
// Au premier essai noté, la ligne a pu être travaillée avant l'app : après travail reste possible.
export function stylesPossibles(
  discipline: Discipline,
  essais: number,
  dejaEssayee: boolean,
): Style[] {
  if (essais > 1 || dejaEssayee) return ['APRES_TRAVAIL'];
  return discipline === 'VOIE' ? ['A_VUE', 'FLASH', 'APRES_TRAVAIL'] : ['FLASH', 'APRES_TRAVAIL'];
}
