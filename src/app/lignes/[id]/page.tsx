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
import { Confirmation } from '../../confirmation';
import { CroixStylo } from '../../croix-stylo';
import { dateCourte, jourDe } from '../../dates';
import { detailsLigne } from '../../details-ligne';
import { libellesDiscipline, libellesRessenti, libellesStyle } from '../../libelles';
import { Nombre } from '../../nombre';
import { Onglets } from '../../onglets';
import { Retour } from '../../retour';
import { basculerRetrait, supprimerLigne } from '../../sites/actions';
import { couleursCotation, TuileCotation } from '../../tuile-cotation';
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
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-4 pb-32 lg:max-w-7xl lg:px-12 lg:pt-8 lg:pb-16">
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
  ].filter((morceau) => typeof morceau === 'string');
  // sur grand écran, les photos restent à gauche pendant qu'on parcourt les onglets
  const enDeux = ligne.photos.length > 0 || !utilisateur.lectureSeule;

  return (
    <>
      <Retour href={`/sites/${secteur.site.id}`}>{secteur.site.nom}</Retour>
      <header className="flex items-start gap-4 lg:gap-6">
        <TuileCotation cotation={ligne.cotation} prises={ligne.couleurPrises} grande />
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="titre-page">{ligne.nom}</h1>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-gris">
            {description.map((morceau) => (
              <span key={morceau} className="first-letter:uppercase">
                {morceau}
              </span>
            ))}
          </p>
          {ligne.retireeLe && (
            <p className="self-start rounded-full bg-releve px-3 py-1 text-sm text-gris">
              Retirée le {dateCourte(jour(ligne.retireeLe))}
            </p>
          )}
        </div>
      </header>

      <div
        className={
          enDeux
            ? 'flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-10'
            : 'flex flex-col gap-6 lg:max-w-2xl'
        }
      >
        {enDeux && (
          <div className="-mx-5 lg:sticky lg:top-8 lg:mx-0">
            <PhotosLigne
              ligneId={ligne.id}
              nom={ligne.nom}
              cotation={ligne.cotation}
              photos={ligne.photos.map((photo) => ({
                ...photo,
                trace: traceSchema.safeParse(photo.trace).data ?? null,
              }))}
              lectureSeule={utilisateur.lectureSeule}
              sansCarte={secteur.site.type === 'SALLE'}
            />
          </div>
        )}
        <div className="flex flex-col gap-6">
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
              <p className="flex flex-wrap items-baseline gap-x-5 gap-y-2 text-gris">
                {croix ? (
                  <span className="flex items-center gap-1.5 self-center text-encre">
                    <CroixStylo className="size-5" />
                    Faite le <Nombre>{dateCourte(jour(croix.date))}</Nombre>
                  </span>
                ) : (
                  <span className="text-encre">Pas encore faite</span>
                )}
                {tentatives.length > 0 && (
                  <>
                    <span>
                      <Nombre>{tentatives.length}</Nombre>{' '}
                      {tentatives.length > 1 ? 'séances' : 'séance'}
                    </span>
                    <span>
                      <Nombre>{essais}</Nombre> {essais > 1 ? 'essais' : 'essai'}
                    </span>
                  </>
                )}
              </p>

              <section aria-labelledby="historique" className="flex flex-col gap-1">
                <h2 id="historique" className="sr-only">
                  Historique
                </h2>
                {tentatives.length === 0 ? (
                  <p className="text-gris">
                    {ligne.retireeLe
                      ? 'Jamais essayée.'
                      : 'Pas encore essayée. Ajoute-la à ta prochaine séance.'}
                  </p>
                ) : (
                  <ul>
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
                          cotation === ligne.cotation ? couleursCotation(cotation) : 'bg-surface'
                        }`}
                      >
                        <span className="text-sm opacity-70">L{index + 1}</span>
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
                      couleurPrises: ligne.couleurPrises,
                      circuitNumero: ligne.circuitNumero,
                      degaines: ligne.degaines,
                      longueurs: ligne.longueurs,
                    }}
                    secteurs={secteur.site.secteurs.map(({ id, nom }) => ({ id, nom }))}
                    enSalle={secteur.site.type === 'SALLE'}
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

// Chaque passage s'annonce par ce qu'il a donné : la croix, une répétition, ou du travail
function Passage({ tentative, statut }: { tentative: Tentative; statut?: 'croix' | 'répétition' }) {
  const { numero, mois, semaine } = jourDe(jour(tentative.date));
  const details = [
    semaine,
    `${tentative.essais} ${tentative.essais > 1 ? 'essais' : 'essai'}`,
    tentative.enchainee && tentative.style && libellesStyle[tentative.style].toLowerCase(),
    tentative.mode === 'MOULINETTE' && 'moulinette',
    tentative.ressenti && `ressenti ${libellesRessenti[tentative.ressenti].toLowerCase()}`,
  ].filter(Boolean);

  return (
    <li className="flex items-center gap-4 border-b border-trait py-3">
      <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-surface">
        <span className="font-chiffres text-2xl leading-none font-semibold">{numero}</span>
        <span className="text-[11px] leading-tight text-gris">{mois}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 font-medium">
          {statut === 'croix' && <CroixStylo className="size-4" />}
          {statut === 'croix' ? 'La croix' : statut === 'répétition' ? 'Répétée' : 'Travaillée'}
        </p>
        <p className="text-sm text-gris first-letter:uppercase">{details.join(', ')}</p>
      </div>
    </li>
  );
}
