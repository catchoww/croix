import { prisma } from '@/lib/prisma';
import { portFerme } from './comptes';
import { expect, test } from './test';

test.describe('sans compte', () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test('la connexion propose un code par e-mail ou le carnet de démo', async ({ page }) => {
    await page.goto('/carnet');
    await expect(page).toHaveURL('/connexion');
    await expect(page.getByRole('button', { name: 'Recevoir un code' })).toBeVisible();
    await expect(page.getByText('Les inscriptions sont fermées')).toBeHidden();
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

  test('inscriptions fermées, une adresse inconnue ne reçoit rien et ne crée pas de compte', async ({
    page,
  }) => {
    const inconnue = 'visiteur@croix.test';
    await page.goto(`http://localhost:${portFerme}/connexion`);
    await expect(page.getByText('Les inscriptions sont fermées')).toBeVisible();

    await page.getByLabel('Adresse e-mail').fill(inconnue);
    await page.getByRole('button', { name: 'Recevoir un code' }).click();
    // la même réponse que pour un compte existant : la page ne dit pas qui a un compte
    await expect(page.getByText(`Code envoyé à ${inconnue}`)).toBeVisible();
    await expect(page.getByText('Les inscriptions sont fermées')).toBeVisible();

    expect(await prisma.verification.count({ where: { identifier: { contains: inconnue } } })).toBe(
      0,
    );
    expect(await prisma.utilisateur.count({ where: { email: inconnue } })).toBe(0);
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
