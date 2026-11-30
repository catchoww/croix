import { expect, test } from '@playwright/test';
import { lignesE2e, nomSiteE2e } from './compte';

test('un bloc se place sur la carte du site, puis la quitte', async ({ page }) => {
  const [bloc] = lignesE2e;
  await page.goto('/sites');
  await page.getByRole('link', { name: new RegExp(nomSiteE2e) }).click();
  await page.getByRole('link', { name: new RegExp(bloc.nom) }).click();
  // la page du site a aussi un onglet Infos : on attend celle de la ligne
  await expect(page.getByRole('heading', { level: 1, name: bloc.nom })).toBeVisible();
  await page.getByRole('link', { name: 'Infos' }).click();

  await page.getByRole('button', { name: 'Placer le bloc sur la carte du site' }).click();
  const enregistrer = page.getByRole('button', { name: 'Enregistrer' });
  await expect(enregistrer).toBeDisabled();
  // un toucher sur la carte plante la pastille
  await page.getByRole('region', { name: `Placer ${bloc.nom} sur la carte` }).click();
  await enregistrer.click();
  await expect(page.getByText('Placé sur la carte du site')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Y aller' })).toHaveAttribute(
    'href',
    /destination=-?[\d.]+%2C-?[\d.]+/,
  );

  await page.getByRole('button', { name: 'Déplacer' }).click();
  await page.getByRole('button', { name: 'Retirer de la carte' }).click();
  await page.getByRole('button', { name: 'Retirer', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Placer le bloc sur la carte du site' }),
  ).toBeVisible();
});
