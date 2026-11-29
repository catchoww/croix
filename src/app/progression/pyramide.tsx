import type { Etage } from '@/domaine/progression';

// La barre la plus longue prend 85 % de la place : le reste garde le total lisible au bout
export function Pyramide({ etages, flash }: { etages: Etage[]; flash: string }) {
  const plusLongue = Math.max(...etages.map((etage) => etage.flash + etage.apresTravail));

  return (
    <ul className="flex flex-col gap-1">
      {etages.map((etage) => {
        const total = etage.flash + etage.apresTravail;
        return (
          <li key={etage.rang} className="grid h-7 grid-cols-[2.5rem_1fr] items-center gap-3">
            <span className="text-right font-chiffres text-lg font-semibold">{etage.cotation}</span>
            <div className="flex items-center gap-2">
              {total > 0 && (
                <div
                  className="flex h-5 gap-0.5"
                  style={{ width: `${(total / plusLongue) * 85}%` }}
                  aria-hidden="true"
                >
                  {etage.flash > 0 && (
                    <span
                      className="bg-accent last:rounded-r"
                      style={{ flex: `${etage.flash} 1 0` }}
                    />
                  )}
                  {etage.apresTravail > 0 && (
                    <span
                      className="bg-accent-clair last:rounded-r"
                      style={{ flex: `${etage.apresTravail} 1 0` }}
                    />
                  )}
                </div>
              )}
              <span className={`font-chiffres text-base ${total > 0 ? 'text-encre' : 'text-gris'}`}>
                {total}
              </span>
              <span className="sr-only">
                croix, dont {etage.flash} {flash.toLowerCase()} et {etage.apresTravail} après
                travail
              </span>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
