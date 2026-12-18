import type { Metadata } from 'next';
import { Suspense } from 'react';
import { z } from 'zod';
import type { Discipline } from '@/domaine/cotations';
import { chronologique } from '@/domaine/historique';
import {
  cotationMaxParMois,
  pyramide,
  pyramideComplete,
  volumeParSeance,
} from '@/domaine/progression';
import { carnetDe } from '@/serveur/carnet';
import { tentativesDe } from '@/serveur/progression';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../barre-navigation';
import { CroixDuMois } from '../croix-du-mois';
import { dateCourte, dateLongue, moisCourt, moisLong } from '../dates';
import { libellesDiscipline } from '../libelles';
import { Onglets } from '../onglets';
import { TuileCotation } from '../tuile-cotation';
import { CaseMoulinette } from './case-moulinette';
import { Legende, Section, Tableau } from './elements';
import { GraphiqueMax, GraphiqueVolume, type PointMax, type PointVolume } from './graphiques';
import { Pyramide } from './pyramide';

export const metadata: Metadata = { title: 'Progression · Croix' };

const SEANCES_AFFICHEES = 10;
const disciplines: Discipline[] = ['BLOC', 'VOIE'];

const parametresSchema = z.object({
  discipline: z.enum(disciplines).optional().catch(undefined),
  moulinette: z.literal('1').optional().catch(undefined),
});

const jour = (date: Date) => date.toISOString().slice(0, 10);

export default function Progression({ searchParams }: PageProps<'/progression'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-32 lg:max-w-5xl lg:px-12 lg:pt-10 lg:pb-16">
        <h1 className="titre-page">Progression</h1>
        <Suspense>
          <MoisEnCours />
        </Suspense>
        <Suspense fallback={<p className="text-gris">Chargement de la progression…</p>}>
          <ContenuProgression searchParams={searchParams} />
        </Suspense>
      </main>
      <BarreNavigation ecran="progres" />
    </>
  );
}

// Les croix du mois, toutes disciplines confondues, de la plus ancienne à la dernière.
// Tant que le mois commence sans croix, le précédent garde la place.
async function MoisEnCours() {
  const utilisateur = await utilisateurConnecte();
  const croix = (await carnetDe(utilisateur.id)).filter((entree) => entree.croix);
  if (croix.length === 0) return null;
  const maintenant = new Date();
  const courant = maintenant.toISOString().slice(0, 7);
  const precedent = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth() - 1))
    .toISOString()
    .slice(0, 7);
  const duMois = (mois: string) =>
    croix.filter((entree) => jour(entree.date).startsWith(mois)).reverse();
  const mois = duMois(courant).length === 0 && duMois(precedent).length > 0 ? precedent : courant;
  return <CroixDuMois mois={mois} croix={duMois(mois)} />;
}

async function ContenuProgression({
  searchParams,
}: {
  searchParams: PageProps<'/progression'>['searchParams'];
}) {
  const parametres = parametresSchema.parse(await searchParams);
  const utilisateur = await utilisateurConnecte();
  const toutes = await tentativesDe(utilisateur.id);

  // sans choix dans l'URL, on ouvre sur la discipline de la dernière séance
  const discipline =
    parametres.discipline ?? toutes.toSorted(chronologique).at(-1)?.discipline ?? 'BLOC';
  const options = { inclureMoulinette: discipline === 'VOIE' && parametres.moulinette === '1' };
  const tentatives = toutes.filter((tentative) => tentative.discipline === discipline);

  const etages = pyramide(tentatives, options);
  const croix = etages.reduce((total, etage) => total + etage.flash + etage.apresTravail, 0);
  const volumes = volumeParSeance(tentatives, options);
  const flash = discipline === 'VOIE' ? 'À vue et flash' : 'Flash';

  const mois: PointMax[] = cotationMaxParMois(tentatives, new Date(), options).map((point) => ({
    ...point,
    libelle: moisCourt(point.mois),
    titre: moisLong(point.mois),
  }));
  const seances: PointVolume[] = volumes.slice(-SEANCES_AFFICHEES).map((volume) => ({
    seanceId: volume.seanceId,
    libelle: dateCourte(jour(volume.date)),
    titre: dateLongue(jour(volume.date)),
    enchainees: volume.enchainees,
    nonEnchainees: volume.nonEnchainees,
  }));

  return (
    <>
      <div className="lg:max-w-sm">
        <Onglets
          segments
          libelle="Discipline"
          actif={discipline}
          onglets={disciplines.map((choix) => ({
            valeur: choix,
            libelle: libellesDiscipline[choix],
            href: `/progression?discipline=${choix}`,
          }))}
        />
      </div>
      {discipline === 'VOIE' && (
        <CaseMoulinette
          key={String(options.inclureMoulinette)}
          cochee={options.inclureMoulinette}
        />
      )}

      {volumes.length === 0 ? (
        <p className="text-gris">
          {discipline === 'VOIE' ? 'Aucune voie notée' : 'Aucun bloc noté'} pour l’instant. Tes
          statistiques apparaîtront après ta première séance.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-3 items-end gap-4 border-y border-trait py-5 lg:max-w-xl">
            <p className="flex flex-col items-start gap-2 text-sm text-gris">
              {etages[0] ? (
                <TuileCotation cotation={etages[0].cotation} grande />
              ) : (
                <span className="font-chiffres text-6xl leading-[0.8] font-bold text-gris-clair">
                  –
                </span>
              )}
              cotation max
            </p>
            <p className="flex flex-col gap-2 text-sm text-gris">
              <span className="font-chiffres text-6xl leading-[0.8] font-bold text-encre">
                {croix}
              </span>
              croix
            </p>
            <p className="flex flex-col gap-2 text-sm text-gris">
              <span className="font-chiffres text-6xl leading-[0.8] font-bold text-encre">
                {volumes.length}
              </span>
              {volumes.length > 1 ? 'séances' : 'séance'}
            </p>
          </div>

          <div className="flex flex-col gap-10 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-12">
            <div className="lg:row-span-2">
              <Section titre="Pyramide" sousTitre="Chaque ligne compte une fois, à sa croix.">
                {etages.length === 0 ? (
                  <p className="text-gris">Ta pyramide se construira avec ta première croix.</p>
                ) : (
                  <>
                    <Legende
                      series={[
                        { libelle: flash, couleur: 'encre', forme: 'barre' },
                        { libelle: 'Après travail', couleur: 'encre', forme: 'barre', pale: true },
                      ]}
                    />
                    <Pyramide etages={pyramideComplete(etages, discipline)} flash={flash} />
                    <Tableau
                      entetes={['Cotation', flash, 'Après travail']}
                      lignes={etages.map((etage) => [
                        etage.cotation,
                        etage.flash,
                        etage.apresTravail,
                      ])}
                    />
                  </>
                )}
              </Section>
            </div>

            {mois.length > 0 && (
              <Section
                titre="Cotation max par mois"
                sousTitre="La croix la plus dure de chaque mois."
              >
                {mois.some((point) => point.rang !== null) ? (
                  <>
                    <GraphiqueMax points={mois} />
                    <Tableau
                      entetes={['Mois', 'Cotation max']}
                      lignes={mois.map((point) => [point.titre, point.cotation ?? '–'])}
                    />
                  </>
                ) : (
                  <p className="text-gris">Pas de nouvelle croix ces douze derniers mois.</p>
                )}
              </Section>
            )}

            <Section
              titre="Volume par séance"
              sousTitre={
                volumes.length > SEANCES_AFFICHEES
                  ? `Lignes essayées, sur les ${SEANCES_AFFICHEES} dernières séances.`
                  : 'Lignes essayées à chaque séance.'
              }
            >
              <Legende
                series={[
                  { libelle: 'Enchaînées', couleur: 'accent', forme: 'barre' },
                  { libelle: 'Pas enchaînées', couleur: 'gris-clair', forme: 'barre' },
                ]}
              />
              <GraphiqueVolume points={seances} />
              <Tableau
                entetes={['Séance', 'Enchaînées', 'Pas enchaînées']}
                lignes={seances.map((seance) => [
                  seance.libelle,
                  seance.enchainees,
                  seance.nonEnchainees,
                ])}
              />
            </Section>
          </div>
        </>
      )}
    </>
  );
}
