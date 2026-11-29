export function Marque({ petite = false }: { petite?: boolean }) {
  return (
    <span className={`flex items-center ${petite ? 'gap-2' : 'gap-3'}`}>
      <svg viewBox="0 0 512 512" aria-hidden="true" className={petite ? 'size-8' : 'size-11'}>
        <rect width="512" height="512" rx="128" className="fill-accent" />
        <path
          d="M184 184 328 328M328 184 184 328"
          stroke="#fff"
          strokeWidth="52"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-chiffres leading-none font-semibold ${petite ? 'text-3xl' : 'text-5xl'}`}
      >
        Croix
      </span>
    </span>
  );
}
