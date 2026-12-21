import { echelle, rang, type Discipline } from './cotations';
import { chronologique, type Moment } from './historique';
import type { Mode, Style } from './schemas';

type Passage = Moment & { ligneId: string; enchainee: boolean };

export type TentativeCotee = Passage & {
  cotation: string | null;
  rang: number | null;
  style: Style | null;
  mode: Mode | null;
};

export function premieresCroix<T extends Passage>(tentatives: T[]): T[] {
  const parLigne = new Map<string, T>();
  for (const tentative of tentatives.filter((t) => t.enchainee).sort(chronologique)) {
    if (!parLigne.has(tentative.ligneId)) parLigne.set(tentative.ligneId, tentative);
  }
  return [...parLigne.values()];
}

export type Etage = {
  cotation: string;
  rang: number;
  flash: number;
  apresTravail: number;
};

// Les lignes sans cotation (certaines salles) n'entrent pas dans les statistiques
function retenues<T extends TentativeCotee>(tentatives: T[], inclureMoulinette: boolean) {
  return tentatives.filter(
    (t): t is T & { cotation: string; rang: number } =>
      t.rang !== null && t.cotation !== null && (inclureMoulinette || t.mode !== 'MOULINETTE'),
  );
}

// À appeler sur une seule discipline : les rangs du bloc et de la voie ne se comparent pas.
// La moulinette est retirée avant de chercher la première croix : une voie enchaînée en
// moulinette puis en tête compte à la date de la tête.
export function pyramide(
  tentatives: TentativeCotee[],
  { inclureMoulinette = false } = {},
): Etage[] {
  const etages = new Map<number, Etage>();

  for (const croix of premieresCroix(retenues(tentatives, inclureMoulinette))) {
    const etage = etages.get(croix.rang) ?? {
      cotation: croix.cotation,
      rang: croix.rang,
      flash: 0,
      apresTravail: 0,
    };
    if (croix.style === 'APRES_TRAVAIL') etage.apresTravail++;
    else etage.flash++;
    etages.set(croix.rang, etage);
  }

  return [...etages.values()].sort((a, b) => b.rang - a.rang);
}

// Les cotations sautées entre la plus facile et la plus dure restent dans la pyramide, à zéro
export function pyramideComplete(etages: Etage[], discipline: Discipline): Etage[] {
  if (etages.length === 0) return [];
  const parRang = new Map(etages.map((etage) => [etage.rang, etage]));
  const rangs = etages.map((etage) => etage.rang);
  const [plusFacile, plusDur] = [Math.min(...rangs), Math.max(...rangs)];

  return echelle(discipline)
    .map((cotation) => ({ cotation, rang: rang(discipline, cotation) ?? 0 }))
    .filter((etage) => etage.rang >= plusFacile && etage.rang <= plusDur)
    .map((etage) => parRang.get(etage.rang) ?? { ...etage, flash: 0, apresTravail: 0 })
    .reverse();
}

export type MoisDeCroix = { mois: string; cotation: string | null; rang: number | null };

const moisDe = (date: Date) => date.toISOString().slice(0, 7);

// La plus dure croix de chaque mois, sur les `nombre` derniers mois sans remonter avant la
// première croix. Un mois sans croix reste vide : une répétition ne compte pas.
export function cotationMaxParMois(
  tentatives: TentativeCotee[],
  maintenant: Date,
  { inclureMoulinette = false, nombre = 12 } = {},
): MoisDeCroix[] {
  const meilleures = new Map<string, MoisDeCroix>();
  for (const croix of premieresCroix(retenues(tentatives, inclureMoulinette))) {
    const mois = moisDe(croix.date);
    const meilleure = meilleures.get(mois);
    if (!meilleure || croix.rang > (meilleure.rang ?? 0)) {
      meilleures.set(mois, { mois, cotation: croix.cotation, rang: croix.rang });
    }
  }
  if (meilleures.size === 0) return [];

  const premier = [...meilleures.keys()].sort()[0];
  const annee = maintenant.getUTCFullYear();
  const dernier = maintenant.getUTCMonth();
  return Array.from({ length: nombre }, (_, i) =>
    moisDe(new Date(Date.UTC(annee, dernier - nombre + 1 + i, 1))),
  )
    .filter((mois) => mois >= premier)
    .map((mois) => meilleures.get(mois) ?? { mois, cotation: null, rang: null });
}

export type VolumeDeSeance = Moment & {
  seanceId: string;
  enchainees: number;
  nonEnchainees: number;
};

// Une ligne n'a qu'une tentative par séance : compter les tentatives revient à compter les lignes
export function volumeParSeance(
  tentatives: (TentativeCotee & { seanceId: string })[],
  { inclureMoulinette = false } = {},
): VolumeDeSeance[] {
  const seances = new Map<string, VolumeDeSeance>();
  for (const tentative of retenues(tentatives, inclureMoulinette)) {
    const seance = seances.get(tentative.seanceId) ?? {
      seanceId: tentative.seanceId,
      date: tentative.date,
      seanceCreeeLe: tentative.seanceCreeeLe,
      enchainees: 0,
      nonEnchainees: 0,
    };
    if (tentative.enchainee) seance.enchainees++;
    else seance.nonEnchainees++;
    seances.set(tentative.seanceId, seance);
  }
  return [...seances.values()].sort(chronologique);
}
