'use server';

import { redirect } from 'next/navigation';
import { nomSecteurGeneral, siteSchema } from '@/domaine/schemas';
import { prisma } from '@/lib/prisma';
import { utilisateurConnecte } from '@/serveur/session';

export type EtatFormulaire = { erreur?: string; ajoute?: string };

export async function ajouterSite(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurConnecte();
  const site = siteSchema.safeParse({
    id: crypto.randomUUID(),
    nom: formData.get('nom'),
    type: formData.get('type'),
  });
  if (!site.success) return { erreur: site.error.issues[0].message };

  await prisma.site.create({
    data: {
      ...site.data,
      utilisateurId: utilisateur.id,
      secteurs: { create: { id: crypto.randomUUID(), nom: nomSecteurGeneral } },
    },
  });
  redirect(`/sites/${site.data.id}`);
}
