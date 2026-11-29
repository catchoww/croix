'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ecarter, estEnAttente, lireFile, type OperationEnAttente } from './base';
import { synchroniser, type EtatSynchro } from './synchro';

const DELAI_INITIAL = 5_000;
const DELAI_MAX = 5 * 60_000;

export function useSynchro() {
  const [etat, setEtat] = useState<EtatSynchro | 'en-cours'>('en-cours');
  const [file, setFile] = useState<OperationEnAttente[]>([]);
  const [versionDonnees, setVersionDonnees] = useState(0);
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
      if (resultat === 'a-jour') setVersionDonnees((version) => version + 1);

      if (resultat === 'hors-ligne' || resultat === 'erreur') {
        relance = setTimeout(lancer, delai);
        delai = Math.min(delai * 2, DELAI_MAX);
      } else {
        delai = DELAI_INITIAL;
      }
    }

    const auPremierPlan = () => {
      if (document.visibilityState === 'visible') lancer();
    };

    lancerMaintenant.current = lancer;
    lancer();
    window.addEventListener('online', lancer);
    document.addEventListener('visibilitychange', auPremierPlan);
    return () => {
      clearTimeout(relance);
      window.removeEventListener('online', lancer);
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
    enAttente: file.filter(estEnAttente),
    refusees: file.filter((operation) => operation.refusee),
    requalifiees: file.filter((operation) => operation.requalifiee),
    ecarter: ecarterAvis,
    synchroniser: relancer,
  };
}

export type Synchro = ReturnType<typeof useSynchro>;
