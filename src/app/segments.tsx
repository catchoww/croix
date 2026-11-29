type Option<T> = { valeur: T; libelle: string };

export function Segments<T extends string>({
  nom,
  legende,
  options,
  valeur,
  defaut,
  onChange,
}: {
  nom: string;
  legende: string;
  options: Option<T>[];
  valeur?: T;
  defaut?: T;
  onChange?: (valeur: T) => void;
}) {
  return (
    <fieldset className="flex gap-1 rounded-2xl border border-trait bg-surface p-1">
      <legend className="sr-only">{legende}</legend>
      {options.map((option) => (
        <label
          key={option.valeur}
          className="bouton h-12 flex-1 rounded-xl font-normal text-gris has-checked:bg-accent-pale has-checked:font-medium has-checked:text-accent-fonce has-focus-visible:outline-2"
        >
          <input
            type="radio"
            name={nom}
            value={option.valeur}
            checked={valeur === undefined ? undefined : valeur === option.valeur}
            defaultChecked={defaut === undefined ? undefined : defaut === option.valeur}
            onChange={() => onChange?.(option.valeur)}
            className="sr-only"
          />
          {option.libelle}
        </label>
      ))}
    </fieldset>
  );
}
