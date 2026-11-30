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

export const metadata: Metadata = { title: 'Sites · Croix' };

export default function Sites() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-10 px-5 pt-8 pb-32">
        <h1 className="titre-page">Sites</h1>
        <Suspense fallback={<p className="text-gris">Chargement des sites…</p>}>
          <ListeSites />
        </Suspense>
      </main>
      <BarreNavigation ecran="sites" />
    </>
  );
}

async function ListeSites() {
  const utilisateur = await utilisateurConnecte();
  const sites = await sitesDe(utilisateur.id);
  const places = sites.flatMap(({ id, nom, lat, lng }) =>
    lat !== null && lng !== null ? [{ id, nom, lat, lng, href: `/sites/${id}` }] : [],
  );

  return (
    <>
      {places.length > 0 && (
        <Carte reperes={places} libelle="Carte des sites" className="-mt-4 h-64 rounded-2xl" />
      )}
      {sites.length === 0 ? (
        <p className="text-gris">Tes sites apparaîtront ici dès le premier ajouté.</p>
      ) : (
        <Liste sites={sites} />
      )}
      {!utilisateur.lectureSeule && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">Nouveau site</h2>
          <FormulaireSite />
        </section>
      )}
    </>
  );
}

function Liste({ sites }: { sites: Awaited<ReturnType<typeof sitesDe>> }) {
  return (
    <ul className="divide-y divide-trait groupe">
      {sites.map((site) => (
        <li key={site.id}>
          <Link
            href={`/sites/${site.id}`}
            className="flex items-center gap-4 px-4 py-3 active:bg-releve"
          >
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5">
                <span className="truncate">{site.nom}</span>
                {site.favori && (
                  <>
                    <IconeEtoile pleine className="size-4 shrink-0 text-accent" />
                    <span className="sr-only">, favori</span>
                  </>
                )}
              </p>
              <p className="truncate text-sm text-gris">
                {[libellesType[site.type], site.adresse].filter(Boolean).join(' · ')}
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
