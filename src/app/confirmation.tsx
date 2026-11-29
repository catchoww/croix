'use client';

import { useState } from 'react';

// Ce qui ne se rattrape pas demande un second geste, sur place plutôt que dans une fenêtre du
// navigateur. Sans onConfirmer, le bouton envoie le formulaire qui l'entoure.
export function Confirmation({
  libelle,
  question,
  confirmer,
  onConfirmer,
}: {
  libelle: string;
  question: string;
  confirmer: string;
  onConfirmer?: () => void;
}) {
  const [ouverte, setOuverte] = useState(false);

  if (!ouverte) {
    return (
      <button
        type="button"
        onClick={() => setOuverte(true)}
        className="bouton h-11 self-start rounded-xl px-3 font-normal text-erreur active:bg-erreur-pale"
      >
        {libelle}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={libelle}
      className="flex flex-col gap-3 rounded-2xl bg-erreur-pale p-4"
    >
      <p className="text-sm text-erreur">{question}</p>
      <div className="flex gap-2">
        <button
          type={onConfirmer ? 'button' : 'submit'}
          onClick={onConfirmer}
          className="bouton h-11 flex-1 rounded-xl bg-erreur text-white"
        >
          {confirmer}
        </button>
        <button
          type="button"
          autoFocus
          onClick={() => setOuverte(false)}
          className="bouton h-11 flex-1 rounded-xl bg-surface text-encre"
        >
          Annuler
        </button>
      </div>
    </div>
  );
}
