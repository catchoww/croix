import type { ReactNode } from 'react';

export type Serie = { libelle: string; couleur: string; forme: 'barre' | 'ligne'; pale?: boolean };

export function Legende({ series }: { series: Serie[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-gris">
      {series.map((serie) => (
        <li key={serie.libelle} className="flex items-center gap-2">
          <span
            className={`${serie.forme === 'barre' ? 'size-3 rounded-sm' : 'h-0.5 w-3 rounded-full'} ${serie.pale ? 'opacity-40' : ''}`}
            style={{ background: `var(--color-${serie.couleur})` }}
          />
          {serie.libelle}
        </li>
      ))}
    </ul>
  );
}

// Le pendant lisible de chaque graphique, sans survol ni couleur
export function Tableau({ entetes, lignes }: { entetes: string[]; lignes: ReactNode[][] }) {
  return (
    <details className="text-sm">
      <summary className="flex h-11 cursor-pointer items-center text-gris">
        Voir les chiffres
      </summary>
      <table className="w-full">
        <thead>
          <tr className="border-b border-trait text-left text-gris">
            {entetes.map((entete, index) => (
              <th key={entete} className={`py-2 font-normal ${index > 0 ? 'text-right' : ''}`}>
                {entete}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lignes.map((ligne, rang) => (
            <tr key={rang} className="border-b border-trait">
              {ligne.map((cellule, index) => (
                <td
                  key={index}
                  className={`py-2 ${index > 0 ? 'text-right font-chiffres text-base tabular-nums' : ''}`}
                >
                  {cellule}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export function Section({
  titre,
  sousTitre,
  children,
}: {
  titre: string;
  sousTitre?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="font-chiffres text-[1.625rem] leading-none font-semibold">{titre}</h2>
        {sousTitre && <p className="mt-1.5 text-sm text-gris">{sousTitre}</p>}
      </div>
      {children}
    </section>
  );
}
