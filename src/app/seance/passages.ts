import { tentativesAvant, type Moment } from '@/domaine/historique';
import type { SeanceLocale, SeanceLue } from '@/hors-ligne/base';

export type Passage = Moment & { jour: string; enchainee: boolean };

const momentDe = (seance: SeanceLocale): Moment => ({
  date: new Date(seance.date),
  seanceCreeeLe: new Date(seance.creeLe),
});

// Pour chaque ligne du site, ce qui a été tenté avant cette séance, du plus ancien au plus récent
export function passagesAvant({ seance, seances, tentatives }: SeanceLue) {
  const seancesParId = new Map(seances.map((autre) => [autre.id, autre]));
  const parLigne = new Map<string, Passage[]>();

  for (const tentative of tentatives) {
    const autre = seancesParId.get(tentative.seanceId);
    if (!autre || autre.id === seance.id) continue;
    const passages = parLigne.get(tentative.ligneId) ?? [];
    passages.push({ ...momentDe(autre), jour: autre.date, enchainee: tentative.enchainee });
    parLigne.set(tentative.ligneId, passages);
  }

  const ici = momentDe(seance);
  return new Map(
    [...parLigne].map(([ligneId, passages]) => [ligneId, tentativesAvant(passages, ici)]),
  );
}
