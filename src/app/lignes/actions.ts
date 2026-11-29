'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { PHOTOS_PAR_LIGNE, TAILLE_MAX_ENVOI, traceSchema } from '@/domaine/photos';
import { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';
import { preparerPhoto } from '@/serveur/photos';
import { refusLectureSeule, utilisateurQuiEcrit } from '@/serveur/session';

export type EtatPhoto = { erreur?: string };

// une photo appartient au grimpeur qui possède le site de sa ligne
const photoDe = (utilisateurId: string) => ({
  ligne: { secteur: { site: { utilisateurId } } },
});

export async function ajouterPhoto(_etat: EtatPhoto, formData: FormData): Promise<EtatPhoto> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const ligneId = z.uuid().safeParse(formData.get('ligneId'));
  const fichier = formData.get('photo');
  if (!ligneId.success || !(fichier instanceof File)) return { erreur: 'Photo manquante' };
  if (fichier.size > TAILLE_MAX_ENVOI) return { erreur: 'Photo trop lourde, 8 Mo au plus' };

  const ligne = await prisma.ligne.findFirst({
    where: {
      id: ligneId.data,
      supprimeLe: null,
      secteur: { supprimeLe: null, site: { utilisateurId: utilisateur.id, supprimeLe: null } },
    },
    select: { id: true, _count: { select: { photos: true } } },
  });
  if (!ligne) return { erreur: 'Ligne introuvable' };
  if (ligne._count.photos >= PHOTOS_PAR_LIGNE) {
    return { erreur: `${PHOTOS_PAR_LIGNE} photos au plus par ligne` };
  }

  const photo = await preparerPhoto(Buffer.from(await fichier.arrayBuffer())).catch(() => null);
  if (!photo) return { erreur: 'Ce fichier n’est pas une photo lisible' };

  await prisma.photo.create({ data: { id: crypto.randomUUID(), ligneId: ligne.id, ...photo } });
  refresh();
  return {};
}

export async function supprimerPhoto(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  const id = z.uuid().safeParse(formData.get('id'));
  if (!utilisateur || !id.success) return;
  await prisma.photo.deleteMany({ where: { id: id.data, ...photoDe(utilisateur.id) } });
  refresh();
}

// Sans tracé, celui de la photo s'efface
export async function tracerLigne(photoId: string, points: unknown): Promise<EtatPhoto> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = z.uuid().safeParse(photoId);
  const trace = traceSchema.nullable().safeParse(points);
  if (!id.success) return { erreur: 'Photo introuvable' };
  if (!trace.success) return { erreur: trace.error.issues[0].message };

  const { count } = await prisma.photo.updateMany({
    where: { id: id.data, ...photoDe(utilisateur.id) },
    data: { trace: trace.data ?? Prisma.DbNull },
  });
  if (count === 0) return { erreur: 'Photo introuvable' };
  refresh();
  return {};
}
