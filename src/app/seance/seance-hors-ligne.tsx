'use client';

import { useSynchro } from '@/hors-ligne/use-synchro';
import { ListeSeances } from './liste-seances';

export function SeanceHorsLigne() {
  const synchro = useSynchro();
  return <ListeSeances synchro={synchro} />;
}
