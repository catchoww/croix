import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { filtrerCarnet, filtresSchema } from '@/domaine/carnet';
import { carnetDe, type EntreeDuCarnet } from '@/serveur/carnet';
import { sitesDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { Chiffre } from '../chiffre';
import { dateCourte } from '../dates';
import { libellesStyle } from '../libelles';
import { TuileCotation } from '../tuile-cotation';
import { FiltresCarnet } from './filtres-carnet';

export const metadata: Metadata = { title: 'Carnet · Croix' };

export default function Carnet({ searchParams }: PageProps<'/carnet'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-32">
        <h1 className="text-3xl font-medium tracking-tight">Carnet</h1>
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
        <ul className="border-t border-trait">
          {affichees.map((entree) => (
            <Entree key={entree.id} entree={entree} />
          ))}
        </ul>
      )}
    </>
  );
}

function Entree({ entree }: { entree: EntreeDuCarnet }) {
  const details = [
    entree.site,
    entree.style && libellesStyle[entree.style].toLowerCase(),
    `${entree.essais} ${entree.essais > 1 ? 'essais' : 'essai'}`,
    entree.mode === 'MOULINETTE' && 'moulinette',
  ].filter(Boolean);

  return (
    <li className="border-b border-trait">
      <Link
        href={`/lignes/${entree.ligneId}`}
        className="flex items-center gap-4 py-3 active:bg-trait"
      >
        <TuileCotation cotation={entree.cotation} pleine={entree.croix} />
        <div className="min-w-0 flex-1">
          <p className="truncate">{entree.nom}</p>
          <p className="truncate text-sm text-gris">{details.join(' · ')}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-chiffres text-lg leading-tight font-semibold">
            {dateCourte(entree.date.toISOString().slice(0, 10))}
          </p>
          {!entree.croix && <p className="text-xs text-gris">répétition</p>}
        </div>
      </Link>
    </li>
  );
}
