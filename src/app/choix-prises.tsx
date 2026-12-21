'use client';

import { couleursPrises, type CouleurPrises } from '@/domaine/schemas';
import { libellesPrises } from './libelles';
import { fondPrises } from './tuile-cotation';

// Les prises en pastilles, comme un nuancier : la couleur se repère plus vite que son nom
export function ChoixPrises({
  nom,
  defaut,
  valeur,
  onChange,
}: {
  nom: string;
  defaut?: CouleurPrises | null;
  valeur?: CouleurPrises | null;
  onChange?: (couleur: CouleurPrises | null) => void;
}) {
  const pastille = (couleur: CouleurPrises | null) => (
    <label
      key={couleur ?? 'aucune'}
      title={couleur ? `Prises ${libellesPrises[couleur]}` : 'Pas de couleur'}
      className="flex size-11 cursor-pointer items-center justify-center rounded-full border-2 border-transparent outline-accent has-checked:border-accent has-focus-visible:outline-2"
    >
      <input
        type="radio"
        name={nom}
        value={couleur ?? ''}
        aria-label={couleur ? libellesPrises[couleur] : 'Pas de couleur'}
        checked={onChange ? (valeur ?? null) === couleur : undefined}
        defaultChecked={onChange ? undefined : (defaut ?? null) === couleur}
        onChange={onChange && (() => onChange(couleur))}
        className="sr-only"
      />
      <span
        className={`flex size-8 items-center justify-center rounded-full ${
          couleur
            ? `border border-encre/20 ${fondPrises[couleur]}`
            : 'border border-dashed border-gris text-gris'
        }`}
      >
        {!couleur && '–'}
      </span>
    </label>
  );

  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-1 text-sm text-gris">Couleur des prises</legend>
      <div className="-mx-1.5 flex flex-wrap">{[null, ...couleursPrises].map(pastille)}</div>
    </fieldset>
  );
}
