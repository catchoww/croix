import type { MouseEvent } from 'react';

// La liste et la saisie sont la même page en cache : changer d'écran ne demande rien au serveur
export function allerA(url: string) {
  window.history.pushState(null, '', url);
  window.scrollTo(0, 0);
}

export function sansRequete(event: MouseEvent<HTMLAnchorElement>) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return;
  }
  event.preventDefault();
  allerA(event.currentTarget.href);
}
