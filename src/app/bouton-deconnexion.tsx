'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { estEnAttente, lireFile } from '@/hors-ligne/base';
import { oublierLeCompte } from '@/hors-ligne/compte';
import { synchroniser } from '@/hors-ligne/synchro';
import { authClient } from '@/lib/auth-client';

export function BoutonDeconnexion() {
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [aPerdre, setAPerdre] = useState(0);
  const [erreur, setErreur] = useState<string | null>(null);

  async function demander() {
    setEnCours(true);
    setErreur(null);
    // un dernier envoi : ce qui reste ensuite dans la file serait perdu
    await synchroniser();
    const restantes = (await lireFile()).filter(estEnAttente).length;
    if (restantes > 0) {
      setEnCours(false);
      setAPerdre(restantes);
      return;
    }
    await seDeconnecter();
  }

  async function seDeconnecter() {
    setEnCours(true);
    const { error } = await authClient.signOut();
    if (error) {
      // sans réseau, la session reste ouverte sur le serveur : le téléphone garde ses données
      setEnCours(false);
      setAPerdre(0);
      setErreur('Pas de réseau, réessaie une fois connecté.');
      return;
    }
    await oublierLeCompte();
    router.replace('/connexion');
  }

  if (aPerdre > 0) {
    return (
      <div role="alert" className="flex basis-full flex-col gap-3 rounded-2xl bg-erreur-pale p-4">
        <p className="text-erreur">
          {aPerdre > 1
            ? `${aPerdre} changements ne sont pas encore arrivés sur le serveur.`
            : 'Un changement n’est pas encore arrivé sur le serveur.'}{' '}
          Te déconnecter maintenant les effacerait de ce téléphone.
        </p>
        <div className="flex gap-2">
          <button
            onClick={seDeconnecter}
            disabled={enCours}
            className="bouton h-11 flex-1 rounded-xl bg-erreur text-white"
          >
            Me déconnecter
          </button>
          <button
            autoFocus
            onClick={() => setAPerdre(0)}
            className="bouton h-11 flex-1 rounded-xl bg-surface text-encre"
          >
            Attendre
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={demander}
        disabled={enCours}
        className="bouton h-11 shrink-0 rounded-xl px-3 font-normal text-gris active:bg-releve"
      >
        Se déconnecter
      </button>
      {erreur && (
        <p role="alert" className="basis-full text-right text-erreur">
          {erreur}
        </p>
      )}
    </>
  );
}
