'use client';

import { useActionState, useSyncExternalStore } from 'react';
import { importerCarnet } from './carnet/actions';

const ERREURS_AFFICHEES = 5;

// Faux pendant le rendu serveur et l'hydratation : un fichier choisi avant que la page réponde
// ne partirait pas
const sansAbonnement = () => () => {};

const pluriel = (nombre: number, mot: string) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

// Le carnet en CSV, pour le garder ailleurs ou y verser un carnet tenu dans un tableur
export function EchangeCarnet({ lectureSeule }: { lectureSeule: boolean }) {
  const [etat, envoyer, enCours] = useActionState(importerCarnet, {});
  const { bilan } = etat;
  const interactif = useSyncExternalStore(
    sansAbonnement,
    () => true,
    () => false,
  );
  const bloque = enCours || !interactif;

  return (
    <form action={envoyer} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-gris">Carnet en CSV</p>
        <p className="text-sm text-gris">
          Une ligne par passage, à ouvrir dans un tableur.
          {!lectureSeule && ' À l’import, un passage déjà noté n’est pas ajouté deux fois.'}
        </p>
      </div>
      <div className={`grid gap-2 ${lectureSeule ? '' : 'grid-cols-2'}`}>
        <a
          href="/api/carnet"
          download
          className="bouton h-12 rounded-2xl bg-releve active:bg-gris-clair/50"
        >
          Exporter
        </a>
        {!lectureSeule && (
          <label
            aria-disabled={bloque}
            className="bouton h-12 cursor-pointer rounded-2xl bg-releve outline-accent active:bg-gris-clair/50 has-focus-visible:outline-2 aria-disabled:pointer-events-none aria-disabled:opacity-40"
          >
            <input
              type="file"
              name="fichier"
              accept=".csv,text/csv"
              className="sr-only"
              disabled={bloque}
              onChange={(event) => event.currentTarget.form?.requestSubmit()}
            />
            {enCours ? 'Import…' : 'Importer'}
          </label>
        )}
      </div>

      {etat.erreur && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
      {bilan && (
        <div role="status" className="flex flex-col gap-1 text-sm">
          <p>
            {bilan.ajoutes > 0
              ? `${pluriel(bilan.ajoutes, 'passage')} ${bilan.ajoutes > 1 ? 'ajoutés' : 'ajouté'}.`
              : 'Rien de nouveau.'}
            {bilan.dejaLa > 0 && ` ${pluriel(bilan.dejaLa, 'passage')} déjà dans le carnet.`}
          </p>
          {bilan.requalifies > 0 && (
            <p className="text-gris">
              Des croix notées du premier coup passent en après travail : leur ligne avait été
              essayée avant.
            </p>
          )}
          {bilan.erreurs.length > 0 && (
            <div className="text-erreur">
              <p>
                {pluriel(bilan.erreurs.length, 'ligne')} du fichier{' '}
                {bilan.erreurs.length > 1 ? 'laissées' : 'laissée'} de côté :
              </p>
              <ul className="list-disc pl-5">
                {bilan.erreurs.slice(0, ERREURS_AFFICHEES).map((erreur) => (
                  <li key={erreur.ligne}>
                    ligne {erreur.ligne}, {erreur.message}
                  </li>
                ))}
              </ul>
              {bilan.erreurs.length > ERREURS_AFFICHEES && (
                <p>et {bilan.erreurs.length - ERREURS_AFFICHEES} autres.</p>
              )}
            </div>
          )}
        </div>
      )}
    </form>
  );
}
