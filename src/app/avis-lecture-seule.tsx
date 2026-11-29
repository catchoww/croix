import type { ReactNode } from 'react';

export function AvisLectureSeule({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-accent-pale px-4 py-3 text-accent-fonce">{children}</p>;
}
