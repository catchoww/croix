import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { prisma } from '@/lib/prisma';
import { emailE2e, nomSiteE2e } from './compte';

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
