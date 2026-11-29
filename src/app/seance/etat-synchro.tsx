'use client';

import type { ReactNode } from 'react';
import type { OperationEnAttente } from '@/hors-ligne/base';
import type { Synchro } from '@/hors-ligne/use-synchro';

const libellesEtat = {
  'en-cours': 'Envoi en cours…',
  'a-jour': 'Tout est envoyé',
  'hors-ligne': 'Pas de réseau, envoi au retour',
  'connexion-requise': 'Connecte-toi pour envoyer',
  erreur: 'Le serveur ne répond pas, nouvel essai bientôt',
};

const couleursEtat = {
  'en-cours': 'bg-attente animate-pulse',
  'a-jour': 'bg-ok',
  'hors-ligne': 'bg-attente',
  'connexion-requise': 'bg-erreur',
  erreur: 'bg-erreur',
};

const refus: Record<OperationEnAttente['type'], string> = {
  site: 'site refusé',
  secteur: 'secteur refusé',
  ligne: 'ligne refusée',
  seance: 'séance refusée',
  tentative: 'tentative refusée',
};

export function EtatSynchro({ synchro }: { synchro: Synchro }) {
  const { etat, enAttente, refusees, requalifiees, synchroniser, ecarter } = synchro;

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl border border-trait bg-surface py-2 pr-2 pl-4">
        <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${couleursEtat[etat]}`} />
        <p className="flex-1 text-sm">{libellesEtat[etat]}</p>
        {enAttente.length > 0 && (
          <p className="text-sm text-gris">
            <span className="font-chiffres text-lg font-semibold text-encre">
              {enAttente.length}
            </span>{' '}
            en attente
          </p>
        )}
        <button
          onClick={synchroniser}
          className="bouton h-11 rounded-xl bg-accent-pale px-4 text-accent-fonce active:bg-trait"
        >
          Envoyer
        </button>
      </div>
      {(requalifiees.length > 0 || refusees.length > 0) && (
        <ul className="flex flex-col gap-2">
          {requalifiees.map((operation) => (
            <Avis
              key={operation.numero}
              couleurs="bg-accent-pale text-accent-fonce"
              onOk={() => ecarter(operation.numero)}
            >
              Croix requalifiée : {operation.requalifiee}
            </Avis>
          ))}
          {refusees.map((operation) => (
            <Avis
              key={operation.numero}
              couleurs="bg-erreur-pale text-erreur"
              onOk={() => ecarter(operation.numero)}
            >
              À corriger : {refus[operation.type]}, {operation.refusee}
            </Avis>
          ))}
        </ul>
      )}
    </>
  );
}

function Avis({
  couleurs,
  onOk,
  children,
}: {
  couleurs: string;
  onOk: () => void;
  children: ReactNode;
}) {
  return (
    <li className={`flex items-center gap-3 rounded-2xl py-2 pr-2 pl-4 text-sm ${couleurs}`}>
      <p className="flex-1">{children}</p>
      <button onClick={onOk} className="bouton h-11 shrink-0 rounded-xl bg-surface/70 px-4">
        OK
      </button>
    </li>
  );
}
