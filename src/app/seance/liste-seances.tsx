'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { typesSite, type TypeSite } from '@/domaine/schemas';
import {
  creerSeance,
  creerSite,
  listerSeances,
  listerSites,
  type SeanceLocale,
  type SiteLocal,
} from '@/hors-ligne/base';
import type { Synchro } from '@/hors-ligne/use-synchro';
import { Chevron } from '../chevron';
import { aujourdhui, jourDe } from '../dates';
import { libellesType } from '../libelles';
import { Retour } from '../retour';
import { EtatSynchro } from './etat-synchro';

export function ListeSeances({ synchro }: { synchro: Synchro }) {
  const { versionDonnees, synchroniser } = synchro;
  const [sites, setSites] = useState<SiteLocal[]>([]);
  const [seances, setSeances] = useState<SeanceLocale[]>([]);
  const [siteChoisi, setSiteChoisi] = useState('');
  const [nomSite, setNomSite] = useState('');
  const [typeSite, setTypeSite] = useState<TypeSite>('BLOC');

  async function recharger() {
    const [sitesLocaux, seancesLocales] = await Promise.all([listerSites(), listerSeances()]);
    setSites(sitesLocaux);
    setSeances(seancesLocales);
  }

  useEffect(() => {
    let affichee = true;
    Promise.all([listerSites(), listerSeances()]).then(([sitesLocaux, seancesLocales]) => {
      if (!affichee) return;
      setSites(sitesLocaux);
      setSeances(seancesLocales);
    });
    return () => {
      affichee = false;
    };
  }, [versionDonnees]);

  const siteId = siteChoisi || sites[0]?.id || '';

  async function ajouterSite(event: FormEvent) {
    event.preventDefault();
    const site = { id: crypto.randomUUID(), nom: nomSite.trim(), type: typeSite };
    await creerSite(site);
    setNomSite('');
    setSiteChoisi(site.id);
    await recharger();
    synchroniser();
  }

  async function commencer(event: FormEvent) {
    event.preventDefault();
    await creerSeance({ id: crypto.randomUUID(), siteId, date: aujourdhui() });
    await recharger();
    synchroniser();
  }

  const nomDuSite = (id: string) => sites.find((site) => site.id === id)?.nom ?? 'Site inconnu';

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pt-4 pb-10">
      <header className="flex flex-col gap-4">
        <Retour href="/">Accueil</Retour>
        <h1 className="text-3xl font-medium tracking-tight">Séance</h1>
        <EtatSynchro synchro={synchro} />
      </header>

      <form onSubmit={commencer} className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Commencer une séance</h2>
        {sites.length === 0 ? (
          <p className="text-gris">Ajoute d’abord un site.</p>
        ) : (
          <div className="relative">
            <select
              value={siteId}
              onChange={(event) => setSiteChoisi(event.target.value)}
              aria-label="Site"
              className="h-14 champ appearance-none pr-12 text-lg"
            >
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.nom} ({libellesType[site.type]})
                </option>
              ))}
            </select>
            <Chevron className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-gris" />
          </div>
        )}
        <button
          disabled={!siteId}
          className="bouton h-16 rounded-2xl bg-accent text-xl text-white active:bg-accent-fonce"
        >
          Commencer
        </button>
      </form>

      <form onSubmit={ajouterSite} className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Nouveau site</h2>
        <input
          value={nomSite}
          onChange={(event) => setNomSite(event.target.value)}
          aria-label="Nom du site"
          placeholder="Cuvier, Apremont, la salle du coin…"
          required
          maxLength={100}
          className="h-14 champ text-lg"
        />
        <div
          role="group"
          aria-label="Type de site"
          className="grid grid-cols-3 gap-1 rounded-2xl border border-trait bg-white p-1"
        >
          {typesSite.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeSite(type)}
              aria-pressed={typeSite === type}
              className="bouton h-12 rounded-xl font-normal text-gris aria-pressed:bg-accent-pale aria-pressed:font-medium aria-pressed:text-accent-fonce"
            >
              {libellesType[type]}
            </button>
          ))}
        </div>
        <button className="bouton h-14 rounded-2xl border border-trait bg-white text-lg active:bg-craie">
          Ajouter le site
        </button>
      </form>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-medium">Séances sur ce téléphone</h2>
          {seances.length > 0 && (
            <span className="font-chiffres text-xl font-semibold text-gris">{seances.length}</span>
          )}
        </div>
        {seances.length === 0 ? (
          <p className="text-gris">Ta première séance apparaîtra ici.</p>
        ) : (
          <ul className="border-t border-trait">
            {seances.map((seance) => {
              const jour = jourDe(seance.date);
              return (
                <li key={seance.id} className="flex items-center gap-4 border-b border-trait py-3">
                  <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-pale text-accent-fonce">
                    <span className="font-chiffres text-2xl leading-none font-semibold">
                      {jour.numero}
                    </span>
                    <span className="text-[11px] leading-tight">{jour.mois}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate">{nomDuSite(seance.siteId)}</p>
                    <p className="text-sm text-gris first-letter:uppercase">{jour.semaine}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
