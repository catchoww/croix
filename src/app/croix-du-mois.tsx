import type { EntreeDuCarnet } from '@/serveur/carnet';
import { nomDuMois } from './dates';

// Tracée comme au stylo : chaque croix penche un peu, toujours de la même façon
function Croix({ index, premierCoup }: { index: number; premierCoup: boolean }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={`size-10 ${premierCoup ? 'text-sur-accent' : 'text-sur-accent/45'}`}
      style={{ rotate: `${((index * 37) % 11) - 5}deg` }}
    >
      <path
        d="M8 7.5c5 5.2 10.5 11.4 16 17.5M24.5 7c-5.6 5.6-11 11.4-16.5 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Le mois en cours sur un panneau violet, en tête de la progression : la seule chose qui y crie
export function CroixDuMois({ mois, croix }: { mois: string; croix: EntreeDuCarnet[] }) {
  const nom = nomDuMois(mois);
  const premierCoup = croix.filter((entree) => entree.style !== 'APRES_TRAVAIL').length;

  return (
    <section
      aria-labelledby="mois"
      className="flex flex-col gap-5 rounded-[2rem] bg-accent p-5 text-sur-accent"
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
          <ol className="grid grid-cols-6 gap-x-1 gap-y-3">
            {croix.map((entree, index) => (
              <li key={entree.id} className="flex flex-col items-center">
                <Croix index={index} premierCoup={entree.style !== 'APRES_TRAVAIL'} />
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
              <span className="size-2.5 rounded-full bg-white" />
              du premier coup
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-white/45" />
              après travail
            </span>
          </p>
        </>
      )}
    </section>
  );
}
