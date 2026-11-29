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

// date du téléphone et pas UTC : une séance commencée à 23 h reste sur le bon jour
function aujourdhui() {
  const maintenant = new Date();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${maintenant.getFullYear()}-${mois}-${jour}`;
}

function dateLisible(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

export function SeanceHorsLigne() {
  const { etat, enAttente, refusees, synchroniser } = useSynchro();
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
  }, []);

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
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 p-4">
      <header className="flex flex-col gap-2">
        <Link href="/" className="self-start underline">
          Accueil
        </Link>
        <h1 className="text-4xl font-black">Séance</h1>
        <div className="flex items-center justify-between gap-3 rounded-xl bg-stone-100 p-3">
          <p>
            {libellesEtat[etat]}
            {enAttente.length > 0 && ` · ${enAttente.length} en attente`}
          </p>
          <button onClick={synchroniser} className="h-11 rounded-lg border-2 border-stone-800 px-3">
            Envoyer
          </button>
        </div>
        {refusees.length > 0 && (
          <ul className="rounded-xl border-2 border-red-700 p-3 text-red-800">
            {refusees.map((operation) => (
              <li key={operation.numero}>
                À corriger : {operation.type} refusé, {operation.refusee}
              </li>
            ))}
          </ul>
        )}
      </header>

      <form onSubmit={commencer} className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Commencer une séance</h2>
        {sites.length === 0 ? (
          <p>Ajoute d’abord un site.</p>
        ) : (
          <select
            value={siteId}
            onChange={(event) => setSiteChoisi(event.target.value)}
            className="h-14 rounded-xl border-2 border-stone-800 bg-white px-3 text-lg"
          >
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.nom} ({libellesType[site.type]})
              </option>
            ))}
          </select>
        )}
        <button
          disabled={!siteId}
          className="h-16 rounded-xl bg-stone-900 text-xl font-bold text-white disabled:opacity-40"
        >
          Commencer
        </button>
      </form>

      <form onSubmit={ajouterSite} className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Nouveau site</h2>
        <input
          value={nomSite}
          onChange={(event) => setNomSite(event.target.value)}
          placeholder="Cuvier, Apremont, la salle du coin…"
          required
          maxLength={100}
          className="h-14 rounded-xl border-2 border-stone-800 px-4 text-lg"
        />
        <div className="grid grid-cols-3 gap-2">
          {typesSite.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTypeSite(type)}
              aria-pressed={typeSite === type}
              className="h-14 rounded-xl border-2 border-stone-800 text-lg aria-pressed:bg-stone-900 aria-pressed:text-white"
            >
              {libellesType[type]}
            </button>
          ))}
        </div>
        <button className="h-14 rounded-xl border-2 border-stone-900 text-lg font-bold">
          Ajouter le site
        </button>
      </form>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-bold">Séances sur ce téléphone</h2>
        {seances.length === 0 ? (
          <p>Aucune séance pour l’instant.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {seances.map((seance) => (
              <li key={seance.id} className="rounded-xl border-2 border-stone-300 p-3">
                <strong>{nomDuSite(seance.siteId)}</strong>, {dateLisible(seance.date)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
