import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { VERSION_SYNCHRO } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';
import { emailE2e, nomSiteE2e } from './compte';

const nomSecteur = 'Le Surplomb';

async function laFissure() {
  return prisma.ligne.findFirstOrThrow({
    where: {
      nom: 'La Fissure',
      secteur: { site: { nom: nomSiteE2e, utilisateur: { email: emailE2e } } },
    },
    select: {
      id: true,
      secteurId: true,
      nom: true,
      cotation: true,
      photoX: true,
      photoY: true,
      secteur: { select: { siteId: true } },
    },
  });
}

let secteurDepart: string;

test.beforeAll(async () => {
  secteurDepart = (await laFissure()).secteurId;
});

test.afterEach(async () => {
  const ligne = await laFissure();
  await prisma.ligne.update({
    where: { id: ligne.id },
    data: { secteurId: secteurDepart, photoX: null, photoY: null },
  });
  await prisma.secteur.deleteMany({ where: { siteId: ligne.secteur.siteId, nom: nomSecteur } });
});

test('la place sur la photo passe par la synchro et suit le secteur', async ({ page }) => {
  const ligne = await laFissure();
  let instant = Date.now();
  const modifier = async (donnees: object) => {
    instant += 1000;
    const reponse = await page.request.post('/api/sync', {
      data: {
        version: VERSION_SYNCHRO,
        operations: [
          {
            type: 'ligne',
            action: 'modifier',
            id: ligne.id,
            donnees: {
              id: ligne.id,
              secteurId: ligne.secteurId,
              nom: ligne.nom,
              discipline: 'BLOC',
              cotation: ligne.cotation,
              retireeLe: null,
              ...donnees,
            },
            modifieLe: new Date(instant).toISOString(),
          },
        ],
      },
    });
    expect(await reponse.json()).toEqual([{ id: ligne.id, statut: 'ok' }]);
  };

  await modifier({ photoX: 0.3, photoY: 0.6 });
  expect(await laFissure()).toMatchObject({ photoX: 0.3, photoY: 0.6 });

  // un téléphone qui ignore la photo renvoie la ligne sans sa place : elle reste
  await modifier({});
  expect(await laFissure()).toMatchObject({ photoX: 0.3, photoY: 0.6 });

  // dans un autre secteur, l'ancienne place ne veut plus rien dire
  const autre = await prisma.secteur.create({
    data: { id: randomUUID(), siteId: ligne.secteur.siteId, nom: nomSecteur },
  });
  await modifier({ secteurId: autre.id });
  expect(await laFissure()).toMatchObject({ secteurId: autre.id, photoX: null, photoY: null });

  // sauf si la ligne arrive déjà placée sur la photo du nouveau
  await modifier({ secteurId: ligne.secteurId, photoX: 0.5, photoY: 0.2 });
  expect(await laFissure()).toMatchObject({ photoX: 0.5, photoY: 0.2 });
});

test('la base refuse une place à moitié ou hors de la photo', async () => {
  const { id } = await laFissure();
  await expect(
    prisma.ligne.update({ where: { id }, data: { photoX: 0.5, photoY: null } }),
  ).rejects.toThrow();
  await expect(
    prisma.ligne.update({ where: { id }, data: { photoX: 1.5, photoY: 0.5 } }),
  ).rejects.toThrow();
  await expect(
    prisma.ligne.update({ where: { id }, data: { photoX: 1, photoY: 0 } }),
  ).resolves.toMatchObject({ photoX: 1, photoY: 0 });
});
