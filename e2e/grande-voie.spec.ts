import { expect, test } from '@playwright/test';
import { remettreLesLieux } from './compte';

test.afterEach(remettreLesLieux);

test('une grande voie se note longueur par longueur et prend la cotation de la plus dure', async ({
  page,
}) => {
  await page.goto('/sites');
  await page.getByRole('textbox', { name: 'Nom du site' }).fill('Falaise d’essai');
  await page.getByText('Falaise', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter le site' }).click();
  await expect(page.getByRole('heading', { name: 'Falaise d’essai' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Nom de la ligne' }).fill('La Grande Traversée');
  const grandeVoie = page.getByRole('checkbox', { name: 'Grande voie, en plusieurs longueurs' });
  await grandeVoie.check();
  await page.getByLabel('Cotation de la longueur 1').selectOption('5c');
  await page.getByLabel('Cotation de la longueur 2').selectOption('6b');
  await page.getByRole('button', { name: 'Ajouter une longueur' }).click();
  await page.getByLabel('Cotation de la longueur 3').selectOption('6a+');
  await expect(page.getByText('Cotation de la voie : 6b, sa longueur la plus dure.')).toBeVisible();

  await page.getByRole('button', { name: 'Ajouter la ligne' }).click();
  await expect(page.getByText('La Grande Traversée ajoutée.')).toBeVisible();
  // le formulaire repart à vide pour la ligne suivante
  await expect(grandeVoie).not.toBeChecked();

  await page.getByRole('link', { name: /La Grande Traversée/ }).click();
  // la page du site a aussi un onglet Infos : on attend celle de la ligne
  await expect(page.getByRole('heading', { level: 1, name: 'La Grande Traversée' })).toBeVisible();
  await page.getByRole('link', { name: 'Infos' }).click();
  await expect(
    page.getByText('3 longueurs', { exact: true }).filter({ visible: true }),
  ).toHaveCount(1);
  await expect(page.getByRole('region', { name: 'Longueurs' }).getByRole('listitem')).toHaveText([
    /L1\s*5c/,
    /L2\s*6b/,
    /L3\s*6a\+/,
  ]);
});
