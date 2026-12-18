'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import type { Filtres } from '@/domaine/carnet';
import { echelle, type Discipline } from '@/domaine/cotations';
import { styles } from '@/domaine/schemas';
import { Chevron } from '../chevron';
import { libellesStyle } from '../libelles';

type Option = [valeur: string, libelle: string];

export function FiltresCarnet({
  filtres,
  vue,
  sites,
}: {
  filtres: Filtres;
  // croix ou répétitions : choisi à côté, gardé quand on filtre
  vue?: string;
  sites: { id: string; nom: string }[];
}) {
  const router = useRouter();
  const [discipline, setDiscipline] = useState<Discipline | ''>(filtres.discipline ?? '');
  const actifs = Object.values(filtres).filter(Boolean).length;

  // une option vide ne laisse rien dans l'URL : /carnet?discipline=BLOC plutôt que ?discipline=BLOC&site=
  function filtrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parametres = new URLSearchParams();
    for (const [cle, valeur] of new FormData(event.currentTarget)) {
      if (typeof valeur === 'string' && valeur) parametres.set(cle, valeur);
    }
    const requete = parametres.toString();
    router.push(requete ? `/carnet?${requete}` : '/carnet');
  }

  const cotations: Option[] = discipline
    ? echelle(discipline).map((cotation) => [cotation, cotation])
    : [];
  const memeDiscipline = filtres.discipline === discipline;

  return (
    <details open={actifs > 0} className="group rounded-2xl bg-surface">
      <summary className="flex h-13 cursor-pointer list-none items-center justify-between px-4 [&::-webkit-details-marker]:hidden">
        <span>
          Filtres
          {actifs > 0 && <span className="ml-2 font-chiffres text-lg font-semibold">{actifs}</span>}
        </span>
        <Chevron className="size-5 text-gris transition-transform group-open:rotate-180" />
      </summary>
      <form onSubmit={filtrer} className="flex flex-col gap-3 border-t border-trait p-4">
        {vue && <input type="hidden" name="vue" value={vue} />}
        <Choix
          nom="discipline"
          libelle="Discipline"
          valeur={discipline}
          onChange={(valeur) => setDiscipline(valeur as Discipline | '')}
          options={[
            ['', 'Bloc et voie'],
            ['BLOC', 'Bloc'],
            ['VOIE', 'Voie'],
          ]}
        />
        {discipline && (
          <div className="flex gap-3">
            <Choix
              key={`min-${discipline}`}
              nom="min"
              libelle="Cotation minimale"
              defaut={memeDiscipline ? filtres.min : ''}
              options={[['', 'Mini'], ...cotations]}
            />
            <Choix
              key={`max-${discipline}`}
              nom="max"
              libelle="Cotation maximale"
              defaut={memeDiscipline ? filtres.max : ''}
              options={[['', 'Maxi'], ...cotations]}
            />
          </div>
        )}
        <Choix
          nom="site"
          libelle="Site"
          defaut={filtres.site}
          options={[['', 'Tous les sites'], ...sites.map(({ id, nom }): Option => [id, nom])]}
        />
        <Choix
          nom="style"
          libelle="Style"
          defaut={filtres.style}
          options={[
            ['', 'Tous les styles'],
            ...styles.map((style): Option => [style, libellesStyle[style]]),
          ]}
        />
        <Choix
          nom="periode"
          libelle="Période"
          defaut={filtres.periode}
          options={[
            ['', 'Depuis le début'],
            ['30j', '30 derniers jours'],
            ['12m', '12 derniers mois'],
          ]}
        />
        <button className="bouton h-12 rounded-2xl bg-accent text-sur-accent active:bg-accent-presse">
          Filtrer
        </button>
        {actifs > 0 && (
          <Link
            href={vue ? `/carnet?vue=${vue}` : '/carnet'}
            className="bouton h-11 rounded-2xl font-normal text-gris active:bg-releve"
          >
            Tout afficher
          </Link>
        )}
      </form>
    </details>
  );
}

function Choix({
  nom,
  libelle,
  options,
  valeur,
  defaut,
  onChange,
}: {
  nom: string;
  libelle: string;
  options: Option[];
  valeur?: string;
  defaut?: string;
  onChange?: (valeur: string) => void;
}) {
  return (
    <label className="relative flex-1">
      <span className="sr-only">{libelle}</span>
      <select
        name={nom}
        value={valeur}
        defaultValue={valeur === undefined ? (defaut ?? '') : undefined}
        onChange={onChange && ((event) => onChange(event.target.value))}
        className="h-12 champ appearance-none pr-10"
      >
        {options.map(([valeurOption, libelleOption]) => (
          <option key={valeurOption} value={valeurOption}>
            {libelleOption}
          </option>
        ))}
      </select>
      <Chevron className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-gris" />
    </label>
  );
}
