'use client';

import { useActionState } from 'react';
import { ajouterSecteur } from '../actions';

export function FormulaireSecteur({ siteId }: { siteId: string }) {
  const [etat, envoyer, enCours] = useActionState(ajouterSecteur, {});

  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <input type="hidden" name="siteId" value={siteId} />
      <div className="flex gap-2">
        <input
          name="nom"
          aria-label="Nom du secteur"
          placeholder="Rempart, Merveille…"
          required
          maxLength={100}
          className="h-14 champ min-w-0 flex-1 text-lg"
        />
        <button
          disabled={enCours}
          className="bouton h-14 shrink-0 rounded-2xl border border-trait bg-surface px-5 active:bg-releve"
        >
          Ajouter
        </button>
      </div>
      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
    </form>
  );
}
