import Link from 'next/link';
import type { EntreeDuCarnet } from '@/serveur/carnet';
import { dateCourte } from '../dates';
import { libellesStyle } from '../libelles';
import { TuileCotation } from '../tuile-cotation';

export function LigneDuCarnet({ entree }: { entree: EntreeDuCarnet }) {
  const details = [
    entree.site,
    entree.style && libellesStyle[entree.style].toLowerCase(),
    `${entree.essais} ${entree.essais > 1 ? 'essais' : 'essai'}`,
    entree.mode === 'MOULINETTE' && 'moulinette',
  ].filter(Boolean);

  return (
    <li className="border-b border-trait">
      <Link
        href={`/lignes/${entree.ligneId}`}
        className="flex items-center gap-4 py-3 active:bg-trait"
      >
        <TuileCotation cotation={entree.cotation} pleine={entree.croix} />
        <div className="min-w-0 flex-1">
          <p className="truncate">{entree.nom}</p>
          <p className="truncate text-sm text-gris">{details.join(' · ')}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-chiffres text-lg leading-tight font-semibold">
            {dateCourte(entree.date.toISOString().slice(0, 10))}
          </p>
          {!entree.croix && <p className="text-xs text-gris">répétition</p>}
        </div>
      </Link>
    </li>
  );
}
