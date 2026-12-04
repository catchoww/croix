'use client';

import { useEffect, useState } from 'react';

// Un nouveau service worker prend la main dès son installation, mais la page garde l'ancien code.
// Les Server Actions changent d'identifiant à chaque build : sans rechargement, le prochain envoi
// d'un formulaire échouerait. La saisie de séance passe par /api/sync et n'est pas concernée.
export function NouvelleVersion() {
  const [prete, setPrete] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    // au tout premier chargement, la page n'avait pas de service worker : rien à recharger
    const avaitUnServiceWorker = Boolean(navigator.serviceWorker.controller);
    const auChangement = () => {
      if (avaitUnServiceWorker) setPrete(true);
    };
    navigator.serviceWorker.addEventListener('controllerchange', auChangement);
    return () => navigator.serviceWorker.removeEventListener('controllerchange', auChangement);
  }, []);

  if (!prete) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-20 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-encre p-3 pl-4 text-fond shadow-lg lg:right-6 lg:bottom-6 lg:left-auto lg:mx-0 lg:w-md"
    >
      <p className="flex-1 text-sm">Une nouvelle version de Croix est prête.</p>
      <button
        onClick={() => location.reload()}
        className="bouton h-11 shrink-0 rounded-xl bg-fond px-4 text-encre"
      >
        Recharger
      </button>
    </div>
  );
}
