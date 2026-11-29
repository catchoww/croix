import { pluieRecente, type Pluie } from '@/domaine/pluie';
import { releveDePluie } from '@/serveur/meteo';

const LARGEUR_BARRE = 4;
const ECART = 2;
const HAUTEUR = 44;
// en dessous, une averse de quelques dixièmes remplirait tout le graphique
const ECHELLE_MIN = 2;

const millimetres = (valeur: number) => valeur.toLocaleString('fr-FR');

// Avant de partir en falaise ou au bloc : a-t-il plu, et quand ?
export async function PluieRecente({
  lat,
  lng,
  bloc,
}: {
  lat: number;
  lng: number;
  bloc: boolean;
}) {
  const releve = await releveDePluie(lat, lng);
  if (!releve) return null;
  const pluie = pluieRecente(releve, new Date());
  if (pluie.parHeure.length === 0) return null;

  const total = pluie.total === 0 && pluie.derniere !== null ? '< 0,1' : millimetres(pluie.total);

  return (
    <section aria-labelledby="pluie" className="flex flex-col gap-3">
      <h2 id="pluie" className="text-lg font-medium">
        Pluie
      </h2>
      <div className="flex flex-col gap-4 groupe p-4">
        <div className="flex items-end justify-between gap-4">
          <p className="text-sm text-gris">
            <span className="block font-chiffres text-4xl leading-none font-semibold text-encre">
              {total} <span className="text-2xl">mm</span>
            </span>
            sur les 48 dernières heures
          </p>
          <p className="max-w-40 text-right text-sm text-gris">
            {pluie.derniere === null ? (
              'Pas une goutte.'
            ) : pluie.derniere === 0 ? (
              'Il a plu dans l’heure.'
            ) : (
              <>
                Dernière pluie <span className="whitespace-nowrap">il y a {pluie.derniere} h.</span>
              </>
            )}
          </p>
        </div>
        <Barres pluie={pluie} />
        {bloc && pluie.derniere !== null && (
          <p className="rounded-2xl bg-releve p-3 text-sm">
            Sur du grès, attends qu’il ait bien séché : mouillé, il s’effrite et les prises cassent.
          </p>
        )}
        <p className="text-xs text-gris">
          Données{' '}
          <a href="https://open-meteo.com/" className="text-accent-fonce underline">
            Open-Meteo
          </a>
        </p>
      </div>
    </section>
  );
}

// Une barre par heure, de la plus ancienne à gauche jusqu'à maintenant à droite
function Barres({ pluie }: { pluie: Pluie }) {
  const { parHeure } = pluie;
  const echelle = Math.max(ECHELLE_MIN, ...parHeure);
  const largeur = parHeure.length * (LARGEUR_BARRE + ECART) - ECART;

  return (
    <figure className="flex flex-col gap-1">
      <svg
        viewBox={`0 0 ${largeur} ${HAUTEUR}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        className="h-14 w-full"
      >
        {parHeure.map((mm, index) => {
          const hauteur = mm > 0 ? Math.max(2, (mm / echelle) * HAUTEUR) : 1;
          const ilYA = parHeure.length - 1 - index;
          return (
            <rect
              key={index}
              x={index * (LARGEUR_BARRE + ECART)}
              y={HAUTEUR - hauteur}
              width={LARGEUR_BARRE}
              height={hauteur}
              rx={mm > 0 ? 1.5 : 0}
              className={mm > 0 ? 'fill-pluie' : 'fill-gris-clair/60'}
            >
              <title>{`${ilYA === 0 ? 'Dernière heure' : `Il y a ${ilYA} h`} : ${millimetres(mm)} mm`}</title>
            </rect>
          );
        })}
      </svg>
      <figcaption className="flex justify-between text-xs text-gris">
        <span>il y a 48 h</span>
        <span>24 h</span>
        <span>maintenant</span>
      </figcaption>
    </figure>
  );
}
