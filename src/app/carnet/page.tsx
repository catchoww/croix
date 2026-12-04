import type { Metadata } from 'next';
import { Suspense } from 'react';
import { filtrerCarnet, filtresSchema } from '@/domaine/carnet';
import { carnetDe } from '@/serveur/carnet';
import { sitesDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { Chiffre } from '../chiffre';
import { FiltresCarnet } from './filtres-carnet';
import { LigneDuCarnet } from './ligne-du-carnet';

export const metadata: Metadata = { title: 'Carnet · Croix' };

export default function Carnet({ searchParams }: PageProps<'/carnet'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-32 lg:max-w-2xl lg:pt-10 lg:pb-16">
        <h1 className="titre-page">Carnet</h1>
        <Suspense fallback={<p className="text-gris">Chargement du carnet…</p>}>
          <ContenuCarnet searchParams={searchParams} />
        </Suspense>
      </main>
      <BarreNavigation ecran="carnet" />
    </>
  );
}

async function ContenuCarnet({
  searchParams,
}: {
  searchParams: PageProps<'/carnet'>['searchParams'];
}) {
  const filtres = filtresSchema.parse(await searchParams);
  const utilisateur = await utilisateurConnecte();
  const [entrees, sites] = await Promise.all([carnetDe(utilisateur.id), sitesDe(utilisateur.id)]);
  const affichees = filtrerCarnet(entrees, filtres, new Date());
  const croix = affichees.filter((entree) => entree.croix).length;
  const repetitions = affichees.length - croix;

  return (
    <>
      <div className="flex gap-8">
        <Chiffre valeur={croix} libelle="croix" />
        <Chiffre valeur={repetitions} libelle={repetitions > 1 ? 'répétitions' : 'répétition'} />
      </div>
      <FiltresCarnet
        key={JSON.stringify(filtres)}
        filtres={filtres}
        sites={sites.map(({ id, nom }) => ({ id, nom }))}
      />
      {affichees.length === 0 ? (
        <p className="text-gris">
          {entrees.length === 0
            ? 'Tes croix apparaîtront ici après ta première ligne enchaînée.'
            : 'Aucune croix ne correspond à ces filtres.'}
        </p>
      ) : (
        <ul className="divide-y divide-trait groupe">
          {affichees.map((entree) => (
            <LigneDuCarnet key={entree.id} entree={entree} />
          ))}
        </ul>
      )}
    </>
  );
}
