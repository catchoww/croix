'use client';

import { useId, useState } from 'react';
import { modes, ressentis } from '@/domaine/schemas';
import { stylesPossibles } from '@/domaine/styles';
import type { LigneLocale, TentativeLocale } from '@/hors-ligne/base';
import { Chevron } from '../chevron';
import { Confirmation } from '../confirmation';
import { CroixStylo } from '../croix-stylo';
import { dateCourte } from '../dates';
import { libellesMode, libellesRessenti, libellesStyle } from '../libelles';
import { Segments } from '../segments';
import { TuileCotation } from '../tuile-cotation';
import type { Passage } from './passages';

const optionsModes = modes.map((mode) => ({ valeur: mode, libelle: libellesMode[mode] }));

function historique(avant: Passage[], croix: Passage | undefined) {
  if (croix) return `Croix le ${dateCourte(croix.jour)}, une nouvelle croix sera une répétition`;
  const derniere = avant.at(-1);
  if (!derniere) return 'Première fois sur cette ligne';
  if (avant.length === 1) return `Déjà essayée le ${dateCourte(derniere.jour)}`;
  return `Essayée lors de ${avant.length} séances, la dernière le ${dateCourte(derniere.jour)}`;
}

export function CarteTentative({
  tentative,
  ligne,
  avant,
  ouverte,
  onBasculer,
  onModifier,
  onRetirer,
}: {
  tentative: TentativeLocale;
  ligne: LigneLocale;
  avant: Passage[];
  ouverte: boolean;
  onBasculer: () => void;
  onModifier: (tentative: TentativeLocale) => void;
  onRetirer: () => void;
}) {
  const idRessenti = useId();
  const dejaEssayee = avant.length > 0;
  const croix = avant.find((passage) => passage.enchainee);
  const styles = stylesPossibles(ligne.discipline, tentative.essais, dejaEssayee);
  // la croix ne se trace qu'au moment où on la fait, pas chaque fois que la carte se rouvre
  const [vientDePasser, setVientDePasser] = useState(false);

  // le style suit les essais : il se recalcule à chaque changement, et s'efface quand la ligne
  // n'est plus enchaînée
  function changer(changement: Partial<TentativeLocale>) {
    const suivante = { ...tentative, ...changement };
    const possibles = stylesPossibles(ligne.discipline, suivante.essais, dejaEssayee);
    const style =
      suivante.style && possibles.includes(suivante.style) ? suivante.style : possibles[0];
    onModifier({ ...suivante, style: suivante.enchainee ? style : null });
  }

  function basculerEnchainee() {
    const enchainee = !tentative.enchainee;
    changer({ enchainee });
    // une répétition n'est pas une croix de plus
    const nouvelleCroix = enchainee && !croix;
    setVientDePasser(nouvelleCroix);
    // au rythme des deux traits, sur les téléphones qui vibrent
    if (nouvelleCroix) navigator.vibrate?.([20, 130, 30]);
  }

  const resume = [
    `${tentative.essais} ${tentative.essais > 1 ? 'essais' : 'essai'}`,
    tentative.enchainee && tentative.style
      ? libellesStyle[tentative.style].toLowerCase()
      : 'pas enchaînée',
    tentative.enchainee && croix && 'répétition',
    tentative.mode === 'MOULINETTE' && 'moulinette',
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <li className="rounded-2xl bg-surface">
      <button
        type="button"
        onClick={() => {
          setVientDePasser(false);
          onBasculer();
        }}
        aria-expanded={ouverte}
        className="flex w-full items-center gap-4 rounded-2xl p-3 text-left outline-accent focus-visible:outline-2"
      >
        <TuileCotation cotation={ligne.cotation} prises={ligne.couleurPrises} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-lg font-medium">{ligne.nom}</span>
          <span className="block text-sm text-gris">{resume}</span>
        </span>
        <Chevron
          className={`size-5 shrink-0 text-gris transition-transform ${ouverte ? 'rotate-180' : ''}`}
        />
      </button>

      {ouverte && (
        <div className="flex flex-col gap-4 border-t border-trait p-4">
          <p className="text-sm text-gris">{historique(avant, croix)}</p>

          <div className="flex items-center gap-2">
            <p className="flex flex-1 items-baseline gap-2">
              <span className="font-chiffres text-5xl leading-none font-semibold">
                {tentative.essais}
              </span>
              <span className="text-gris">{tentative.essais > 1 ? 'essais' : 'essai'}</span>
            </p>
            <button
              type="button"
              aria-label="Un essai de moins"
              disabled={tentative.essais <= 1}
              onClick={() => changer({ essais: tentative.essais - 1 })}
              className="bouton size-14 rounded-2xl bg-releve text-3xl active:bg-gris-clair/50 disabled:text-gris-clair"
            >
              −
            </button>
            <button
              type="button"
              onClick={() => changer({ essais: tentative.essais + 1 })}
              className="bouton h-14 rounded-2xl bg-fond px-6 text-lg shadow-sm active:bg-releve"
            >
              +1 essai
            </button>
          </div>

          <button
            type="button"
            aria-pressed={tentative.enchainee}
            onClick={basculerEnchainee}
            className="bouton h-16 rounded-2xl bg-releve text-xl active:bg-gris-clair/50 aria-pressed:bg-accent aria-pressed:text-sur-accent"
          >
            {tentative.enchainee && (
              <CroixStylo className={`size-7 ${vientDePasser ? 'croix-tracee' : ''}`} />
            )}
            Enchaînée
          </button>

          {tentative.enchainee &&
            (styles.length > 1 ? (
              <Segments
                nom={`style-${tentative.id}`}
                legende="Style de la croix"
                options={styles.map((style) => ({ valeur: style, libelle: libellesStyle[style] }))}
                valeur={tentative.style ?? undefined}
                onChange={(style) => changer({ style })}
              />
            ) : (
              <p className="text-center text-gris">
                Après travail :{' '}
                {dejaEssayee ? 'la ligne a déjà été essayée' : 'il a fallu plusieurs essais'}
              </p>
            ))}

          {ligne.discipline === 'VOIE' && (
            <Segments
              nom={`mode-${tentative.id}`}
              legende="Mode"
              options={optionsModes}
              valeur={tentative.mode ?? undefined}
              onChange={(mode) => changer({ mode })}
            />
          )}

          <div className="flex flex-col gap-2">
            <p id={idRessenti} className="text-sm text-gris">
              Ressenti de la cotation
            </p>
            <div
              role="group"
              aria-labelledby={idRessenti}
              className="flex gap-1 rounded-2xl bg-releve p-1"
            >
              {ressentis.map((ressenti) => (
                <button
                  key={ressenti}
                  type="button"
                  aria-pressed={tentative.ressenti === ressenti}
                  onClick={() =>
                    changer({ ressenti: tentative.ressenti === ressenti ? null : ressenti })
                  }
                  className="bouton h-11 flex-1 rounded-xl font-normal text-gris aria-pressed:bg-pastille aria-pressed:font-medium aria-pressed:text-encre aria-pressed:shadow-sm"
                >
                  {libellesRessenti[ressenti]}
                </button>
              ))}
            </div>
          </div>

          <Confirmation
            libelle="Retirer de la séance"
            question={`${ligne.nom} et ses essais du jour seront retirés de la séance.`}
            confirmer="Retirer"
            onConfirmer={onRetirer}
          />
        </div>
      )}
    </li>
  );
}
