'use client';

import { useState, type FormEvent } from 'react';
import type { Point } from '@/domaine/distance';
import { arrondir, spotsProches, type Spot } from '@/domaine/spots';
import { IconeCible } from '../icones';
import { libellesType } from '../libelles';
import { chercherSpots } from './actions';
import { chercherAdresse } from './geocodage';

type Trouves = { autourDe: string; spots: (Spot & { distance: number })[] };

const LIMITE = 8;
const muet = 'OpenStreetMap ne répond pas. Réessaie plus tard, ou note le site toi-même.';

const kilometres = (metres: number) =>
  metres < 1000 ? '< 1 km' : `${Math.round(metres / 1000)} km`;

// Les sites qu'OpenStreetMap connaît autour du grimpeur ou d'une commune : en choisir un remplit
// le formulaire du dessous
export function SpotsProches({
  dejaLa,
  onChoisir,
}: {
  dejaLa: string[];
  onChoisir: (spot: Spot) => void;
}) {
  const [lieu, setLieu] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [trouves, setTrouves] = useState<Trouves | null>(null);

  async function lister(point: Point, autourDe: string) {
    const spots = await chercherSpots(arrondir(point)).catch(() => null);
    if (!spots) return setMessage(muet);
    const proches = spotsProches(spots, point, dejaLa);
    if (proches.length === 0) {
      setMessage(`Aucun nouveau spot à moins de 20 km ${autourDe}.`);
      return;
    }
    setTrouves({ autourDe, spots: proches });
  }

  async function lancer(recherche: () => Promise<void>) {
    setEnCours(true);
    setMessage(null);
    setTrouves(null);
    try {
      await recherche();
    } finally {
      setEnCours(false);
    }
  }

  function chercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!lieu.trim()) return;
    lancer(async () => {
      const lieux = await chercherAdresse(lieu.trim()).catch(() => null);
      if (!lieux) return setMessage(muet);
      const [trouve] = lieux;
      if (!trouve) return setMessage('Lieu introuvable. Essaie avec le nom de la commune.');
      await lister(trouve, `de ${trouve.adresse}`);
    });
  }

  function localiser() {
    lancer(async () => {
      const position = await new Promise<Point | null>((resolve) =>
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude }),
          () => resolve(null),
          { timeout: 15_000, maximumAge: 600_000 },
        ),
      );
      if (!position) {
        return setMessage('Position indisponible. Autorise la localisation, ou tape une commune.');
      }
      await lister(position, 'd’ici');
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <form onSubmit={chercher} className="flex flex-wrap gap-2">
        <label htmlFor="pres-de" className="w-full text-sm text-gris">
          Chercher un spot connu près de
        </label>
        <input
          id="pres-de"
          value={lieu}
          onChange={(evenement) => setLieu(evenement.target.value)}
          placeholder="Commune, massif…"
          maxLength={200}
          enterKeyHint="search"
          className="h-12 champ min-w-0 flex-1"
        />
        {lieu.trim() ? (
          <button disabled={enCours} className="bouton h-12 shrink-0 rounded-2xl bg-surface px-4">
            Chercher
          </button>
        ) : (
          <button
            type="button"
            onClick={localiser}
            disabled={enCours}
            className="bouton h-12 shrink-0 rounded-2xl bg-surface px-4 active:bg-releve"
          >
            <IconeCible className="size-5" />
            Près d’ici
          </button>
        )}
      </form>
      {(enCours || message) && (
        <p role="status" className="text-sm text-gris">
          {enCours ? 'Recherche des spots…' : message}
        </p>
      )}
      {trouves && (
        <div className="flex flex-col gap-1">
          <ul aria-label={`Spots près ${trouves.autourDe}`} className="border-t border-encre">
            {trouves.spots.slice(0, LIMITE).map((spot) => (
              <li key={spot.id} className="border-b border-trait">
                <button
                  type="button"
                  onClick={() => {
                    onChoisir(spot);
                    setTrouves(null);
                  }}
                  className="-mx-2 flex w-[calc(100%+1rem)] items-baseline gap-4 rounded-xl px-2 py-3 text-left outline-accent focus-visible:outline-2 active:bg-surface lg:hover:bg-surface"
                >
                  <span className="min-w-0 flex-1 truncate">{spot.nom}</span>
                  <span className="shrink-0 text-sm text-gris">{libellesType[spot.type]}</span>
                  <span className="w-12 shrink-0 text-right font-chiffres text-lg leading-none font-semibold">
                    {kilometres(spot.distance)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-sm text-gris">
            {trouves.spots.length > LIMITE &&
              `Les ${LIMITE} plus proches sur ${trouves.spots.length}. `}
            Données{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="underline"
            >
              © OpenStreetMap
            </a>
          </p>
        </div>
      )}
    </div>
  );
}
