import { bandeDe, type Bande } from '@/domaine/cotations';

// La cotation sur la couleur de sa tranche, comme un circuit peint : le jaune et l'orange
// gardent l'encre, les autres passent en blanc
export const couleursBande: Record<Bande, string> = {
  jaune: 'bg-bande-jaune text-sur-bande-clair',
  orange: 'bg-bande-orange text-sur-bande-clair',
  bleu: 'bg-bande-bleu text-white',
  rouge: 'bg-bande-rouge text-white',
  noir: 'bg-bande-noir text-sur-bande-noir',
};

export function couleursCotation(cotation: string | null) {
  const bande = cotation ? bandeDe(cotation) : undefined;
  return bande ? couleursBande[bande] : 'bg-releve text-encre';
}

export function TuileCotation({
  cotation,
  petite = false,
}: {
  cotation: string | null;
  petite?: boolean;
}) {
  const taille = petite ? 'h-10 w-11 rounded-lg text-lg' : 'h-11 w-13 rounded-xl text-[1.4rem]';

  if (!cotation) {
    return (
      <span
        aria-label="Sans cotation"
        className={`flex shrink-0 items-center justify-center border border-dashed border-gris-clair text-gris ${taille}`}
      >
        –
      </span>
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center font-chiffres leading-none font-bold ${taille} ${couleursCotation(cotation)}`}
    >
      {cotation}
    </span>
  );
}
