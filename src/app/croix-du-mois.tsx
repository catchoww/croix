import type { EntreeDuCarnet } from '@/serveur/carnet';
import { bandeDe } from '@/domaine/cotations';
import { CroixStylo } from './croix-stylo';
import { nomDuMois } from './dates';

// Chaque croix dans la couleur de sa tranche, et penchée un peu, toujours de la même façon.
// La tranche noire se confondrait avec le panneau : elle reste de la couleur du texte.
function Croix({
  index,
  cotation,
  premierCoup,
}: {
  index: number;
  cotation: string | null;
  premierCoup: boolean;
}) {
  const bande = cotation ? bandeDe(cotation) : undefined;
  return (
    <CroixStylo
      className={`size-10 ${premierCoup ? '' : 'opacity-45'}`}
      style={{
        rotate: `${((index * 37) % 11) - 5}deg`,
        color: bande && bande !== 'noir' ? `var(--color-bande-${bande})` : undefined,
      }}
    />
  );
}

// Le mois en cours sur un panneau à l'encre, en tête de la progression : la seule chose qui y crie
export function CroixDuMois({ mois, croix }: { mois: string; croix: EntreeDuCarnet[] }) {
  const nom = nomDuMois(mois);
  const premierCoup = croix.filter((entree) => entree.style !== 'APRES_TRAVAIL').length;

  return (
    <section
      aria-labelledby="mois"
      className="flex flex-col gap-5 rounded-3xl bg-accent p-5 text-sur-accent lg:p-7"
    >
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 id="mois" className="font-chiffres text-6xl leading-[0.85] font-semibold capitalize">
            {nom}
          </h2>
          <p className="mt-2 text-sur-accent/90">
            {croix.length === 0
              ? `Pas encore de croix en ${nom}.`
              : premierCoup > 0
                ? `dont ${premierCoup} du premier coup`
                : 'toutes après travail'}
          </p>
        </div>
        {croix.length > 0 && (
          <p className="text-right font-chiffres text-6xl leading-[0.85] font-semibold">
            {croix.length}
            <span className="block font-sans text-sm font-normal text-sur-accent/90">croix</span>
          </p>
        )}
      </div>

      {croix.length > 0 && (
        <>
          <ol className="grid grid-cols-6 gap-x-1 gap-y-3 sm:grid-cols-10 lg:grid-cols-14">
            {croix.map((entree, index) => (
              <li key={entree.id} className="flex flex-col items-center">
                <Croix
                  index={index}
                  cotation={entree.cotation}
                  premierCoup={entree.style !== 'APRES_TRAVAIL'}
                />
                <span className="font-chiffres text-sm leading-none font-semibold text-sur-accent/90">
                  {entree.cotation ?? '–'}
                </span>
                <span className="sr-only">
                  {entree.nom},{' '}
                  {entree.style === 'APRES_TRAVAIL' ? 'après travail' : 'premier coup'}
                </span>
              </li>
            ))}
          </ol>
          <p className="flex gap-5 text-sm text-sur-accent/90">
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-sur-accent" />
              du premier coup
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-sur-accent/45" />
              après travail
            </span>
          </p>
        </>
      )}
    </section>
  );
}
