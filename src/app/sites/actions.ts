'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { ligneSchema, nomSecteurGeneral, secteurSchema, siteSchema } from '@/domaine/schemas';
import { prisma } from '@/lib/prisma';
import { utilisateurConnecte } from '@/serveur/session';
import { creerLigne, creerSecteur } from '@/serveur/synchro';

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

const texte = (valeur: FormDataEntryValue | null) =>
  (typeof valeur === 'string' && valeur.trim()) || null;

const nombre = (valeur: FormDataEntryValue | null) =>
  typeof valeur === 'string' && valeur !== '' ? Number(valeur) : null;

export async function ajouterLigne(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurConnecte();
  // schéma de salle, le plus permissif : creerLigne revérifie la cotation selon le type du site
  const ligne = ligneSchema('SALLE').safeParse({
    id: crypto.randomUUID(),
    secteurId: formData.get('secteurId'),
    discipline: formData.get('discipline'),
    nom: formData.get('nom'),
    cotation: formData.get('cotation'),
    hauteur: nombre(formData.get('hauteur')),
    departAssis: formData.get('departAssis') === 'on',
    circuitCouleur: texte(formData.get('circuitCouleur')),
    circuitNumero: texte(formData.get('circuitNumero')),
    degaines: nombre(formData.get('degaines')),
  });
  if (!ligne.success) return { erreur: ligne.error.issues[0].message };

  const resultat = await creerLigne(utilisateur.id, {
    type: 'ligne',
    action: 'creer',
    id: ligne.data.id,
    donnees: ligne.data,
    modifieLe: new Date().toISOString(),
  });
  if (resultat.statut === 'refusee') return { erreur: resultat.raison };

  refresh();
  return { ajoute: ligne.data.nom };
}

export async function ajouterSecteur(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurConnecte();
  const secteur = secteurSchema.safeParse({
    id: crypto.randomUUID(),
    siteId: formData.get('siteId'),
    nom: formData.get('nom'),
  });
  if (!secteur.success) return { erreur: secteur.error.issues[0].message };

  const resultat = await creerSecteur(utilisateur.id, {
    type: 'secteur',
    action: 'creer',
    id: secteur.data.id,
    donnees: secteur.data,
    modifieLe: new Date().toISOString(),
  });
  if (resultat.statut === 'refusee') return { erreur: resultat.raison };

  refresh();
  return { ajoute: secteur.data.nom };
}
