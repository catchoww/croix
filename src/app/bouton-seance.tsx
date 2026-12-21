'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { seanceEnCours } from '@/domaine/seances';
import { listerSeances } from '@/hors-ligne/base';
import { aujourdhui } from './dates';
import { IconePlus } from './icones';
import { sansRequete } from './seance/navigation';

// La séance du jour est lue sur le téléphone : elle n'est peut-être pas encore partie au serveur.
// Tant qu'elle dure, le bouton la rouvre d'un geste et porte un point.
export function BoutonSeance({
  surLaPage,
  versionDonnees,
}: {
  surLaPage: boolean;
  // relit la séance du jour quand la synchro en apporte une d'un autre appareil
  versionDonnees?: number;
}) {
  const [enCours, setEnCours] = useState<string>();

  useEffect(() => {
    let affiche = true;
    listerSeances()
      .then((seances) => {
        if (affiche) setEnCours(seanceEnCours(seances, aujourdhui())?.id);
      })
      // sans IndexedDB, en navigation privée par exemple, le bouton ouvre simplement la page
      .catch(() => {});
    return () => {
      affiche = false;
    };
  }, [versionDonnees]);

  return (
    <Link
      href={enCours ? `/seance?id=${enCours}` : '/seance'}
      onClick={surLaPage ? sansRequete : undefined}
      aria-current={surLaPage ? 'page' : undefined}
      aria-label={enCours ? 'Reprendre la séance' : 'Nouvelle séance'}
      className="relative flex h-12 w-16 items-center justify-center gap-2 rounded-2xl bg-accent text-sur-accent outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-accent-presse lg:h-13 lg:w-full lg:hover:bg-accent-presse"
    >
      <IconePlus className="size-6" />
      <span className="hidden font-semibold lg:inline">
        {enCours ? 'Reprendre la séance' : 'Nouvelle séance'}
      </span>
      {enCours && (
        <span className="absolute -top-1 -right-1 size-4 rounded-full border-3 border-fond bg-bande-orange lg:border-surface" />
      )}
    </Link>
  );
}
