import type { ReactNode } from 'react';

// Un compte glissé dans une phrase : le chiffre en gras, le mot à côté
export function Nombre({ children }: { children: ReactNode }) {
  return (
    <span className="font-chiffres text-xl leading-none font-semibold text-encre">{children}</span>
  );
}
