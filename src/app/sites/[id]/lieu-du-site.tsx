'use client';

import { useActionState, useState, type FormEvent } from 'react';
import { Carte, type Repere } from '../../carte';
import { Confirmation } from '../../confirmation';
import { IconeSites } from '../../icones';
import { itineraire } from '../../itineraire';
import { placerSite, type EtatFormulaire } from '../actions';
import { adresseDe, chercherAdresse } from '../geocodage';

type Point = { lat: number; lng: number };
type Site = {
  id: string;
  nom: string;
  adresse: string | null;
  lat: number | null;
  lng: number | null;
};

const pointDe = ({ lat, lng }: Site): Point | null =>
  lat !== null && lng !== null ? { lat, lng } : null;

// le point s'il existe, sinon l'adresse tapée
function destinationDe(site: Site) {
  const point = pointDe(site);
  return point ? `${point.lat},${point.lng}` : (site.adresse ?? '');
}

// La carte du site montre aussi ses blocs et ses voies placés, chacun à sa cotation
export function LieuDuSite({
  site,
  lignes,
  lectureSeule,
}: {
  site: Site;
  lignes: Repere[];
  lectureSeule: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const point = pointDe(site);
  const reperes = [...(point ? [{ id: site.id, nom: site.nom, ...point }] : []), ...lignes];
  const carte = reperes.length > 0 && (
    <Carte
      reperes={reperes}
      libelle={`Carte de ${site.nom}`}
      zoom={lignes.length > 0 ? 18 : undefined}
      className="h-52 rounded-2xl"
    />
  );

  if (ouvert) return <Edition site={site} onFermer={() => setOuvert(false)} />;

  if (!point && !site.adresse) {
    if (lectureSeule) return carte || null;
    return (
      <section aria-label="Lieu du site" className="flex flex-col gap-3">
        {carte}
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="bouton h-14 justify-start rounded-2xl border border-dashed border-gris-clair px-4 font-normal text-gris active:bg-releve"
        >
          <IconeSites className="size-5" />
          Ajouter l’adresse du site
        </button>
      </section>
    );
  }

  return (
    <section aria-label="Lieu du site" className="flex flex-col gap-3">
      {carte}
      <div className="flex items-center gap-2">
        <p className="flex min-w-0 flex-1 items-start gap-2 text-gris">
          <IconeSites className="mt-0.5 size-5 shrink-0" />
          {site.adresse ?? 'Placé sur la carte'}
        </p>
        <a
          href={itineraire(destinationDe(site))}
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
            aria-label="Modifier le lieu"
            className="-mr-3 bouton h-11 shrink-0 rounded-xl px-3 font-normal text-gris active:bg-releve"
          >
            Modifier
          </button>
        )}
      </div>
    </section>
  );
}

// Trois façons de trouver le site, qui se complètent : chercher l'adresse, prendre la position
// du téléphone sur place, puis ajuster l'épingle sur la carte
function Edition({ site, onFermer }: { site: Site; onFermer: () => void }) {
  const [adresse, setAdresse] = useState(site.adresse ?? '');
  const [point, setPoint] = useState(pointDe(site));
  const [resultats, setResultats] = useState<{ adresse: string; lat: number; lng: number }[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [recherche, setRecherche] = useState(false);
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: EtatFormulaire, formData: FormData) => {
      const suivant = await placerSite(precedent, formData);
      if (!suivant.erreur) onFermer();
      return suivant;
    },
    {},
  );

  async function chercher(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!adresse.trim()) return;
    setRecherche(true);
    setMessage(null);
    try {
      const trouves = await chercherAdresse(adresse.trim());
      setResultats(trouves);
      if (trouves.length === 0) {
        setMessage('Aucune adresse trouvée. Essaie avec la commune, ou place l’épingle à la main.');
      }
    } catch {
      setMessage('La recherche ne répond pas. Tu peux placer l’épingle à la main.');
    } finally {
      setRecherche(false);
    }
  }

  function localiser() {
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        setPoint({ lat: coords.latitude, lng: coords.longitude });
        if (adresse.trim()) return;
        const trouvee = await adresseDe(coords.latitude, coords.longitude).catch(() => null);
        if (trouvee) setAdresse(trouvee);
      },
      () => setMessage('Position indisponible. Autorise la localisation, ou cherche l’adresse.'),
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  return (
    <section aria-label="Lieu du site" className="flex flex-col gap-4 rounded-3xl bg-surface p-4">
      <form onSubmit={chercher} className="flex gap-2">
        <input
          value={adresse}
          onChange={(evenement) => setAdresse(evenement.target.value)}
          aria-label="Adresse du site"
          placeholder="Lieu-dit, rue, commune…"
          maxLength={300}
          enterKeyHint="search"
          autoFocus
          className="h-12 champ min-w-0 flex-1"
        />
        <button
          disabled={recherche || !adresse.trim()}
          className="bouton h-12 shrink-0 rounded-2xl bg-accent-pale px-4 text-accent-fonce"
        >
          {recherche ? 'Recherche…' : 'Chercher'}
        </button>
      </form>

      {resultats.length > 0 && (
        <ul aria-label="Adresses trouvées" className="-mt-2 divide-y divide-trait groupe">
          {resultats.map((resultat) => (
            <li key={`${resultat.lat},${resultat.lng}`}>
              <button
                type="button"
                onClick={() => {
                  setAdresse(resultat.adresse);
                  setPoint({ lat: resultat.lat, lng: resultat.lng });
                  setResultats([]);
                }}
                className="w-full px-4 py-3 text-left active:bg-releve"
              >
                {resultat.adresse}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        onClick={localiser}
        className="-mt-2 -ml-3 bouton h-11 self-start rounded-xl px-3 font-normal text-accent-fonce active:bg-accent-pale"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="6.5" />
            <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
          </g>
          <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
        Je suis sur place
      </button>

      {message && (
        <p role="status" className="-mt-2 text-sm text-gris">
          {message}
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Carte
          reperes={point ? [{ id: site.id, nom: site.nom, ...point }] : []}
          libelle="Placer le site sur la carte"
          placer={(lat, lng) => setPoint({ lat, lng })}
          className="h-56 rounded-2xl"
        />
        <p className="text-sm text-gris">
          {point
            ? 'Fais glisser l’épingle pour la mettre au bon endroit : le parking, le pied des voies…'
            : 'Touche la carte pour y planter l’épingle.'}
        </p>
      </div>

      <form action={envoyer} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={site.id} />
        <input type="hidden" name="adresse" value={adresse} />
        <input type="hidden" name="lat" value={point?.lat ?? ''} />
        <input type="hidden" name="lng" value={point?.lng ?? ''} />
        {etat.erreur && (
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
        )}
        <div className="flex gap-2">
          <button
            disabled={enCours}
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

      {(site.adresse || pointDe(site)) && (
        <form action={envoyer} className="flex flex-col">
          <input type="hidden" name="id" value={site.id} />
          <Confirmation
            libelle="Retirer le lieu"
            question="L’adresse et l’épingle du site seront effacées."
            confirmer="Retirer"
          />
        </form>
      )}
    </section>
  );
}
