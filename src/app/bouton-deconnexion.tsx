'use client';

import { useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

export function BoutonDeconnexion() {
  const router = useRouter();

  async function seDeconnecter() {
    await authClient.signOut();
    router.replace('/connexion');
  }

  return (
    <button onClick={seDeconnecter} className="h-12 rounded-xl border-2 border-stone-800 px-4">
      Se déconnecter
    </button>
  );
}
