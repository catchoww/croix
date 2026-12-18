import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { nomSecteurGeneral } from '@/domaine/schemas';
import { seancesDuSite, siteDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../../barre-navigation';
import { Chevron } from '../../chevron';
import { Chiffre } from '../../chiffre';
import { dateLongue, moisLong } from '../../dates';
import { detailsLigne } from '../../details-ligne';
import { IconeEtoile } from '../../icones';
import { libellesType } from '../../libelles';
import { Onglets } from '../../onglets';
import { Retour } from '../../retour';
import { TuileCotation } from '../../tuile-cotation';
import { renommerSecteur, renommerSite, supprimerSecteur, supprimerSite } from '../actions';
import { EtoileFavori } from './etoile-favori';
import { FormulaireLigne } from './formulaire-ligne';
import { FormulaireSecteur } from './formulaire-secteur';
import { LieuDuSite } from './lieu-du-site';
import { NomModifiable } from './nom-modifiable';
import { PhotoSecteur } from './photo-secteur';
import { PluieRecente } from './pluie-recente';

export const metadata: Metadata = { title: 'Site · Croix' };

type Site = NonNullable<Awaited<ReturnType<typeof siteDe>>>;
type Ligne = Site['secteurs'][number]['lignes'][number];

// une salle n'a pas d'onglet Infos : ni carte, ni pluie
const vues = [
  { valeur: 'lignes', libelle: 'Lignes' },
  { valeur: 'seances', libelle: 'Séances' },
  { valeur: 'infos', libelle: 'Infos' },
] as const;
type Vue = (typeof vues)[number]['valeur'];
const vueSchema = z.enum(vues.map((vue) => vue.valeur)).catch('lignes');

const jour = (date: Date) => date.toISOString().slice(0, 10);

export default function PageSite({ params, searchParams }: PageProps<'/sites/[id]'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-4 pb-32 lg:max-w-5xl lg:px-10 lg:pt-10 lg:pb-16">
        <Retour href="/sites">Lieux</Retour>
        <Suspense fallback={<p className="text-gris">Chargement du site…</p>}>
          <ContenuSite params={params} searchParams={searchParams} />
        </Suspense>
      </main>
      <BarreNavigation ecran="lieux" />
    </>
  );
}

async function ContenuSite({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageProps<'/sites/[id]'>['searchParams'];
}) {
  const { id } = await params;
  const { vue: demandee } = await searchParams;
  const utilisateur = await utilisateurConnecte();
  const site = z.uuid().safeParse(id).success ? await siteDe(utilisateur.id, id) : null;
  if (!site) notFound();

  const toutes = site.secteurs.flatMap((secteur) => secteur.lignes);
  const retirees = toutes.filter((ligne) => ligne.retireeLe);
  const lignes = toutes.length - retirees.length;
  const seances = site._count.seances;
  const plusieursSecteurs = site.secteurs.length > 1;
  const salle = site.type === 'SALLE';
  const { lectureSeule } = utilisateur;
  const onglets = vues.filter((vue) => !salle || vue.valeur !== 'infos');
  const vue: Vue =
    salle && vueSchema.parse(demandee) === 'infos' ? 'lignes' : vueSchema.parse(demandee);

  return (
    <>
      <header className="flex flex-col gap-1">
        {lectureSeule ? (
          <h1 className="titre-page">{site.nom}</h1>
        ) : (
          <NomModifiable
            id={site.id}
            nom={site.nom}
            titre="h1"
            libelleChamp="Nom du site"
            renommer={renommerSite}
            supprimer={supprimerSite}
            libelleSuppression="Supprimer le site"
            question={questionSite(toutes.length, seances)}
          />
        )}
        <div className="flex min-h-11 items-center justify-between gap-2">
          <p className="text-gris">{libellesType[site.type]}</p>
          {lectureSeule ? (
            site.favori && (
              <p className="flex items-center gap-1.5 text-sm text-gris">
                <IconeEtoile pleine className="size-5 text-accent" />
                Favori
              </p>
            )
          ) : (
            <EtoileFavori id={site.id} favori={site.favori} />
          )}
        </div>
        <div className="mt-3 flex gap-8">
          <Chiffre valeur={lignes} libelle={lignes > 1 ? 'lignes' : 'ligne'} />
          {plusieursSecteurs && <Chiffre valeur={site.secteurs.length} libelle="secteurs" />}
        </div>
      </header>

      <div className="lg:max-w-md">
        <Onglets
          libelle="Vues du site"
          actif={vue}
          onglets={onglets.map((onglet) => ({
            ...onglet,
            href:
              onglet.valeur === 'lignes'
                ? `/sites/${site.id}`
                : `/sites/${site.id}?vue=${onglet.valeur}`,
          }))}
        />
      </div>

      {vue === 'seances' && (
        <div className="flex flex-col gap-8 lg:max-w-2xl">
          <Suspense fallback={<p className="text-gris">Chargement des séances…</p>}>
            <SeancesDuSite utilisateurId={utilisateur.id} siteId={site.id} />
          </Suspense>
        </div>
      )}

      {vue === 'infos' && (
        <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10">
          <LieuDuSite
            site={{
              id: site.id,
              nom: site.nom,
              adresse: site.adresse,
              lat: site.lat,
              lng: site.lng,
            }}
            lignes={toutes.flatMap(({ id, nom, cotation, lat, lng, retireeLe }) =>
              !retireeLe && lat !== null && lng !== null
                ? [{ id, nom, cotation, lat, lng, href: `/lignes/${id}` }]
                : [],
            )}
            lectureSeule={lectureSeule}
          />

          {!salle && site.lat != null && site.lng != null && (
            <Suspense fallback={null}>
              <PluieRecente lat={site.lat} lng={site.lng} bloc={site.type === 'BLOC'} />
            </Suspense>
          )}
        </div>
      )}

      {vue === 'lignes' && (
        <>
          {lectureSeule ? null : site.secteurs.length > 0 ? (
            <div className="flex flex-col lg:max-w-md">
              <FormulaireLigne
                secteurs={site.secteurs.map(({ id, nom }) => ({ id, nom }))}
                typeSite={site.type}
                ouvertAuDepart={toutes.length === 0}
              />
            </div>
          ) : (
            <p className="text-gris">Ajoute d’abord un secteur pour y ranger les lignes.</p>
          )}

          {site.secteurs.map((secteur) => {
            const proposees = secteur.lignes.filter((ligne) => !ligne.retireeLe);
            // sur grand écran, la photo à gauche et ses lignes à droite, quand il y a une photo
            // ou de quoi en ajouter une
            const enDeux = secteur.photos.length > 0 || !lectureSeule;
            return (
              <section
                key={secteur.id}
                className={
                  enDeux
                    ? 'flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-8'
                    : 'flex flex-col gap-3 lg:max-w-2xl'
                }
              >
                {plusieursSecteurs && (
                  <div className="lg:col-span-2">
                    {secteur.nom === nomSecteurGeneral || lectureSeule ? (
                      <h2 className="text-lg font-medium">{secteur.nom}</h2>
                    ) : (
                      <NomModifiable
                        id={secteur.id}
                        nom={secteur.nom}
                        titre="h2"
                        libelleChamp="Nom du secteur"
                        renommer={renommerSecteur}
                        supprimer={supprimerSecteur}
                        libelleSuppression="Supprimer le secteur"
                        question={
                          secteur.lignes.length > 0
                            ? `Le secteur sera supprimé avec ${pluriel(secteur.lignes.length, 'ligne')} et tous leurs passages.`
                            : 'Le secteur sera supprimé.'
                        }
                      />
                    )}
                  </div>
                )}
                {enDeux && (
                  <div className="lg:sticky lg:top-10">
                    <PhotoSecteur
                      secteurId={secteur.id}
                      nom={plusieursSecteurs ? secteur.nom : site.nom}
                      quoi={plusieursSecteurs ? 'secteur' : 'site'}
                      photo={secteur.photos[0] ?? null}
                      placees={proposees.flatMap(({ id, nom, cotation, photoX, photoY }) =>
                        photoX !== null && photoY !== null
                          ? [{ id, nom, cotation, x: photoX, y: photoY }]
                          : [],
                      )}
                      aPlacer={proposees.length > 0}
                      lectureSeule={lectureSeule}
                    />
                  </div>
                )}
                {proposees.length === 0 ? (
                  <p className="text-gris">Pas encore de ligne ici.</p>
                ) : (
                  <ul className="divide-y divide-trait groupe">
                    {proposees.map((ligne) => (
                      <LigneDuSite key={ligne.id} ligne={ligne} salle={salle} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}

          {retirees.length > 0 && (
            <details className="group lg:max-w-2xl">
              <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-gris [&::-webkit-details-marker]:hidden">
                {retirees.length > 1 ? `${retirees.length} lignes retirées` : '1 ligne retirée'}
                <Chevron className="size-5 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="divide-y divide-trait groupe">
                {retirees.map((ligne) => (
                  <LigneDuSite key={ligne.id} ligne={ligne} salle={salle} />
                ))}
              </ul>
            </details>
          )}

          {!lectureSeule && (
            <section className="flex flex-col gap-3 lg:max-w-md">
              <h2 className="text-lg font-medium">Nouveau secteur</h2>
              {site.secteurs.length === 1 && (
                <p className="text-sm text-gris">
                  Les lignes vont dans « {site.secteurs[0].nom} » tant que le site n’a pas d’autre
                  secteur.
                </p>
              )}
              <FormulaireSecteur siteId={site.id} />
            </section>
          )}
        </>
      )}
    </>
  );
}

// Les séances du site, rangées par mois
async function SeancesDuSite({ utilisateurId, siteId }: { utilisateurId: string; siteId: string }) {
  const seances = await seancesDuSite(utilisateurId, siteId);
  if (seances.length === 0) {
    return (
      <p className="text-gris">Pas encore de séance ici. Elle apparaîtra dès la première notée.</p>
    );
  }

  const parMois = Map.groupBy(seances, (seance) => jour(seance.date).slice(0, 7));
  return [...parMois].map(([mois, duMois]) => (
    <section key={mois} aria-labelledby={`mois-${mois}`} className="flex flex-col gap-2">
      <h2 id={`mois-${mois}`} className="text-sm text-gris first-letter:uppercase">
        {moisLong(mois)}
      </h2>
      <ul className="divide-y divide-trait groupe">
        {duMois.map((seance) => (
          <li key={seance.id}>
            <Link
              href={`/seance?id=${seance.id}`}
              className="flex items-center gap-4 px-4 py-3 active:bg-releve"
            >
              <div className="min-w-0 flex-1">
                <p className="first-letter:uppercase">{dateLongue(jour(seance.date))}</p>
                <p className="text-sm text-gris">
                  {seance.lignes} {seance.lignes > 1 ? 'lignes' : 'ligne'}, {seance.croix}{' '}
                  {seance.croix > 1 ? 'enchaînées' : 'enchaînée'}
                </p>
              </div>
              <Chevron className="size-5 shrink-0 -rotate-90 text-gris" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  ));
}

const pluriel = (nombre: number, mot: string) =>
  nombre > 1 ? `ses ${nombre} ${mot}s` : `sa ${mot}`;

function questionSite(lignes: number, seances: number) {
  const avec = [lignes > 0 && pluriel(lignes, 'ligne'), seances > 0 && pluriel(seances, 'séance')]
    .filter(Boolean)
    .join(' et ');
  return avec
    ? `Le site sera supprimé avec ${avec}, sur cet appareil comme sur le serveur.`
    : 'Le site sera supprimé.';
}

function LigneDuSite({ ligne, salle }: { ligne: Ligne; salle: boolean }) {
  const details = detailsLigne(ligne, { avecDiscipline: salle });

  return (
    <li>
      <Link
        href={`/lignes/${ligne.id}`}
        className="flex items-center gap-4 px-4 py-3 active:bg-releve"
      >
        <TuileCotation cotation={ligne.cotation} />
        <div className="min-w-0 flex-1">
          <p className="truncate">{ligne.nom}</p>
          {details.length > 0 && (
            <p className="text-sm text-gris first-letter:uppercase">{details.join(', ')}</p>
          )}
        </div>
        <Chevron className="size-5 shrink-0 -rotate-90 text-gris" />
      </Link>
    </li>
  );
}
