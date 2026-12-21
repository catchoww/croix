import Link from 'next/link';

type Onglet<T> = { valeur: T; libelle: string; href: string; compte?: number };

// L'onglet ouvert vit dans l'adresse : il se partage, et le retour arrière le retrouve.
// Les parties d'une page sont soulignées ; un choix entre deux vues de la même chose (bloc ou
// voie, un filtre) prend la forme de segments.
export function Onglets<T extends string>({
  libelle,
  onglets,
  actif,
  segments = false,
}: {
  libelle: string;
  onglets: Onglet<T>[];
  actif: T;
  segments?: boolean;
}) {
  return (
    <nav
      aria-label={libelle}
      className={
        segments ? 'flex gap-1 rounded-2xl bg-surface p-1' : 'flex gap-7 border-b border-trait'
      }
    >
      {onglets.map((onglet) => (
        <Link
          key={onglet.valeur}
          href={onglet.href}
          replace
          scroll={false}
          aria-current={onglet.valeur === actif ? 'page' : undefined}
          className={
            segments
              ? 'bouton h-11 flex-auto rounded-xl px-1.5 text-gris aria-[current=page]:bg-pastille aria-[current=page]:text-encre aria-[current=page]:shadow-sm'
              : '-mb-px flex h-12 items-center border-b-2 border-transparent font-medium text-gris outline-accent focus-visible:outline-2 aria-[current=page]:border-encre aria-[current=page]:text-encre'
          }
        >
          {onglet.libelle}
          {onglet.compte !== undefined && (
            <span className="font-chiffres text-lg leading-none font-semibold">
              {onglet.compte}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
