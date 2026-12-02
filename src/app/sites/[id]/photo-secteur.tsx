'use client';

import Image from 'next/image';
import { useActionState, useState, useTransition, type ChangeEvent } from 'react';
import { IconePhoto } from '../../icones';
import { reduirePhoto } from '../../reduire-photo';
import { photographierSecteur } from '../photo-secteur';

type Proprietes = {
  secteurId: string;
  // le site quand il n'a qu'un secteur, le secteur sinon
  nom: string;
  quoi: 'site' | 'secteur';
  photo: { id: string } | null;
  lectureSeule: boolean;
};

// La paroi ou le rocher en entier : ses lignes viendront s'y placer
export function PhotoSecteur({ secteurId, nom, quoi, photo, lectureSeule }: Proprietes) {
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
        <div className="flex items-center gap-3">
          <Image
            src={`/api/photos/${photo.id}?miniature`}
            width={400}
            height={400}
            unoptimized
            alt={`Photo de ${nom}`}
            className="size-12 shrink-0 rounded-xl bg-trait object-cover"
          />
          <p className="min-w-0 flex-1 text-sm text-gris">Photo du {quoi}</p>
          {!lectureSeule && (
            <label className="-mr-3 bouton h-11 shrink-0 cursor-pointer rounded-xl px-3 font-normal text-gris outline-accent active:bg-releve has-focus-visible:outline-2">
              {champ}
              {occupe ? 'Envoi…' : 'Remplacer'}
            </label>
          )}
        </div>
      ) : (
        <label className="flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-gris-clair p-4 text-gris outline-accent active:bg-releve has-focus-visible:outline-2">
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
      {etat.erreur && !occupe && (
        <p role="alert" className="text-sm text-erreur">
          {etat.erreur}
        </p>
      )}
    </div>
  );
}
