'use client';

import { useEffect, useState, useSyncExternalStore, useTransition } from 'react';
import { arreterPartage, lirePartage, partagerSeance, type EtatPartage } from './partage';

const horsLigne = { erreur: 'Pas de réseau : le partage se règle en ligne.' };

const lienDe = (jeton: string) => `${location.origin}/s/${jeton}`;

const sansAbonnement = () => () => {};

// Un lien en lecture seule vers la séance, à envoyer à ceux qui grimpaient avec toi
export function PartageSeance({ seanceId }: { seanceId: string }) {
  // null tant que le serveur n'a pas répondu
  const [etat, setEtat] = useState<EtatPartage | null>(null);
  const [enCours, lancer] = useTransition();
  const [copie, setCopie] = useState(false);
  // le menu de partage du téléphone, absent de certains navigateurs d'ordinateur
  const peutEnvoyer = useSyncExternalStore(
    sansAbonnement,
    () => 'share' in navigator,
    () => false,
  );

  useEffect(() => {
    let abandon = false;
    lirePartage(seanceId).then(
      (lu) => !abandon && setEtat(lu),
      () => !abandon && setEtat(horsLigne),
    );
    return () => {
      abandon = true;
    };
  }, [seanceId]);

  function agir(action: (id: string) => Promise<EtatPartage>) {
    lancer(async () => {
      setCopie(false);
      setEtat(await action(seanceId).catch(() => horsLigne));
    });
  }

  async function copier(lien: string) {
    await navigator.clipboard.writeText(lien);
    setCopie(true);
  }

  const lien = etat && 'jeton' in etat && etat.jeton ? lienDe(etat.jeton) : null;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm text-gris">Partage</p>
      {etat === null ? (
        <p className="text-sm text-gris">Lecture du partage…</p>
      ) : 'erreur' in etat ? (
        <div className="flex flex-col items-start gap-1">
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
          <button
            type="button"
            disabled={enCours}
            onClick={() => agir(lirePartage)}
            className="-ml-3 bouton h-11 rounded-xl px-3 font-normal text-gris active:bg-releve"
          >
            Réessayer
          </button>
        </div>
      ) : lien ? (
        <div className="flex flex-col gap-3 groupe p-4">
          <a href={lien} target="_blank" className="truncate text-accent-fonce underline">
            {lien.replace(/^https?:\/\//, '')}
          </a>
          <p className="text-sm text-gris">
            Qui a le lien voit les lignes, les essais et les croix, sans tes notes ni l’adresse du
            site.
          </p>
          <div className={`grid gap-2 ${peutEnvoyer ? 'grid-cols-2' : ''}`}>
            <button
              type="button"
              onClick={() => copier(lien)}
              className="bouton h-12 rounded-2xl bg-releve active:bg-gris-clair/50"
            >
              {copie ? 'Lien copié' : 'Copier le lien'}
            </button>
            {peutEnvoyer && (
              <button
                type="button"
                // refermer le menu sans choisir rejette la promesse : rien à signaler
                onClick={() => navigator.share({ url: lien }).catch(() => {})}
                className="bouton h-12 rounded-2xl bg-releve active:bg-gris-clair/50"
              >
                Envoyer…
              </button>
            )}
          </div>
          <button
            type="button"
            disabled={enCours}
            onClick={() => agir(arreterPartage)}
            className="bouton h-11 self-start rounded-xl px-3 font-normal text-erreur active:bg-erreur-pale"
          >
            Arrêter le partage
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={enCours}
          onClick={() => agir(partagerSeance)}
          className="bouton h-12 rounded-2xl bg-surface active:bg-releve"
        >
          Partager la séance
        </button>
      )}
    </div>
  );
}
