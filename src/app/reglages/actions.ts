'use server';

import { refresh } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { refusLectureSeule, utilisateurQuiEcrit } from '@/serveur/session';
import type { EtatFormulaire } from '../sites/actions';

const prenomSchema = z.string().trim().max(40, 'Quarante caractères au plus');

// Vide, le profil reprend « Ton profil » et l'initiale de l'adresse
export async function changerPrenom(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const prenom = prenomSchema.safeParse(formData.get('prenom') ?? '');
  if (!prenom.success) return { erreur: prenom.error.issues[0].message };

  await auth.api.updateUser({ body: { name: prenom.data }, headers: await headers() });
  refresh();
  return { enregistre: true };
}
