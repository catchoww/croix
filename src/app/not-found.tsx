import Link from 'next/link';

export default function Introuvable() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3 px-6">
      <h1 className="titre-page">Rien ici</h1>
      <p className="text-gris">
        Cette page n’existe pas, ou plus : la ligne ou le site a peut-être été supprimé.
      </p>
      <Link
        href="/"
        className="mt-5 bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-presse"
      >
        Revenir à l’accueil
      </Link>
    </main>
  );
}
