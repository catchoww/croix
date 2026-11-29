'use client';

import Link from 'next/link';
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
import { useSynchro } from '@/hors-ligne/use-synchro';

const libellesType: Record<TypeSite, string> = { FALAISE: 'Falaise', BLOC: 'Bloc', SALLE: 'Salle' };

const libellesEtat = {
  'en-cours': 'Envoi en cours…',
  'a-jour': 'Tout est envoyé',
  'hors-ligne': 'Pas de réseau, envoi au retour',
  'connexion-requise': 'Connecte-toi pour envoyer',
  erreur: 'Le serveur ne répond pas, nouvel essai bientôt',
};

const couleursEtat = {
  'en-cours': 'bg-attente animate-pulse',
  'a-jour': 'bg-ok',
  'hors-ligne': 'bg-attente',
  'connexion-requise': 'bg-erreur',
  erreur: 'bg-erreur',
};

// date du téléphone et pas UTC : une séance commencée à 23 h reste sur le bon jour
function aujourdhui() {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
}

function jourDe(date: string) {
  const jour = new Date(`${date}T12:00:00`);
  return {
    numero: jour.getDate(),
    mois: jour.toLocaleDateString('fr-FR', { month: 'short' }),
    semaine: jour.toLocaleDateString('fr-FR', { weekday: 'long' }),
  };
}

function Chevron({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function SeanceHorsLigne() {
  const { etat, versionDonnees, enAttente, refusees, synchroniser } = useSynchro();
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
        <Link
          href="/"
          className="-ml-2 flex h-11 items-center gap-1 self-start rounded-xl pr-3 pl-1 text-gris active:bg-trait"
        >
          <Chevron className="size-5 rotate-90" />
          Accueil
        </Link>
        <h1 className="text-3xl font-medium tracking-tight">Séance</h1>
        <div className="flex items-center gap-3 rounded-2xl border border-trait bg-white py-2 pr-2 pl-4">
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${couleursEtat[etat]}`}
          />
          <p className="flex-1 text-sm">{libellesEtat[etat]}</p>
          {enAttente.length > 0 && (
            <p className="text-sm text-gris">
              <span className="font-chiffres text-lg font-semibold text-encre">
                {enAttente.length}
              </span>{' '}
              en attente
            </p>
          )}
          <button
            onClick={synchroniser}
            className="bouton h-11 rounded-xl bg-accent-pale px-4 text-accent-fonce active:bg-trait"
          >
            Envoyer
          </button>
        </div>
        {refusees.length > 0 && (
          <ul className="flex flex-col gap-1 rounded-2xl bg-erreur-pale p-4 text-sm text-erreur">
            {refusees.map((operation) => (
              <li key={operation.numero}>
                À corriger : {operation.type} refusé, {operation.refusee}
              </li>
            ))}
          </ul>
        )}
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
