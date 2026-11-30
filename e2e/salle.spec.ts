import { expect, test } from '@playwright/test';
import { remettreLesLieux } from './compte';

test.afterEach(remettreLesLieux);

test('une salle se passe de carte, et ses lignes demandent une photo', async ({ page }) => {
  await page.goto('/sites');
  await page.getByRole('textbox', { name: 'Nom du site' }).fill('Salle d’essai');
  await page.getByText('Salle', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter le site' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Salle d’essai' })).toBeVisible();

  // ni adresse, ni carte, ni pluie : l'onglet Infos n'existe pas
  const vues = page.getByRole('navigation', { name: 'Vues du site' });
  await expect(vues.getByRole('link')).toHaveText(['Lignes', 'Séances']);

  await page.getByRole('textbox', { name: 'Nom de la ligne' }).fill('Le Dévers jaune');
  await page.getByRole('button', { name: 'Ajouter la ligne' }).click();
  await page.getByRole('link', { name: /Le Dévers jaune/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Le Dévers jaune' })).toBeVisible();

  await expect(page.getByText('En salle, c’est elle qui retrouve la ligne')).toBeVisible();
  await page.getByRole('link', { name: 'Infos' }).click();
  await expect(page.getByRole('button', { name: /sur la carte du site/ })).toHaveCount(0);
});
