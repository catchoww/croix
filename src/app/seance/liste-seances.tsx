'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { typesSite, type TypeSite } from '@/domaine/schemas';
import {
  creerSeance,
  creerSite,
  listerSeances,
  listerSites,
  listerTentatives,
  type SeanceLocale,
  type SiteLocal,
  type TentativeLocale,
} from '@/hors-ligne/base';
import type { Synchro } from '@/hors-ligne/use-synchro';
import { AvisLectureSeule } from '../avis-lecture-seule';
import { BarreNavigation } from '../barre-navigation';
import { Chevron } from '../chevron';
import { aujourdhui, jourDe, moisLong } from '../dates';
import { libellesType } from '../libelles';
import { EtatSynchro } from './etat-synchro';
import { allerA, sansRequete } from './navigation';

type Compte = { lignes: number; croix: number };

function compter(tentatives: TentativeLocale[]) {
  const parSeance = new Map<string, Compte>();
  for (const tentative of tentatives) {
    const compte = parSeance.get(tentative.seanceId) ?? { lignes: 0, croix: 0 };
    compte.lignes++;
    if (tentative.enchainee) compte.croix++;
    parSeance.set(tentative.seanceId, compte);
  }
  return parSeance;
}

// les séances arrivent de la plus récente à la plus ancienne, l'ordre se garde dans chaque mois
function parMois(seances: SeanceLocale[]) {
  const mois = new Map<string, SeanceLocale[]>();
  for (const seance of seances) {
    const cle = seance.date.slice(0, 7);
    mois.set(cle, [...(mois.get(cle) ?? []), seance]);
  }
  return [...mois];
}

function contenu(compte: Compte | undefined) {
  if (!compte) return 'aucune ligne';
  return `${compte.lignes} ${compte.lignes > 1 ? 'lignes' : 'ligne'}, ${compte.croix} croix`;
}

export function ListeSeances({
  synchro,
  siteDemande,
}: {
  synchro: Synchro;
  // le site d'où l'on vient, par « Séance ici »
  siteDemande: string | null;
}) {
  const { versionDonnees, synchroniser, lectureSeule } = synchro;
  const [sites, setSites] = useState<SiteLocal[]>([]);
  const [seances, setSeances] = useState<SeanceLocale[]>([]);
  const [comptes, setComptes] = useState(new Map<string, Compte>());
  const [siteChoisi, setSiteChoisi] = useState(siteDemande ?? '');
  const [nomSite, setNomSite] = useState('');
  const [typeSite, setTypeSite] = useState<TypeSite>('BLOC');

  async function recharger() {
    const [sitesLocaux, seancesLocales] = await Promise.all([listerSites(), listerSeances()]);
    setSites(sitesLocaux);
    setSeances(seancesLocales);
  }

  useEffect(() => {
    let affichee = true;
    Promise.all([listerSites(), listerSeances(), listerTentatives()]).then(
      ([sitesLocaux, seancesLocales, tentatives]) => {
        if (!affichee) return;
        setSites(sitesLocaux);
        setSeances(seancesLocales);
        setComptes(compter(tentatives));
      },
    );
    return () => {
      affichee = false;
    };
  }, [versionDonnees]);

  const siteId = sites.some((site) => site.id === siteChoisi) ? siteChoisi : (sites[0]?.id ?? '');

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
    const seance = { id: crypto.randomUUID(), siteId, date: aujourdhui() };
    await creerSeance(seance);
    synchroniser();
    allerA(`/seance?id=${seance.id}`);
  }

  const nomDuSite = (id: string) => sites.find((site) => site.id === id)?.nom ?? 'Site inconnu';

  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pt-8 pb-32 lg:max-w-2xl lg:pt-10 lg:pb-16">
        <header className="flex flex-col gap-4">
          <h1 className="titre-page">Séance</h1>
          <EtatSynchro synchro={synchro} />
        </header>

        {lectureSeule ? (
          <AvisLectureSeule>
            Compte démo : ouvre une séance pour voir son détail. Rien ne peut y être ajouté.
          </AvisLectureSeule>
        ) : (
          <>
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
                className="bouton h-16 rounded-2xl bg-accent text-xl text-sur-accent active:bg-accent-presse"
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
                className="grid grid-cols-3 gap-1 rounded-2xl bg-releve p-1"
              >
                {typesSite.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTypeSite(type)}
                    aria-pressed={typeSite === type}
                    className="bouton h-12 rounded-xl font-normal text-gris aria-pressed:bg-pastille aria-pressed:font-medium aria-pressed:text-encre aria-pressed:shadow-sm"
                  >
                    {libellesType[type]}
                  </button>
                ))}
              </div>
              <button className="bouton h-14 rounded-2xl bg-surface text-lg active:bg-releve">
                Ajouter le site
              </button>
            </form>
          </>
        )}

        <section className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-medium">Séances sur cet appareil</h2>
            {seances.length > 0 && (
              <span className="font-chiffres text-xl font-semibold text-gris">
                {seances.length}
              </span>
            )}
          </div>
          {seances.length === 0 ? (
            <p className="text-gris">Ta première séance apparaîtra ici.</p>
          ) : (
            parMois(seances).map(([mois, duMois]) => (
              <div key={mois} className="flex flex-col gap-2">
                <h3 className="flex items-baseline justify-between text-sm text-gris">
                  <span className="capitalize">{moisLong(mois)}</span>
                  {duMois.length > 1 ? `${duMois.length} séances` : '1 séance'}
                </h3>
                <ul className="divide-y divide-trait groupe">
                  {duMois.map((seance) => {
                    const jour = jourDe(seance.date);
                    return (
                      <li key={seance.id}>
                        <Link
                          href={`/seance?id=${seance.id}`}
                          prefetch={false}
                          onClick={sansRequete}
                          className="flex items-center gap-4 px-4 py-3 active:bg-releve"
                        >
                          <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-pale text-accent-fonce">
                            <span className="font-chiffres text-2xl leading-none font-semibold">
                              {jour.numero}
                            </span>
                            <span className="text-[11px] leading-tight">
                              {jour.semaine.slice(0, 3)}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{nomDuSite(seance.siteId)}</p>
                            <p className="text-sm text-gris">{contenu(comptes.get(seance.id))}</p>
                          </div>
                          <Chevron className="size-5 shrink-0 -rotate-90 text-gris" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </section>
      </main>
      <BarreNavigation ecran="seance" />
    </>
  );
}
