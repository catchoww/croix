import Link from 'next/link';
import type { ComponentType } from 'react';
import { IconeAccueil, IconeCarnet, IconeProgression, IconeSites } from './icones';

type Ecran = 'accueil' | 'carnet' | 'seance' | 'progression' | 'sites';

// Sous le pouce : les quatre écrans, et au centre la marque, qui ouvre une séance. Chaque page
// dit où elle se trouve : lire l'adresse côté client empêcherait le rendu statique des pages.
export function BarreNavigation({ ecran }: { ecran: Ecran }) {
  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-trait bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 px-2">
        <Onglet href="/" libelle="Accueil" Icone={IconeAccueil} actif={ecran === 'accueil'} />
        <Onglet href="/carnet" libelle="Carnet" Icone={IconeCarnet} actif={ecran === 'carnet'} />
        <li className="flex justify-center">
          <Link
            href="/seance"
            aria-current={ecran === 'seance' ? 'page' : undefined}
            className="group -mt-4 flex flex-col items-center gap-1 rounded-2xl text-[11px] text-gris outline-accent focus-visible:outline-2 aria-[current=page]:text-accent-fonce"
          >
            <span className="flex size-14 items-center justify-center rounded-2xl bg-accent shadow-[0_8px_20px_-8px_rgb(91_75_219/0.7)] group-active:bg-accent-presse">
              <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
                <path
                  d="m7 7 10 10M17 7 7 17"
                  stroke="#fff"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            Séance
          </Link>
        </li>
        <Onglet
          href="/progression"
          libelle="Progression"
          Icone={IconeProgression}
          actif={ecran === 'progression'}
        />
        <Onglet href="/sites" libelle="Sites" Icone={IconeSites} actif={ecran === 'sites'} />
      </ul>
    </nav>
  );
}

function Onglet({
  href,
  libelle,
  Icone,
  actif,
}: {
  href: string;
  libelle: string;
  Icone: ComponentType<{ className?: string }>;
  actif: boolean;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={actif ? 'page' : undefined}
        className="flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-[11px] text-gris outline-accent focus-visible:outline-2 active:bg-releve aria-[current=page]:font-medium aria-[current=page]:text-accent-fonce"
      >
        <Icone className="size-6" />
        {libelle}
      </Link>
    </li>
  );
}
