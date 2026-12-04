import Link from 'next/link';
import type { ComponentType } from 'react';
import { IconeCarnet, IconeProfil, IconeProgression, IconeSites } from './icones';

type Ecran = 'profil' | 'carnet' | 'seance' | 'lieux' | 'progres';

// Sous le pouce : une capsule qui flotte au-dessus du contenu, les quatre écrans et au centre
// la marque, qui ouvre une séance. Les lieux viennent avant le progrès : on y va en grimpant. Chaque page dit où elle se trouve : lire l'adresse côté
// client empêcherait le rendu statique des pages.
// Sur grand écran, la même barre devient une colonne à gauche, séance en tête ; le body
// laisse sa place grâce à data-colonne.
export function BarreNavigation({ ecran }: { ecran: Ecran }) {
  return (
    <nav
      aria-label="Navigation principale"
      data-colonne
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-md lg:inset-y-0 lg:right-auto lg:left-0 lg:mx-0 lg:flex lg:w-60 lg:max-w-none lg:flex-col lg:gap-8 lg:border-r lg:border-trait lg:bg-surface lg:px-4 lg:py-8"
    >
      <p className="hidden px-3 font-chiffres text-3xl leading-none font-semibold tracking-tight lg:block">
        Croix
      </p>
      <ul className="grid grid-cols-5 items-center rounded-[1.75rem] border border-trait bg-surface/85 p-1.5 shadow-[0_12px_32px_-12px_rgb(14_17_23/0.35)] backdrop-blur-xl backdrop-saturate-150 lg:flex lg:flex-col lg:items-stretch lg:gap-1 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none">
        <Onglet href="/" libelle="Profil" Icone={IconeProfil} actif={ecran === 'profil'} />
        <Onglet href="/carnet" libelle="Carnet" Icone={IconeCarnet} actif={ecran === 'carnet'} />
        <li className="flex justify-center lg:order-first lg:mb-4">
          <Link
            href="/seance"
            aria-current={ecran === 'seance' ? 'page' : undefined}
            aria-label="Séance"
            className="group flex size-14 items-center justify-center gap-2 rounded-[1.375rem] bg-accent outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-accent-presse aria-[current=page]:ring-4 aria-[current=page]:ring-accent/25 lg:h-12 lg:w-full lg:rounded-2xl lg:hover:bg-accent-presse"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
              <path
                d="m7 7 10 10M17 7 7 17"
                stroke="#fff"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            </svg>
            <span className="hidden font-medium text-white lg:inline">Séance</span>
          </Link>
        </li>
        <Onglet href="/sites" libelle="Lieux" Icone={IconeSites} actif={ecran === 'lieux'} />
        <Onglet
          href="/progression"
          libelle="Progrès"
          Icone={IconeProgression}
          actif={ecran === 'progres'}
        />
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
        className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-[1.375rem] text-[11px] text-gris outline-accent focus-visible:outline-2 active:bg-releve aria-[current=page]:bg-accent-pale aria-[current=page]:font-medium aria-[current=page]:text-accent-fonce lg:h-11 lg:flex-row lg:justify-start lg:gap-3 lg:rounded-xl lg:px-3 lg:text-[15px] lg:hover:bg-releve lg:aria-[current=page]:hover:bg-accent-pale"
      >
        <Icone className="size-6 shrink-0" />
        {libelle}
      </Link>
    </li>
  );
}
