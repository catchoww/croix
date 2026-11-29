'use client';

import { useActionState } from 'react';
import { typesSite } from '@/domaine/schemas';
import { libellesType } from '../libelles';
import { Segments } from '../segments';
import { ajouterSite } from './actions';

export function FormulaireSite() {
  const [etat, envoyer, enCours] = useActionState(ajouterSite, {});

  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <input
        name="nom"
        aria-label="Nom du site"
        placeholder="Cuvier, Apremont, la salle du coin…"
        required
        maxLength={100}
        className="h-14 champ text-lg"
      />
      <Segments
        nom="type"
        legende="Type de site"
        options={typesSite.map((type) => ({ valeur: type, libelle: libellesType[type] }))}
        defaut="BLOC"
      />
      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
      <button
        disabled={enCours}
        className="bouton h-14 rounded-2xl border border-trait bg-surface text-lg active:bg-releve"
      >
        Ajouter le site
      </button>
    </form>
  );
}
