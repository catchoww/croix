'use client';

import Link from 'next/link';
import { useSynchro } from '@/hors-ligne/use-synchro';
import { Chevron } from './chevron';

// Rien tant que tout est envoyé ; sinon un rappel qui mène à la séance, où se règlent les avis
export function EtatEnvoi() {
  const { enAttente, refusees, requalifiees } = useSynchro();
  const avis = refusees.length + requalifiees.length;
  if (enAttente.length === 0 && avis === 0) return null;

  const message =
    enAttente.length > 0
      ? `${enAttente.length} ${enAttente.length > 1 ? 'changements attendent' : 'changement attend'} le réseau`
      : `${avis} avis sur tes dernières saisies`;

  return (
    <Link
      href="/seance"
      className="flex items-center gap-3 rounded-2xl bg-accent-pale py-3 pr-3 pl-4 text-sm text-accent-fonce"
    >
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full ${enAttente.length > 0 ? 'bg-attente' : 'bg-accent'}`}
      />
      <span className="flex-1">{message}</span>
      <Chevron className="size-5 shrink-0 -rotate-90" />
    </Link>
  );
}
