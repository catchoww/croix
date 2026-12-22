import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Marque } from '../marque';
import { AvisInscriptions } from './avis-inscriptions';
import { FormulaireConnexion } from './formulaire-connexion';
import { TopoAnime } from './topo-anime';

export const metadata: Metadata = { title: 'Connexion · Croix' };

export default function Connexion() {
  return (
    <main className="flex flex-1 flex-col lg:grid lg:min-h-dvh lg:grid-cols-[minmax(28rem,2fr)_3fr]">
      <TopoAnime className="h-[27dvh] min-h-44 lg:order-last lg:h-auto" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-7 px-6 py-7 lg:gap-10 lg:px-10">
        <div className="flex flex-col gap-3">
          <h1>
            <Marque />
          </h1>
          <p className="text-lg text-gris">Ton carnet de bloc et de voie.</p>
        </div>
        <FormulaireConnexion
          avis={
            <Suspense>
              <AvisInscriptions />
            </Suspense>
          }
        />
      </div>
    </main>
  );
}
