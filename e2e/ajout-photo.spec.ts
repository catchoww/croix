import { prisma } from '@/lib/prisma';
import { nomSiteE2e, photographier, seancesEnBase } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

test('une ligne s’ajoute à la séance depuis la photo du secteur, même sans réseau', async ({
  page,
  context,
}) => {
  const lignes = await prisma.ligne.findMany({
    where: { secteur: { site: { nom: nomSiteE2e, utilisateur: { email: emailE2e } } } },
    select: { id: true, nom: true, secteurId: true },
  });
  await photographier(lignes[0].secteurId);
  for (const [index, { id }] of lignes.entries()) {
    await prisma.ligne.update({
      where: { id },
      data: { photoX: 0.25 + index * 0.5, photoY: 0.5 },
    });
  }

  await page.goto('/seance');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.getByText('Tout est envoyé')).toBeVisible();
  const photoGardee = page.waitForResponse(/\/api\/photos\//);
  await page.getByRole('button', { name: 'Commencer' }).click();
  await (await photoGardee).finished();
  await expect(page.getByText('Tout est envoyé')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await page.getByText('Photo', { exact: true }).click();
  const photo = page.getByRole('img', { name: 'Photo du secteur Général' });
  await expect(photo).toBeVisible();
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBe(400);
  await page.getByRole('button', { name: 'Ajouter La Fissure, 6A' }).click();
  await expect(page.getByRole('button', { name: /La Fissure/ })).toContainText('1 essai');

  // la photo reste le choix de la séance, la ligne notée y passe en retrait
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click();
  await expect(page.getByRole('img', { name: 'La Fissure, déjà dans la séance' })).toBeVisible();
  await page.getByRole('button', { name: 'Ajouter Le Toit, 6B' }).click();

  await context.setOffline(false);
  await expect(page.getByText('Tout est envoyé')).toBeVisible({ timeout: 20_000 });
  const [seance] = await seancesEnBase();
  expect(seance.tentatives.map(({ ligne }) => ligne.nom)).toEqual(['La Fissure', 'Le Toit']);
});
