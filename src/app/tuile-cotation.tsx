export function TuileCotation({
  cotation,
  pleine = false,
}: {
  cotation: string | null;
  pleine?: boolean;
}) {
  if (!cotation) {
    return (
      <span
        aria-label="Sans cotation"
        className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-dashed border-trait text-gris"
      >
        –
      </span>
    );
  }

  return (
    <span
      className={`flex size-12 shrink-0 items-center justify-center rounded-xl font-chiffres text-xl font-semibold ${
        pleine ? 'bg-accent text-sur-accent' : 'bg-accent-pale text-accent-fonce'
      }`}
    >
      {cotation}
    </span>
  );
}
