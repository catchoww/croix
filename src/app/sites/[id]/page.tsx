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
import { CroixStylo } from '../../croix-stylo';
import { dateCourte, dateLongue, moisLong } from '../../dates';
import { detailsLigne } from '../../details-ligne';
import { IconeEtoile, IconePlus } from '../../icones';
import { libellesType } from '../../libelles';
import { Nombre } from '../../nombre';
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

const filtres = [
  { valeur: 'toutes', libelle: 'Toutes' },
  { valeur: 'a-faire', libelle: 'À faire' },
  { valeur: 'faites', libelle: 'Faites' },
] as const;
type Filtre = (typeof filtres)[number]['valeur'];
const filtreSchema = z.enum(filtres.map((filtre) => filtre.valeur)).catch('toutes');

const jour = (date: Date) => date.toISOString().slice(0, 10);

export default function PageSite({ params, searchParams }: PageProps<'/sites/[id]'>) {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pt-4 pb-32 lg:max-w-7xl lg:px-12 lg:pt-8 lg:pb-16">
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
  const { vue: demandee, secteur: secteurDemande, filtre: filtreDemande } = await searchParams;
  const utilisateur = await utilisateurConnecte();
  const site = z.uuid().safeParse(id).success ? await siteDe(utilisateur.id, id) : null;
  if (!site) notFound();

  const toutes = site.secteurs.flatMap((secteur) => secteur.lignes);
  const retirees = toutes.filter((ligne) => ligne.retireeLe);
  const proposees = toutes.filter((ligne) => !ligne.retireeLe);
  const faites = proposees.filter((ligne) => ligne.tentatives.length > 0).length;
  const seances = site._count.seances;
  const plusieursSecteurs = site.secteurs.length > 1;
  const salle = site.type === 'SALLE';
  const { lectureSeule } = utilisateur;
  const onglets = vues.filter((vue) => !salle || vue.valeur !== 'infos');
  const vue: Vue =
    salle && vueSchema.parse(demandee) === 'infos' ? 'lignes' : vueSchema.parse(demandee);
  // un secteur à la fois ; tant qu'on n'en a pas choisi un, le premier qui a sa photo
  const parDefaut =
    site.secteurs.find((candidat) => candidat.photos.length > 0) ?? site.secteurs[0];
  const secteur = site.secteurs.find((candidat) => candidat.id === secteurDemande) ?? parDefaut;
  const filtre = filtreSchema.parse(filtreDemande);
  const adresse = (choix: { secteur?: string; filtre?: Filtre }) => {
    const recherche = new URLSearchParams();
    if (choix.secteur && choix.secteur !== parDefaut?.id) recherche.set('secteur', choix.secteur);
    if (choix.filtre && choix.filtre !== 'toutes') recherche.set('filtre', choix.filtre);
    return `/sites/${site.id}${recherche.size > 0 ? `?${recherche}` : ''}`;
  };

  return (
    <>
      <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
        <div className="flex min-w-0 flex-col gap-3">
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
          <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-gris">
            <span>{libellesType[site.type]}</span>
            <span>
              <Nombre>{proposees.length}</Nombre> {proposees.length > 1 ? 'lignes' : 'ligne'}
            </span>
            {faites > 0 && (
              <span>
                <Nombre>{faites}</Nombre> {faites > 1 ? 'faites' : 'faite'}
              </span>
            )}
            {lectureSeule && site.favori && (
              <span className="flex items-center gap-1.5 self-center">
                <IconeEtoile pleine className="size-4 text-encre" />
                Favori
              </span>
            )}
          </p>
        </div>
        {!lectureSeule && (
          <div className="flex shrink-0 gap-2">
            <Link
              href={`/seance?site=${site.id}`}
              className="bouton h-12 flex-1 rounded-2xl bg-accent px-5 text-sur-accent active:bg-accent-presse lg:flex-none lg:hover:bg-accent-presse"
            >
              <IconePlus className="size-5" />
              Séance ici
            </Link>
            <EtoileFavori id={site.id} favori={site.favori} />
          </div>
        )}
      </header>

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
          {!secteur ? (
            <p className="text-gris">Ajoute d’abord un secteur pour y ranger les lignes.</p>
          ) : (
            <>
              {plusieursSecteurs && (
                <nav
                  aria-label="Secteurs"
                  className="-mx-5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:px-0"
                >
                  {site.secteurs.map((candidat) => (
                    <Link
                      key={candidat.id}
                      href={adresse({ secteur: candidat.id })}
                      replace
                      scroll={false}
                      aria-current={candidat.id === secteur.id ? 'page' : undefined}
                      className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-surface px-4 font-medium outline-accent focus-visible:outline-2 active:bg-releve aria-[current=page]:bg-accent aria-[current=page]:text-sur-accent"
                    >
                      {candidat.nom}
                      <span className="font-chiffres text-lg leading-none font-semibold opacity-60">
                        {candidat.lignes.filter((ligne) => !ligne.retireeLe).length}
                      </span>
                    </Link>
                  ))}
                </nav>
              )}
              <SecteurDuSite
                key={secteur.id}
                site={site}
                secteur={secteur}
                filtre={filtre}
                adresse={adresse}
                lectureSeule={lectureSeule}
              />
            </>
          )}

          {retirees.length > 0 && (
            <details className="group lg:max-w-2xl">
              <summary className="flex h-12 cursor-pointer list-none items-center justify-between text-gris [&::-webkit-details-marker]:hidden">
                {retirees.length > 1 ? `${retirees.length} lignes retirées` : '1 ligne retirée'}
                <Chevron className="size-5 transition-transform group-open:rotate-180" />
              </summary>
              <ol>
                {retirees.map((ligne) => (
                  <LigneDuSite key={ligne.id} ligne={ligne} salle={salle} />
                ))}
              </ol>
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

// Le secteur ouvert : sa photo, où chaque ligne porte son numéro, et la liste dans le même ordre.
// Sur grand écran, la photo reste à gauche pendant qu'on parcourt la liste.
function SecteurDuSite({
  site,
  secteur,
  filtre,
  adresse,
  lectureSeule,
}: {
  site: Site;
  secteur: Site['secteurs'][number];
  filtre: Filtre;
  adresse: (choix: { secteur?: string; filtre?: Filtre }) => string;
  lectureSeule: boolean;
}) {
  const plusieursSecteurs = site.secteurs.length > 1;
  const salle = site.type === 'SALLE';
  const proposees = secteur.lignes
    .filter((ligne) => !ligne.retireeLe)
    .map((ligne, index) => ({ ...ligne, numero: index + 1 }));
  const faites = proposees.filter((ligne) => ligne.tentatives.length > 0);
  const montrees =
    filtre === 'faites'
      ? faites
      : filtre === 'a-faire'
        ? proposees.filter((ligne) => ligne.tentatives.length === 0)
        : proposees;
  // la photo à gauche quand il y en a une, ou de quoi en ajouter une
  const enDeux = secteur.photos.length > 0 || !lectureSeule;

  return (
    <section
      aria-labelledby={`secteur-${secteur.id}`}
      className={
        enDeux
          ? 'flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-10'
          : 'flex flex-col gap-5 lg:max-w-2xl'
      }
    >
      {enDeux && (
        <div className="-mx-5 lg:sticky lg:top-8 lg:mx-0">
          <PhotoSecteur
            secteurId={secteur.id}
            nom={plusieursSecteurs ? secteur.nom : site.nom}
            quoi={plusieursSecteurs ? 'secteur' : 'site'}
            photo={secteur.photos[0] ?? null}
            placees={proposees.flatMap(({ id, numero, nom, cotation, photoX, photoY }) =>
              photoX !== null && photoY !== null
                ? [{ id, numero, nom, cotation, x: photoX, y: photoY }]
                : [],
            )}
            aPlacer={proposees.length > 0}
            lectureSeule={lectureSeule}
          />
        </div>
      )}
      <div className="flex flex-col gap-4">
        {plusieursSecteurs && secteur.nom !== nomSecteurGeneral && !lectureSeule ? (
          <NomModifiable
            id={secteur.id}
            nom={secteur.nom}
            titre="h2"
            idTitre={`secteur-${secteur.id}`}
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
        ) : (
          <h2 id={`secteur-${secteur.id}`} className="sr-only">
            {plusieursSecteurs ? secteur.nom : 'Lignes'}
          </h2>
        )}
        {proposees.length === 0 ? (
          <p className="text-gris">Pas encore de ligne ici.</p>
        ) : (
          <>
            {faites.length > 0 && (
              <Onglets
                segments
                libelle="Filtrer les lignes"
                actif={filtre}
                onglets={filtres.map(({ valeur, libelle }) => ({
                  valeur,
                  libelle,
                  href: adresse({ secteur: secteur.id, filtre: valeur }),
                  compte:
                    valeur === 'toutes'
                      ? proposees.length
                      : valeur === 'faites'
                        ? faites.length
                        : proposees.length - faites.length,
                }))}
              />
            )}
            {montrees.length === 0 ? (
              <p className="text-gris">
                {filtre === 'faites' ? 'Rien de fait ici pour l’instant.' : 'Tout est fait ici.'}
              </p>
            ) : (
              <ol>
                {montrees.map((ligne) => (
                  <LigneDuSite key={ligne.id} ligne={ligne} numero={ligne.numero} salle={salle} />
                ))}
              </ol>
            )}
          </>
        )}
        {!lectureSeule && (
          <FormulaireLigne
            secteurs={site.secteurs.map(({ id, nom }) => ({ id, nom }))}
            secteurId={secteur.id}
            typeSite={site.type}
            ouvertAuDepart={site.secteurs.every((candidat) => candidat.lignes.length === 0)}
          />
        )}
      </div>
    </section>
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

function LigneDuSite({ ligne, numero, salle }: { ligne: Ligne; numero?: number; salle: boolean }) {
  const details = detailsLigne(ligne, { avecDiscipline: salle });
  const croix = ligne.tentatives[0]?.seance.date;

  return (
    <li className="border-b border-trait">
      <Link
        href={`/lignes/${ligne.id}`}
        className="-mx-2 grid grid-cols-[1.5rem_auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-3 outline-accent focus-visible:outline-2 active:bg-surface lg:hover:bg-surface"
      >
        <span className="text-right font-chiffres text-lg leading-none font-semibold text-gris">
          {numero}
        </span>
        <TuileCotation cotation={ligne.cotation} prises={ligne.couleurPrises} />
        <div className="min-w-0">
          <p className="truncate text-[1.0625rem] font-medium">{ligne.nom}</p>
          {details.length > 0 && (
            <p className="text-sm text-gris first-letter:uppercase">{details.join(', ')}</p>
          )}
        </div>
        {croix ? (
          <p className="flex items-center gap-1 font-chiffres text-lg leading-none font-semibold">
            <CroixStylo className="size-5" />
            <span className="sr-only">Faite le</span>
            {dateCourte(jour(croix))}
          </p>
        ) : (
          <Chevron className="size-5 -rotate-90 text-gris" />
        )}
      </Link>
    </li>
  );
}
