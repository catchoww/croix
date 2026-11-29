import type { Discipline } from '@/domaine/cotations';
import type { TypeSite } from '@/domaine/schemas';

export const libellesType: Record<TypeSite, string> = {
  FALAISE: 'Falaise',
  BLOC: 'Bloc',
  SALLE: 'Salle',
};

export const libellesDiscipline: Record<Discipline, string> = { BLOC: 'Bloc', VOIE: 'Voie' };
