import Link from 'next/link';
import type { ComponentType } from 'react';
import { IconeCarnet, IconePlus, IconeProfil, IconeProgression, IconeSites } from './icones';
import { Marque } from './marque';

type Ecran = 'profil' | 'carnet' | 'seance' | 'lieux' | 'progres';

// Sur téléphone, une barre posée en bas de l'écran : les quatre écrans et au centre le bouton
// qui ouvre une séance. Les lieux viennent avant la progression : on y va en grimpant. Chaque
// page dit où elle se trouve : lire l'adresse côté client empêcherait le rendu statique.
// Sur grand écran, la même barre devient une colonne à gauche, la marque en tête et la séance
// en bas ; le body laisse sa place grâce à data-colonne. Pendant la saisie d'une séance, le
// téléphone garde tout l'écran pour noter : la barre n'y reste que sur grand écran.
export function BarreNavigation({
  ecran,
  bureauSeulement = false,
}: {
  ecran: Ecran;
  bureauSeulement?: boolean;
}) {
  return (
    <nav
      aria-label="Navigation principale"
      data-colonne
      className={`${bureauSeulement ? 'max-lg:hidden' : ''} fixed inset-x-0 bottom-0 z-10 border-t border-trait bg-fond/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:inset-y-0 lg:right-auto lg:flex lg:w-60 lg:flex-col lg:border-t-0 lg:bg-surface lg:px-4 lg:pt-7 lg:pb-6 lg:backdrop-blur-none`}
    >
      <p className="hidden px-2 pb-8 lg:block">
        <Marque petite />
      </p>
      <ul className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-1 lg:mx-0 lg:flex lg:h-auto lg:max-w-none lg:flex-1 lg:flex-col lg:items-stretch lg:gap-1 lg:px-0">
        <Onglet href="/" libelle="Profil" Icone={IconeProfil} actif={ecran === 'profil'} />
        <Onglet href="/carnet" libelle="Carnet" Icone={IconeCarnet} actif={ecran === 'carnet'} />
        <li className="flex justify-center lg:order-last lg:mt-auto">
          <Link
            href="/seance"
            aria-current={ecran === 'seance' ? 'page' : undefined}
            aria-label="Nouvelle séance"
            className="flex h-12 w-16 items-center justify-center gap-2 rounded-2xl bg-accent text-sur-accent outline-accent focus-visible:outline-2 focus-visible:outline-offset-2 active:bg-accent-presse lg:h-13 lg:w-full lg:hover:bg-accent-presse"
          >
            <IconePlus className="size-6" />
            <span className="hidden font-semibold lg:inline">Nouvelle séance</span>
          </Link>
        </li>
        <Onglet href="/sites" libelle="Lieux" Icone={IconeSites} actif={ecran === 'lieux'} />
        <Onglet
          href="/progression"
          libelle="Progression"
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
        className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium text-gris outline-accent focus-visible:outline-2 active:bg-surface aria-[current=page]:text-encre lg:h-11 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-[15px] lg:hover:bg-releve lg:aria-[current=page]:bg-fond lg:aria-[current=page]:hover:bg-fond"
      >
        <Icone className="size-6 shrink-0" />
        {libelle}
      </Link>
    </li>
  );
}
