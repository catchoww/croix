import type { Metadata } from 'next';
import { SeanceHorsLigne } from './seance-hors-ligne';

export const metadata: Metadata = { title: 'Séance · Croix' };

// Page statique mise en cache par le service worker : tout vient d'IndexedDB
export default function Seance() {
  return <SeanceHorsLigne />;
}
