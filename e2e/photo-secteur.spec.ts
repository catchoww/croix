import { randomUUID } from 'node:crypto';
import sharp from 'sharp';
import { prisma } from '@/lib/prisma';
import { nomSiteE2e, photographier } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

const octets = Buffer.from('jpeg');

async function secteurE2e() {
  return prisma.secteur.findFirstOrThrow({
    where: { site: { nom: nomSiteE2e, utilisateur: { email: emailE2e } } },
    select: { id: true, lignes: { select: { id: true }, take: 1 } },
  });
}

test.afterEach(async () => {
  const secteur = await secteurE2e();
  await prisma.photo.deleteMany({
    where: { OR: [{ secteurId: secteur.id }, { ligne: { secteurId: secteur.id } }] },
  });
  await prisma.secteur.update({ where: { id: secteur.id }, data: { supprimeLe: null } });
});

test('la photo d’un secteur ne se montre qu’au grimpeur du site', async ({ page, browser }) => {
  const secteur = await secteurE2e();
  const id = randomUUID();
  await prisma.photo.create({
    data: { id, secteurId: secteur.id, image: octets, miniature: octets, largeur: 4, hauteur: 3 },
  });

  const reponse = await page.request.get(`/api/photos/${id}`);
  expect(reponse.status()).toBe(200);
  expect(reponse.headers()['content-type']).toBe('image/jpeg');

  // celles des lignes passent toujours
  const deLigne = randomUUID();
  await prisma.photo.create({
    data: {
      id: deLigne,
      ligneId: secteur.lignes[0].id,
      image: octets,
      miniature: octets,
      largeur: 4,
      hauteur: 3,
    },
  });
  expect((await page.request.get(`/api/photos/${deLigne}?miniature`)).status()).toBe(200);

  const visiteur = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  expect((await visiteur.request.get(`/api/photos/${id}`)).status()).toBe(401);
  await visiteur.close();

  // un secteur supprimé emporte sa photo
  await prisma.secteur.update({ where: { id: secteur.id }, data: { supprimeLe: new Date() } });
  expect((await page.request.get(`/api/photos/${id}`)).status()).toBe(404);
});

test('une photo appartient à une ligne ou à un secteur, pas aux deux', async () => {
  const secteur = await secteurE2e();
  const [ligne] = secteur.lignes;
  const photo = { image: octets, miniature: octets, largeur: 4, hauteur: 3 };

  await expect(
    prisma.photo.create({
      data: { id: randomUUID(), secteurId: secteur.id, ligneId: ligne.id, ...photo },
    }),
  ).rejects.toThrow();
  await expect(prisma.photo.create({ data: { id: randomUUID(), ...photo } })).rejects.toThrow();
});

// une vraie image : le serveur la réencode et refuse ce qui n'en est pas une
const paroi = async (couleur: string) => ({
  name: 'paroi.jpg',
  mimeType: 'image/jpeg',
  buffer: await sharp({ create: { width: 64, height: 48, channels: 3, background: couleur } })
    .jpeg()
    .toBuffer(),
});

test('le site prend une photo, puis la remplace sans en garder deux', async ({ page }) => {
  const secteur = await secteurE2e();
  const photos = () =>
    prisma.photo.findMany({ where: { secteurId: secteur.id }, select: { id: true } });

  await page.goto('/sites');
  await page.getByRole('link', { name: new RegExp(nomSiteE2e) }).click();
  await page.getByLabel(`Ajouter une photo de ${nomSiteE2e}`).setInputFiles(await paroi('#7a6a58'));
  const image = page.getByRole('img', { name: `Photo de ${nomSiteE2e}` });
  // l'image arrive vraiment, pas seulement sa balise
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  const [premiere] = await photos();

  await page
    .getByLabel(`Remplacer la photo de ${nomSiteE2e}`)
    .setInputFiles(await paroi('#58687a'));
  await expect
    .poll(async () => (await photos()).map((photo) => photo.id))
    .not.toEqual([premiere.id]);
  expect(await photos()).toHaveLength(1);
  await expect(page.getByRole('img', { name: `Photo de ${nomSiteE2e}` })).toBeVisible();
});

test('un site s’ouvre sur le secteur qui a sa photo', async ({ page }) => {
  const { id: siteId } = await prisma.site.findFirstOrThrow({
    where: { nom: nomSiteE2e, utilisateur: { email: emailE2e } },
    select: { id: true },
  });
  const secteur = await prisma.secteur.create({
    data: { id: randomUUID(), siteId, nom: 'La Dalle Nord' },
  });
  await photographier(secteur.id);

  await page.goto(`/sites/${siteId}`);
  await expect(page.getByRole('img', { name: 'Photo de La Dalle Nord' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Secteurs' })
    .getByRole('link', { name: /Général/ })
    .click();
  await expect(page.getByRole('link', { name: /La Fissure/ })).toBeVisible();

  await prisma.secteur.delete({ where: { id: secteur.id } });
});
