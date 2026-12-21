import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { VERSION_SYNCHRO } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';
import { nomSiteE2e } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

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

// une photo unie de 400 × 300 pour le secteur
async function photographier(secteurId: string) {
  const image = await sharp({
    create: { width: 400, height: 300, channels: 3, background: '#7a6a58' },
  })
    .jpeg()
    .toBuffer();
  await prisma.photo.create({
    data: { id: randomUUID(), secteurId, image, miniature: image, largeur: 400, hauteur: 300 },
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
  await prisma.photo.deleteMany({ where: { secteurId: secteurDepart } });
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

test('une ligne se place sur la photo du site au doigt, s’ajuste, puis la quitte', async ({
  page,
}) => {
  const ligne = await laFissure();
  await photographier(ligne.secteurId);

  await page.goto(`/lignes/${ligne.id}?vue=infos`);
  await page.getByRole('button', { name: 'Placer le bloc sur la photo du site' }).click();
  const photo = page.getByRole('button', { name: 'Placer La Fissure au centre de la photo' });
  const cadre = await photo.boundingBox();
  await photo.click({ position: { x: cadre!.width * 0.25, y: cadre!.height * 0.75 } });

  // la pastille posée se fait glisser jusqu'au départ
  const pastille = page.getByRole('button', { name: 'Place de La Fissure sur la photo' });
  const depart = await pastille.boundingBox();
  await page.mouse.move(depart!.x + depart!.width / 2, depart!.y + depart!.height / 2);
  await page.mouse.down();
  await page.mouse.move(cadre!.x + cadre!.width * 0.6, cadre!.y + cadre!.height * 0.4, {
    steps: 8,
  });
  await page.mouse.up();
  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(page.getByRole('region', { name: 'Sur la photo', exact: true })).toBeVisible();
  const placee = await laFissure();
  expect(placee.photoX).toBeCloseTo(0.6, 1);
  expect(placee.photoY).toBeCloseTo(0.4, 1);

  await page.getByRole('button', { name: 'Déplacer' }).first().click();
  await page.getByRole('button', { name: 'Retirer de la photo' }).click();
  await page.getByRole('button', { name: 'Retirer', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Placer le bloc sur la photo du site' }),
  ).toBeVisible();
  expect(await laFissure()).toMatchObject({ photoX: null, photoY: null });

  // au clavier : la photo pose la pastille au centre, les flèches l'ajustent
  await page.getByRole('button', { name: 'Placer le bloc sur la photo du site' }).click();
  await page.getByRole('button', { name: 'Placer La Fissure au centre de la photo' }).focus();
  await page.keyboard.press('Enter');
  await expect(pastille).toBeFocused();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('region', { name: 'Sur la photo', exact: true })).toBeVisible();
  expect(await laFissure()).toMatchObject({ photoX: 0.55, photoY: 0.49 });
});

test('les lignes placées s’affichent sur la photo du site et s’ouvrent d’un toucher', async ({
  page,
}) => {
  const ligne = await laFissure();
  await photographier(ligne.secteurId);

  await page.goto(`/sites/${ligne.secteur.siteId}`);
  await expect(
    page.getByText('Chaque ligne se place sur la photo depuis son onglet Infos.'),
  ).toBeVisible();

  await prisma.ligne.update({ where: { id: ligne.id }, data: { photoX: 0.3, photoY: 0.6 } });
  await page.reload();
  const pastille = page.getByRole('link', { name: 'La Fissure, 6A', exact: true });
  await expect(pastille).toBeVisible();
  await expect(page.getByRole('link', { name: 'Le Toit, 6B', exact: true })).toHaveCount(0);
  await expect(page.getByText('Chaque ligne se place sur la photo')).toHaveCount(0);

  // la pastille tombe à sa place, en proportion de la photo
  const photo = await page.getByRole('figure').boundingBox();
  const repere = await pastille.boundingBox();
  expect(repere!.x + repere!.width / 2).toBeCloseTo(photo!.x + photo!.width * 0.3, 0);
  expect(repere!.y + repere!.height / 2).toBeCloseTo(photo!.y + photo!.height * 0.6, 0);

  await pastille.click();
  await expect(page).toHaveURL(`/lignes/${ligne.id}`);
  await expect(page.getByRole('heading', { name: 'La Fissure' })).toBeVisible();
});
