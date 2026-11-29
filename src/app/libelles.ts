import type { Discipline } from '@/domaine/cotations';
import type { Mode, Ressenti, Style, TypeSite } from '@/domaine/schemas';

export const libellesType: Record<TypeSite, string> = {
  FALAISE: 'Falaise',
  BLOC: 'Bloc',
  SALLE: 'Salle',
};

export const libellesDiscipline: Record<Discipline, string> = { BLOC: 'Bloc', VOIE: 'Voie' };

export const libellesStyle: Record<Style, string> = {
  A_VUE: 'À vue',
  FLASH: 'Flash',
  APRES_TRAVAIL: 'Après travail',
};

export const libellesMode: Record<Mode, string> = { TETE: 'En tête', MOULINETTE: 'Moulinette' };

export const libellesRessenti: Record<Ressenti, string> = {
  PLUS_FACILE: 'Plus facile',
  JUSTE: 'Juste',
  PLUS_DUR: 'Plus dur',
};
