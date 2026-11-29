'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ecarter, estEnAttente, lireCompte, lireFile, type OperationEnAttente } from './base';
import { synchroniser, type EtatSynchro } from './synchro';

const DELAI_INITIAL = 5_000;
const DELAI_MAX = 5 * 60_000;

export function useSynchro() {
  const [etat, setEtat] = useState<EtatSynchro | 'en-cours'>('en-cours');
  const [file, setFile] = useState<OperationEnAttente[]>([]);
  const [versionDonnees, setVersionDonnees] = useState(0);
  // lu sur le téléphone : le compte démo reste en lecture seule hors ligne
  const [lectureSeule, setLectureSeule] = useState(false);
  const lancerMaintenant = useRef(() => {});

  useEffect(() => {
    let delai = DELAI_INITIAL;
    let relance: ReturnType<typeof setTimeout> | undefined;

    async function lancer() {
      clearTimeout(relance);
      setEtat('en-cours');
      const resultat = await synchroniser();
      setEtat(resultat);
      setFile(await lireFile());
      setLectureSeule((await lireCompte())?.lectureSeule ?? false);
      if (resultat === 'a-jour') setVersionDonnees((version) => version + 1);

      if (resultat === 'hors-ligne' || resultat === 'erreur') {
        // plusieurs envois peuvent finir en échec à la suite : un seul nouvel essai programmé
        clearTimeout(relance);
        relance = setTimeout(lancer, delai);
        delai = Math.min(delai * 2, DELAI_MAX);
      } else {
        delai = DELAI_INITIAL;
      }
    }

    const auPremierPlan = () => {
      if (document.visibilityState === 'visible') lancer();
    };

    // les échecs hors ligne ont allongé le délai : au retour du réseau, on repart du plus court
    const auRetourDuReseau = () => {
      delai = DELAI_INITIAL;
      lancer();
    };

    // sans ça, le navigateur peut vider IndexedDB quand la place manque, file d'attente comprise
    navigator.storage?.persisted?.().then((persistant) => {
      if (!persistant) navigator.storage.persist();
    });

    lancerMaintenant.current = lancer;
    lireCompte().then((compte) => setLectureSeule(compte?.lectureSeule ?? false));
    lancer();
    window.addEventListener('online', auRetourDuReseau);
    document.addEventListener('visibilitychange', auPremierPlan);
    return () => {
      clearTimeout(relance);
      window.removeEventListener('online', auRetourDuReseau);
      document.removeEventListener('visibilitychange', auPremierPlan);
    };
  }, []);

  const relancer = useCallback(() => lancerMaintenant.current(), []);

  const ecarterAvis = useCallback(async (numero: number) => {
    await ecarter(numero);
    setFile(await lireFile());
  }, []);

  return {
    etat,
    versionDonnees,
    lectureSeule,
    enAttente: file.filter(estEnAttente),
    refusees: file.filter((operation) => operation.refusee),
    requalifiees: file.filter((operation) => operation.requalifiee),
    ecarter: ecarterAvis,
    synchroniser: relancer,
  };
}

export type Synchro = ReturnType<typeof useSynchro>;
