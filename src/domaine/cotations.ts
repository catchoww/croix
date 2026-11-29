export type Discipline = 'BLOC' | 'VOIE';

export const cotationsBloc = [
  '3',
  '3+',
  '4',
  '4+',
  '5',
  '5+',
  '6A',
  '6A+',
  '6B',
  '6B+',
  '6C',
  '6C+',
  '7A',
  '7A+',
  '7B',
  '7B+',
  '7C',
  '7C+',
  '8A',
  '8A+',
  '8B',
  '8B+',
  '8C',
  '8C+',
  '9A',
] as const;

export const cotationsVoie = [
  '3a',
  '3b',
  '3c',
  '4a',
  '4b',
  '4c',
  '5a',
  '5b',
  '5c',
  '6a',
  '6a+',
  '6b',
  '6b+',
  '6c',
  '6c+',
  '7a',
  '7a+',
  '7b',
  '7b+',
  '7c',
  '7c+',
  '8a',
  '8a+',
  '8b',
  '8b+',
  '8c',
  '8c+',
  '9a',
  '9a+',
  '9b',
  '9b+',
  '9c',
] as const;

export function echelle(discipline: Discipline): readonly string[] {
  return discipline === 'BLOC' ? cotationsBloc : cotationsVoie;
}

// de 10 en 10, pour pouvoir glisser une cotation intermédiaire (6b/6b+) sans tout renuméroter
export function rang(discipline: Discipline, cotation: string): number | undefined {
  const index = echelle(discipline).indexOf(cotation);
  return index === -1 ? undefined : (index + 1) * 10;
}

// La plus dure d'une liste, celle qui donne sa cotation à une grande voie
export function laPlusDure(discipline: Discipline, cotations: readonly string[]) {
  return cotations.reduce<string | undefined>(
    (plusDure, cotation) =>
      plusDure === undefined ||
      (rang(discipline, cotation) ?? 0) > (rang(discipline, plusDure) ?? 0)
        ? cotation
        : plusDure,
    undefined,
  );
}

export function cotationDuRang(discipline: Discipline, rangCherche: number): string | undefined {
  return echelle(discipline).find((cotation) => rang(discipline, cotation) === rangCherche);
}
