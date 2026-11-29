import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SeanceHorsLigne } from './seance-hors-ligne';

export const metadata: Metadata = { title: 'Séance · Croix' };

// Page statique mise en cache par le service worker : tout vient d'IndexedDB, et l'identifiant
// de la séance est lu dans l'URL par le navigateur
export default function Seance() {
  return (
    <Suspense>
      <SeanceHorsLigne />
    </Suspense>
  );
}
