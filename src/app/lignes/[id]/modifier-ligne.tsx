'use client';

import { useActionState, useState } from 'react';
import type { Discipline } from '@/domaine/cotations';
import { ChampsLigne, valeursSaisies, type ValeursLigne } from '../../champs-ligne';
import { modifierLigne, type EtatFormulaire } from '../../sites/actions';

type Etat = EtatFormulaire & { saisie?: ValeursLigne };

type Proprietes = {
  ligne: ValeursLigne & { id: string; discipline: Discipline };
  secteurs: { id: string; nom: string }[];
  cotationRequise: boolean;
};

export function ModifierLigne(proprietes: Proprietes) {
  const [ouvert, setOuvert] = useState(false);
  const [modifiee, setModifiee] = useState(false);

  if (!ouvert) {
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setOuvert(true);
            setModifiee(false);
          }}
          className="bouton h-12 rounded-2xl border border-trait bg-surface active:bg-releve"
        >
          Modifier la ligne
        </button>
        {modifiee && (
          <p role="status" className="text-sm text-ok">
            Ligne modifiée.
          </p>
        )}
      </div>
    );
  }

  return (
    <Edition
      {...proprietes}
      onFermer={(enregistree) => {
        setOuvert(false);
        setModifiee(enregistree);
      }}
    />
  );
}

function Edition({
  ligne,
  secteurs,
  cotationRequise,
  onFermer,
}: Proprietes & { onFermer: (enregistree: boolean) => void }) {
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: Etat, formData: FormData): Promise<Etat> => {
      const suivant = await modifierLigne(precedent, formData);
      if (!suivant.erreur) onFermer(true);
      return { ...suivant, saisie: valeursSaisies(formData) };
    },
    {},
  );

  return (
    <form action={envoyer} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={ligne.id} />
      <ChampsLigne
        discipline={ligne.discipline}
        secteurs={secteurs}
        cotationRequise={cotationRequise}
        valeurs={etat.saisie ?? ligne}
      />
      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
      <div className="flex gap-2">
        <button
          disabled={enCours}
          className="bouton h-14 flex-1 rounded-2xl bg-accent text-lg text-white active:bg-accent-presse"
        >
          Enregistrer
        </button>
        <button
          type="button"
          onClick={() => onFermer(false)}
          className="bouton h-14 flex-1 rounded-2xl border border-trait bg-surface text-lg active:bg-releve"
        >
          Annuler
        </button>
      </div>
    </form>
  );
}
