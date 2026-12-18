import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { chronologique } from '@/domaine/historique';
import { traceSchema } from '@/domaine/photos';
import { nomSecteurGeneral } from '@/domaine/schemas';
import { ligneDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from '../../barre-navigation';
import { Chiffre } from '../../chiffre';
import { Confirmation } from '../../confirmation';
import { dateCourte, jourDe } from '../../dates';
import { detailsLigne } from '../../details-ligne';
import { libellesDiscipline, libellesRessenti, libellesStyle } from '../../libelles';
import { Onglets } from '../../onglets';
import { Retour } from '../../retour';
import { basculerRetrait, supprimerLigne } from '../../sites/actions';
import { TuileCotation } from '../../tuile-cotation';
import { ModifierLigne } from './modifier-ligne';
import { PhotosLigne } from './photos-ligne';
import { PlaceLigne } from './place-ligne';
import { PlacePhoto } from './place-photo';

export const metadata: Metadata = { title: 'Ligne · Croix' };

type Ligne = NonNullable<Awaited<ReturnType<typeof ligneDe>>>;
type Tentative = Omit<Ligne['tentatives'][number], 'seance'> & {
  date: Date;
  seanceCreeeLe: Date;
};

const jour = (date: Date) => date.toISOString().slice(0, 10);

const vueSchema = z.enum(['passages', 'infos']).catch('passages');

export default function PageLigne({ params, searchParams }: PageProps<'/lignes/[id]'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-4 pb-32 lg:max-w-5xl lg:px-10 lg:pt-10 lg:pb-16">
        <Suspense fallback={<p className="text-gris">Chargement de la ligne…</p>}>
          <ContenuLigne params={params} searchParams={searchParams} />
        </Suspense>
      </main>
      <BarreNavigation ecran="lieux" />
    </>
  );
}

async function ContenuLigne({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: PageProps<'/lignes/[id]'>['searchParams'];
}) {
  const { id } = await params;
  const demandee = vueSchema.parse((await searchParams).vue);
  const utilisateur = await utilisateurConnecte();
  const ligne = z.uuid().safeParse(id).success ? await ligneDe(utilisateur.id, id) : null;
  if (!ligne) notFound();

  const { secteur } = ligne;
  const surPhoto =
    ligne.photoX !== null && ligne.photoY !== null ? { x: ligne.photoX, y: ligne.photoY } : null;
  // en salle, sans longueurs, ni place sur la photo, ni droit d'écrire, l'onglet Infos serait vide
  const avecInfos =
    !utilisateur.lectureSeule ||
    ligne.longueurs.length > 1 ||
    surPhoto !== null ||
    secteur.site.type !== 'SALLE';
  const vue = avecInfos ? demandee : 'passages';
  const tentatives = ligne.tentatives
    .map(({ seance, ...tentative }) => ({
      ...tentative,
      date: seance.date,
      seanceCreeeLe: seance.creeLe,
    }))
    .sort(chronologique);
  const croix = tentatives.find((tentative) => tentative.enchainee);
  const essais = tentatives.reduce((total, tentative) => total + tentative.essais, 0);
  const description = [
    libellesDiscipline[ligne.discipline],
    secteur.nom !== nomSecteurGeneral && secteur.nom,
    ...detailsLigne(ligne),
  ].filter(Boolean);
  // sur grand écran, les photos restent à gauche pendant qu'on parcourt les onglets
  const enDeux = ligne.photos.length > 0 || !utilisateur.lectureSeule;

  return (
    <>
      <Retour href={`/sites/${secteur.site.id}`}>{secteur.site.nom}</Retour>
      <header className="flex items-center gap-4">
        <TuileCotation cotation={ligne.cotation} pleine={Boolean(croix)} />
        <div className="min-w-0">
          <h1 className="titre-page">{ligne.nom}</h1>
          <p className="text-gris first-letter:uppercase">{description.join(' · ')}</p>
          {ligne.retireeLe && (
            <p className="mt-2 inline-block rounded-full bg-trait px-3 py-1 text-sm text-gris">
              Retirée le {dateCourte(jour(ligne.retireeLe))}
            </p>
          )}
        </div>
      </header>

      <div
        className={
          enDeux
            ? 'flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10'
            : 'flex flex-col gap-8 lg:max-w-2xl'
        }
      >
        {enDeux && (
          <div className="lg:sticky lg:top-10">
            <PhotosLigne
              ligneId={ligne.id}
              nom={ligne.nom}
              photos={ligne.photos.map((photo) => ({
                ...photo,
                trace: traceSchema.safeParse(photo.trace).data ?? null,
              }))}
              lectureSeule={utilisateur.lectureSeule}
              sansCarte={secteur.site.type === 'SALLE'}
            />
          </div>
        )}
        <div className="flex flex-col gap-8">
          {avecInfos && (
            <Onglets
              libelle="Vues de la ligne"
              actif={vue}
              onglets={[
                { valeur: 'passages', libelle: 'Passages', href: `/lignes/${ligne.id}` },
                { valeur: 'infos', libelle: 'Infos', href: `/lignes/${ligne.id}?vue=infos` },
              ]}
            />
          )}

          {vue === 'passages' && (
            <>
              <div className="flex gap-8">
                <Chiffre
                  valeur={tentatives.length}
                  libelle={tentatives.length > 1 ? 'séances' : 'séance'}
                />
                <Chiffre valeur={essais} libelle={essais > 1 ? 'essais' : 'essai'} />
                <Chiffre
                  valeur={croix ? dateCourte(jour(croix.date)) : '–'}
                  libelle={croix ? 'croix' : 'pas encore enchaînée'}
                />
              </div>

              <section className="flex flex-col gap-3">
                <h2 className="text-lg font-medium">Historique</h2>
                {tentatives.length === 0 ? (
                  <p className="text-gris">
                    {ligne.retireeLe
                      ? 'Jamais essayée.'
                      : 'Pas encore essayée. Ajoute-la à ta prochaine séance.'}
                  </p>
                ) : (
                  <ul className="divide-y divide-trait groupe">
                    {tentatives.toReversed().map((tentative) => (
                      <Passage
                        key={tentative.id}
                        tentative={tentative}
                        statut={
                          tentative === croix
                            ? 'croix'
                            : tentative.enchainee
                              ? 'répétition'
                              : undefined
                        }
                      />
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}

          {vue === 'infos' && (
            <>
              {ligne.longueurs.length > 1 && (
                <section aria-labelledby="longueurs" className="flex flex-col gap-3">
                  <h2 id="longueurs" className="text-lg font-medium">
                    Longueurs
                  </h2>
                  <ol className="flex flex-wrap gap-2">
                    {ligne.longueurs.map((cotation, index) => (
                      <li
                        key={index}
                        className={`flex items-baseline gap-1.5 rounded-xl px-3 py-2 ${
                          cotation === ligne.cotation
                            ? 'bg-accent-pale text-accent-fonce'
                            : 'bg-surface'
                        }`}
                      >
                        <span className="text-sm text-gris">L{index + 1}</span>
                        <span className="font-chiffres text-xl leading-none font-semibold">
                          {cotation}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <PlacePhoto
                ligne={{ id: ligne.id, nom: ligne.nom, cotation: ligne.cotation, place: surPhoto }}
                photo={secteur.photos[0] ?? null}
                voisines={secteur.lignes.flatMap(({ id, cotation, photoX, photoY }) =>
                  photoX !== null && photoY !== null
                    ? [{ id, cotation, place: { x: photoX, y: photoY } }]
                    : [],
                )}
                siteId={secteur.site.id}
                lieu={secteur.site.secteurs.length > 1 ? 'secteur' : 'site'}
                bloc={ligne.discipline === 'BLOC'}
                lectureSeule={utilisateur.lectureSeule}
              />

              {secteur.site.type !== 'SALLE' && (
                <PlaceLigne
                  ligne={{
                    id: ligne.id,
                    nom: ligne.nom,
                    cotation: ligne.cotation,
                    point:
                      ligne.lat !== null && ligne.lng !== null
                        ? { lat: ligne.lat, lng: ligne.lng }
                        : null,
                  }}
                  bloc={ligne.discipline === 'BLOC'}
                  site={
                    secteur.site.lat !== null && secteur.site.lng !== null
                      ? { lat: secteur.site.lat, lng: secteur.site.lng }
                      : null
                  }
                  voisines={secteur.site.secteurs.flatMap((voisin) =>
                    voisin.lignes.flatMap(({ id, nom, cotation, lat, lng }) =>
                      id !== ligne.id && lat !== null && lng !== null
                        ? [{ id, nom, cotation, lat, lng, voisine: true, href: `/lignes/${id}` }]
                        : [],
                    ),
                  )}
                  lectureSeule={utilisateur.lectureSeule}
                />
              )}

              {!utilisateur.lectureSeule && (
                <section className="flex flex-col gap-4">
                  <ModifierLigne
                    ligne={{
                      id: ligne.id,
                      discipline: ligne.discipline,
                      nom: ligne.nom,
                      secteurId: ligne.secteurId,
                      cotation: ligne.cotation,
                      hauteur: ligne.hauteur,
                      departAssis: ligne.departAssis,
                      circuitCouleur: ligne.circuitCouleur,
                      circuitNumero: ligne.circuitNumero,
                      degaines: ligne.degaines,
                      longueurs: ligne.longueurs,
                    }}
                    secteurs={secteur.site.secteurs.map(({ id, nom }) => ({ id, nom }))}
                    cotationRequise={secteur.site.type !== 'SALLE'}
                  />
                  <form action={basculerRetrait} className="flex flex-col gap-2">
                    <input type="hidden" name="id" value={ligne.id} />
                    <button className="bouton h-12 rounded-2xl bg-surface active:bg-releve">
                      {ligne.retireeLe ? 'Remettre la ligne' : 'Retirer la ligne'}
                    </button>
                    <p className="text-sm text-gris">
                      {ligne.retireeLe
                        ? 'Elle sera de nouveau proposée en séance.'
                        : 'Démontée ou disparue ? Elle reste dans ton historique, mais n’est plus proposée en séance.'}
                    </p>
                  </form>
                  <form action={supprimerLigne} className="flex flex-col">
                    <input type="hidden" name="id" value={ligne.id} />
                    <Confirmation
                      libelle="Supprimer la ligne"
                      question={
                        tentatives.length > 0
                          ? `Ses ${tentatives.length} ${tentatives.length > 1 ? 'passages seront supprimés' : 'passage sera supprimé'} avec elle. Pour une ligne démontée, mieux vaut la retirer.`
                          : 'La ligne sera supprimée.'
                      }
                      confirmer="Supprimer"
                    />
                  </form>
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function Passage({ tentative, statut }: { tentative: Tentative; statut?: string }) {
  const { numero, mois, semaine } = jourDe(jour(tentative.date));
  const resume = [
    `${tentative.essais} ${tentative.essais > 1 ? 'essais' : 'essai'}`,
    tentative.enchainee && tentative.style
      ? libellesStyle[tentative.style].toLowerCase()
      : 'pas enchaînée',
    tentative.mode === 'MOULINETTE' && 'moulinette',
    tentative.ressenti && `ressenti ${libellesRessenti[tentative.ressenti].toLowerCase()}`,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-4 px-4 py-3">
      <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-pale text-accent-fonce">
        <span className="font-chiffres text-2xl leading-none font-semibold">{numero}</span>
        <span className="text-[11px] leading-tight">{mois}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="first-letter:uppercase">{semaine}</p>
        <p className="text-sm text-gris">{resume.join(' · ')}</p>
      </div>
      {statut && (
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-sm ${
            statut === 'croix' ? 'bg-accent text-sur-accent' : 'bg-trait text-gris'
          }`}
        >
          {statut}
        </span>
      )}
    </li>
  );
}
