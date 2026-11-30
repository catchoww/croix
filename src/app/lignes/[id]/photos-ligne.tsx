'use client';

import Image from 'next/image';
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  COTE_ENVOI,
  PHOTOS_PAR_LIGNE,
  dimensionsReduites,
  pointDans,
  simplifierTrace,
  type Trace,
} from '@/domaine/photos';
import { Chevron } from '../../chevron';
import { ajouterPhoto, supprimerPhoto, tracerLigne } from '../actions';

export type PhotoDeLigne = { id: string; largeur: number; hauteur: number; trace: Trace | null };

const source = (id: string, miniature = false) =>
  `/api/photos/${id}${miniature ? '?miniature' : ''}`;

// Le téléphone réduit la photo avant l'envoi : quelques centaines de Ko au lieu de plusieurs Mo.
// Si le navigateur n'y arrive pas, l'originale part et le serveur s'en charge.
async function reduire(fichier: File): Promise<Blob> {
  try {
    const image = await createImageBitmap(fichier, { imageOrientation: 'from-image' });
    const { largeur, hauteur } = dimensionsReduites(image.width, image.height, COTE_ENVOI);
    const toile = document.createElement('canvas');
    toile.width = largeur;
    toile.height = hauteur;
    toile.getContext('2d')?.drawImage(image, 0, 0, largeur, hauteur);
    image.close();
    const reduite = await new Promise<Blob | null>((fin) => toile.toBlob(fin, 'image/jpeg', 0.85));
    return reduite ?? fichier;
  } catch {
    return fichier;
  }
}

function IconePhoto({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </svg>
  );
}

type Proprietes = {
  ligneId: string;
  nom: string;
  photos: PhotoDeLigne[];
  lectureSeule: boolean;
  // en salle, pas de carte : la photo prend toute la place pour la demander
  sansCarte?: boolean;
};

// La première photo sert de topo, en grand avec son tracé ; les suivantes en vignettes
export function PhotosLigne({ ligneId, nom, photos, lectureSeule, sansCarte = false }: Proprietes) {
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [etat, envoyer, envoi] = useActionState(ajouterPhoto, {});
  const [reduction, setReduction] = useState(false);
  const [, demarrer] = useTransition();
  const occupe = reduction || envoi;
  const peutAjouter = !lectureSeule && photos.length < PHOTOS_PAR_LIGNE;
  const indexOuverte = photos.findIndex((photo) => photo.id === ouverte);

  async function choisir(evenement: ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.target.files?.[0];
    evenement.target.value = '';
    if (!fichier) return;
    setReduction(true);
    const photo = await reduire(fichier);
    setReduction(false);
    const formData = new FormData();
    formData.set('ligneId', ligneId);
    formData.set('photo', photo, 'photo.jpg');
    demarrer(() => envoyer(formData));
  }

  const champ = (
    <input type="file" accept="image/*" onChange={choisir} disabled={occupe} className="sr-only" />
  );
  const erreur = etat.erreur && !occupe && (
    <p role="alert" className="text-sm text-erreur">
      {etat.erreur}
    </p>
  );

  if (photos.length === 0 && sansCarte) {
    if (lectureSeule) return null;
    return (
      <div className="flex flex-col gap-2">
        <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gris-clair p-6 text-center text-gris outline-accent active:bg-releve has-focus-visible:outline-2">
          {champ}
          <IconePhoto className="mb-1 size-10" />
          <span className="text-encre">{occupe ? 'Envoi de la photo…' : 'Ajouter une photo'}</span>
          <span className="max-w-64 text-sm">
            En salle, c’est elle qui retrouve la ligne parmi les autres, et qui porte son tracé.
          </span>
        </label>
        {erreur}
      </div>
    );
  }

  if (photos.length === 0) {
    if (lectureSeule) return null;
    return (
      <div className="flex flex-col gap-2">
        <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-gris-clair p-4 text-gris outline-accent active:bg-releve has-focus-visible:outline-2">
          {champ}
          <IconePhoto className="size-7 shrink-0" />
          <span>
            <span className="block text-encre">
              {occupe ? 'Envoi de la photo…' : 'Ajouter une photo'}
            </span>
            <span className="block text-sm">Le bloc ou la paroi, pour y tracer la ligne.</span>
          </span>
        </label>
        {erreur}
      </div>
    );
  }

  const [topo, ...autres] = photos;

  return (
    <section aria-label="Photos" className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOuverte(topo.id)}
        aria-label="Agrandir la photo"
        className="flex justify-center overflow-hidden rounded-2xl bg-noir outline-accent focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <PhotoTracee photo={topo} nom={nom} className="max-h-[60dvh] w-auto" />
      </button>

      {(autres.length > 0 || peutAjouter) && (
        <ul className="grid grid-cols-4 gap-2">
          {autres.map((photo) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setOuverte(photo.id)}
                aria-label="Agrandir la photo"
                className="block aspect-square w-full overflow-hidden rounded-xl bg-trait outline-accent focus-visible:outline-2"
              >
                <Image
                  src={source(photo.id, true)}
                  width={400}
                  height={400}
                  unoptimized
                  alt={`Autre photo de ${nom}`}
                  className="size-full object-cover"
                />
              </button>
            </li>
          ))}
          {peutAjouter && (
            <li>
              <label className="flex aspect-square w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gris-clair text-xs text-gris outline-accent active:bg-releve has-focus-visible:outline-2">
                {champ}
                <IconePhoto className="size-6" />
                {occupe ? 'Envoi…' : 'Ajouter'}
              </label>
            </li>
          )}
        </ul>
      )}
      {erreur}

      {indexOuverte >= 0 && (
        <Visionneuse
          photos={photos}
          index={indexOuverte}
          nom={nom}
          lectureSeule={lectureSeule}
          onChanger={(index) => setOuverte(photos[index].id)}
          onFermer={() => setOuverte(null)}
        />
      )}
    </section>
  );
}

function PhotoTracee({
  photo,
  nom,
  trace = photo.trace,
  className,
}: {
  photo: PhotoDeLigne;
  nom: string;
  trace?: Trace | null;
  className: string;
}) {
  return (
    <span className="relative block w-fit">
      <Image
        src={source(photo.id)}
        width={photo.largeur}
        height={photo.hauteur}
        unoptimized
        draggable={false}
        alt={photo.trace ? `Photo de ${nom}, avec le tracé de la ligne` : `Photo de ${nom}`}
        className={`block max-w-full select-none ${className}`}
      />
      {trace && trace.length > 0 && <TraceSurPhoto trace={trace} />}
    </span>
  );
}

// Le tracé est en coordonnées de 0 à 1 : étiré sur la photo, il tombe juste à toutes les tailles.
// non-scaling-stroke garde un trait de la même épaisseur malgré l'étirement.
function TraceSurPhoto({ trace }: { trace: Trace }) {
  const points = trace.map(([x, y]) => `${x},${y}`).join(' ');
  const [departX, departY] = trace[0];
  const trait = {
    points,
    fill: 'none',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    vectorEffect: 'non-scaling-stroke',
  } as const;

  return (
    <>
      <svg
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <polyline {...trait} stroke="#fff" strokeOpacity="0.9" strokeWidth="7" />
        <polyline {...trait} className="stroke-accent" strokeWidth="3.5" />
      </svg>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-[3px] border-white bg-accent"
        style={{ left: `${departX * 100}%`, top: `${departY * 100}%` }}
      />
    </>
  );
}

function Visionneuse({
  photos,
  index,
  nom,
  lectureSeule,
  onChanger,
  onFermer,
}: {
  photos: PhotoDeLigne[];
  index: number;
  nom: string;
  lectureSeule: boolean;
  onChanger: (index: number) => void;
  onFermer: () => void;
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const doigtPose = useRef(false);
  // null hors du mode tracé ; sinon les points posés depuis l'entrée dans le mode
  const [trace, setTrace] = useState<Trace | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const photo = photos[index];

  useEffect(() => {
    dialogue.current?.showModal();
  }, []);

  function changer(suivant: number) {
    setTrace(null);
    setConfirmer(false);
    setErreur(null);
    onChanger(suivant);
  }

  function poser(evenement: PointerEvent<HTMLSpanElement>) {
    if (!trace) return;
    evenement.currentTarget.setPointerCapture(evenement.pointerId);
    doigtPose.current = true;
    const cadre = evenement.currentTarget.getBoundingClientRect();
    // un nouveau geste remplace le tracé : la ligne se trace d'un seul trait
    setTrace([pointDans(evenement.clientX, evenement.clientY, cadre)]);
  }

  function glisser(evenement: PointerEvent<HTMLSpanElement>) {
    if (!doigtPose.current) return;
    const point = pointDans(
      evenement.clientX,
      evenement.clientY,
      evenement.currentTarget.getBoundingClientRect(),
    );
    setTrace((actuel) => [...(actuel ?? []), point]);
  }

  function enregistrer() {
    const points = trace && trace.length >= 2 ? simplifierTrace(trace) : null;
    setErreur(null);
    demarrer(async () => {
      const resultat = await tracerLigne(photo.id, points);
      if (resultat.erreur) setErreur(resultat.erreur);
      else setTrace(null);
    });
  }

  const bouton = 'bouton h-12 rounded-xl px-4 active:bg-white/15';

  return (
    <dialog
      ref={dialogue}
      onClose={onFermer}
      aria-label={`Photos de ${nom}`}
      className="fixed inset-0 m-0 hidden h-dvh max-h-none w-full max-w-none flex-col bg-noir p-0 text-white backdrop:bg-noir open:flex"
    >
      <div className="flex items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
        <p className="pl-3 font-chiffres text-xl font-semibold">
          {photos.length > 1 && `${index + 1} / ${photos.length}`}
        </p>
        <button
          type="button"
          onClick={() => dialogue.current?.close()}
          className={`${bouton} font-normal`}
        >
          Fermer
        </button>
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center px-2">
        <span
          onPointerDown={poser}
          onPointerMove={glisser}
          onPointerUp={() => (doigtPose.current = false)}
          onPointerCancel={() => (doigtPose.current = false)}
          className={trace ? 'cursor-crosshair touch-none' : undefined}
        >
          <PhotoTracee
            photo={photo}
            nom={nom}
            trace={trace ?? photo.trace}
            className="max-h-[calc(100dvh-10rem)] w-auto"
          />
        </span>
      </div>

      <div className="flex min-h-24 flex-col justify-center gap-2 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {erreur && (
          <p role="alert" className="px-3 text-sm text-erreur-pale">
            {erreur}
          </p>
        )}
        {trace ? (
          <>
            <p className="px-3 text-sm text-white/70">
              Trace la ligne du départ à la sortie, d’un seul geste.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTrace([])}
                className={`${bouton} font-normal`}
              >
                Effacer
              </button>
              <button
                type="button"
                onClick={() => setTrace(null)}
                className={`${bouton} ml-auto font-normal`}
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={enregistrer}
                disabled={enCours}
                className="bouton h-12 rounded-xl bg-accent px-5 active:bg-accent-presse"
              >
                Enregistrer
              </button>
            </div>
          </>
        ) : confirmer ? (
          <form
            action={async (formData) => {
              await supprimerPhoto(formData);
              onFermer();
            }}
            className="flex items-center gap-2"
          >
            <input type="hidden" name="id" value={photo.id} />
            <p className="flex-1 px-3 text-sm">Supprimer cette photo ?</p>
            <button
              type="button"
              autoFocus
              onClick={() => setConfirmer(false)}
              className={`${bouton} font-normal`}
            >
              Annuler
            </button>
            <button className="bouton h-12 rounded-xl bg-erreur px-4">Supprimer</button>
          </form>
        ) : (
          <div className="flex items-center gap-1">
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => changer((index - 1 + photos.length) % photos.length)}
                  aria-label="Photo précédente"
                  className={`${bouton} px-3`}
                >
                  <Chevron className="size-6 rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => changer((index + 1) % photos.length)}
                  aria-label="Photo suivante"
                  className={`${bouton} px-3`}
                >
                  <Chevron className="size-6 -rotate-90" />
                </button>
              </>
            )}
            {!lectureSeule && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmer(true)}
                  className={`${bouton} ml-auto font-normal`}
                >
                  Supprimer
                </button>
                <button
                  type="button"
                  onClick={() => setTrace([])}
                  className="bouton h-12 rounded-xl bg-accent px-5 active:bg-accent-presse"
                >
                  {photo.trace ? 'Modifier le tracé' : 'Tracer la ligne'}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
