'use client';

import { useSearchParams } from 'next/navigation';
import { useSynchro } from '@/hors-ligne/use-synchro';
import { ListeSeances } from './liste-seances';
import { SaisieSeance } from './saisie-seance';

export function SeanceHorsLigne() {
  const recherche = useSearchParams();
  const id = recherche.get('id');
  const synchro = useSynchro();

  return id ? (
    <SaisieSeance key={id} id={id} synchro={synchro} />
  ) : (
    <ListeSeances synchro={synchro} siteDemande={recherche.get('site')} />
  );
}
