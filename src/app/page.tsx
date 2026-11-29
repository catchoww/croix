import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { auth } from '@/lib/auth';
import { BoutonDeconnexion } from './bouton-deconnexion';
import { Marque } from './marque';

export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 px-6 pt-12 pb-8">
      <h1>
        <Marque />
      </h1>
      <p className="text-gris">Ton carnet de bloc et de voie.</p>
      <div className="mt-auto grid grid-cols-3 gap-3">
        {[
          ['/carnet', 'Carnet'],
          ['/progression', 'Progression'],
          ['/sites', 'Sites'],
        ].map(([href, libelle]) => (
          <Link
            key={href}
            href={href}
            className="bouton h-14 rounded-2xl border border-trait bg-white active:bg-craie"
          >
            {libelle}
          </Link>
        ))}
      </div>
      <Link
        href="/seance"
        className="bouton h-16 rounded-2xl bg-accent text-xl text-white active:bg-accent-fonce"
      >
        Nouvelle séance
      </Link>
      <Suspense>
        <Grimpeur />
      </Suspense>
    </main>
  );
}

async function Grimpeur() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/connexion');

  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-trait pt-4 text-sm">
      <p className="min-w-0 truncate text-gris">
        {session.user.lectureSeule ? 'Compte démo, en lecture seule' : session.user.email}
      </p>
      <BoutonDeconnexion />
    </div>
  );
}
