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
    <button
      onClick={seDeconnecter}
      className="bouton h-11 shrink-0 rounded-xl px-3 font-normal text-gris active:bg-trait"
    >
      Se déconnecter
    </button>
  );
}
