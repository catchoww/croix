import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { seancePartagee, type SeancePartagee } from '@/serveur/partage';
import { Chiffre } from '../../chiffre';
import { dateLongue } from '../../dates';
import { libellesStyle, libellesType } from '../../libelles';
import { Marque } from '../../marque';
import { TuileCotation } from '../../tuile-cotation';

const pluriel = (nombre: number, mot: string) => `${nombre} ${mot}${nombre > 1 ? 's' : ''}`;

function resume(seance: SeancePartagee) {
  const croix = seance.tentatives.filter((tentative) => tentative.croix).length;
  return `${pluriel(seance.tentatives.length, 'ligne')}, ${croix} croix`;
}

// Un lien partagé ne doit pas finir dans un moteur de recherche
export async function generateMetadata({ params }: PageProps<'/s/[jeton]'>): Promise<Metadata> {
  const seance = await seancePartagee((await params).jeton);
  if (!seance) return { title: 'Séance introuvable · Croix', robots: { index: false } };

  const titre = `${seance.site.nom}, ${dateLongue(seance.date)}`;
  return {
    title: `${titre} · Croix`,
    description: resume(seance),
    robots: { index: false, follow: false },
    openGraph: { title: titre, description: resume(seance) },
  };
}

export default function SeanceVisiteur({ params }: PageProps<'/s/[jeton]'>) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-6 pb-12">
      <Link href="/" aria-label="Croix" className="self-start">
        <Marque petite />
      </Link>
      <Suspense fallback={<p className="text-gris">Chargement de la séance…</p>}>
        <Contenu params={params} />
      </Suspense>
    </main>
  );
}

async function Contenu({ params }: { params: Promise<{ jeton: string }> }) {
  const seance = await seancePartagee((await params).jeton);
  if (!seance) notFound();

  const croix = seance.tentatives.filter((tentative) => tentative.croix).length;
  const essais = seance.tentatives.reduce((total, tentative) => total + tentative.essais, 0);

  return (
    <>
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="titre-page">{seance.site.nom}</h1>
          <p className="text-gris first-letter:uppercase">
            {dateLongue(seance.date)} · {libellesType[seance.site.type].toLowerCase()}
          </p>
        </div>
        <div className="flex gap-8">
          <Chiffre
            valeur={seance.tentatives.length}
            libelle={seance.tentatives.length > 1 ? 'lignes' : 'ligne'}
          />
          <Chiffre valeur={croix} libelle="croix" />
          <Chiffre valeur={essais} libelle={essais > 1 ? 'essais' : 'essai'} />
        </div>
      </header>

      {seance.tentatives.length === 0 ? (
        <p className="text-gris">Aucune ligne notée dans cette séance.</p>
      ) : (
        <ul className="divide-y divide-trait groupe">
          {seance.tentatives.map((tentative, index) => (
            <li key={index} className="flex items-center gap-4 px-4 py-3">
              <TuileCotation cotation={tentative.cotation} prises={tentative.couleurPrises} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{tentative.nom}</span>
                <span className="block text-sm text-gris">
                  {[
                    pluriel(tentative.essais, 'essai'),
                    tentative.enchainee && tentative.style
                      ? libellesStyle[tentative.style].toLowerCase()
                      : 'pas enchaînée',
                    tentative.mode === 'MOULINETTE' && 'moulinette',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              {tentative.enchainee && (
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-sm ${
                    tentative.croix ? 'bg-accent text-sur-accent' : 'bg-releve text-gris'
                  }`}
                >
                  {tentative.croix ? 'croix' : 'répétition'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <section className="flex flex-col items-start gap-3 groupe p-5">
        <p>
          Noté avec Croix, un carnet de grimpe pour le bloc et la voie, qui marche même sans réseau
          au pied des rochers.
        </p>
        <Link
          href="/connexion"
          className="bouton h-12 rounded-xl bg-accent px-5 text-sur-accent active:bg-accent-presse"
        >
          Tenir mon carnet
        </Link>
      </section>
    </>
  );
}
