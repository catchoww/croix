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
import { Chiffre } from '../chiffre';
import { dateLongue } from '../dates';
import { Retour } from '../retour';
import { AjoutLigne } from './ajout-ligne';
import { CarteTentative } from './carte-tentative';
import { DetailsSeance } from './details-seance';
import { EtatSynchro } from './etat-synchro';
import { allerA, sansRequete } from './navigation';
import { passagesAvant } from './passages';

function Cadre({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-4 pb-10">
      <Retour href="/seance" onClick={sansRequete}>
        Séances
      </Retour>
      {children}
    </main>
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
        <h1 className="text-3xl font-medium tracking-tight">Séance introuvable</h1>
        <p className="text-gris">
          Elle n’est pas sur ce téléphone. Si elle a été notée sur un autre appareil, elle arrivera
          à la prochaine synchronisation.
        </p>
        <EtatSynchro synchro={synchro} />
      </Cadre>
    );
  }

  const { notees, passages } = vue;
  const croix = notees.filter(({ tentative }) => tentative.enchainee).length;
  const essais = notees.reduce((total, { tentative }) => total + tentative.essais, 0);
  const dansLaSeance = new Set(notees.map(({ ligne }) => ligne.id));
  const ouverteAffichee = ouverte === undefined ? notees.at(-1)?.tentative.id : ouverte;

  return (
    <Cadre>
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">{lue.site.nom}</h1>
          <p className="text-gris first-letter:uppercase">{dateLongue(lue.seance.date)}</p>
        </div>
        {notees.length > 0 && (
          <div className="flex gap-8">
            <Chiffre valeur={notees.length} libelle={notees.length > 1 ? 'lignes' : 'ligne'} />
            <Chiffre valeur={croix} libelle="croix" />
            <Chiffre valeur={essais} libelle={essais > 1 ? 'essais' : 'essai'} />
          </div>
        )}
        {lectureSeule ? (
          <AvisLectureSeule>
            Compte démo : la séance se consulte sans être modifiée.
          </AvisLectureSeule>
        ) : (
          <EtatSynchro synchro={synchro} />
        )}
        {echec && (
          <p role="alert" className="text-sm text-erreur">
            Le téléphone n’a pas pu enregistrer la dernière modification.
          </p>
        )}
      </header>

      {notees.length > 0 && (
        <ol className="flex flex-col gap-3">
          {notees.map(({ tentative, ligne }) => (
            <CarteTentative
              key={tentative.id}
              tentative={tentative}
              ligne={ligne}
              avant={passages.get(ligne.id) ?? []}
              ouverte={ouverteAffichee === tentative.id}
              onBasculer={() => setOuverte(ouverteAffichee === tentative.id ? null : tentative.id)}
              onModifier={(suivante) => modifier(suivante, ligne)}
              onRetirer={() => retirer(tentative)}
              lectureSeule={lectureSeule}
            />
          ))}
        </ol>
      )}

      {!lectureSeule && (
        <>
          <AjoutLigne
            site={lue.site}
            secteurs={lue.secteurs}
            // une ligne retirée (salle démontée, bloc cassé) n'est plus proposée
            lignes={lue.lignes.filter((ligne) => !dansLaSeance.has(ligne.id) && !ligne.retireeLe)}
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
        </>
      )}
    </Cadre>
  );
}
