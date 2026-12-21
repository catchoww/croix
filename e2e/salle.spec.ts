import { expect, test } from './test';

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

test('la couleur des prises entoure la cotation et retrouve la ligne', async ({ page }) => {
  await page.goto('/sites');
  await page.getByRole('textbox', { name: 'Nom du site' }).fill('Salle d’essai');
  await page.getByText('Salle', { exact: true }).click();
  await page.getByRole('button', { name: 'Ajouter le site' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Salle d’essai' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Nom de la ligne' }).fill('Moustache');
  await page.getByTitle('Prises violettes').click();
  await page.getByRole('button', { name: 'Ajouter la ligne' }).click();
  const moustache = page.getByRole('link', { name: /Moustache/ });
  await expect(moustache).toContainText('prises violettes');
  await expect(moustache.getByTitle('Prises violettes')).toBeVisible();

  // changée depuis la page de la ligne ; celle du site reste montée derrière, cachée
  const vertes = page.getByTitle('Prises vertes').filter({ visible: true });
  await moustache.click();
  await page.getByRole('link', { name: 'Infos' }).click();
  await page.getByRole('button', { name: 'Modifier la ligne' }).click();
  await expect(page.getByRole('radio', { name: 'violettes' })).toBeChecked();
  await vertes.click();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Ligne modifiée.')).toBeVisible();
  await expect(vertes).toBeVisible();

  // en séance, on la cherche à sa couleur
  await page.goto('/seance');
  await page
    .getByRole('combobox', { name: 'Site' })
    .selectOption({ label: 'Salle d’essai (Salle)' });
  await page.getByRole('button', { name: 'Commencer' }).click();
  await page.getByRole('searchbox').fill('vertes');
  await expect(page.getByRole('button', { name: /Moustache/ })).toBeVisible();
  await page.getByRole('searchbox').fill('violettes');
  await expect(page.getByRole('button', { name: /Moustache/ })).toHaveCount(0);
});

test('hors salle, la couleur des prises ne se demande pas', async ({ page }) => {
  await page.goto('/sites');
  await page.getByRole('link', { name: /Rocher d’essai/ }).click();
  await page.getByRole('button', { name: 'Ajouter une ligne' }).click();
  await expect(page.getByRole('textbox', { name: 'Nom de la ligne' })).toBeVisible();
  await expect(page.getByText('Couleur des prises')).toHaveCount(0);
});
