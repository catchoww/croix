import type { Discipline } from '@/domaine/cotations';
import type { CouleurPrises } from '@/domaine/schemas';
import { libellesDiscipline, libellesPrises } from './libelles';

type Ligne = {
  discipline: Discipline;
  departAssis: boolean;
  circuitCouleur: string | null;
  circuitNumero: string | null;
  // absente des lignes enregistrées sur le téléphone avant ce champ
  couleurPrises?: CouleurPrises | null;
  degaines: number | null;
  hauteur: number | null;
  // absentes des lignes enregistrées sur le téléphone avant les grandes voies
  longueurs?: string[];
};

// la discipline ne sert qu'en salle, où bloc et voie se mélangent
export function detailsLigne(ligne: Ligne, { avecDiscipline = false } = {}) {
  return [
    avecDiscipline && libellesDiscipline[ligne.discipline],
    ligne.couleurPrises && `prises ${libellesPrises[ligne.couleurPrises]}`,
    ligne.departAssis && 'départ assis',
    ligne.circuitCouleur && `circuit ${ligne.circuitCouleur} ${ligne.circuitNumero ?? ''}`.trim(),
    ligne.longueurs && ligne.longueurs.length > 1 && `${ligne.longueurs.length} longueurs`,
    ligne.degaines && `${ligne.degaines} dégaines`,
    ligne.hauteur && `${ligne.hauteur} m`,
  ].filter((detail) => typeof detail === 'string');
}
