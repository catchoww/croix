'use server';

import { refresh } from 'next/cache';
import { z } from 'zod';
import { TAILLE_MAX_ENVOI } from '@/domaine/photos';
import { prisma } from '@/lib/prisma';
import { preparerPhoto } from '@/serveur/photos';
import { refusLectureSeule, utilisateurQuiEcrit } from '@/serveur/session';
import type { EtatPhoto } from '../lignes/actions';

// Un secteur n'a qu'une photo, celle où placer ses lignes : la nouvelle remplace l'ancienne
export async function photographierSecteur(
  _etat: EtatPhoto,
  formData: FormData,
): Promise<EtatPhoto> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const secteurId = z.uuid().safeParse(formData.get('secteurId'));
  const fichier = formData.get('photo');
  if (!secteurId.success || !(fichier instanceof File)) return { erreur: 'Photo manquante' };
  if (fichier.size > TAILLE_MAX_ENVOI) return { erreur: 'Photo trop lourde, 8 Mo au plus' };

  const secteur = await prisma.secteur.findFirst({
    where: {
      id: secteurId.data,
      supprimeLe: null,
      site: { utilisateurId: utilisateur.id, supprimeLe: null },
    },
    select: { id: true },
  });
  if (!secteur) return { erreur: 'Secteur introuvable' };

  const photo = await preparerPhoto(Buffer.from(await fichier.arrayBuffer())).catch(() => null);
  if (!photo) return { erreur: 'Ce fichier n’est pas une photo lisible' };

  await prisma.$transaction([
    prisma.photo.deleteMany({ where: { secteurId: secteur.id } }),
    prisma.photo.create({ data: { id: crypto.randomUUID(), secteurId: secteur.id, ...photo } }),
  ]);
  refresh();
  return {};
}
