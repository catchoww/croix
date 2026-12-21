import { nomSiteE2e, seancesEnBase } from './compte';
import { expect, test } from './test';

test('la séance du jour se reprend, sans en commencer une deuxième', async ({ page }) => {
  const navigation = page.getByRole('navigation', { name: 'Navigation principale' });

  await page.goto('/seance');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.getByRole('button', { name: 'La Fissure' }).click();
  await expect(page.getByText('Tout est envoyé')).toBeVisible();
  const adresse = page.url();

  // le bouton de la barre rouvre la séance depuis n'importe quel écran
  await page.goto('/carnet');
  await navigation.getByRole('link', { name: 'Reprendre la séance' }).click();
  await expect(page).toHaveURL(adresse);
  await expect(page.getByRole('heading', { level: 1, name: nomSiteE2e })).toBeVisible();

  // la page des séances propose la même
  await page.getByRole('link', { name: 'Séances' }).click();
  await expect(page.getByRole('heading', { name: 'Séance en cours' })).toBeVisible();
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await expect(page).toHaveURL(adresse);
  expect(await seancesEnBase()).toHaveLength(1);
});

test('la page des séances propose le dernier site, et un autre reste possible', async ({
  page,
}) => {
  await page.goto('/seance');
  await page.getByRole('button', { name: 'Commencer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: nomSiteE2e })).toBeVisible();
  await page.getByRole('link', { name: 'Séances' }).click();

  // premier dans l'ordre alphabétique, il ne passe pas devant le site du jour
  await page.getByLabel('Nom du site').fill('Abri du Loup');
  await page.getByRole('button', { name: 'Ajouter le site' }).click();
  await expect(page.getByRole('button', { name: 'Commencer' })).toBeVisible();
  await expect(page.getByText('Tout est envoyé')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: 'Reprendre' })).toBeVisible();
  await expect(page.getByLabel('Site', { exact: true }).locator('option:checked')).toContainText(
    nomSiteE2e,
  );
});
