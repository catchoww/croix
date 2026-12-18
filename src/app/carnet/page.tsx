import type { Metadata } from 'next';
import { Suspense } from 'react';
import { z } from 'zod';
import { filtrerCarnet, filtresSchema } from '@/domaine/carnet';
import { carnetDe } from '@/serveur/carnet';
import { sitesDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { moisLong } from '../dates';
import { Onglets } from '../onglets';
import { FiltresCarnet } from './filtres-carnet';
import { colonnesCarnet, LigneDuCarnet } from './ligne-du-carnet';

export const metadata: Metadata = { title: 'Carnet · Croix' };

const vues = [
  { valeur: 'tout', libelle: 'Tout' },
  { valeur: 'croix', libelle: 'Croix' },
  { valeur: 'repetitions', libelle: 'Répétitions' },
] as const;
const vueSchema = z.enum(vues.map((vue) => vue.valeur)).catch('tout');

export default function Carnet({ searchParams }: PageProps<'/carnet'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-32 lg:max-w-5xl lg:px-12 lg:pt-10 lg:pb-16">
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
  const recherche = await searchParams;
  const filtres = filtresSchema.parse(recherche);
  const vue = vueSchema.parse(recherche.vue);
  const utilisateur = await utilisateurConnecte();
  const [entrees, sites] = await Promise.all([carnetDe(utilisateur.id), sitesDe(utilisateur.id)]);
  const filtrees = filtrerCarnet(entrees, filtres, new Date());
  const croix = filtrees.filter((entree) => entree.croix).length;
  const affichees = filtrees.filter(
    (entree) => vue === 'tout' || entree.croix === (vue === 'croix'),
  );
  const parMois = Map.groupBy(affichees, (entree) => entree.date.toISOString().slice(0, 7));
  // les compteurs gardent les filtres en place
  const adresse = (valeur: string) => {
    const parametres = new URLSearchParams(
      Object.entries(filtres).filter((paire): paire is [string, string] => Boolean(paire[1])),
    );
    if (valeur !== 'tout') parametres.set('vue', valeur);
    return parametres.size > 0 ? `/carnet?${parametres}` : '/carnet';
  };

  return (
    <>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <div className="lg:w-md">
          <Onglets
            segments
            libelle="Croix ou répétitions"
            actif={vue}
            onglets={vues.map(({ valeur, libelle }) => ({
              valeur,
              libelle,
              href: adresse(valeur),
              compte:
                valeur === 'tout'
                  ? filtrees.length
                  : valeur === 'croix'
                    ? croix
                    : filtrees.length - croix,
            }))}
          />
        </div>
        <div className="lg:flex-1">
          <FiltresCarnet
            key={JSON.stringify(filtres)}
            filtres={filtres}
            vue={vue === 'tout' ? undefined : vue}
            sites={sites.map(({ id, nom }) => ({ id, nom }))}
          />
        </div>
      </div>
      {affichees.length === 0 ? (
        <p className="text-gris">
          {entrees.length === 0
            ? 'Tes croix apparaîtront ici après ta première ligne enchaînée.'
            : 'Rien ne correspond à ces filtres.'}
        </p>
      ) : (
        <div className="flex flex-col gap-8">
          <p
            aria-hidden="true"
            className={`-mb-6 hidden gap-5 border-b border-trait pb-2 text-sm text-gris lg:grid ${colonnesCarnet}`}
          >
            <span />
            <span>Ligne</span>
            <span>Site</span>
            <span>Style</span>
            <span>Essais</span>
            <span className="text-right">Date</span>
          </p>
          {[...parMois].map(([mois, duMois]) => (
            <section key={mois} aria-labelledby={`mois-${mois}`} className="flex flex-col">
              <h2
                id={`mois-${mois}`}
                className="flex items-baseline justify-between gap-4 border-b border-encre pb-2 font-chiffres text-[1.625rem] leading-none font-semibold"
              >
                <span className="first-letter:uppercase">{moisLong(mois)}</span>
                <span className="font-sans text-sm font-normal text-gris">
                  {duMois.length} {duMois.length > 1 ? 'lignes' : 'ligne'}
                </span>
              </h2>
              <ul>
                {duMois.map((entree) => (
                  <LigneDuCarnet key={entree.id} entree={entree} tableau />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
