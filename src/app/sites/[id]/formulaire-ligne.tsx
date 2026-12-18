'use client';

import { useActionState, useState } from 'react';
import type { Discipline } from '@/domaine/cotations';
import type { TypeSite } from '@/domaine/schemas';
import { ChampsLigne, valeursSaisies, type ValeursLigne } from '../../champs-ligne';
import { IconePlus } from '../../icones';
import { libellesDiscipline } from '../../libelles';
import { Segments } from '../../segments';
import { ajouterLigne, type EtatFormulaire } from '../actions';

const disciplines = (['BLOC', 'VOIE'] as const).map((discipline) => ({
  valeur: discipline,
  libelle: libellesDiscipline[discipline],
}));

type Etat = EtatFormulaire & { saisie?: ValeursLigne };

export function FormulaireLigne({
  secteurs,
  secteurId,
  typeSite,
  ouvertAuDepart,
}: {
  secteurs: { id: string; nom: string }[];
  secteurId: string;
  typeSite: TypeSite;
  ouvertAuDepart: boolean;
}) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: Etat, formData: FormData): Promise<Etat> => {
      const suivant = await ajouterLigne(precedent, formData);
      return suivant.erreur ? { ...suivant, saisie: valeursSaisies(formData) } : suivant;
    },
    {},
  );
  const [discipline, setDiscipline] = useState<Discipline>(
    typeSite === 'FALAISE' ? 'VOIE' : 'BLOC',
  );
  const cotationFacultative = typeSite === 'SALLE';

  if (!ouvert) {
    return (
      <button
        onClick={() => setOuvert(true)}
        className="bouton h-12 rounded-2xl bg-surface active:bg-releve lg:hover:bg-releve"
      >
        <IconePlus className="size-5" />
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
      <ChampsLigne
        discipline={discipline}
        secteurs={secteurs}
        cotationRequise={!cotationFacultative}
        valeurs={etat.saisie}
        secteurParDefaut={secteurId}
      />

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
        className="bouton h-14 rounded-2xl bg-accent text-lg text-sur-accent active:bg-accent-presse"
      >
        Ajouter la ligne
      </button>
      <button
        type="button"
        onClick={() => setOuvert(false)}
        className="bouton h-12 rounded-2xl font-normal text-gris active:bg-releve"
      >
        Fermer
      </button>
    </form>
  );
}
