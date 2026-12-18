'use client';

import { useActionState } from 'react';
import type { EtatFormulaire } from '../sites/actions';
import { changerPrenom } from './actions';

type Etat = EtatFormulaire & { saisie?: string };

export function ChampPrenom({ prenom }: { prenom: string }) {
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: Etat, formData: FormData): Promise<Etat> => {
      const suivant = await changerPrenom(precedent, formData);
      // React vide le formulaire après l'envoi : la saisie revient, enregistrée ou à corriger
      return { ...suivant, saisie: formData.get('prenom')?.toString() };
    },
    {},
  );

  return (
    <form action={envoyer} className="flex flex-col gap-2">
      <label htmlFor="prenom" className="text-sm text-gris">
        Prénom, affiché sur ton profil
      </label>
      <div className="flex gap-2">
        <input
          id="prenom"
          name="prenom"
          defaultValue={etat.saisie ?? prenom}
          maxLength={40}
          autoComplete="given-name"
          className="h-12 champ min-w-0 flex-1"
        />
        <button
          disabled={enCours}
          className="bouton h-12 shrink-0 rounded-2xl bg-accent px-5 text-sur-accent active:bg-accent-presse"
        >
          Enregistrer
        </button>
      </div>
      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
      {etat.enregistre && !enCours && (
        <p role="status" className="text-sm text-gris">
          Prénom enregistré.
        </p>
      )}
    </form>
  );
}
