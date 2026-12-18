'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from 'react';
import { bandeDe } from '@/domaine/cotations';
import { Confirmation } from '../../confirmation';
import { IconePhoto } from '../../icones';
import { placerSurPhoto, type EtatFormulaire } from '../../sites/actions';

type Place = { x: number; y: number };
type Photo = { id: string; largeur: number; hauteur: number };

type Proprietes = {
  ligne: { id: string; nom: string; cotation: string | null; place: Place | null };
  photo: Photo | null;
  // les lignes du même secteur déjà placées, pour se repérer
  voisines: { id: string; cotation: string | null; place: Place }[];
  siteId: string;
  // le site quand il n'a qu'un secteur, le secteur sinon
  lieu: 'site' | 'secteur';
  bloc: boolean;
  lectureSeule: boolean;
};

// quatre décimales : un dixième de pixel sur une photo de 1600 px
const arrondi = (valeur: number) => Math.round(Math.min(1, Math.max(0, valeur)) * 10_000) / 10_000;

export function PlacePhoto(proprietes: Proprietes) {
  const { ligne, photo, voisines, siteId, lieu, bloc, lectureSeule } = proprietes;
  const [ouvert, setOuvert] = useState(false);
  const quoi = bloc ? 'le bloc' : 'la voie';

  if (!photo) {
    if (lectureSeule) return null;
    return (
      <Link
        href={`/sites/${siteId}`}
        className="flex items-center gap-3 rounded-2xl border border-dashed border-gris-clair px-4 py-3 text-gris active:bg-releve"
      >
        <IconePhoto className="size-5 shrink-0" />
        Ajoute une photo du {lieu} depuis sa page pour y placer {quoi}.
      </Link>
    );
  }

  if (ouvert) {
    return <Placement {...proprietes} photo={photo} onFermer={() => setOuvert(false)} />;
  }

  if (!ligne.place) {
    if (lectureSeule) return null;
    return (
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="bouton h-14 justify-start rounded-2xl border border-dashed border-gris-clair px-4 font-normal text-gris active:bg-releve"
      >
        <IconePhoto className="size-5" />
        Placer {quoi} sur la photo du {lieu}
      </button>
    );
  }

  return (
    <section aria-label="Sur la photo" className="flex flex-col gap-3">
      <Cadre photo={photo} alt={`${ligne.nom} sur la photo du ${lieu}`}>
        <Voisines voisines={voisines} />
        <Pastille place={ligne.place} cotation={ligne.cotation} />
      </Cadre>
      <div className="flex items-center gap-2">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-gris">
          <IconePhoto className="size-5 shrink-0" />
          Placé{bloc ? '' : 'e'} sur la photo du {lieu}
        </p>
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

// Toucher la photo y pose la pastille, la faire glisser l'ajuste ; au clavier, les flèches
function Placement({
  ligne,
  photo,
  voisines,
  lieu,
  bloc,
  onFermer,
}: Proprietes & { photo: Photo; onFermer: () => void }) {
  const [place, setPlace] = useState(ligne.place);
  const cadre = useRef<HTMLElement>(null);
  const pastille = useRef<HTMLButtonElement>(null);
  const glisse = useRef(false);
  const auClavier = useRef(false);
  const [etat, envoyer, enCours] = useActionState(
    async (precedent: EtatFormulaire, formData: FormData) => {
      const suivant = await placerSurPhoto(precedent, formData);
      if (!suivant.erreur) onFermer();
      return suivant;
    },
    {},
  );
  const quoi = bloc ? 'le bloc' : 'la voie';

  // posée au clavier, la pastille prend le focus pour être ajustée aux flèches
  useEffect(() => {
    if (place && auClavier.current) {
      auClavier.current = false;
      pastille.current?.focus();
    }
  }, [place]);

  function placeSous(pointeur: { clientX: number; clientY: number }) {
    const cadreActuel = cadre.current;
    if (!cadreActuel) return;
    const rect = cadreActuel.getBoundingClientRect();
    setPlace({
      x: arrondi((pointeur.clientX - rect.left) / rect.width),
      y: arrondi((pointeur.clientY - rect.top) / rect.height),
    });
  }

  function poserAuCentre(evenement: KeyboardEvent) {
    if (evenement.key !== 'Enter' && evenement.key !== ' ') return;
    evenement.preventDefault();
    auClavier.current = true;
    setPlace({ x: 0.5, y: 0.5 });
  }

  function deplacer(evenement: KeyboardEvent) {
    const pas = evenement.shiftKey ? 0.05 : 0.01;
    const ecart = {
      ArrowLeft: [-pas, 0],
      ArrowRight: [pas, 0],
      ArrowUp: [0, -pas],
      ArrowDown: [0, pas],
    }[evenement.key];
    if (!ecart) return;
    evenement.preventDefault();
    setPlace(
      (actuelle) =>
        actuelle && { x: arrondi(actuelle.x + ecart[0]), y: arrondi(actuelle.y + ecart[1]) },
    );
  }

  function attraper(evenement: PointerEvent<HTMLButtonElement>) {
    evenement.currentTarget.setPointerCapture(evenement.pointerId);
    glisse.current = true;
  }

  function lacher() {
    glisse.current = false;
  }

  return (
    <section
      aria-label="Placer sur la photo"
      className="flex flex-col gap-4 rounded-3xl bg-surface p-4"
    >
      <div className="flex flex-col gap-2">
        <Cadre
          ref={cadre}
          photo={photo}
          alt={`Photo du ${lieu}`}
          onClick={placeSous}
          // sans pastille, la photo elle-même se pose au clavier
          {...(!place && {
            role: 'button',
            tabIndex: 0,
            'aria-label': `Placer ${ligne.nom} au centre de la photo`,
            onKeyDown: poserAuCentre,
          })}
        >
          <Voisines voisines={voisines} />
          {place && (
            <Pastille
              ref={pastille}
              place={place}
              cotation={ligne.cotation}
              libelle={`Place de ${ligne.nom} sur la photo`}
              onPointerDown={attraper}
              onPointerMove={(evenement) => glisse.current && placeSous(evenement)}
              onPointerUp={lacher}
              onPointerCancel={lacher}
              onKeyDown={deplacer}
            />
          )}
        </Cadre>
        <p className="text-sm text-gris">
          {place
            ? 'Fais glisser la pastille jusqu’au départ, ou touche la photo là où il se trouve. Au clavier, les flèches la déplacent.'
            : `Touche la photo là où part ${quoi}.`}
        </p>
      </div>

      <form action={envoyer} className="flex flex-col gap-3">
        <input type="hidden" name="id" value={ligne.id} />
        <input type="hidden" name="photoX" value={place?.x ?? ''} />
        <input type="hidden" name="photoY" value={place?.y ?? ''} />
        {etat.erreur && (
          <p role="alert" className="text-sm text-erreur">
            {etat.erreur}
          </p>
        )}
        <div className="flex gap-2">
          <button
            disabled={enCours || !place}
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

      {ligne.place && (
        <form action={envoyer} className="flex flex-col">
          <input type="hidden" name="id" value={ligne.id} />
          <Confirmation
            libelle="Retirer de la photo"
            question={`${bloc ? 'Le bloc' : 'La voie'} ne sera plus placé${bloc ? '' : 'e'} sur la photo du ${lieu}.`}
            confirmer="Retirer"
          />
        </form>
      )}
    </section>
  );
}

// La photo en entier, à ses proportions : les places de 0 à 1 tombent juste sur elle
function Cadre({
  ref,
  photo,
  alt,
  children,
  onClick,
  ...accessibilite
}: {
  ref?: Ref<HTMLElement>;
  photo: Photo;
  alt: string;
  children: ReactNode;
  onClick?: (pointeur: { clientX: number; clientY: number }) => void;
  role?: string;
  tabIndex?: number;
  'aria-label'?: string;
  onKeyDown?: (evenement: KeyboardEvent) => void;
}) {
  return (
    <figure
      ref={ref}
      onClick={onClick}
      style={{ maxWidth: `calc(60dvh * ${photo.largeur / photo.hauteur})` }}
      className={`relative mx-auto w-full overflow-hidden rounded-2xl bg-trait outline-accent select-none focus-visible:outline-2 ${onClick ? 'cursor-crosshair' : ''}`}
      {...accessibilite}
    >
      <Image
        src={`/api/photos/${photo.id}`}
        width={photo.largeur}
        height={photo.hauteur}
        unoptimized
        draggable={false}
        alt={alt}
        className="h-auto w-full"
      />
      {children}
    </figure>
  );
}

function Voisines({ voisines }: { voisines: Proprietes['voisines'] }) {
  return voisines.map((voisine) => (
    <Pastille key={voisine.id} place={voisine.place} cotation={voisine.cotation} voisine />
  ));
}

function Pastille({
  ref,
  place,
  cotation,
  voisine = false,
  libelle,
  ...gestes
}: {
  ref?: Ref<HTMLButtonElement>;
  place: Place;
  cotation: string | null;
  voisine?: boolean;
  libelle?: string;
  onPointerDown?: (evenement: PointerEvent<HTMLButtonElement>) => void;
  onPointerMove?: (evenement: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: () => void;
  onPointerCancel?: () => void;
  onKeyDown?: (evenement: KeyboardEvent) => void;
}) {
  const position = { left: `${place.x * 100}%`, top: `${place.y * 100}%` };
  const contenu = (
    <span
      className="repere-ligne"
      data-voisine={voisine ? '' : undefined}
      data-bande={!voisine && cotation ? bandeDe(cotation) : undefined}
    >
      {cotation ?? '?'}
    </span>
  );

  // seule la pastille qu'on place se saisit ; les autres restent un repère
  if (!libelle) {
    return (
      <span
        aria-hidden="true"
        style={position}
        className="pointer-events-none absolute size-9 -translate-x-1/2 -translate-y-1/2"
      >
        {contenu}
      </span>
    );
  }

  return (
    <button
      ref={ref}
      type="button"
      aria-label={libelle}
      style={position}
      onClick={(evenement) => evenement.stopPropagation()}
      className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full outline-white focus-visible:outline-2 active:cursor-grabbing"
      {...gestes}
    >
      <span className="size-9">{contenu}</span>
    </button>
  );
}
