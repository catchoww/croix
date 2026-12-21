import { prisma } from '@/lib/prisma';
import { nomSiteE2e } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

const renomme = `${nomSiteE2e} bis`;
const leSite = { utilisateur: { email: emailE2e }, nom: { in: [nomSiteE2e, renomme] } };

// l'étoile s'affiche avant que le serveur l'ait enregistrée : on attend la base avant de recharger
const favoriEnBase = async () =>
  (await prisma.site.findFirstOrThrow({ where: leSite, select: { favori: true } })).favori;

// les autres tests retrouvent le site par son nom, sans étoile : il les reprend, même si celui-ci échoue
test.afterEach(async () => {
  await prisma.site.updateMany({ where: leSite, data: { nom: nomSiteE2e, favori: false } });
});

test('un site mis en favori garde son étoile, même renommé', async ({ page }) => {
  await page.goto('/sites');
  await page.getByRole('link', { name: new RegExp(nomSiteE2e) }).click();

  const etoile = page.getByRole('button', { name: 'Site favori' });
  await expect(etoile).toHaveAttribute('aria-pressed', 'false');
  await etoile.click();
  await expect(etoile).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(favoriEnBase).toBe(true);

  // un renommage passe par la synchro sans envoyer l'étoile : elle reste
  await page.getByRole('button', { name: 'Modifier' }).first().click();
  await page.getByRole('textbox', { name: 'Nom du site' }).fill(renomme);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByRole('heading', { level: 1, name: renomme })).toBeVisible();
  await page.reload();
  await expect(etoile).toHaveAttribute('aria-pressed', 'true');

  await page.goto('/sites');
  await expect(page.getByRole('link', { name: /, favori/ })).toContainText(nomSiteE2e);

  await page.getByRole('link', { name: new RegExp(nomSiteE2e) }).click();
  await etoile.click();
  await expect(etoile).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(favoriEnBase).toBe(false);
  await page.reload();
  await expect(etoile).toHaveAttribute('aria-pressed', 'false');
});
