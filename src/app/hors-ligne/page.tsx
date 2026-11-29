import Link from 'next/link';

export default function HorsLigne() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3 px-6">
      <h1 className="text-3xl font-medium tracking-tight">Pas de réseau</h1>
      <p className="text-gris">
        Cette page n’a pas encore été ouverte sur ce téléphone, elle n’est pas disponible hors
        ligne.
      </p>
      <p className="text-gris">
        Tu peux quand même noter ta séance, elle partira au retour du réseau.
      </p>
      <Link
        href="/seance"
        className="mt-5 bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-presse"
      >
        Noter une séance
      </Link>
    </main>
  );
}
