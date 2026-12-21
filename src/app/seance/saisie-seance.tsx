'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  creerLigne,
  enregistrerTentative,
  lireSeance,
  modifierSeance,
  supprimerSeance,
  supprimerTentative,
  versLigneLocale,
  type LigneLocale,
  type NouvelleLigne,
  type SeanceLocale,
  type SeanceLue,
  type SecteurLocal,
  type TentativeLocale,
} from '@/hors-ligne/base';
import type { Synchro } from '@/hors-ligne/use-synchro';
import { AvisLectureSeule } from '../avis-lecture-seule';
import { BarreNavigation } from '../barre-navigation';
import { dateLongue } from '../dates';
import { Nombre } from '../nombre';
import { Retour } from '../retour';
import { AjoutLigne } from './ajout-ligne';
import { CarteTentative } from './carte-tentative';
import { DetailsSeance } from './details-seance';
import { EtatSynchro } from './etat-synchro';
import { allerA, sansRequete } from './navigation';
import { passagesAvant } from './passages';
import { ResumeSeance } from './resume-seance';

function Cadre({ children }: { children: ReactNode }) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-4 pb-10 lg:max-w-6xl lg:px-12 lg:pt-8 lg:pb-16">
        <Retour href="/seance" onClick={sansRequete}>
          Séances
        </Retour>
        {children}
      </main>
      <BarreNavigation ecran="seance" bureauSeulement />
    </>
  );
}

export function SaisieSeance({ id, synchro }: { id: string; synchro: Synchro }) {
  const { versionDonnees, synchroniser, lectureSeule } = synchro;
  // undefined pendant la lecture, null si la séance n'est pas sur ce téléphone
  const [lue, setLue] = useState<SeanceLue | null>();
  // null quand toutes les cartes ont été refermées
  const [ouverte, setOuverte] = useState<string | null>();
  const [echec, setEchec] = useState(false);
  const ecritures = useRef(0);

  useEffect(() => {
    let affichee = true;
    const depart = ecritures.current;
    lireSeance(id).then((resultat) => {
      // une écriture faite pendant la lecture est plus récente que ce qui vient d'être lu
      if (affichee && ecritures.current === depart) setLue(resultat);
    });
    return () => {
      affichee = false;
    };
  }, [id, versionDonnees]);

  const vue = useMemo(() => {
    if (!lue) return null;
    const lignes = new Map(lue.lignes.map((ligne) => [ligne.id, ligne]));
    const notees = lue.tentatives
      .filter((tentative) => tentative.seanceId === id)
      .sort((a, b) => a.creeLe.localeCompare(b.creeLe))
      .flatMap((tentative) => {
        const ligne = lignes.get(tentative.ligneId);
        return ligne ? [{ tentative, ligne }] : [];
      });
    return { notees, passages: passagesAvant(lue) };
  }, [lue, id]);

  // l'écran change tout de suite, IndexedDB et la synchro suivent
  function ecrire(enregistrer: () => Promise<void>) {
    ecritures.current++;
    enregistrer()
      .then(() => synchroniser())
      .catch(() => setEchec(true));
  }

  function modifier(tentative: TentativeLocale, ligne: LigneLocale) {
    setLue(
      (avant) =>
        avant && {
          ...avant,
          tentatives: avant.tentatives.map((autre) =>
            autre.id === tentative.id ? tentative : autre,
          ),
        },
    );
    ecrire(() => enregistrerTentative(tentative, ligne.discipline, 'modifier'));
  }

  function noter(ligne: LigneLocale, avantDeNoter?: () => Promise<void>) {
    const tentative: TentativeLocale = {
      id: crypto.randomUUID(),
      seanceId: id,
      ligneId: ligne.id,
      essais: 1,
      enchainee: false,
      style: null,
      mode: ligne.discipline === 'VOIE' ? 'TETE' : null,
      ressenti: null,
      creeLe: new Date().toISOString(),
    };
    setLue((avant) => avant && { ...avant, tentatives: [...avant.tentatives, tentative] });
    setOuverte(tentative.id);
    ecrire(async () => {
      await avantDeNoter?.();
      await enregistrerTentative(tentative, ligne.discipline, 'creer');
    });
  }

  function retirer(tentative: TentativeLocale) {
    setLue(
      (avant) =>
        avant && {
          ...avant,
          tentatives: avant.tentatives.filter((autre) => autre.id !== tentative.id),
        },
    );
    setOuverte(null);
    ecrire(() => supprimerTentative(tentative.id));
  }

  function modifierLaSeance(seance: SeanceLocale) {
    setLue((avant) => avant && { ...avant, seance });
    ecrire(() => modifierSeance(seance));
  }

  // la liste relit IndexedDB en s'affichant : elle attend que la suppression y soit écrite
  function supprimerLaSeance() {
    ecritures.current++;
    supprimerSeance(id)
      .then(() => {
        synchroniser();
        allerA('/seance');
      })
      .catch(() => setEchec(true));
  }

  function creerPuisNoter(nouvelle: NouvelleLigne, secteur?: SecteurLocal) {
    const ligne = versLigneLocale(nouvelle);
    setLue(
      (avant) =>
        avant && {
          ...avant,
          secteurs: secteur ? [...avant.secteurs, secteur] : avant.secteurs,
          lignes: [...avant.lignes, ligne],
        },
    );
    noter(ligne, () => creerLigne(nouvelle, secteur));
  }

  if (lue === undefined) {
    return (
      <Cadre>
        <p className="text-gris">Chargement de la séance…</p>
      </Cadre>
    );
  }

  if (!lue || !vue) {
    return (
      <Cadre>
        <h1 className="titre-page">Séance introuvable</h1>
        <p className="text-gris">
          Elle n’est pas sur cet appareil. Si elle a été notée ailleurs, elle arrivera à la
          prochaine synchronisation.
        </p>
        <EtatSynchro synchro={synchro} />
      </Cadre>
    );
  }

  const { notees, passages } = vue;
  const dejaFaite = (ligneId: string) =>
    passages.get(ligneId)?.some((passage) => passage.enchainee) ?? false;
  const croix = notees.filter(
    ({ tentative, ligne }) => tentative.enchainee && !dejaFaite(ligne.id),
  ).length;
  const essais = notees.reduce((total, { tentative }) => total + tentative.essais, 0);
  const dansLaSeance = new Set(notees.map(({ ligne }) => ligne.id));
  const ouverteAffichee = ouverte === undefined ? notees.at(-1)?.tentative.id : ouverte;

  return (
    <Cadre>
      <header className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
          <h1 className="titre-page">{lue.site.nom}</h1>
          <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-gris">
            <span className="first-letter:uppercase">{dateLongue(lue.seance.date)}</span>
            {notees.length > 0 && (
              <>
                <span>
                  <Nombre>{notees.length}</Nombre> {notees.length > 1 ? 'lignes' : 'ligne'}
                </span>
                <span>
                  <Nombre>{croix}</Nombre> croix
                </span>
                <span>
                  <Nombre>{essais}</Nombre> {essais > 1 ? 'essais' : 'essai'}
                </span>
              </>
            )}
          </p>
        </div>
        {lectureSeule ? (
          <>
            {lue.seance.notes && (
              <p className="max-w-prose text-lg whitespace-pre-line">{lue.seance.notes}</p>
            )}
            <AvisLectureSeule>
              Compte démo : la séance se consulte sans être modifiée.
            </AvisLectureSeule>
          </>
        ) : (
          <EtatSynchro synchro={synchro} />
        )}
        {echec && (
          <p role="alert" className="text-sm text-erreur">
            Le téléphone n’a pas pu enregistrer la dernière modification.
          </p>
        )}
      </header>

      {lectureSeule ? (
        <ResumeSeance notees={notees} passages={passages} />
      ) : (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-10">
          {notees.length > 0 && (
            <ol className="flex flex-col gap-3">
              {notees.map(({ tentative, ligne }) => (
                <CarteTentative
                  key={tentative.id}
                  tentative={tentative}
                  ligne={ligne}
                  avant={passages.get(ligne.id) ?? []}
                  ouverte={ouverteAffichee === tentative.id}
                  onBasculer={() =>
                    setOuverte(ouverteAffichee === tentative.id ? null : tentative.id)
                  }
                  onModifier={(suivante) => modifier(suivante, ligne)}
                  onRetirer={() => retirer(tentative)}
                />
              ))}
            </ol>
          )}

          <div className="flex flex-col gap-6 lg:sticky lg:top-8 lg:col-start-2 lg:row-start-1">
            <AjoutLigne
              site={lue.site}
              secteurs={lue.secteurs}
              // une ligne retirée (salle démontée, bloc cassé) n'est plus proposée
              lignes={lue.lignes.filter((ligne) => !dansLaSeance.has(ligne.id) && !ligne.retireeLe)}
              notees={notees.map(({ ligne }) => ligne)}
              passages={passages}
              ouvertAuDepart={notees.length === 0}
              onChoisir={(ligne) => noter(ligne)}
              onCreer={creerPuisNoter}
            />

            <DetailsSeance
              key={lue.seance.id}
              seance={lue.seance}
              onModifier={modifierLaSeance}
              onSupprimer={supprimerLaSeance}
            />
          </div>
        </div>
      )}
    </Cadre>
  );
}
