import Link from 'next/link';
import { Chevron } from './chevron';

export function Retour({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="-ml-2 flex h-11 items-center gap-1 self-start rounded-xl pr-3 pl-1 text-gris active:bg-trait"
    >
      <Chevron className="size-5 rotate-90" />
      {children}
    </Link>
  );
}
