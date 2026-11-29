'use client';

import { useEffect, useRef, useState } from 'react';
import { cotationsVoie, laPlusDure } from '@/domaine/cotations';
import { Chevron } from './chevron';
import { GrilleCotations } from './grille-cotations';

const LONGUEURS_MAX = 30;

// La cotation d'une voie : une seule dans la grille, ou une par longueur pour une grande voie,
// qui prend alors celle de sa longueur la plus dure
export function ChoixLongueurs({
  cotation,
  longueurs: depart = [],
  requise,
}: {
  cotation?: string | null;
  longueurs?: string[];
  requise: boolean;
}) {
  const [grande, setGrande] = useState(depart.length > 1);
  const [longueurs, setLongueurs] = useState(depart.length > 1 ? depart : ['', '']);
  const caseRef = useRef<HTMLInputElement>(null);

  // Après un envoi, React remet le formulaire à zéro : les menus contrôlés reviendraient à la
  // première cotation sans que l'état suive. On repart donc des valeurs reçues, vides après
  // un ajout, celles saisies après une erreur.
  const [remise, setRemise] = useState(false);
  if (remise) {
    setRemise(false);
    setGrande(depart.length > 1);
    setLongueurs(depart.length > 1 ? depart : ['', '']);
  }
  useEffect(() => {
    const formulaire = caseRef.current?.form;
    if (!formulaire) return;
    const remettre = () => setRemise(true);
    formulaire.addEventListener('reset', remettre);
    return () => formulaire.removeEventListener('reset', remettre);
  }, []);
  const choisies = longueurs.filter(Boolean);
  const plusDure = choisies.length === longueurs.length ? laPlusDure('VOIE', choisies) : undefined;

  const changer = (index: number, valeur: string) =>
    setLongueurs(longueurs.map((avant, i) => (i === index ? valeur : avant)));

  return (
    <>
      <label className="flex h-11 items-center gap-3">
        <input
          ref={caseRef}
          type="checkbox"
          checked={grande}
          onChange={(event) => setGrande(event.target.checked)}
          className="size-5 accent-accent"
        />
        Grande voie, en plusieurs longueurs
      </label>

      {grande ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm text-gris">
            Cotation de chaque longueur, du bas vers le haut
          </legend>
          <ol className="flex flex-col gap-2">
            {longueurs.map((valeur, index) => (
              <li key={index} className="flex items-center gap-3">
                <span className="w-9 font-chiffres text-xl font-semibold text-gris">
                  L{index + 1}
                </span>
                <div className="relative flex-1">
                  <select
                    name="longueurs"
                    required
                    aria-label={`Cotation de la longueur ${index + 1}`}
                    value={valeur}
                    onChange={(event) => changer(index, event.target.value)}
                    className="h-12 champ appearance-none pr-12 font-chiffres text-lg"
                  >
                    <option value="" disabled>
                      Cotation
                    </option>
                    {cotationsVoie.map((cotation) => (
                      <option key={cotation}>{cotation}</option>
                    ))}
                  </select>
                  <Chevron className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-gris" />
                </div>
                <button
                  type="button"
                  aria-label={`Retirer la longueur ${index + 1}`}
                  disabled={longueurs.length <= 2}
                  onClick={() => setLongueurs(longueurs.filter((_, i) => i !== index))}
                  className="bouton size-12 shrink-0 rounded-2xl text-gris active:bg-releve"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
                    <path
                      d="m7 7 10 10M17 7 7 17"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={longueurs.length >= LONGUEURS_MAX}
            onClick={() => setLongueurs([...longueurs, ''])}
            className="bouton h-12 rounded-2xl border border-dashed border-accent/50 text-accent-fonce active:bg-accent-pale"
          >
            Ajouter une longueur
          </button>
          <input type="hidden" name="cotation" value={plusDure ?? ''} />
          <p className="text-sm text-gris">
            {plusDure
              ? `Cotation de la voie : ${plusDure}, sa longueur la plus dure.`
              : 'La voie prendra la cotation de sa longueur la plus dure.'}
          </p>
        </fieldset>
      ) : (
        <GrilleCotations nom="cotation" discipline="VOIE" requise={requise} defaut={cotation} />
      )}
    </>
  );
}
