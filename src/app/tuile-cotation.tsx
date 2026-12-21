import { bandeDe, type Bande } from '@/domaine/cotations';
import type { CouleurPrises } from '@/domaine/schemas';
import { libellesPrises } from './libelles';

// La cotation sur la couleur de sa tranche, comme un circuit peint : le jaune et l'orange
// gardent l'encre, les autres passent en blanc
export const couleursBande: Record<Bande, string> = {
  jaune: 'bg-bande-jaune text-sur-bande-clair',
  orange: 'bg-bande-orange text-sur-bande-clair',
  bleu: 'bg-bande-bleu text-white',
  rouge: 'bg-bande-rouge text-white',
  noir: 'bg-bande-noir text-sur-bande-noir',
};

export const fondPrises: Record<CouleurPrises, string> = {
  JAUNE: 'bg-prise-jaune',
  ORANGE: 'bg-prise-orange',
  ROUGE: 'bg-prise-rouge',
  ROSE: 'bg-prise-rose',
  VIOLET: 'bg-prise-violet',
  BLEU: 'bg-prise-bleu',
  VERT: 'bg-prise-vert',
  MARRON: 'bg-prise-marron',
  GRIS: 'bg-prise-gris',
  NOIR: 'bg-prise-noir',
  BLANC: 'bg-prise-blanc',
};

// Un liseré gris, dessiné sous l'anneau, détache le blanc de la page claire et le noir de la sombre
const lisere = 'shadow-[0_0_0_2px_var(--color-fond),0_0_0_6px_var(--color-gris)]';
const anneauPrises: Record<CouleurPrises, string> = {
  JAUNE: 'outline-prise-jaune',
  ORANGE: 'outline-prise-orange',
  ROUGE: 'outline-prise-rouge',
  ROSE: 'outline-prise-rose',
  VIOLET: 'outline-prise-violet',
  BLEU: 'outline-prise-bleu',
  VERT: 'outline-prise-vert',
  MARRON: 'outline-prise-marron',
  GRIS: 'outline-prise-gris',
  NOIR: `outline-prise-noir ${lisere}`,
  BLANC: `outline-prise-blanc ${lisere}`,
};

export function couleursCotation(cotation: string | null) {
  const bande = cotation ? bandeDe(cotation) : undefined;
  return bande ? couleursBande[bande] : 'bg-releve text-encre';
}

// En salle, un anneau à la couleur des prises entoure la tuile
export function TuileCotation({
  cotation,
  prises,
  grande = false,
}: {
  cotation: string | null;
  prises?: CouleurPrises | null;
  grande?: boolean;
}) {
  const taille = grande
    ? 'h-16 min-w-19 px-2 rounded-2xl text-[2.1rem]'
    : 'h-11 w-13 rounded-xl text-[1.4rem]';
  const anneau = prises ? `outline-3 outline-offset-2 ${anneauPrises[prises]}` : '';
  const titre = prises ? `Prises ${libellesPrises[prises]}` : undefined;

  if (!cotation) {
    return (
      <span
        aria-label="Sans cotation"
        title={titre}
        className={`flex shrink-0 items-center justify-center border border-dashed border-gris text-gris ${taille} ${anneau}`}
      >
        –
      </span>
    );
  }

  return (
    <span
      title={titre}
      className={`flex shrink-0 items-center justify-center font-chiffres leading-none font-bold ${taille} ${couleursCotation(cotation)} ${anneau}`}
    >
      {cotation}
    </span>
  );
}
