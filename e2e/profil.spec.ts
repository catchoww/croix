import { expect, test } from '@playwright/test';
import { prenomE2e } from './compte';

test('le prénom choisi dans les réglages devient le titre du profil', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: prenomE2e })).toBeVisible();

  await page.getByRole('link', { name: 'Réglages' }).click();
  const prenom = page.getByLabel('Prénom, affiché sur ton profil');
  await expect(prenom).toHaveValue(prenomE2e);
  await prenom.fill('Camille');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Prénom enregistré.')).toBeVisible();
  await expect(prenom).toHaveValue('Camille');

  await page.getByRole('main').getByRole('link', { name: 'Profil' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Camille' })).toBeVisible();

  // sans prénom, le profil invite à en choisir un
  await page.goto('/reglages');
  await prenom.fill('');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Prénom enregistré.')).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Ton profil' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Ajouter ton prénom' })).toBeVisible();
});
