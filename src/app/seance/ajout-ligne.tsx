'use client';

import { useState } from 'react';
import { rang } from '@/domaine/cotations';
import type { LigneLocale, NouvelleLigne, SecteurLocal, SiteLocal } from '@/hors-ligne/base';
import { dateCourte } from '../dates';
import { libellesDiscipline, libellesPrises } from '../libelles';
import { Segments } from '../segments';
import { TuileCotation } from '../tuile-cotation';
import { CreationLigne, retenirDiscipline } from './creation-ligne';
import type { Passage } from './passages';
import { PhotoAToucher, secteursEnPhoto, useGarderPhotos } from './photo-a-toucher';

const LIMITE = 40;

const sansAccents = (texte: string) =>
  texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const ordre = (ligne: LigneLocale) =>
  (ligne.cotation && rang(ligne.discipline, ligne.cotation)) || Infinity;

// chaque mot tapé doit se retrouver dans le nom, la cotation, le circuit ou la couleur des prises :
// « marie », « 6b », « orange 12 », « prises jaunes »
function chercher(lignes: LigneLocale[], recherche: string) {
  const mots = sansAccents(recherche).split(/\s+/).filter(Boolean);
  return lignes
    .filter((ligne) => {
      const texte = sansAccents(
        [
          ligne.nom,
          ligne.cotation,
          ligne.circuitCouleur,
          ligne.circuitNumero,
          ligne.couleurPrises && `prises ${libellesPrises[ligne.couleurPrises]}`,
        ].join(' '),
      );
      return mots.every((mot) => texte.includes(mot));
    })
    .sort((a, b) => ordre(a) - ordre(b) || a.nom.localeCompare(b.nom, 'fr'));
}

export function AjoutLigne({
  site,
  secteurs,
  lignes,
  notees,
  passages,
  ouvertAuDepart,
  onChoisir,
  onCreer,
}: {
  site: SiteLocal;
  secteurs: SecteurLocal[];
  // celles qu'on peut encore ajouter, et celles déjà dans la séance
  lignes: LigneLocale[];
  notees: LigneLocale[];
  passages: Map<string, Passage[]>;
  ouvertAuDepart: boolean;
  onChoisir: (ligne: LigneLocale) => void;
  onCreer: (ligne: NouvelleLigne, secteur?: SecteurLocal) => void;
}) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [focus, setFocus] = useState(false);
  const [recherche, setRecherche] = useState('');
  const [creation, setCreation] = useState(false);
  // le choix tient toute la séance : qui ajoute une ligne depuis la photo y revient ensuite
  const [vue, setVue] = useState<'liste' | 'photo'>('liste');
  const enPhoto = secteursEnPhoto(secteurs, lignes);
  useGarderPhotos(enPhoto);

  function fermer() {
    setOuvert(false);
    setRecherche('');
    setCreation(false);
  }

  if (!ouvert) {
    return (
      <button
        type="button"
        onClick={() => {
          setOuvert(true);
          setFocus(true);
        }}
        className="bouton h-16 rounded-2xl bg-accent text-xl text-sur-accent active:bg-accent-presse"
      >
        Ajouter une ligne
      </button>
    );
  }

  // sans ligne à proposer, il ne reste qu'à en créer une
  if (creation || lignes.length === 0) {
    return (
      <CreationLigne
        site={site}
        secteurs={secteurs}
        nomPropose={recherche.trim()}
        libelleAnnuler={lignes.length > 0 ? 'Retour à la recherche' : 'Fermer'}
        onCreer={(ligne, secteur) => {
          onCreer(ligne, secteur);
          fermer();
        }}
        onAnnuler={lignes.length > 0 ? () => setCreation(false) : fermer}
      />
    );
  }

  function choisir(ligne: LigneLocale) {
    retenirDiscipline(site.type, ligne.discipline);
    onChoisir(ligne);
    fermer();
  }

  const trouvees = chercher(lignes, recherche);
  const nomsSecteurs = new Map(secteurs.map((secteur) => [secteur.id, secteur.nom]));

  function details(ligne: LigneLocale) {
    const avant = passages.get(ligne.id) ?? [];
    const croix = avant.find((passage) => passage.enchainee);
    const derniere = avant.at(-1);
    return [
      croix
        ? `croix le ${dateCourte(croix.jour)}`
        : derniere && `essayée le ${dateCourte(derniere.jour)}`,
      site.type === 'SALLE' && libellesDiscipline[ligne.discipline].toLowerCase(),
      nomsSecteurs.size > 1 && nomsSecteurs.get(ligne.secteurId),
      ligne.couleurPrises && `prises ${libellesPrises[ligne.couleurPrises]}`,
      ligne.circuitCouleur && `circuit ${ligne.circuitCouleur} ${ligne.circuitNumero ?? ''}`.trim(),
      ligne.departAssis && 'départ assis',
    ]
      .filter(Boolean)
      .join(', ');
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">Ajouter une ligne</h2>
      {enPhoto.length > 0 && (
        <Segments
          nom="vue-ajout"
          legende="Choisir dans la liste ou sur la photo"
          options={[
            { valeur: 'liste', libelle: 'Liste' },
            { valeur: 'photo', libelle: 'Photo' },
          ]}
          valeur={vue}
          onChange={setVue}
        />
      )}
      {vue === 'photo' && enPhoto.length > 0 ? (
        <PhotoAToucher secteurs={enPhoto} notees={notees} onChoisir={choisir} />
      ) : (
        <>
          <input
            type="search"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            autoFocus={focus}
            aria-label="Chercher une ligne"
            placeholder={
              site.type === 'SALLE' ? 'Nom, cotation ou couleur' : 'Nom, cotation ou circuit'
            }
            className="h-14 champ text-lg"
          />
          {trouvees.length === 0 ? (
            <p className="text-gris">Aucune ligne ne correspond.</p>
          ) : (
            <ul className="divide-y divide-trait groupe">
              {trouvees.slice(0, LIMITE).map((ligne) => {
                const texte = details(ligne);
                return (
                  <li key={ligne.id}>
                    <button
                      type="button"
                      onClick={() => choisir(ligne)}
                      className="flex w-full items-center gap-4 px-4 py-3 text-left active:bg-releve"
                    >
                      <TuileCotation cotation={ligne.cotation} prises={ligne.couleurPrises} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{ligne.nom}</span>
                        {texte && <span className="block truncate text-sm text-gris">{texte}</span>}
                      </span>
                      <span aria-hidden="true" className="px-2 font-chiffres text-3xl text-accent">
                        +
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {trouvees.length > LIMITE && (
            <p className="text-sm text-gris">
              Encore {trouvees.length - LIMITE} lignes : précise la recherche.
            </p>
          )}
        </>
      )}
      <button
        type="button"
        onClick={() => setCreation(true)}
        className="bouton h-14 rounded-2xl border border-dashed border-accent/50 text-lg text-accent-fonce active:bg-accent-pale"
      >
        {recherche.trim() ? `Créer « ${recherche.trim()} »` : 'Créer une ligne'}
      </button>
      <button
        type="button"
        onClick={fermer}
        className="bouton h-12 rounded-2xl font-normal text-gris active:bg-releve"
      >
        Fermer
      </button>
    </section>
  );
}
