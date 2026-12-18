import { expect, test } from '@playwright/test';
import { nomSiteE2e } from './compte';

test('sur ordinateur, la barre devient une colonne à gauche du contenu', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/sites');

  const navigation = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(navigation.getByText('Croix')).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Nouvelle séance' })).toHaveText(
    'Nouvelle séance',
  );

  // le contenu commence après la colonne, rien ne passe dessous
  const colonne = await navigation.boundingBox();
  const contenu = await page.getByRole('main').boundingBox();
  expect(colonne!.height).toBe(800);
  expect(contenu!.x).toBeGreaterThanOrEqual(colonne!.x + colonne!.width);

  await navigation.getByRole('link', { name: 'Progression' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Progression' })).toBeVisible();
  await expect(
    page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('link', { name: 'Progression' }),
  ).toHaveAttribute('aria-current', 'page');
});

test('sur téléphone, la barre reste en bas sans le nom de l’appli', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 820 });
  await page.goto('/sites');

  const navigation = page.getByRole('navigation', { name: 'Navigation principale' });
  await expect(navigation.getByText('Croix')).toBeHidden();
  const barre = await navigation.boundingBox();
  expect(barre!.y).toBeGreaterThan(700);
  await expect(page.getByRole('link', { name: new RegExp(nomSiteE2e) })).toBeVisible();
});

test('sur ordinateur, un profil sans croix met ses lieux à droite des premiers pas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');

  const premiersPas = await page
    .getByRole('heading', { name: 'Ton carnet est vierge' })
    .boundingBox();
  const lieux = await page.getByRole('heading', { name: 'Tes lieux' }).boundingBox();
  // côte à côte, pas l'un sous l'autre avec une moitié d'écran vide
  expect(lieux!.x).toBeGreaterThan(premiersPas!.x + premiersPas!.width);
  expect(Math.abs(lieux!.y - premiersPas!.y)).toBeLessThan(premiersPas!.height);
});
