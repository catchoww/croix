import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { sitesDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { Carte } from '../carte';
import { Chevron } from '../chevron';
import { IconeEtoile } from '../icones';
import { libellesType } from '../libelles';
import { FormulaireSite } from './formulaire-site';

export const metadata: Metadata = { title: 'Lieux · Croix' };

export default function Sites() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-8 pb-32 lg:max-w-7xl lg:px-12 lg:pt-10 lg:pb-16">
        <h1 className="titre-page">Lieux</h1>
        <Suspense fallback={<p className="text-gris">Chargement des sites…</p>}>
          <ListeSites />
        </Suspense>
      </main>
      <BarreNavigation ecran="lieux" />
    </>
  );
}

async function ListeSites() {
  const utilisateur = await utilisateurConnecte();
  const sites = await sitesDe(utilisateur.id);
  // une salle n'a pas sa place sur la carte : on y va sans
  const places = sites.flatMap(({ id, nom, type, lat, lng }) =>
    type !== 'SALLE' && lat !== null && lng !== null
      ? [{ id, nom, lat, lng, href: `/sites/${id}` }]
      : [],
  );

  // sur grand écran, la carte reste à droite de la liste pendant qu'on la parcourt
  return (
    <div
      className={
        places.length > 0
          ? 'flex flex-col gap-10 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-x-10'
          : 'flex flex-col gap-10 lg:max-w-2xl'
      }
    >
      {places.length > 0 && (
        <Carte
          reperes={places}
          libelle="Carte des sites"
          className="-mx-5 -mt-2 h-64 lg:sticky lg:top-10 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:mt-0 lg:h-[min(40rem,calc(100dvh-5rem))] lg:rounded-2xl"
        />
      )}
      {sites.length === 0 ? (
        <p className="text-gris">Tes sites apparaîtront ici dès le premier ajouté.</p>
      ) : (
        <Liste sites={sites} />
      )}
      {!utilisateur.lectureSeule && (
        <section className="flex flex-col gap-3 lg:col-start-1">
          <h2 className="font-chiffres text-[1.625rem] leading-none font-semibold">Nouveau site</h2>
          <FormulaireSite dejaLa={sites.map((site) => site.nom)} />
        </section>
      )}
    </div>
  );
}

function Liste({ sites }: { sites: Awaited<ReturnType<typeof sitesDe>> }) {
  return (
    <ul className="border-t border-encre lg:col-start-1 lg:row-start-1">
      {sites.map((site) => (
        <li key={site.id} className="border-b border-trait">
          <Link
            href={`/sites/${site.id}`}
            className="-mx-2 flex items-center gap-4 rounded-xl px-2 py-4 outline-accent focus-visible:outline-2 active:bg-surface lg:hover:bg-surface"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5">
                <span className="truncate font-chiffres text-[1.375rem] leading-tight font-semibold">
                  {site.nom}
                </span>
                {site.favori && (
                  <>
                    <IconeEtoile pleine className="size-4 shrink-0 text-encre" />
                    <span className="sr-only">, favori</span>
                  </>
                )}
              </p>
              <p className="flex gap-4 text-sm text-gris">
                <span className="shrink-0">{libellesType[site.type]}</span>
                {site.type !== 'SALLE' && site.adresse && (
                  <span className="truncate">{site.adresse}</span>
                )}
              </p>
            </div>
            <p className="text-right text-sm text-gris">
              <span className="block font-chiffres text-2xl leading-none font-semibold text-encre">
                {site.lignes}
              </span>
              {site.lignes > 1 ? 'lignes' : 'ligne'}
            </p>
            <Chevron className="size-5 -rotate-90 text-gris" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
