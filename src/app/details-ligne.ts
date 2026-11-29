import type { Discipline } from '@/domaine/cotations';
import { libellesDiscipline } from './libelles';

type Ligne = {
  discipline: Discipline;
  departAssis: boolean;
  circuitCouleur: string | null;
  circuitNumero: string | null;
  degaines: number | null;
  hauteur: number | null;
};

// la discipline ne sert qu'en salle, où bloc et voie se mélangent
export function detailsLigne(ligne: Ligne, { avecDiscipline = false } = {}) {
  return [
    avecDiscipline && libellesDiscipline[ligne.discipline],
    ligne.departAssis && 'départ assis',
    ligne.circuitCouleur && `circuit ${ligne.circuitCouleur} ${ligne.circuitNumero ?? ''}`.trim(),
    ligne.degaines && `${ligne.degaines} dégaines`,
    ligne.hauteur && `${ligne.hauteur} m`,
  ].filter((detail) => typeof detail === 'string');
}
