import Link from 'next/link';
import type { MouseEventHandler } from 'react';
import { Chevron } from './chevron';

export function Retour({
  href,
  onClick,
  children,
}: {
  href: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
  children: string;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="-ml-2 flex h-11 items-center gap-1 self-start rounded-xl pr-3 pl-1 text-gris active:bg-releve"
    >
      <Chevron className="size-5 rotate-90" />
      {children}
    </Link>
  );
}
