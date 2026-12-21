import type { ReactNode } from 'react';

function Icone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function IconeProfil({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.5 20c.8-3.6 3.9-6 7.5-6s6.7 2.4 7.5 6" />
    </Icone>
  );
}

// un carnet ouvert sur une croix
export function IconeCarnet({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 3v18M12.5 9.5l3.5 3.5m0-3.5-3.5 3.5" />
    </Icone>
  );
}

// la pyramide des croix
export function IconeProgression({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <rect x="3.5" y="15.5" width="17" height="4.5" rx="1" />
      <rect x="6.5" y="10" width="11" height="4.5" rx="1" />
      <rect x="9.5" y="4.5" width="5" height="4.5" rx="1" />
    </Icone>
  );
}

export function IconeSites({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </Icone>
  );
}

// des curseurs de réglage
export function IconeReglages({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 7h9M18 7h2M4 17h3M12 17h8" />
      <circle cx="15.5" cy="7" r="2.5" />
      <circle cx="9.5" cy="17" r="2.5" />
    </Icone>
  );
}

// pleine pour un favori, vide sinon
export function IconeEtoile({ className, pleine }: { className?: string; pleine?: boolean }) {
  return (
    <Icone className={className}>
      <path
        d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z"
        fill={pleine ? 'currentColor' : 'none'}
      />
    </Icone>
  );
}

// un appareil photo
export function IconePhoto({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
      <circle cx="12" cy="13.2" r="3.4" />
    </Icone>
  );
}

// une nouvelle séance
export function IconePlus({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <path d="M12 5v14M5 12h14" strokeWidth="2.2" />
    </Icone>
  );
}

// la position du téléphone
export function IconeCible({ className }: { className?: string }) {
  return (
    <Icone className={className}>
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </Icone>
  );
}
