import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { auth } from '@/lib/auth';
import { BoutonDeconnexion } from './bouton-deconnexion';

export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-4xl font-black">Croix</h1>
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
    <div className="flex flex-col gap-4">
      <p>
        Connecté avec <strong>{session.user.email}</strong>
      </p>
      <BoutonDeconnexion />
    </div>
  );
}
