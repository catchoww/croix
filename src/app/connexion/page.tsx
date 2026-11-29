import type { Metadata } from 'next';
import { FormulaireConnexion } from './formulaire-connexion';

export const metadata: Metadata = { title: 'Connexion · Croix' };

export default function Connexion() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 p-6">
      <h1 className="text-4xl font-black">Croix</h1>
      <FormulaireConnexion />
    </main>
  );
}
