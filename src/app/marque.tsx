export function Marque() {
  return (
    <span className="flex items-center gap-3">
      <svg viewBox="0 0 512 512" aria-hidden="true" className="size-11">
        <rect width="512" height="512" rx="128" className="fill-accent" />
        <path
          d="M184 184 328 328M328 184 184 328"
          stroke="#fff"
          strokeWidth="52"
          strokeLinecap="round"
        />
      </svg>
      <span className="font-chiffres text-5xl leading-none font-semibold">Croix</span>
    </span>
  );
}
