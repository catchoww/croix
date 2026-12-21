import { creerSeanceE2e, nomSiteE2e } from './compte';
import { expect, test } from './test';

test('une séance partagée se lit sans compte, sans ses notes, jusqu’à l’arrêt du partage', async ({
  page,
  browser,
}) => {
  const seanceId = await creerSeanceE2e('Notes privées : genou fragile');
  await page.goto(`/seance?id=${seanceId}`);
  await page.getByRole('button', { name: 'Partager la séance' }).click();
  const lien = page.getByRole('link', { name: /\/s\// });
  const adresse = await lien.getAttribute('href');
  expect(adresse).toMatch(/\/s\/[\w-]{24}$/);

  // un visiteur sans compte
  const visiteur = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const vue = await visiteur.newPage();
  await vue.goto(adresse!);
  await expect(vue.getByRole('heading', { name: nomSiteE2e })).toBeVisible();
  await expect(vue.getByRole('listitem').filter({ hasText: 'La Fissure' })).toContainText('croix');
  await expect(vue.getByRole('listitem').filter({ hasText: 'Le Toit' })).toContainText(
    'pas enchaînée',
  );
  await expect(vue.getByText('genou fragile')).toHaveCount(0);
  await expect(vue.locator('meta[name="robots"]').first()).toHaveAttribute('content', /noindex/);

  await page.getByRole('button', { name: 'Arrêter le partage' }).click();
  await expect(page.getByRole('button', { name: 'Partager la séance' })).toBeVisible();
  await vue.goto(adresse!);
  await expect(vue.getByRole('heading', { name: 'Rien ici' })).toBeVisible();
  await expect(vue.getByRole('link', { name: 'Découvrir Croix' })).toHaveAttribute(
    'href',
    '/connexion',
  );
  await visiteur.close();
});
