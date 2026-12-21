import { expect, test } from './test';

test.describe('sans compte', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('la connexion propose un code par e-mail ou le carnet de démo', async ({ page }) => {
    await page.goto('/carnet');
    await expect(page).toHaveURL('/connexion');
    await expect(page.getByRole('button', { name: 'Recevoir un code' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Juste pour voir ?' })).toContainText(
      'sans créer de compte',
    );
    await expect(page.getByRole('button', { name: 'Ouvrir le carnet de démo' })).toBeVisible();

    // le dessin est servi sans session, comme la page
    const topo = page.locator('img[src="/topos/cirque.svg"]');
    await expect
      .poll(() => topo.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThan(0);
  });

  test('les croix ne bougent pas quand le système demande moins d’animations', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/connexion');
    const croix = page.locator('.croix-tracee path');
    await expect(croix).toHaveCount(8);
    for (const trait of await croix.all()) await expect(trait).toHaveCSS('animation-name', 'none');
  });
});

test('une adresse inconnue ramène au profil', async ({ page }) => {
  await page.goto('/nulle-part');
  await expect(page.getByRole('heading', { name: 'Rien ici' })).toBeVisible();
  await page.getByRole('link', { name: 'Revenir au profil' }).click();
  await expect(page).toHaveURL('/');
});
