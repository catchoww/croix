import type { Metadata } from 'next';
import { Suspense, type ReactNode } from 'react';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { BoutonDeconnexion } from '../bouton-deconnexion';
import { ChoixTheme } from '../choix-theme';
import { EchangeCarnet } from '../echange-carnet';
import { Retour } from '../retour';
import { ChampPrenom } from './champ-prenom';

export const metadata: Metadata = { title: 'Réglages · Croix' };

export default function Reglages() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-4 pb-32 lg:max-w-6xl lg:px-12 lg:pt-8 lg:pb-16 lg:*:max-w-xl">
        <Retour href="/">Profil</Retour>
        <h1 className="titre-page">Réglages</h1>
        <Suspense fallback={<p className="text-gris">Chargement des réglages…</p>}>
          <ContenuReglages />
        </Suspense>
      </main>
      <BarreNavigation ecran="profil" />
    </>
  );
}

function Rubrique({ id, titre, children }: { id: string; titre: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="font-chiffres text-[1.625rem] leading-none font-semibold">
        {titre}
      </h2>
      <div className="flex flex-col gap-4 groupe p-4">{children}</div>
    </section>
  );
}

async function ContenuReglages() {
  const utilisateur = await utilisateurConnecte();

  return (
    <>
      {!utilisateur.lectureSeule && (
        <Rubrique id="profil" titre="Profil">
          <ChampPrenom prenom={utilisateur.name} />
        </Rubrique>
      )}
      <Rubrique id="apparence" titre="Apparence">
        <ChoixTheme />
      </Rubrique>
      <Rubrique id="carnet" titre="Carnet">
        <EchangeCarnet lectureSeule={utilisateur.lectureSeule} />
      </Rubrique>
      <Rubrique id="compte" titre="Compte">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
          <p className="min-w-0 truncate text-gris">
            {utilisateur.lectureSeule ? 'Compte démo, en lecture seule' : utilisateur.email}
          </p>
          <BoutonDeconnexion />
        </div>
      </Rubrique>
    </>
  );
}
