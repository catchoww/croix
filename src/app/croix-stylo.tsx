import type { CSSProperties } from 'react';

// La croix de la marque, tracée comme au stylo : deux traits effilés qui se croisent, celle
// qu'on fait dans son carnet quand une ligne passe
export function CroixStylo({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="currentColor"
      className={className}
      style={style}
    >
      <path d="M5.5 7C13.45 10.85 20.45 16.85 26.5 25.5 17.55 20.15 10.55 14.15 5.5 7Z" />
      <path d="M25.5 5.5C20.5 13.32 14 20.82 7 26.5 11 18.18 17.5 10.68 25.5 5.5Z" />
    </svg>
  );
}

// La croix sur un carreau d'encre, comme l'icône de l'app
export function Logo({ className = 'size-9' }: { className?: string }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[28%] bg-accent text-sur-accent ${className}`}
    >
      <CroixStylo className="size-[68%]" />
    </span>
  );
}
