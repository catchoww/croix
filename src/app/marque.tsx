import { Logo } from './croix-stylo';

export function Marque({ petite = false }: { petite?: boolean }) {
  return (
    <span className={`flex items-center ${petite ? 'gap-2.5' : 'gap-3'}`}>
      <Logo className={petite ? 'size-9' : 'size-12'} />
      <span
        className={`font-chiffres leading-none font-bold tracking-tight ${petite ? 'text-3xl' : 'text-6xl'}`}
      >
        Croix
      </span>
    </span>
  );
}
