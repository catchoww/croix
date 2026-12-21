'use client';

import { useState, type FormEvent } from 'react';
import type { Discipline } from '@/domaine/cotations';
import {
  ligneSchema,
  nomSecteurGeneral,
  type CouleurPrises,
  type TypeSite,
} from '@/domaine/schemas';
import type { NouvelleLigne, SecteurLocal, SiteLocal } from '@/hors-ligne/base';
import { Chevron } from '../chevron';
import { ChoixPrises } from '../choix-prises';
import { GrilleCotations } from '../grille-cotations';
import { libellesDiscipline } from '../libelles';
import { Segments } from '../segments';

const disciplines = (['BLOC', 'VOIE'] as const).map((discipline) => ({
  valeur: discipline,
  libelle: libellesDiscipline[discipline],
}));

const CLE_DISCIPLINE = 'croix:discipline-en-salle';

// bloc sur un site de bloc, voie en falaise, et en salle la dernière utilisée sur ce téléphone
export function disciplineProposee(type: TypeSite): Discipline {
  if (type !== 'SALLE') return type === 'FALAISE' ? 'VOIE' : 'BLOC';
  try {
    return localStorage.getItem(CLE_DISCIPLINE) === 'VOIE' ? 'VOIE' : 'BLOC';
  } catch {
    return 'BLOC';
  }
}

export function retenirDiscipline(type: TypeSite, discipline: Discipline) {
  if (type !== 'SALLE') return;
  try {
    localStorage.setItem(CLE_DISCIPLINE, discipline);
  } catch {
    // stockage bloqué, en navigation privée par exemple : la salle reproposera le bloc
  }
}

export function CreationLigne({
  site,
  secteurs,
  nomPropose,
  libelleAnnuler,
  onCreer,
  onAnnuler,
}: {
  site: SiteLocal;
  secteurs: SecteurLocal[];
  nomPropose: string;
  libelleAnnuler: string;
  onCreer: (ligne: NouvelleLigne, secteur?: SecteurLocal) => void;
  onAnnuler: () => void;
}) {
  const [discipline, setDiscipline] = useState(() => disciplineProposee(site.type));
  const [nom, setNom] = useState(nomPropose);
  const [cotation, setCotation] = useState<string | null>(null);
  const [prises, setPrises] = useState<CouleurPrises | null>(null);
  const [secteurId, setSecteurId] = useState(secteurs[0]?.id ?? '');
  const [erreur, setErreur] = useState<string>();

  function creer(event: FormEvent) {
    event.preventDefault();
    // un site créé avant les secteurs n'en a aucun : la ligne arrive avec son secteur Général
    const secteur =
      secteurs.length === 0
        ? { id: crypto.randomUUID(), siteId: site.id, nom: nomSecteurGeneral }
        : undefined;
    const ligne = ligneSchema(site.type).safeParse({
      id: crypto.randomUUID(),
      secteurId: secteur?.id ?? secteurId,
      discipline,
      nom,
      cotation,
      couleurPrises: prises,
    });
    if (!ligne.success) {
      setErreur(ligne.error.issues[0].message);
      return;
    }
    retenirDiscipline(site.type, discipline);
    onCreer(ligne.data, secteur);
  }

  return (
    <form onSubmit={creer} className="flex flex-col gap-4">
      <h2 className="text-lg font-medium">Nouvelle ligne</h2>
      <Segments
        nom="discipline-nouvelle-ligne"
        legende="Discipline"
        options={disciplines}
        valeur={discipline}
        onChange={(choisie) => {
          setDiscipline(choisie);
          setCotation(null);
        }}
      />
      <input
        value={nom}
        onChange={(event) => setNom(event.target.value)}
        aria-label="Nom de la ligne"
        placeholder={discipline === 'BLOC' ? 'La Marie-Rose' : 'Le pilier ouest'}
        required
        maxLength={100}
        className="h-14 champ text-lg"
      />
      {secteurs.length > 1 && (
        <div className="relative">
          <select
            value={secteurId}
            onChange={(event) => setSecteurId(event.target.value)}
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
      )}
      <GrilleCotations
        nom="cotation-nouvelle-ligne"
        discipline={discipline}
        requise={site.type !== 'SALLE'}
        valeur={cotation}
        onChange={setCotation}
      />
      {site.type === 'SALLE' && (
        <ChoixPrises nom="prises-nouvelle-ligne" valeur={prises} onChange={setPrises} />
      )}
      {erreur && (
        <p role="alert" className="text-sm text-erreur">
          {erreur}
        </p>
      )}
      <button className="bouton h-14 rounded-2xl bg-accent text-lg text-sur-accent active:bg-accent-presse">
        Créer et ajouter
      </button>
      <button
        type="button"
        onClick={onAnnuler}
        className="bouton h-12 rounded-2xl font-normal text-gris active:bg-releve"
      >
        {libelleAnnuler}
      </button>
    </form>
  );
}
