import type { Metadata } from 'next';
import { Marque } from '../marque';
import { FormulaireConnexion } from './formulaire-connexion';

export const metadata: Metadata = { title: 'Connexion · Croix' };

export default function Connexion() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-10 px-6 py-10">
      <div className="flex flex-col gap-3">
        <h1>
          <Marque />
        </h1>
        <p className="text-gris">Ton carnet de bloc et de voie.</p>
      </div>
      <FormulaireConnexion />
    </main>
  );
}
