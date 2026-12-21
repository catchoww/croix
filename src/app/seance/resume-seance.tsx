import Link from 'next/link';
import type { LigneLocale, TentativeLocale } from '@/hors-ligne/base';
import { CroixStylo } from '../croix-stylo';
import { dateCourte } from '../dates';
import { libellesMode, libellesRessenti, libellesStyle } from '../libelles';
import { TuileCotation } from '../tuile-cotation';
import type { Passage } from './passages';

const colonnes =
  'grid-cols-[auto_minmax(0,1fr)_auto] lg:grid-cols-[3.25rem_minmax(0,1.4fr)_minmax(0,1fr)_5rem_7rem_7rem_7rem] lg:gap-5';

function auparavant(avant: Passage[]) {
  const croix = avant.find((passage) => passage.enchainee);
  if (croix) return `croix le ${dateCourte(croix.jour)}`;
  const derniere = avant.at(-1);
  return derniere ? `essayée le ${dateCourte(derniere.jour)}` : 'première fois';
}

// Une séance qui ne se modifie pas se lit d'un coup : une ligne par tentative, rien à déplier
export function ResumeSeance({
  notees,
  passages,
}: {
  notees: { tentative: TentativeLocale; ligne: LigneLocale }[];
  passages: Map<string, Passage[]>;
}) {
  return (
    <div>
      <div
        aria-hidden="true"
        className={`hidden border-b border-encre pb-2 text-sm text-gris lg:grid ${colonnes}`}
      >
        <span className="col-span-2">Ligne</span>
        <span>Avant</span>
        <span>Essais</span>
        <span>Mode</span>
        <span>Ressenti</span>
        <span className="text-right">Résultat</span>
      </div>
      <ol>
        {notees.map(({ tentative, ligne }) => {
          const avant = passages.get(ligne.id) ?? [];
          const repetition = tentative.enchainee && avant.some((passage) => passage.enchainee);
          const essais = `${tentative.essais} ${tentative.essais > 1 ? 'essais' : 'essai'}`;
          const mode = tentative.mode && libellesMode[tentative.mode].toLowerCase();
          const ressenti = tentative.ressenti && libellesRessenti[tentative.ressenti].toLowerCase();
          const details = [essais, mode, ressenti && `ressenti ${ressenti}`].filter(Boolean);

          return (
            <li key={tentative.id} className="border-b border-trait">
              <Link
                href={`/lignes/${ligne.id}`}
                className={`-mx-2 grid items-center gap-3 rounded-xl px-2 py-3 outline-accent focus-visible:outline-2 active:bg-surface lg:hover:bg-surface ${colonnes}`}
              >
                <TuileCotation cotation={ligne.cotation} prises={ligne.couleurPrises} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{ligne.nom}</span>
                  <span className="block text-sm text-gris lg:hidden">{details.join(', ')}</span>
                  <span className="block truncate text-sm text-gris lg:hidden">
                    {auparavant(avant)}
                  </span>
                </span>
                <span className="hidden truncate text-gris lg:block">{auparavant(avant)}</span>
                <span className="hidden text-gris lg:block">{essais}</span>
                <span className="hidden text-gris lg:block">{mode ?? '–'}</span>
                <span className="hidden text-gris lg:block">{ressenti ?? '–'}</span>
                <span className="text-right">
                  <span
                    className={`flex items-center justify-end gap-1 ${tentative.enchainee && !repetition ? 'font-medium' : 'text-gris'}`}
                  >
                    {tentative.enchainee && !repetition && <CroixStylo className="size-4" />}
                    {!tentative.enchainee ? 'essayée' : repetition ? 'répétition' : 'croix'}
                  </span>
                  {tentative.enchainee && !repetition && tentative.style && (
                    <span className="block text-xs text-gris">
                      {libellesStyle[tentative.style].toLowerCase()}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
