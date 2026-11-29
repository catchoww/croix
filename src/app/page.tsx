import Link from 'next/link';
import { Suspense } from 'react';
import type { Discipline } from '@/domaine/cotations';
import { accueilDe } from '@/serveur/accueil';
import { utilisateurConnecte } from '@/serveur/session';
import { BarreNavigation } from './barre-navigation';
import { BoutonDeconnexion } from './bouton-deconnexion';
import { LigneDuCarnet } from './carnet/ligne-du-carnet';
import { Chevron } from './chevron';
import { ChoixTheme } from './choix-theme';
import { CroixDuMois } from './croix-du-mois';
import { dateLongue, jourDe } from './dates';
import { EchangeCarnet } from './echange-carnet';
import { EtatEnvoi } from './etat-envoi';
import { libellesDiscipline } from './libelles';
import { Marque } from './marque';

type Accueil = Awaited<ReturnType<typeof accueilDe>>;

export default function Accueil() {
  return (
    <>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-6 pb-32">
        <h1>
          <Marque petite />
        </h1>
        <Suspense fallback={<p className="text-gris">Chargement du carnet…</p>}>
          <Tableau />
        </Suspense>
      </main>
      <BarreNavigation ecran="accueil" />
    </>
  );
}

async function Tableau() {
  const utilisateur = await utilisateurConnecte();
  const accueil = await accueilDe(utilisateur.id, new Date());
  const sansCroix = accueil.croixRecentes.length === 0;

  return (
    <>
      <EtatEnvoi />
      {sansCroix ? (
        <PremiersPas sites={accueil.sites} seances={accueil.seances} />
      ) : (
        <>
          <CroixDuMois mois={accueil.mois} croix={accueil.croixDuMois} />
          <Niveau max={accueil.max} />
        </>
      )}
      {accueil.derniereSeance && <DerniereSeance seance={accueil.derniereSeance} />}
      {!sansCroix && <CroixRecentes croix={accueil.croixRecentes} />}
      <section aria-labelledby="reglages" className="mt-auto flex flex-col gap-3 pt-4">
        <h2 id="reglages" className="text-lg font-medium">
          Réglages
        </h2>
        <div className="flex flex-col gap-4 groupe p-4">
          <div className="flex flex-col gap-2">
            <p className="text-sm text-gris">Apparence</p>
            <ChoixTheme />
          </div>
          <div className="border-t border-trait pt-3">
            <EchangeCarnet lectureSeule={utilisateur.lectureSeule} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-trait pt-3 text-sm">
            <p className="min-w-0 truncate text-gris">
              {utilisateur.lectureSeule ? 'Compte démo, en lecture seule' : utilisateur.email}
            </p>
            <BoutonDeconnexion />
          </div>
        </div>
      </section>
    </>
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
      texte: 'Avec le bouton violet à la croix, au centre de la barre du bas, même sans réseau.',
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
                  ? 'bg-accent text-white'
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
                  className="mt-2 bouton h-12 rounded-xl bg-accent px-5 text-white active:bg-accent-presse"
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

function Niveau({ max }: { max: Accueil['max'] }) {
  const disciplines = (['BLOC', 'VOIE'] as Discipline[]).filter((discipline) => max[discipline]);
  if (disciplines.length === 0) return null;

  return (
    <Link href="/progression" className="flex items-center gap-8 groupe px-5 py-4 active:bg-releve">
      {disciplines.map((discipline) => (
        <p key={discipline} className="text-sm text-gris">
          <span className="block font-chiffres text-4xl leading-none font-semibold text-encre">
            {max[discipline]}
          </span>
          max en {libellesDiscipline[discipline].toLowerCase()}
        </p>
      ))}
      <span className="ml-auto flex items-center gap-1 text-sm text-accent-fonce">
        Progression
        <Chevron className="size-4 -rotate-90" />
      </span>
    </Link>
  );
}

function DerniereSeance({ seance }: { seance: NonNullable<Accueil['derniereSeance']> }) {
  const date = seance.date.toISOString().slice(0, 10);
  const jour = jourDe(date);

  return (
    <section aria-labelledby="derniere-seance" className="flex flex-col gap-3">
      <h2 id="derniere-seance" className="text-lg font-medium">
        Dernière séance
      </h2>
      <Link
        href={`/seance?id=${seance.id}`}
        className="flex items-center gap-4 groupe p-3 active:bg-releve"
      >
        <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-accent-pale text-accent-fonce">
          <span className="font-chiffres text-2xl leading-none font-semibold">{jour.numero}</span>
          <span className="text-[11px] leading-tight">{jour.mois}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate">{seance.site}</span>
          <span className="block text-sm text-gris first-letter:uppercase">
            {dateLongue(date)}, {seance.lignes} {seance.lignes > 1 ? 'lignes' : 'ligne'},{' '}
            {seance.croix} croix
          </span>
        </span>
        <Chevron className="size-5 shrink-0 -rotate-90 text-gris" />
      </Link>
    </section>
  );
}

function CroixRecentes({ croix }: { croix: Accueil['croixRecentes'] }) {
  return (
    <section aria-labelledby="croix-recentes" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between">
        <h2 id="croix-recentes" className="text-lg font-medium">
          Croix récentes
        </h2>
        <Link href="/carnet" className="text-sm text-accent-fonce">
          Tout le carnet
        </Link>
      </div>
      <ul className="divide-y divide-trait groupe">
        {croix.map((entree) => (
          <LigneDuCarnet key={entree.id} entree={entree} />
        ))}
      </ul>
    </section>
  );
}
