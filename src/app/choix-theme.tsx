'use client';

import { useSyncExternalStore } from 'react';
import { CLE_THEME, EVENEMENT_THEME, type Theme } from './theme';

const themes: { valeur: Theme; libelle: string }[] = [
  { valeur: 'auto', libelle: 'Auto' },
  { valeur: 'clair', libelle: 'Clair' },
  { valeur: 'sombre', libelle: 'Sombre' },
];

function lire(): Theme {
  try {
    const choix = localStorage.getItem(CLE_THEME);
    return choix === 'clair' || choix === 'sombre' ? choix : 'auto';
  } catch {
    return 'auto';
  }
}

function suivre(changement: () => void) {
  addEventListener(EVENEMENT_THEME, changement);
  addEventListener('storage', changement);
  return () => {
    removeEventListener(EVENEMENT_THEME, changement);
    removeEventListener('storage', changement);
  };
}

function choisir(theme: Theme) {
  try {
    if (theme === 'auto') localStorage.removeItem(CLE_THEME);
    else localStorage.setItem(CLE_THEME, theme);
  } catch {
    // stockage refusé (navigation privée) : le thème change quand même pour cette page
  }
  dispatchEvent(new Event(EVENEMENT_THEME));
}

// Automatique par défaut : le téléphone sait déjà s'il fait nuit
export function ChoixTheme() {
  const actuel = useSyncExternalStore(suivre, lire, () => 'auto');

  return (
    <div
      role="radiogroup"
      aria-label="Apparence"
      className="grid grid-cols-3 gap-1 rounded-2xl bg-releve p-1"
    >
      {themes.map(({ valeur, libelle }) => (
        <button
          key={valeur}
          type="button"
          role="radio"
          aria-checked={actuel === valeur}
          onClick={() => choisir(valeur)}
          className="bouton h-10 rounded-xl text-sm font-normal text-gris aria-checked:bg-pastille aria-checked:font-medium aria-checked:text-encre aria-checked:shadow-sm"
        >
          {libelle}
        </button>
      ))}
    </div>
  );
}
