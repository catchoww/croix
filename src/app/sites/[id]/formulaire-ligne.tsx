'use client';

import { useActionState, useState } from 'react';
import { echelle, type Discipline } from '@/domaine/cotations';
import type { TypeSite } from '@/domaine/schemas';
import { Chevron } from '../../chevron';
import { libellesDiscipline } from '../../libelles';
import { Segments } from '../../segments';
import { ajouterLigne } from '../actions';

const disciplines = (['BLOC', 'VOIE'] as const).map((discipline) => ({
  valeur: discipline,
  libelle: libellesDiscipline[discipline],
}));

export function FormulaireLigne({
  secteurs,
  typeSite,
  ouvertAuDepart,
}: {
  secteurs: { id: string; nom: string }[];
  typeSite: TypeSite;
  ouvertAuDepart: boolean;
}) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [etat, envoyer, enCours] = useActionState(ajouterLigne, {});
  const [discipline, setDiscipline] = useState<Discipline>(
    typeSite === 'FALAISE' ? 'VOIE' : 'BLOC',
  );
  const cotationFacultative = typeSite === 'SALLE';

  if (!ouvert) {
    return (
      <button
        onClick={() => setOuvert(true)}
        className="bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-fonce"
      >
        Ajouter une ligne
      </button>
    );
  }

  return (
    <form action={envoyer} className="flex flex-col gap-4">
      <Segments
        nom="discipline"
        legende="Discipline"
        options={disciplines}
        valeur={discipline}
        onChange={setDiscipline}
      />
      <input
        name="nom"
        aria-label="Nom de la ligne"
        placeholder={discipline === 'BLOC' ? 'La Marie-Rose' : 'Le pilier ouest'}
        required
        maxLength={100}
        className="h-14 champ text-lg"
      />
      {secteurs.length > 1 ? (
        <div className="relative">
          <select
            name="secteurId"
            aria-label="Secteur"
            className="h-14 champ appearance-none pr-12 text-lg"
          >
            {secteurs.map((secteur) => (
              <option key={secteur.id} value={secteur.id}>
                {secteur.nom}
              </option>
            ))}
          </select>
          <Chevron className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-gris" />
        </div>
      ) : (
        <input type="hidden" name="secteurId" value={secteurs[0].id} />
      )}

      <fieldset
        key={discipline}
        className={`grid gap-2 ${discipline === 'BLOC' ? 'grid-cols-5' : 'grid-cols-6'}`}
      >
        <legend className="mb-2 text-sm text-gris">
          {cotationFacultative ? 'Cotation, si la salle en donne une' : 'Cotation'}
        </legend>
        {echelle(discipline).map((cotation) => (
          <label
            key={cotation}
            className="bouton h-11 rounded-xl border border-trait bg-white font-chiffres text-lg has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="cotation"
              value={cotation}
              required={!cotationFacultative}
              className="sr-only"
            />
            {cotation}
          </label>
        ))}
      </fieldset>

      <details className="group rounded-2xl border border-trait bg-white">
        <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-4 text-gris [&::-webkit-details-marker]:hidden">
          Plus d’infos
          <Chevron className="size-5 transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-3 border-t border-trait p-4">
          {discipline === 'BLOC' ? (
            <>
              <label className="flex h-11 items-center gap-3">
                <input type="checkbox" name="departAssis" className="size-5 accent-accent" />
                Départ assis
              </label>
              <div className="flex gap-3">
                <input
                  name="circuitCouleur"
                  aria-label="Couleur du circuit"
                  placeholder="Circuit (orange, bleu…)"
                  maxLength={30}
                  className="h-12 champ flex-1"
                />
                <input
                  name="circuitNumero"
                  aria-label="Numéro dans le circuit"
                  placeholder="N°"
                  maxLength={10}
                  className="h-12 champ w-20"
                />
              </div>
            </>
          ) : (
            <input
              name="degaines"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              aria-label="Nombre de dégaines"
              placeholder="Dégaines"
              className="h-12 champ"
            />
          )}
          <input
            name="hauteur"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            aria-label="Hauteur en mètres"
            placeholder="Hauteur en mètres"
            className="h-12 champ"
          />
        </div>
      </details>

      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
      {etat.ajoute && !etat.erreur && (
        <p role="status" className="text-sm text-ok">
          {etat.ajoute} ajoutée.
        </p>
      )}
      <button
        disabled={enCours}
        className="bouton h-14 rounded-2xl bg-accent text-lg text-white active:bg-accent-fonce"
      >
        Ajouter la ligne
      </button>
      <button
        type="button"
        onClick={() => setOuvert(false)}
        className="bouton h-12 rounded-2xl font-normal text-gris active:bg-trait"
      >
        Fermer
      </button>
    </form>
  );
}
