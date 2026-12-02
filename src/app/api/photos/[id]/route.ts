import { headers } from 'next/headers';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// Les photos restent privées : servies seulement au grimpeur qui possède le site
export async function GET(request: NextRequest, { params }: RouteContext<'/api/photos/[id]'>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response(null, { status: 401 });

  const { id } = await params;
  const miniature = request.nextUrl.searchParams.has('miniature');
  const secteur = {
    supprimeLe: null,
    site: { utilisateurId: session.user.id, supprimeLe: null },
  };
  const photo =
    z.uuid().safeParse(id).success &&
    (await prisma.photo.findFirst({
      // la photo d'une ligne, ou celle d'un secteur pour y placer ses lignes
      where: { id, OR: [{ ligne: { supprimeLe: null, secteur } }, { secteur }] },
      select: { image: !miniature, miniature },
    }));
  const octets = photo && (miniature ? photo.miniature : photo.image);
  if (!octets) return new Response(null, { status: 404 });

  return new Response(octets, {
    headers: {
      'Content-Type': 'image/jpeg',
      // une photo ne change jamais : seul son tracé bouge, et il est dessiné par-dessus
      'Cache-Control': 'private, max-age=31536000, immutable',
    },
  });
}
