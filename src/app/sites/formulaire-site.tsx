'use client';

import { useActionState, useState } from 'react';
import { typesSite, type TypeSite } from '@/domaine/schemas';
import type { Spot } from '@/domaine/spots';
import { IconeSites } from '../icones';
import { libellesType } from '../libelles';
import { Segments } from '../segments';
import { ajouterSite } from './actions';
import { SpotsProches } from './spots-proches';

export function FormulaireSite({ dejaLa }: { dejaLa: string[] }) {
  const [etat, envoyer, enCours] = useActionState(ajouterSite, {});
  const [nom, setNom] = useState('');
  const [type, setType] = useState<TypeSite>('BLOC');
  const [spot, setSpot] = useState<Spot | null>(null);
  // une salle n'a pas de carte
  const place = type === 'SALLE' ? null : spot;

  return (
    <div className="flex flex-col gap-6">
      <SpotsProches
        dejaLa={dejaLa}
        onChoisir={(choisi) => {
          setSpot(choisi);
          setNom(choisi.nom);
          setType(choisi.type);
        }}
      />
      <form action={envoyer} className="flex flex-col gap-3">
        <label htmlFor="nom-du-site" className="-mb-1 text-sm text-gris">
          Nom du site
        </label>
        <input
          id="nom-du-site"
          name="nom"
          value={nom}
          onChange={(evenement) => setNom(evenement.target.value)}
          placeholder="Cuvier, Apremont, la salle du coin…"
          required
          maxLength={100}
          className="h-14 champ text-lg"
        />
        <Segments
          nom="type"
          legende="Type de site"
          options={typesSite.map((valeur) => ({ valeur, libelle: libellesType[valeur] }))}
          valeur={type}
          onChange={setType}
        />
        {place && (
          <p className="flex items-center gap-2 text-sm text-gris">
            <IconeSites className="size-5 shrink-0" />
            <span className="flex-1">Placé sur la carte par OpenStreetMap</span>
            <input type="hidden" name="lat" value={place.lat} />
            <input type="hidden" name="lng" value={place.lng} />
            <button
              type="button"
              onClick={() => setSpot(null)}
              className="-mr-3 bouton h-11 rounded-xl px-3 font-normal active:bg-surface"
            >
              Retirer
            </button>
          </p>
        )}
        {etat.erreur && (
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
        )}
        <button
          disabled={enCours}
          className="bouton h-14 rounded-2xl bg-surface text-lg active:bg-releve"
        >
          Ajouter le site
        </button>
      </form>
    </div>
  );
}
