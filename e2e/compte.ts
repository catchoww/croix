import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { rang } from '@/domaine/cotations';
import { nomSecteurGeneral } from '@/domaine/schemas';
import { prisma } from '@/lib/prisma';
import { emailE2e } from './comptes';

export const prenomE2e = 'Grimpeur e2e';
export const nomSiteE2e = 'Rocher d’essai';
export const lignesE2e = [
  { nom: 'La Fissure', cotation: '6A' },
  { nom: 'Le Toit', cotation: '6B' },
];

async function utilisateurE2e() {
  return prisma.utilisateur.findUniqueOrThrow({ where: { email: emailE2e } });
}

export async function preparerCompte(email: string) {
  const utilisateur = await prisma.utilisateur.upsert({
    where: { email },
    create: { id: randomUUID(), name: prenomE2e, email, emailVerified: true },
    // un test peut changer le prénom : il revient à chaque lancement
    update: { name: prenomE2e },
  });

  await prisma.$transaction([
    // les séances d'abord : un site ne s'efface pas tant qu'une séance s'y rattache
    prisma.seance.deleteMany({ where: { utilisateurId: utilisateur.id } }),
    prisma.site.deleteMany({ where: { utilisateurId: utilisateur.id } }),
    prisma.session.deleteMany({ where: { userId: utilisateur.id } }),
  ]);

  await prisma.site.create({
    data: {
      id: randomUUID(),
      utilisateurId: utilisateur.id,
      nom: nomSiteE2e,
      type: 'BLOC',
      secteurs: {
        create: {
          id: randomUUID(),
          nom: nomSecteurGeneral,
          lignes: {
            create: lignesE2e.map((ligne) => ({
              id: randomUUID(),
              discipline: 'BLOC' as const,
              ...ligne,
              rang: rang('BLOC', ligne.cotation),
            })),
          },
        },
      },
    },
  });

  return utilisateur;
}

export async function viderSeances() {
  const utilisateur = await utilisateurE2e();
  await prisma.seance.deleteMany({ where: { utilisateurId: utilisateur.id } });
}

export async function seancesEnBase() {
  const utilisateur = await utilisateurE2e();
  return prisma.seance.findMany({
    where: { utilisateurId: utilisateur.id },
    select: {
      supprimeLe: true,
      tentatives: {
        select: { enchainee: true, supprimeLe: true, ligne: { select: { nom: true } } },
        orderBy: { ligne: { nom: 'asc' } },
      },
    },
  });
}

// Retire les sites, les lignes et les photos qu'un test a ajoutés, pour que les suivants retrouvent le compte
// tel que preparerCompte l'a laissé
export async function remettreLesLieux() {
  const utilisateur = await utilisateurE2e();
  await viderSeances();
  await prisma.$transaction([
    prisma.site.deleteMany({
      where: { utilisateurId: utilisateur.id, nom: { not: nomSiteE2e } },
    }),
    prisma.ligne.deleteMany({
      where: {
        secteur: { site: { utilisateurId: utilisateur.id } },
        nom: { notIn: lignesE2e.map((ligne) => ligne.nom) },
      },
    }),
    prisma.photo.deleteMany({ where: { secteur: { site: { utilisateurId: utilisateur.id } } } }),
    prisma.ligne.updateMany({
      where: { secteur: { site: { utilisateurId: utilisateur.id } } },
      data: { photoX: null, photoY: null },
    }),
  ]);
}

// une photo unie de 400 × 300 pour le secteur
export async function photographier(secteurId: string) {
  const image = await sharp({
    create: { width: 400, height: 300, channels: 3, background: '#7a6a58' },
  })
    .jpeg()
    .toBuffer();
  await prisma.photo.create({
    data: { id: randomUUID(), secteurId, image, miniature: image, largeur: 400, hauteur: 300 },
  });
}

export async function tentativesEnBase() {
  const utilisateur = await utilisateurE2e();
  return prisma.tentative.findMany({
    where: { seance: { utilisateurId: utilisateur.id } },
    select: {
      enchainee: true,
      style: true,
      seance: { select: { date: true, site: { select: { nom: true } } } },
      ligne: { select: { nom: true } },
    },
    orderBy: [{ seance: { date: 'asc' } }, { ligne: { nom: 'asc' } }],
  });
}

// Une séance déjà sur le serveur, avec des notes qui ne doivent pas sortir du compte
export async function creerSeanceE2e(notes: string) {
  const utilisateur = await utilisateurE2e();
  const site = await prisma.site.findFirstOrThrow({
    where: { utilisateurId: utilisateur.id, nom: nomSiteE2e },
    select: { id: true, secteurs: { select: { lignes: { select: { id: true, nom: true } } } } },
  });
  const lignes = site.secteurs.flatMap((secteur) => secteur.lignes);
  const ligne = (nom: string) => lignes.find((l) => l.nom === nom)!.id;
  const { id } = await prisma.seance.create({
    data: {
      id: randomUUID(),
      utilisateurId: utilisateur.id,
      siteId: site.id,
      date: new Date('2026-11-21'),
      notes,
      tentatives: {
        create: [
          {
            id: randomUUID(),
            ligneId: ligne('La Fissure'),
            essais: 1,
            enchainee: true,
            style: 'FLASH',
          },
          { id: randomUUID(), ligneId: ligne('Le Toit'), essais: 4, enchainee: false },
        ],
      },
    },
  });
  return id;
}
