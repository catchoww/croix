'use client';

import { useActionState, useState } from 'react';
import { Confirmation } from '../../confirmation';
import type { EtatFormulaire } from '../actions';

type Etat = EtatFormulaire & { saisie?: string };

type Proprietes = {
  id: string;
  nom: string;
  titre: 'h1' | 'h2';
  idTitre?: string;
  libelleChamp: string;
  renommer: (etat: EtatFormulaire, formData: FormData) => Promise<EtatFormulaire>;
  supprimer: (formData: FormData) => Promise<void>;
  libelleSuppression: string;
  question: string;
};

// Le nom d'un site ou d'un secteur, avec de quoi le renommer ou le supprimer
export function NomModifiable(proprietes: Proprietes) {
  const [ouvert, setOuvert] = useState(false);
  const { nom, titre: Titre, idTitre } = proprietes;

  if (!ouvert) {
    return (
      <div className="flex items-center justify-between gap-2">
        <Titre
          id={idTitre}
          className={
            Titre === 'h1'
              ? 'titre-page'
              : 'font-chiffres text-[1.75rem] leading-none font-semibold tracking-tight'
          }
        >
          {nom}
        </Titre>
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="-mr-3 bouton h-11 shrink-0 rounded-xl px-3 font-normal text-gris active:bg-releve"
        >
          Modifier
        </button>
      </div>
    );
  }

  return <Edition {...proprietes} onFermer={() => setOuvert(false)} />;
}

// Monté seulement pendant la modification : une erreur ne survit pas à « Annuler »
function Edition({
  id,
  nom,
  libelleChamp,
  renommer,
  supprimer,
  libelleSuppression,
  question,
  onFermer,
}: Proprietes & { onFermer: () => void }) {
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: Etat, formData: FormData): Promise<Etat> => {
      const suivant = await renommer(precedent, formData);
      if (!suivant.erreur) onFermer();
      // React vide le formulaire après l'envoi : la saisie revient pour être corrigée
      return { ...suivant, saisie: formData.get('nom')?.toString() };
    },
    {},
  );

  return (
    <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4">
      <form action={envoyer} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={id} />
        <input
          name="nom"
          aria-label={libelleChamp}
          defaultValue={etat.saisie ?? nom}
          required
          maxLength={100}
          autoFocus
          className="h-14 champ text-lg"
        />
        {etat.erreur && (
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
        )}
        <div className="flex gap-2">
          <button
            disabled={enCours}
            className="bouton h-12 flex-1 rounded-2xl bg-accent text-sur-accent active:bg-accent-presse"
          >
            Enregistrer
          </button>
          <button
            type="button"
            onClick={onFermer}
            className="bouton h-12 flex-1 rounded-2xl bg-releve active:bg-gris-clair/50"
          >
            Annuler
          </button>
        </div>
      </form>
      <form action={supprimer} className="flex flex-col">
        <input type="hidden" name="id" value={id} />
        <Confirmation libelle={libelleSuppression} question={question} confirmer="Supprimer" />
      </form>
    </div>
  );
}
