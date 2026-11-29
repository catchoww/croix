export function Chiffre({ valeur, libelle }: { valeur: number | string; libelle: string }) {
  return (
    <p className="text-sm text-gris">
      <span className="block font-chiffres text-3xl leading-none font-semibold text-encre">
        {valeur}
      </span>
      {libelle}
    </p>
  );
}
