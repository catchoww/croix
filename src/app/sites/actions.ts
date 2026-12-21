'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ligneSchema, nomSecteurGeneral, secteurSchema, siteSchema } from '@/domaine/schemas';
import type { Resultat } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';
import { refusLectureSeule, utilisateurQuiEcrit } from '@/serveur/session';
import { spotsAutour } from '@/serveur/spots';
import { creerLigne, creerSecteur, traiter } from '@/serveur/synchro';

export type EtatFormulaire = { erreur?: string; ajoute?: string; enregistre?: boolean };

const maintenant = () => new Date().toISOString();

const pointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

function idDe(formData: FormData) {
  const id = z.uuid().safeParse(formData.get('id'));
  return id.success ? id.data : null;
}

// Les pages passent par les mêmes règles que la synchro : une modification plus récente,
// venue d'un téléphone, l'emporte aussi sur celle-ci
function echec(resultat: Resultat) {
  if (resultat.statut === 'refusee') return resultat.raison;
  if (resultat.statut === 'deja_recu') return 'Une modification plus récente est déjà enregistrée';
  return undefined;
}

export async function ajouterSite(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const site = siteSchema.safeParse({
    id: crypto.randomUUID(),
    nom: formData.get('nom'),
    type: formData.get('type'),
    lat: nombre(formData.get('lat')),
    lng: nombre(formData.get('lng')),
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

// Les spots connus d'OpenStreetMap autour d'un point, null s'il ne répond pas
export async function chercherSpots(point: { lat: number; lng: number }) {
  const utilisateur = await utilisateurQuiEcrit();
  const lu = pointSchema.safeParse(point);
  return utilisateur && lu.success ? spotsAutour(lu.data) : null;
}

export async function renommerSite(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existant =
    id &&
    (await prisma.site.findFirst({
      where: { id, utilisateurId: utilisateur.id, supprimeLe: null },
      select: { id: true, type: true, adresse: true, lat: true, lng: true },
    }));
  if (!existant) return { erreur: 'Site introuvable' };
  const site = siteSchema.safeParse({ ...existant, nom: formData.get('nom') });
  if (!site.success) return { erreur: site.error.issues[0].message };

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'site',
      action: 'modifier',
      id: existant.id,
      donnees: site.data,
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

// Sans adresse ni position, le formulaire retire le lieu du site
export async function placerSite(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existant =
    id &&
    (await prisma.site.findFirst({
      where: { id, utilisateurId: utilisateur.id, supprimeLe: null },
      select: { id: true, nom: true, type: true },
    }));
  if (!existant) return { erreur: 'Site introuvable' };
  const site = siteSchema.safeParse({
    ...existant,
    adresse: texte(formData.get('adresse')),
    lat: nombre(formData.get('lat')),
    lng: nombre(formData.get('lng')),
  });
  if (!site.success) return { erreur: site.error.issues[0].message };

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'site',
      action: 'modifier',
      id: existant.id,
      donnees: site.data,
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

export async function supprimerSite(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return;
  const id = idDe(formData);
  if (id) {
    await traiter(utilisateur.id, {
      type: 'site',
      action: 'supprimer',
      id,
      modifieLe: maintenant(),
    });
  }
  redirect('/sites');
}

export async function basculerFavori(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return;
  const id = idDe(formData);
  const existant =
    id &&
    (await prisma.site.findFirst({
      where: { id, utilisateurId: utilisateur.id, supprimeLe: null },
      select: {
        id: true,
        nom: true,
        type: true,
        adresse: true,
        lat: true,
        lng: true,
        favori: true,
      },
    }));
  if (!existant) return;

  await traiter(utilisateur.id, {
    type: 'site',
    action: 'modifier',
    id: existant.id,
    donnees: siteSchema.parse({ ...existant, favori: !existant.favori }),
    modifieLe: maintenant(),
  });
  refresh();
}

const texte = (valeur: FormDataEntryValue | null) =>
  (typeof valeur === 'string' && valeur.trim()) || null;

const nombre = (valeur: FormDataEntryValue | null) =>
  typeof valeur === 'string' && valeur !== '' ? Number(valeur) : null;

// schéma de salle, le plus permissif : le serveur revérifie la cotation selon le type du site
function ligneDuFormulaire(formData: FormData, id: string, discipline: unknown) {
  return ligneSchema('SALLE').safeParse({
    id,
    secteurId: formData.get('secteurId'),
    discipline,
    nom: formData.get('nom'),
    cotation: formData.get('cotation'),
    hauteur: nombre(formData.get('hauteur')),
    departAssis: formData.get('departAssis') === 'on',
    circuitCouleur: texte(formData.get('circuitCouleur')),
    circuitNumero: texte(formData.get('circuitNumero')),
    couleurPrises: texte(formData.get('couleurPrises')),
    degaines: nombre(formData.get('degaines')),
    // une case décochée ne laisse aucune longueur : la voie redevient d'une seule longueur
    longueurs: formData.getAll('longueurs').map(String),
  });
}

function ligneEnregistree(utilisateurId: string, id: string) {
  return prisma.ligne.findFirst({
    where: {
      id,
      supprimeLe: null,
      secteur: { supprimeLe: null, site: { utilisateurId, supprimeLe: null } },
    },
    select: {
      id: true,
      secteurId: true,
      discipline: true,
      nom: true,
      cotation: true,
      hauteur: true,
      departAssis: true,
      circuitCouleur: true,
      circuitNumero: true,
      couleurPrises: true,
      degaines: true,
      longueurs: true,
      lat: true,
      lng: true,
      retireeLe: true,
      secteur: { select: { siteId: true } },
    },
  });
}

export async function ajouterLigne(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const ligne = ligneDuFormulaire(formData, crypto.randomUUID(), formData.get('discipline'));
  if (!ligne.success) return { erreur: ligne.error.issues[0].message };

  const resultat = await creerLigne(utilisateur.id, {
    type: 'ligne',
    action: 'creer',
    id: ligne.data.id,
    donnees: ligne.data,
    modifieLe: maintenant(),
  });
  if (resultat.statut === 'refusee') return { erreur: resultat.raison };

  refresh();
  return { ajoute: ligne.data.nom };
}

export async function modifierLigne(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existante = id && (await ligneEnregistree(utilisateur.id, id));
  if (!existante) return { erreur: 'Ligne introuvable' };
  const ligne = ligneDuFormulaire(formData, existante.id, existante.discipline);
  if (!ligne.success) return { erreur: ligne.error.issues[0].message };

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'ligne',
      action: 'modifier',
      id: existante.id,
      donnees: { ...ligne.data, retireeLe: existante.retireeLe?.toISOString() ?? null },
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

// Une ligne démontée en salle reste dans l'historique : retirée, elle n'est plus proposée
export async function basculerRetrait(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return;
  const id = idDe(formData);
  const existante = id && (await ligneEnregistree(utilisateur.id, id));
  if (!existante) return;

  await traiter(utilisateur.id, {
    type: 'ligne',
    action: 'modifier',
    id: existante.id,
    // le schéma ne garde que les champs de la ligne
    donnees: {
      ...ligneSchema('SALLE').parse(existante),
      retireeLe: existante.retireeLe ? null : maintenant(),
    },
    modifieLe: maintenant(),
  });
  refresh();
}

// Le pied du bloc ou de la voie sur la carte du site. Sans position, la ligne quitte la carte.
export async function placerLigne(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existante = id && (await ligneEnregistree(utilisateur.id, id));
  if (!existante) return { erreur: 'Ligne introuvable' };
  const ligne = ligneSchema('SALLE').safeParse({
    ...existante,
    lat: nombre(formData.get('lat')),
    lng: nombre(formData.get('lng')),
  });
  if (!ligne.success) return { erreur: ligne.error.issues[0].message };

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'ligne',
      action: 'modifier',
      id: existante.id,
      donnees: { ...ligne.data, retireeLe: existante.retireeLe?.toISOString() ?? null },
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

// Le départ du bloc ou de la voie sur la photo de son secteur, de 0 à 1. Sans place, la ligne
// quitte la photo.
export async function placerSurPhoto(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existante = id && (await ligneEnregistree(utilisateur.id, id));
  if (!existante) return { erreur: 'Ligne introuvable' };
  const ligne = ligneSchema('SALLE').safeParse({
    ...existante,
    photoX: nombre(formData.get('photoX')),
    photoY: nombre(formData.get('photoY')),
  });
  if (!ligne.success) return { erreur: ligne.error.issues[0].message };
  if (ligne.data.photoX != null) {
    const photo = await prisma.photo.count({ where: { secteurId: existante.secteurId } });
    if (photo === 0) return { erreur: 'Le secteur n’a pas encore de photo' };
  }

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'ligne',
      action: 'modifier',
      id: existante.id,
      donnees: { ...ligne.data, retireeLe: existante.retireeLe?.toISOString() ?? null },
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

export async function supprimerLigne(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return;
  const id = idDe(formData);
  const existante = id && (await ligneEnregistree(utilisateur.id, id));
  if (!existante) redirect('/sites');

  await traiter(utilisateur.id, {
    type: 'ligne',
    action: 'supprimer',
    id: existante.id,
    modifieLe: maintenant(),
  });
  redirect(`/sites/${existante.secteur.siteId}`);
}

export async function ajouterSecteur(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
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
    modifieLe: maintenant(),
  });
  if (resultat.statut === 'refusee') return { erreur: resultat.raison };

  refresh();
  return { ajoute: secteur.data.nom };
}

export async function renommerSecteur(
  _etat: EtatFormulaire,
  formData: FormData,
): Promise<EtatFormulaire> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const id = idDe(formData);
  const existant =
    id &&
    (await prisma.secteur.findFirst({
      where: { id, supprimeLe: null, site: { utilisateurId: utilisateur.id, supprimeLe: null } },
      select: { id: true, siteId: true },
    }));
  if (!existant) return { erreur: 'Secteur introuvable' };
  const secteur = secteurSchema.safeParse({ ...existant, nom: formData.get('nom') });
  if (!secteur.success) return { erreur: secteur.error.issues[0].message };

  const erreur = echec(
    await traiter(utilisateur.id, {
      type: 'secteur',
      action: 'modifier',
      id: existant.id,
      donnees: secteur.data,
      modifieLe: maintenant(),
    }),
  );
  if (erreur) return { erreur };
  refresh();
  return { enregistre: true };
}

export async function supprimerSecteur(formData: FormData) {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return;
  const id = idDe(formData);
  if (!id) return;
  await traiter(utilisateur.id, {
    type: 'secteur',
    action: 'supprimer',
    id,
    modifieLe: maintenant(),
  });
  refresh();
}
