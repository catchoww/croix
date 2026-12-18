'use client';

import Image from 'next/image';
import Link from 'next/link';
import { bandeDe } from '@/domaine/cotations';
import { useActionState, useState, useTransition, type ChangeEvent } from 'react';
import { IconePhoto } from '../../icones';
import { reduirePhoto } from '../../reduire-photo';
import { photographierSecteur } from '../photo-secteur';

type Proprietes = {
  secteurId: string;
  // le site quand il n'a qu'un secteur, le secteur sinon
  nom: string;
  quoi: 'site' | 'secteur';
  photo: { id: string; largeur: number; hauteur: number } | null;
  // les lignes du secteur posées sur la photo, de 0 à 1
  placees: {
    id: string;
    numero: number;
    nom: string;
    cotation: string | null;
    x: number;
    y: number;
  }[];
  // de quoi suggérer de placer les lignes quand aucune ne l'est
  aPlacer: boolean;
  lectureSeule: boolean;
};

// La paroi ou le rocher en entier : ses lignes viendront s'y placer
export function PhotoSecteur({
  secteurId,
  nom,
  quoi,
  photo,
  placees,
  aPlacer,
  lectureSeule,
}: Proprietes) {
  const [etat, envoyer, envoi] = useActionState(photographierSecteur, {});
  const [reduction, setReduction] = useState(false);
  const [, demarrer] = useTransition();
  const occupe = reduction || envoi;

  if (lectureSeule && !photo) return null;

  async function choisir(evenement: ChangeEvent<HTMLInputElement>) {
    const fichier = evenement.target.files?.[0];
    evenement.target.value = '';
    if (!fichier) return;
    setReduction(true);
    const reduite = await reduirePhoto(fichier);
    setReduction(false);
    const formData = new FormData();
    formData.set('secteurId', secteurId);
    formData.set('photo', reduite, 'photo.jpg');
    demarrer(() => envoyer(formData));
  }

  const champ = (
    <input
      type="file"
      accept="image/*"
      onChange={choisir}
      disabled={occupe}
      aria-label={photo ? `Remplacer la photo de ${nom}` : `Ajouter une photo de ${nom}`}
      className="sr-only"
    />
  );

  return (
    <div className="flex flex-col gap-2">
      {photo ? (
        // en entier, sans recadrage : les lignes s'y placeront en proportion de l'image.
        // Une photo en hauteur se rétrécit pour tenir dans l'écran.
        <figure
          style={{ maxWidth: `calc(70dvh * ${photo.largeur / photo.hauteur})` }}
          className="relative mx-auto w-full overflow-hidden bg-trait lg:rounded-2xl"
        >
          <Image
            src={`/api/photos/${photo.id}`}
            width={photo.largeur}
            height={photo.hauteur}
            unoptimized
            alt={`Photo de ${nom}`}
            className="h-auto w-full"
          />
          {placees.map((ligne) => (
            <Link
              key={ligne.id}
              href={`/lignes/${ligne.id}`}
              aria-label={ligne.cotation ? `${ligne.nom}, ${ligne.cotation}` : ligne.nom}
              style={{ left: `${ligne.x * 100}%`, top: `${ligne.y * 100}%` }}
              className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-white focus-visible:outline-2 active:scale-95"
            >
              <span className="size-9">
                <span
                  className="repere-ligne"
                  data-bande={ligne.cotation ? bandeDe(ligne.cotation) : undefined}
                >
                  {ligne.numero}
                </span>
              </span>
            </Link>
          ))}
          {!lectureSeule && (
            <label className="absolute right-2 bottom-2 bouton h-10 cursor-pointer rounded-xl bg-noir/55 px-3 text-sm font-normal text-white outline-white backdrop-blur-sm active:bg-noir/70 has-focus-visible:outline-2">
              {champ}
              <IconePhoto className="size-5" />
              {occupe ? 'Envoi…' : 'Remplacer'}
            </label>
          )}
        </figure>
      ) : (
        <label className="mx-5 flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-gris p-4 text-gris outline-accent active:bg-surface has-focus-visible:outline-2 lg:mx-0 lg:aspect-[16/10] lg:flex-col lg:justify-center lg:text-center">
          {champ}
          <IconePhoto className="size-7 shrink-0" />
          <span>
            <span className="block text-encre">
              {occupe ? 'Envoi de la photo…' : `Ajouter une photo du ${quoi}`}
            </span>
            <span className="block text-sm">
              La paroi ou le rocher en entier, pour y placer ses lignes.
            </span>
          </span>
        </label>
      )}
      {photo && placees.length === 0 && aPlacer && !lectureSeule && (
        <p className="mx-5 text-sm text-gris lg:mx-0">
          Chaque ligne se place sur la photo depuis son onglet Infos.
        </p>
      )}
      {etat.erreur && !occupe && (
        <p role="alert" className="mx-5 text-sm text-erreur lg:mx-0">
          {etat.erreur}
        </p>
      )}
    </div>
  );
}
