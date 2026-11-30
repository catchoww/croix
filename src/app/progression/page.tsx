import type { Metadata } from 'next';
import Link from 'next/link';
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
import { Chiffre } from '../chiffre';
import { CroixDuMois } from '../croix-du-mois';
import { dateCourte, dateLongue, moisCourt, moisLong } from '../dates';
import { libellesDiscipline } from '../libelles';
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
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-8 pb-32">
        <h1 className="titre-page">Progression</h1>
        <Suspense>
          <MoisEnCours />
        </Suspense>
        <Suspense fallback={<p className="text-gris">Chargement de la progression…</p>}>
          <ContenuProgression searchParams={searchParams} />
        </Suspense>
      </main>
      <BarreNavigation ecran="progression" />
    </>
  );
}

// Les croix du mois, toutes disciplines confondues, de la plus ancienne à la dernière
async function MoisEnCours() {
  const utilisateur = await utilisateurConnecte();
  const croix = (await carnetDe(utilisateur.id)).filter((entree) => entree.croix);
  if (croix.length === 0) return null;
  const mois = new Date().toISOString().slice(0, 7);
  return (
    <CroixDuMois
      mois={mois}
      croix={croix.filter((entree) => jour(entree.date).startsWith(mois)).reverse()}
    />
  );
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
      <nav aria-label="Discipline" className="flex gap-1 rounded-2xl bg-releve p-1">
        {disciplines.map((choix) => (
          <Link
            key={choix}
            href={`/progression?discipline=${choix}`}
            replace
            scroll={false}
            aria-current={choix === discipline ? 'page' : undefined}
            className="bouton h-12 flex-1 rounded-xl font-normal text-gris aria-[current=page]:bg-pastille aria-[current=page]:font-medium aria-[current=page]:text-encre aria-[current=page]:shadow-sm"
          >
            {libellesDiscipline[choix]}
          </Link>
        ))}
      </nav>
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
          <div className="flex items-end gap-8">
            <p className="text-sm text-gris">
              <span className="block font-chiffres text-6xl leading-none font-semibold text-encre">
                {etages[0]?.cotation ?? '–'}
              </span>
              cotation max
            </p>
            <Chiffre valeur={croix} libelle="croix" />
            <Chiffre valeur={volumes.length} libelle={volumes.length > 1 ? 'séances' : 'séance'} />
          </div>

          <Section titre="Pyramide" sousTitre="Chaque ligne compte une fois, à sa croix.">
            {etages.length === 0 ? (
              <p className="text-gris">Ta pyramide se construira avec ta première croix.</p>
            ) : (
              <>
                <Legende
                  series={[
                    { libelle: flash, couleur: 'accent', forme: 'barre' },
                    { libelle: 'Après travail', couleur: 'accent-clair', forme: 'barre' },
                  ]}
                />
                <Pyramide etages={pyramideComplete(etages, discipline)} flash={flash} />
                <Tableau
                  entetes={['Cotation', flash, 'Après travail']}
                  lignes={etages.map((etage) => [etage.cotation, etage.flash, etage.apresTravail])}
                />
              </>
            )}
          </Section>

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
        </>
      )}
    </>
  );
}
