import Link from 'next/link';

// Le visiteur d'un lien périmé n'a peut-être pas de compte : le renvoyer à son profil n'aurait
// pas de sens
export default function SeanceIntrouvable() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-3 px-6">
      <h1 className="titre-page">Rien ici</h1>
      <p className="text-gris">
        Cette séance n’est plus partagée, ou le lien est incomplet. La personne qui te l’a envoyé
        peut en créer un autre.
      </p>
      <Link
        href="/connexion"
        className="mt-5 bouton h-14 rounded-2xl bg-accent text-lg text-sur-accent active:bg-accent-presse"
      >
        Découvrir Croix
      </Link>
    </main>
  );
}
