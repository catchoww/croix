import { echelle, type Discipline } from '@/domaine/cotations';

export function GrilleCotations({
  nom,
  discipline,
  requise,
  valeur,
  defaut,
  onChange,
}: {
  nom: string;
  discipline: Discipline;
  requise: boolean;
  valeur?: string | null;
  // pour un formulaire non contrôlé, la cotation cochée au départ
  defaut?: string | null;
  onChange?: (cotation: string) => void;
}) {
  return (
    <fieldset className={`grid gap-2 ${discipline === 'BLOC' ? 'grid-cols-5' : 'grid-cols-6'}`}>
      <legend className="mb-2 text-sm text-gris">
        {requise ? 'Cotation' : 'Cotation, si la salle en donne une'}
      </legend>
      {echelle(discipline).map((cotation) => (
        <label
          key={cotation}
          className="bouton h-11 rounded-xl border border-trait bg-surface font-chiffres text-lg has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2"
        >
          <input
            type="radio"
            name={nom}
            value={cotation}
            required={requise}
            checked={valeur === undefined ? undefined : valeur === cotation}
            defaultChecked={defaut === undefined ? undefined : defaut === cotation}
            onChange={() => onChange?.(cotation)}
            className="sr-only"
          />
          {cotation}
        </label>
      ))}
    </fieldset>
  );
}
