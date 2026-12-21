import Link from 'next/link';
import type { EntreeDuCarnet } from '@/serveur/carnet';
import { CroixStylo } from '../croix-stylo';
import { dateCourte } from '../dates';
import { libellesStyle } from '../libelles';
import { TuileCotation } from '../tuile-cotation';

// Les colonnes du carnet sur grand écran, reprises par l'en-tête du tableau
export const colonnesCarnet =
  'grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-cols-[3.25rem_minmax(0,1.4fr)_minmax(0,1fr)_8rem_5rem_6.5rem]';

// Dans le carnet, la ligne s'étale en tableau sur grand écran ; ailleurs, elle reste compacte
export function LigneDuCarnet({
  entree,
  tableau = false,
}: {
  entree: EntreeDuCarnet;
  tableau?: boolean;
}) {
  const colonne = tableau ? 'hidden lg:block' : 'hidden';
  const style = entree.style && libellesStyle[entree.style].toLowerCase();
  const essais = `${entree.essais} ${entree.essais > 1 ? 'essais' : 'essai'}`;
  const details = [entree.site, style, essais, entree.mode === 'MOULINETTE' && 'moulinette'].filter(
    Boolean,
  );

  return (
    <li className="border-b border-trait">
      <Link
        href={`/lignes/${entree.ligneId}`}
        className={`-mx-2 grid items-center gap-3 rounded-xl px-2 py-3 outline-accent focus-visible:outline-2 active:bg-surface lg:hover:bg-surface ${tableau ? `lg:gap-5 ${colonnesCarnet}` : 'grid-cols-[auto_minmax(0,1fr)_auto]'}`}
      >
        <TuileCotation cotation={entree.cotation} prises={entree.couleurPrises} />
        <div className="min-w-0">
          <p className="truncate font-medium">{entree.nom}</p>
          <p className={`truncate text-sm text-gris ${tableau ? 'lg:hidden' : ''}`}>
            {details.join(', ')}
          </p>
        </div>
        <p className={`truncate text-gris ${colonne}`}>{entree.site}</p>
        <p className={`text-gris first-letter:uppercase ${colonne}`}>
          {style ?? '–'}
          {entree.mode === 'MOULINETTE' && <span className="block text-sm">moulinette</span>}
        </p>
        <p className={`text-gris ${colonne}`}>{essais}</p>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 font-chiffres text-lg leading-tight font-semibold">
            {entree.croix && <CroixStylo className="size-4" />}
            {dateCourte(entree.date.toISOString().slice(0, 10))}
          </p>
          {!entree.croix && <p className="text-xs text-gris">répétition</p>}
        </div>
      </Link>
    </li>
  );
}
