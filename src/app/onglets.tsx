import Link from 'next/link';

type Onglet<T> = { valeur: T; libelle: string; href: string };

// L'onglet ouvert vit dans l'adresse : il se partage, et le retour arrière le retrouve
export function Onglets<T extends string>({
  libelle,
  onglets,
  actif,
}: {
  libelle: string;
  onglets: Onglet<T>[];
  actif: T;
}) {
  return (
    <nav aria-label={libelle} className="flex gap-1 rounded-2xl bg-releve p-1">
      {onglets.map((onglet) => (
        <Link
          key={onglet.valeur}
          href={onglet.href}
          replace
          scroll={false}
          aria-current={onglet.valeur === actif ? 'page' : undefined}
          className="bouton h-12 flex-1 rounded-xl font-normal text-gris aria-[current=page]:bg-pastille aria-[current=page]:font-medium aria-[current=page]:text-encre aria-[current=page]:shadow-sm"
        >
          {onglet.libelle}
        </Link>
      ))}
    </nav>
  );
}
