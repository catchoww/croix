'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { bandeDe } from '@/domaine/cotations';
import type { LigneLocale, SecteurLocal } from '@/hors-ligne/base';
import { Chevron } from '../chevron';

type LignePlacee = LigneLocale & { photoX: number; photoY: number };

const estPlacee = (ligne: LigneLocale): ligne is LignePlacee =>
  ligne.photoX != null && ligne.photoY != null;

// Les secteurs dont la photo porte au moins une ligne encore à noter
export function secteursEnPhoto(secteurs: SecteurLocal[], lignes: LigneLocale[]) {
  return secteurs.flatMap(({ id, nom, photo }) => {
    const placees = lignes.filter(estPlacee).filter((ligne) => ligne.secteurId === id);
    return photo && placees.length > 0 ? [{ id, nom, photo, placees }] : [];
  });
}

export type SecteurEnPhoto = ReturnType<typeof secteursEnPhoto>[number];

const adresseDe = (secteur: SecteurEnPhoto) => `/api/photos/${secteur.photo.id}`;

// Demandées dès l'ouverture de la séance : le service worker les garde pour le pied du rocher,
// où il n'y a souvent plus de réseau
export function useGarderPhotos(secteurs: SecteurEnPhoto[]) {
  const adresses = secteurs.map(adresseDe).join(' ');
  useEffect(() => {
    if (!adresses || !navigator.serviceWorker?.controller) return;
    for (const adresse of adresses.split(' ')) fetch(adresse).catch(() => {});
  }, [adresses]);
}

export function PhotoAToucher({
  secteurs,
  notees,
  onChoisir,
}: {
  secteurs: SecteurEnPhoto[];
  notees: LigneLocale[];
  onChoisir: (ligne: LigneLocale) => void;
}) {
  const [secteurChoisi, setSecteurChoisi] = useState(secteurs[0].id);
  const [absente, setAbsente] = useState<string>();
  const secteur = secteurs.find(({ id }) => id === secteurChoisi) ?? secteurs[0];
  const { photo } = secteur;
  const dejaNotees = notees.filter(estPlacee).filter((ligne) => ligne.secteurId === secteur.id);

  return (
    <div className="flex flex-col gap-3">
      {secteurs.length > 1 && (
        <div className="relative">
          <select
            value={secteur.id}
            onChange={(event) => setSecteurChoisi(event.target.value)}
            aria-label="Secteur"
            className="h-12 champ appearance-none pr-12"
          >
            {secteurs.map(({ id, nom }) => (
              <option key={id} value={id}>
                {nom}
              </option>
            ))}
          </select>
          <Chevron className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-gris" />
        </div>
      )}

      {absente === photo.id ? (
        <p className="text-gris">
          Cette photo n’est pas encore sur le téléphone. La liste reste disponible sans réseau.
        </p>
      ) : (
        <>
          <figure
            style={{ maxWidth: `calc(60dvh * ${photo.largeur / photo.hauteur})` }}
            className="relative mx-auto w-full overflow-hidden rounded-2xl bg-trait"
          >
            <Image
              src={adresseDe(secteur)}
              width={photo.largeur}
              height={photo.hauteur}
              unoptimized
              alt={`Photo du secteur ${secteur.nom}`}
              onError={() => setAbsente(photo.id)}
              className="h-auto w-full"
            />
            {dejaNotees.map((ligne) => (
              <span
                key={ligne.id}
                role="img"
                aria-label={`${ligne.nom}, déjà dans la séance`}
                style={{ left: `${ligne.photoX * 100}%`, top: `${ligne.photoY * 100}%` }}
                className="absolute size-9 -translate-x-1/2 -translate-y-1/2"
              >
                <span className="repere-ligne" data-voisine>
                  {ligne.cotation ?? '–'}
                </span>
              </span>
            ))}
            {secteur.placees.map((ligne) => (
              <button
                key={ligne.id}
                type="button"
                onClick={() => onChoisir(ligne)}
                aria-label={`Ajouter ${ligne.nom}${ligne.cotation ? `, ${ligne.cotation}` : ''}`}
                style={{ left: `${ligne.photoX * 100}%`, top: `${ligne.photoY * 100}%` }}
                className="absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full outline-white focus-visible:outline-2 active:scale-95"
              >
                <span className="size-9">
                  <span
                    className="repere-ligne"
                    data-bande={ligne.cotation ? bandeDe(ligne.cotation) : undefined}
                  >
                    {ligne.cotation ?? '–'}
                  </span>
                </span>
              </button>
            ))}
          </figure>
          <p className="text-sm text-gris">Touche une cotation pour ajouter sa ligne.</p>
        </>
      )}
    </div>
  );
}
