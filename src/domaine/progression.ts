import { chronologique, type Moment } from './historique';
import type { Mode, Style } from './schemas';

export type TentativeCotee = Moment & {
  ligneId: string;
  cotation: string | null;
  rang: number | null;
  enchainee: boolean;
  style: Style | null;
  mode: Mode | null;
};

export function premieresCroix<T extends TentativeCotee>(tentatives: T[]): T[] {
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

// À appeler sur une seule discipline : les rangs du bloc et de la voie ne se comparent pas.
// La moulinette est retirée avant de chercher la première croix : une voie enchaînée en
// moulinette puis en tête compte à la date de la tête.
export function pyramide(
  tentatives: TentativeCotee[],
  { inclureMoulinette = false } = {},
): Etage[] {
  const retenues = tentatives.filter((t) => inclureMoulinette || t.mode !== 'MOULINETTE');
  const etages = new Map<number, Etage>();

  for (const croix of premieresCroix(retenues)) {
    if (croix.rang === null || croix.cotation === null) continue;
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
