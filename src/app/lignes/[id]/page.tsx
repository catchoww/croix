import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { z } from 'zod';
import { chronologique } from '@/domaine/historique';
import { nomSecteurGeneral } from '@/domaine/schemas';
import { ligneDe } from '@/serveur/lieux';
import { utilisateurConnecte } from '@/serveur/session';
import { Chiffre } from '../../chiffre';
import { dateCourte, jourDe } from '../../dates';
import { detailsLigne } from '../../details-ligne';
import { libellesDiscipline, libellesRessenti, libellesStyle } from '../../libelles';
import { Retour } from '../../retour';
import { TuileCotation } from '../../tuile-cotation';

export const metadata: Metadata = { title: 'Ligne · Croix' };

type Ligne = NonNullable<Awaited<ReturnType<typeof ligneDe>>>;
type Tentative = Omit<Ligne['tentatives'][number], 'seance'> & {
  date: Date;
  seanceCreeeLe: Date;
};

const jour = (date: Date) => date.toISOString().slice(0, 10);

export default function PageLigne({ params }: PageProps<'/lignes/[id]'>) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 pt-4 pb-10">
      <Suspense fallback={<p className="text-gris">Chargement de la ligne…</p>}>
        <ContenuLigne params={params} />
      </Suspense>
    </main>
  );
}

async function ContenuLigne({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const utilisateur = await utilisateurConnecte();
  const ligne = z.uuid().safeParse(id).success ? await ligneDe(utilisateur.id, id) : null;
  if (!ligne) notFound();

  const { secteur } = ligne;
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

  return (
    <>
      <Retour href={`/sites/${secteur.site.id}`}>{secteur.site.nom}</Retour>
      <header className="flex items-center gap-4">
        <TuileCotation cotation={ligne.cotation} pleine={Boolean(croix)} />
        <div className="min-w-0">
          <h1 className="text-3xl font-medium tracking-tight">{ligne.nom}</h1>
          <p className="text-gris first-letter:uppercase">{description.join(' · ')}</p>
        </div>
      </header>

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
          <p className="text-gris">Pas encore essayée. Ajoute-la à ta prochaine séance.</p>
        ) : (
          <ul className="border-t border-trait">
            {tentatives.toReversed().map((tentative) => (
              <Passage
                key={tentative.id}
                tentative={tentative}
                statut={
                  tentative === croix ? 'croix' : tentative.enchainee ? 'répétition' : undefined
                }
              />
            ))}
          </ul>
        )}
      </section>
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
    <li className="flex items-center gap-4 border-b border-trait py-3">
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
            statut === 'croix' ? 'bg-accent text-white' : 'bg-trait text-gris'
          }`}
        >
          {statut}
        </span>
      )}
    </li>
  );
}
