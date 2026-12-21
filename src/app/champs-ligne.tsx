import type { Discipline } from '@/domaine/cotations';
import { couleursPrises, type CouleurPrises } from '@/domaine/schemas';
import { Chevron } from './chevron';
import { ChoixLongueurs } from './choix-longueurs';
import { ChoixPrises } from './choix-prises';
import { GrilleCotations } from './grille-cotations';

export type ValeursLigne = {
  nom: string;
  secteurId: string;
  cotation: string | null;
  hauteur: number | null;
  departAssis: boolean;
  circuitCouleur: string | null;
  circuitNumero: string | null;
  couleurPrises: CouleurPrises | null;
  degaines: number | null;
  longueurs: string[];
};

// React vide le formulaire après l'envoi : en cas d'erreur, la saisie revient pour être corrigée
export function valeursSaisies(formData: FormData): ValeursLigne {
  const texte = (nom: string) => formData.get(nom)?.toString() || null;
  const nombre = (nom: string) => {
    const valeur = texte(nom);
    return valeur ? Number(valeur) : null;
  };
  return {
    nom: texte('nom') ?? '',
    secteurId: texte('secteurId') ?? '',
    cotation: texte('cotation'),
    hauteur: nombre('hauteur'),
    departAssis: formData.get('departAssis') === 'on',
    circuitCouleur: texte('circuitCouleur'),
    circuitNumero: texte('circuitNumero'),
    couleurPrises: couleursPrises.find((couleur) => couleur === texte('couleurPrises')) ?? null,
    degaines: nombre('degaines'),
    longueurs: formData.getAll('longueurs').map(String).filter(Boolean),
  };
}

// Les champs d'une ligne, vides pour l'ajout ou remplis pour la modification
export function ChampsLigne({
  discipline,
  secteurs,
  enSalle,
  valeurs,
  secteurParDefaut,
}: {
  discipline: Discipline;
  secteurs: { id: string; nom: string }[];
  // une salle peut ne pas coter ses lignes, et les suit à la couleur des prises
  enSalle: boolean;
  valeurs?: ValeursLigne;
  // le secteur ouvert sur la page du site, quand on ajoute une ligne
  secteurParDefaut?: string;
}) {
  const detailsRemplis = Boolean(
    valeurs &&
    (valeurs.departAssis ||
      valeurs.circuitCouleur ||
      valeurs.circuitNumero ||
      valeurs.degaines ||
      valeurs.hauteur),
  );

  return (
    <>
      <input
        name="nom"
        aria-label="Nom de la ligne"
        placeholder={discipline === 'BLOC' ? 'La Marie-Rose' : 'Le pilier ouest'}
        defaultValue={valeurs?.nom}
        required
        maxLength={100}
        className="h-14 champ text-lg"
      />
      {secteurs.length > 1 ? (
        <div className="relative">
          <select
            name="secteurId"
            aria-label="Secteur"
            defaultValue={valeurs?.secteurId ?? secteurParDefaut}
            className="h-14 champ appearance-none pr-12 text-lg"
          >
            {secteurs.map((secteur) => (
              <option key={secteur.id} value={secteur.id}>
                {secteur.nom}
              </option>
            ))}
          </select>
          <Chevron className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2 text-gris" />
        </div>
      ) : (
        <input
          type="hidden"
          name="secteurId"
          value={valeurs?.secteurId ?? secteurParDefaut ?? secteurs[0].id}
        />
      )}

      {discipline === 'BLOC' ? (
        <GrilleCotations
          nom="cotation"
          discipline="BLOC"
          requise={!enSalle}
          defaut={valeurs?.cotation}
        />
      ) : (
        <ChoixLongueurs
          cotation={valeurs?.cotation}
          longueurs={valeurs?.longueurs}
          requise={!enSalle}
        />
      )}

      {enSalle && <ChoixPrises nom="couleurPrises" defaut={valeurs?.couleurPrises} />}

      <details open={detailsRemplis} className="group rounded-3xl bg-surface">
        <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-4 text-gris [&::-webkit-details-marker]:hidden">
          Plus d’infos
          <Chevron className="size-5 transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-3 border-t border-trait p-4">
          {discipline === 'BLOC' ? (
            <>
              <label className="flex h-11 items-center gap-3">
                <input
                  type="checkbox"
                  name="departAssis"
                  defaultChecked={valeurs?.departAssis}
                  className="size-5 accent-accent"
                />
                Départ assis
              </label>
              <div className="flex gap-3">
                <input
                  name="circuitCouleur"
                  aria-label="Couleur du circuit"
                  placeholder="Circuit (orange, bleu…)"
                  defaultValue={valeurs?.circuitCouleur ?? undefined}
                  maxLength={30}
                  className="h-12 champ flex-1"
                />
                <input
                  name="circuitNumero"
                  aria-label="Numéro dans le circuit"
                  placeholder="N°"
                  defaultValue={valeurs?.circuitNumero ?? undefined}
                  maxLength={10}
                  className="h-12 champ w-20"
                />
              </div>
            </>
          ) : (
            <input
              name="degaines"
              type="number"
              inputMode="numeric"
              min={1}
              max={200}
              aria-label="Nombre de dégaines"
              placeholder="Dégaines"
              defaultValue={valeurs?.degaines ?? undefined}
              className="h-12 champ"
            />
          )}
          <input
            name="hauteur"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            aria-label="Hauteur en mètres"
            placeholder="Hauteur en mètres"
            defaultValue={valeurs?.hauteur ?? undefined}
            className="h-12 champ"
          />
        </div>
      </details>
    </>
  );
}
