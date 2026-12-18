'use client';

import { useActionState, useState } from 'react';
import { Carte, type Repere } from '../../carte';
import { Confirmation } from '../../confirmation';
import { IconeSites } from '../../icones';
import { itineraire } from '../../itineraire';
import { placerLigne, type EtatFormulaire } from '../../sites/actions';

type Point = { lat: number; lng: number };

type Proprietes = {
  ligne: { id: string; nom: string; cotation: string | null; point: Point | null };
  bloc: boolean;
  // là où commencer quand la ligne n'est pas encore placée
  site: Point | null;
  voisines: Repere[];
  lectureSeule: boolean;
};

// plus près, deux blocs voisins se confondent ; plus loin, on ne voit plus le chemin
const ZOOM_LIGNE = 18;

// à vol d'oiseau, assez juste à l'échelle d'un site
function distance(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad);
  const y = (b.lat - a.lat) * rad;
  return Math.hypot(x, y) * 6_371_000;
}

function aQuelleDistance(point: Point, site: Point | null, bloc: boolean) {
  if (!site) return `Placé${bloc ? '' : 'e'} sur la carte du site`;
  const metres = distance(site, point);
  if (metres < 15) return 'Au point du site';
  const arrondi =
    metres < 1000
      ? `${Math.round(metres / 10) * 10} m`
      : `${(metres / 1000).toFixed(1).replace('.', ',')} km`;
  return `À ${arrondi} du point du site`;
}

export function PlaceLigne(proprietes: Proprietes) {
  const { ligne, bloc, site, voisines, lectureSeule } = proprietes;
  const [ouvert, setOuvert] = useState(false);

  if (ouvert) return <Placement {...proprietes} onFermer={() => setOuvert(false)} />;

  if (!ligne.point) {
    if (lectureSeule) return null;
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="bouton h-14 justify-start rounded-2xl border border-dashed border-gris-clair px-4 font-normal text-gris active:bg-releve"
      >
        <IconeSites className="size-5" />
        Placer {bloc ? 'le bloc' : 'la voie'} sur la carte du site
      </button>
    );
  }

  return (
    <section aria-label="Sur la carte" className="flex flex-col gap-3">
      <Carte
        reperes={[
          ...voisines,
          { id: ligne.id, nom: ligne.nom, cotation: ligne.cotation, ...ligne.point },
        ]}
        libelle={`${ligne.nom} sur la carte du site`}
        zoom={ZOOM_LIGNE}
        className="h-48 rounded-2xl"
      />
      <div className="flex items-center gap-2">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-gris">
          <IconeSites className="size-5 shrink-0" />
          {aQuelleDistance(ligne.point, site, bloc)}
        </p>
        <a
          href={itineraire(`${ligne.point.lat},${ligne.point.lng}`)}
          target="_blank"
          rel="noreferrer"
          className="bouton h-11 shrink-0 rounded-xl bg-accent-pale px-4 text-accent-fonce active:bg-accent-clair/40"
        >
          Y aller
        </a>
        {!lectureSeule && (
          <button
            type="button"
            onClick={() => setOuvert(true)}
            className="-mr-3 bouton h-11 shrink-0 rounded-xl px-3 font-normal text-gris active:bg-releve"
          >
            Déplacer
          </button>
        )}
      </div>
    </section>
  );
}

// Au pied du bloc, la position du téléphone fait le plus gros du travail ; sous les arbres elle
// peut errer de dix mètres, d'où l'épingle à ajuster à la main ensuite
function Placement({
  ligne,
  bloc,
  site,
  voisines,
  onFermer,
}: Proprietes & { onFermer: () => void }) {
  const [point, setPoint] = useState(ligne.point);
  const [message, setMessage] = useState<string | null>(null);
  const [recherche, setRecherche] = useState(false);
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: EtatFormulaire, formData: FormData) => {
      const suivant = await placerLigne(precedent, formData);
      if (!suivant.erreur) onFermer();
      return suivant;
    },
    {},
  );

  function localiser() {
    setMessage(null);
    setRecherche(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setRecherche(false);
        setPoint({ lat: coords.latitude, lng: coords.longitude });
        setMessage(
          `Position prise à ${Math.max(1, Math.round(coords.accuracy))} m près : ajuste l’épingle si besoin.`,
        );
      },
      () => {
        setRecherche(false);
        setMessage('Position indisponible. Autorise la localisation, ou touche la carte.');
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 },
    );
  }

  return (
    <section
      aria-label="Placer sur la carte"
      className="flex flex-col gap-4 rounded-3xl bg-surface p-4"
    >
      <button
        type="button"
        onClick={localiser}
        disabled={recherche}
        className="-ml-3 bouton h-11 self-start rounded-xl px-3 font-normal text-accent-fonce active:bg-accent-pale"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="6.5" />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
          </g>
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
        {recherche
          ? 'Recherche de la position…'
          : `Je suis au pied ${bloc ? 'du bloc' : 'de la voie'}`}
      </button>

      {message && (
        <p role="status" className="-mt-2 text-sm text-gris">
          {message}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Carte
          reperes={[
            ...voisines,
            ...(point
              ? [{ id: ligne.id, nom: ligne.nom, cotation: ligne.cotation, ...point }]
              : []),
          ]}
          libelle={`Placer ${ligne.nom} sur la carte`}
          placer={(lat, lng) => setPoint({ lat, lng })}
          centre={site}
          zoom={ZOOM_LIGNE}
          className="h-64 rounded-2xl"
        />
        <p className="text-sm text-gris">
          {point
            ? 'Fais glisser la pastille jusqu’au pied, ou touche la carte là où il se trouve.'
            : site || voisines.length > 0
              ? 'Touche la carte là où se trouve le pied.'
              : 'Le site n’est pas encore sur la carte : prends ta position au pied, ou zoome jusqu’à lui.'}
        </p>
      </div>

      <form action={envoyer} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={ligne.id} />
        <input type="hidden" name="lat" value={point?.lat ?? ''} />
        <input type="hidden" name="lng" value={point?.lng ?? ''} />
        {etat.erreur && (
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
        )}
        <div className="flex gap-2">
          <button
            disabled={enCours || !point}
            className="bouton h-12 flex-1 rounded-2xl bg-accent text-sur-accent active:bg-accent-presse"
          >
            Enregistrer
          </button>
          <button
            type="button"
            onClick={onFermer}
            className="bouton h-12 flex-1 rounded-2xl bg-releve active:bg-gris-clair/50"
          >
            Annuler
          </button>
        </div>
      </form>

      {ligne.point && (
        <form action={envoyer} className="flex flex-col">
          <input type="hidden" name="id" value={ligne.id} />
          <Confirmation
            libelle="Retirer de la carte"
            question={`${bloc ? 'Le bloc' : 'La voie'} ne sera plus placé${bloc ? '' : 'e'} sur la carte du site.`}
            confirmer="Retirer"
          />
        </form>
      )}
    </section>
  );
}
