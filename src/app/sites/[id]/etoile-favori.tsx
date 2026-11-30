'use client';

import { useOptimistic } from 'react';
import { IconeEtoile } from '../../icones';
import { basculerFavori } from '../actions';

// L'étoile change tout de suite, le serveur suit
export function EtoileFavori({ id, favori }: { id: string; favori: boolean }) {
  const [affiche, afficher] = useOptimistic(favori, (_actuel, suivant: boolean) => suivant);

  return (
    <form
      action={async (formData) => {
        afficher(!affiche);
        await basculerFavori(formData);
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button
        aria-label="Site favori"
        aria-pressed={affiche}
        className="-mr-2 bouton size-11 rounded-xl text-gris active:bg-releve aria-pressed:text-accent"
      >
        <IconeEtoile pleine={affiche} className="size-6" />
      </button>
    </form>
  );
}
