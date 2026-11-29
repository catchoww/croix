'use client';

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

export function EtatSynchro({ synchro }: { synchro: Synchro }) {
  const { etat, enAttente, refusees, synchroniser } = synchro;

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl border border-trait bg-white py-2 pr-2 pl-4">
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
      {refusees.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-2xl bg-erreur-pale p-4 text-sm text-erreur">
          {refusees.map((operation) => (
            <li key={operation.numero}>
              À corriger : {operation.type} refusé, {operation.refusee}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
