import type { CSSProperties } from 'react';
import Image from 'next/image';
import { CroixStylo } from '../croix-stylo';
import { TuileCotation } from '../tuile-cotation';

// Les lignes du dessin, de la plus facile à la plus dure, au milieu de l'image : ses bords sont
// coupés sur grand écran. Les croix se tracent dans cet ordre, une fois ; la dernière ligne
// reste à faire.
const lignes = [
  { cotation: '5+', x: 31, y: 66 },
  { cotation: '6A+', x: 49, y: 59 },
  { cotation: '6B', x: 45, y: 40 },
  { cotation: '6C', x: 62, y: 29 },
  { cotation: '7A', x: 65, y: 76 },
];
const DEBUT = 500;
const CADENCE = 650;

// Le dessin garde ses proportions et déborde du cadre : les pastilles restent sur leur rocher.
// Il s'inverse la nuit, l'encre devient claire comme le reste de la page.
export function TopoAnime({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden bg-surface ${className}`}>
      <div className="absolute top-1/2 left-1/2 aspect-[8/5] h-full min-w-full -translate-x-1/2 -translate-y-1/2">
        <Image
          src="/topos/cirque.svg"
          alt=""
          fill
          unoptimized
          priority
          className="topo-dessin object-cover"
        />
        {lignes.map(({ cotation, x, y }, index) => (
          <span
            key={cotation}
            style={{ left: `${x}%`, top: `${y}%` }}
            className="absolute flex -translate-x-1/2 -translate-y-1/2 scale-60 items-center rounded-2xl bg-fond p-1 shadow-md lg:scale-100"
          >
            <TuileCotation cotation={cotation} />
            {index < lignes.length - 1 && (
              <CroixStylo
                className="croix-tracee mx-1 size-7"
                style={{ '--attente': `${DEBUT + index * CADENCE}ms` } as CSSProperties}
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
