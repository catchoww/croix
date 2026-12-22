import Link from 'next/link';
import { Suspense } from 'react';
import type { Discipline } from '@/domaine/cotations';
import { accueilDe } from '@/serveur/accueil';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from './barre-navigation';
import { Carte } from './carte';
import { LigneDuCarnet } from './carnet/ligne-du-carnet';
import { aujourdhui, ilYA, moisLong } from './dates';
import { EtatEnvoi } from './etat-envoi';
import { IconeEtoile, IconeReglages, IconeSites } from './icones';
import { libellesDiscipline, libellesType } from './libelles';
import { TuileCotation } from './tuile-cotation';

type Accueil = Awaited<ReturnType<typeof accueilDe>>;

export default function Accueil() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-6 pb-32 lg:max-w-6xl lg:gap-10 lg:px-12 lg:pt-10 lg:pb-16">
        <Suspense fallback={<p className="text-gris">Chargement du profil…</p>}>
          <Profil />
        </Suspense>
      </main>
      <BarreNavigation ecran="profil" />
    </>
  );
}

async function Profil() {
  const utilisateur = await utilisateurConnecte();
  const accueil = await accueilDe(utilisateur.id);
  const nom = utilisateur.name.trim();

  return (
    <>
      <header className="flex items-center gap-4 lg:gap-6">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent font-chiffres text-3xl font-semibold text-sur-accent lg:size-20 lg:text-4xl"
        >
          {initiales(nom || utilisateur.email)}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="titre-page max-lg:text-4xl">{nom || 'Ton profil'}</h1>
          <p className="mt-2 text-gris">
            {accueil.debut
              ? `Grimpe depuis ${moisLong(accueil.debut.slice(0, 7))}`
              : 'Première séance à venir'}
          </p>
          {!nom && !utilisateur.lectureSeule && (
            <Link href="/reglages" className="text-sm text-accent-fonce underline">
              Ajouter ton prénom
            </Link>
          )}
        </div>
        <Link
          href="/reglages"
          aria-label="Réglages"
          className="flex size-12 shrink-0 items-center justify-center self-start rounded-2xl bg-surface text-gris active:bg-releve lg:hover:text-encre"
        >
          <IconeReglages className="size-6" />
        </Link>
      </header>

      <EtatEnvoi />

      {/* Sur grand écran, les derniers passages montent à droite des chiffres et de la carte.
          Sans passage, c'est la carte qui prend la colonne de droite, à côté des premiers pas ;
          seuls, les premiers pas gardent une largeur de lecture. L'ordre du téléphone reste
          celui de la page. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10">
        <div
          className={
            accueil.sites > 0 || accueil.derniers.length > 0
              ? 'lg:col-start-1 lg:row-start-1'
              : 'lg:col-span-2 lg:max-w-2xl'
          }
        >
          {accueil.croix === 0 ? (
            <PremiersPas sites={accueil.sites} seances={accueil.seances} />
          ) : (
            <Chiffres croix={accueil.croix} max={accueil.max} />
          )}
        </div>
        {accueil.sites > 0 && (
          <TesLieux carte={accueil.carte} aDroite={accueil.derniers.length === 0} />
        )}
        {accueil.recents.length > 0 && <LieuxRecents lieux={accueil.recents} />}
        {accueil.derniers.length > 0 && <DerniersPassages entrees={accueil.derniers} />}
      </div>
    </>
  );
}

// « Nathan Gross » donne NG ; sans nom, la première lettre de l'adresse
function initiales(nom: string) {
  const mots = nom.split(/[ @._-]+/).filter(Boolean);
  const lettres = nom.includes('@') ? mots.slice(0, 1) : mots.slice(0, 2);
  return lettres.map((mot) => mot[0].toUpperCase()).join('');
}

function Chiffres({ croix, max }: { croix: number; max: Accueil['max'] }) {
  const disciplines: Discipline[] = ['BLOC', 'VOIE'];
  return (
    <Link
      href="/progression"
      aria-label="Voir la progression"
      className="grid grid-cols-3 items-end gap-4 border-y border-trait py-5 outline-accent focus-visible:outline-2 active:bg-surface"
    >
      <p className="flex flex-col gap-2 text-sm text-gris">
        <span className="font-chiffres text-6xl leading-[0.8] font-bold text-encre">{croix}</span>
        croix
      </p>
      {disciplines.map((discipline) => (
        <p key={discipline} className="flex flex-col items-start gap-2 text-sm text-gris">
          {max[discipline] ? (
            <TuileCotation cotation={max[discipline]} grande />
          ) : (
            <span className="font-chiffres text-6xl leading-[0.8] font-bold text-gris-clair">
              –
            </span>
          )}
          max en {libellesDiscipline[discipline].toLowerCase()}
        </p>
      ))}
    </Link>
  );
}

function EnTete({ id, titre, lien }: { id: string; titre: string; lien?: [string, string] }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 id={id} className="font-chiffres text-[1.625rem] leading-none font-semibold">
        {titre}
      </h2>
      {lien && (
        <Link
          href={lien[0]}
          className="text-sm text-gris underline decoration-gris-clair underline-offset-4 lg:hover:text-encre"
        >
          {lien[1]}
        </Link>
      )}
    </div>
  );
}

function TesLieux({ carte, aDroite }: { carte: Accueil['carte']; aDroite: boolean }) {
  return (
    <section
      aria-labelledby="tes-lieux"
      className={`flex flex-col gap-3 ${aDroite ? 'lg:col-start-2 lg:row-start-1' : 'lg:col-start-1 lg:row-start-2'}`}
    >
      <EnTete
        id="tes-lieux"
        titre={carte.favoris ? 'Tes lieux favoris' : 'Tes lieux'}
        lien={['/sites', 'Tous les lieux']}
      />
      {carte.reperes.length > 0 ? (
        <>
          <Carte
            reperes={carte.reperes}
            libelle={carte.favoris ? 'Carte de tes lieux favoris' : 'Carte de tes lieux'}
            className="h-52 rounded-2xl lg:h-80"
          />
          {carte.encombree && (
            <p className="flex items-start gap-2 text-sm text-gris">
              <IconeEtoile className="size-5 shrink-0" />
              Mets tes sites préférés en favori depuis leur page : la carte ne gardera qu’eux.
            </p>
          )}
        </>
      ) : (
        <Link
          href="/sites"
          className="flex flex-col items-start gap-2 rounded-2xl border border-dashed border-gris p-5 text-gris active:bg-surface"
        >
          <IconeSites className="size-6" />
          <span>
            Place tes sites en extérieur sur la carte pour les retrouver ici. Une salle n’en a pas
            besoin.
          </span>
        </Link>
      )}
    </section>
  );
}

function LieuxRecents({ lieux }: { lieux: Accueil['recents'] }) {
  const ce = aujourdhui();
  return (
    <section aria-labelledby="lieux-recents" className="flex flex-col gap-3 lg:col-span-2">
      <EnTete id="lieux-recents" titre="Lieux récents" />
      <ul className="-mx-5 flex snap-x scroll-px-5 [scrollbar-width:none] gap-3 overflow-x-auto px-5 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {lieux.map((lieu) => (
          <li key={lieu.id} className="w-40 shrink-0 snap-start lg:w-auto">
            <Link
              href={`/sites/${lieu.id}`}
              className="flex h-full flex-col gap-3 groupe p-4 active:bg-releve"
            >
              <span className="line-clamp-2 font-medium">{lieu.nom}</span>
              <span className="mt-auto text-sm text-gris">
                {libellesType[lieu.type]}, {ilYA(lieu.derniere, ce)}
                <span className="block">
                  {lieu.seances} {lieu.seances > 1 ? 'séances' : 'séance'}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DerniersPassages({ entrees }: { entrees: Accueil['derniers'] }) {
  return (
    <section
      aria-labelledby="derniers"
      className="flex flex-col gap-3 lg:col-start-2 lg:row-span-2 lg:row-start-1"
    >
      <EnTete id="derniers" titre="Derniers blocs et voies" lien={['/carnet', 'Tout le carnet']} />
      <ul>
        {entrees.map((entree) => (
          <LigneDuCarnet key={entree.id} entree={entree} />
        ))}
      </ul>
    </section>
  );
}

function PremiersPas({ sites, seances }: { sites: number; seances: number }) {
  const etapes = [
    {
      titre: 'Ajoute le site où tu grimpes',
      texte: 'Une salle, un spot de bloc ou une falaise.',
      fait: sites > 0,
      lien: { href: '/sites', libelle: 'Ajouter un site' },
    },
    {
      titre: 'Commence une séance',
      texte: 'Avec le bouton + de la barre de navigation, même sans réseau.',
      fait: seances > 0,
      lien: { href: '/seance', libelle: 'Commencer une séance' },
    },
    {
      titre: 'Note tes essais',
      texte: 'La première réussite d’une ligne devient une croix, et ton carnet se remplit.',
      fait: false,
    },
  ];
  const suivante = etapes.findIndex((etape) => !etape.fait);

  return (
    <section aria-labelledby="premiers-pas" className="flex flex-col gap-6">
      <h2 id="premiers-pas" className="font-chiffres text-5xl leading-none font-semibold">
        Ton carnet est vierge
      </h2>
      <ol className="flex flex-col gap-5 groupe p-5">
        {etapes.map((etape, index) => (
          <li key={etape.titre} className="flex gap-4">
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-full font-chiffres text-lg font-semibold ${
                etape.fait
                  ? 'bg-accent text-sur-accent'
                  : index === suivante
                    ? 'border-2 border-accent text-accent-fonce'
                    : 'border border-trait text-gris'
              }`}
            >
              {etape.fait ? (
                <svg viewBox="0 0 24 24" aria-label="Fait" className="size-5">
                  <path
                    d="m5 12.5 4.5 4.5L19 7.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <div className="flex flex-col items-start gap-1 pt-1">
              <p className={etape.fait ? 'text-gris line-through' : 'font-medium'}>{etape.titre}</p>
              {!etape.fait && <p className="text-sm text-gris">{etape.texte}</p>}
              {index === suivante && etape.lien && (
                <Link
                  href={etape.lien.href}
                  className="mt-2 bouton h-12 rounded-xl bg-accent px-5 text-sur-accent active:bg-accent-presse"
                >
                  {etape.lien.libelle}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
