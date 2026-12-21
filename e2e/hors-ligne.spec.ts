import type { BrowserContext, Page } from '@playwright/test';
import { lignesE2e, seancesEnBase } from './compte';
import { expect, test } from './test';

// Ouvre la saisie en ligne, le temps que le service worker prenne la page en charge
// et que les sites arrivent sur le téléphone
async function ouvrirLaSaisie(page: Page) {
  await page.goto('/seance');
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await expect(page.getByText('Tout est envoyé')).toBeVisible();
}

async function noterDeuxCroix(page: Page) {
  await page.getByRole('button', { name: 'Commencer' }).click();
  for (const [index, ligne] of lignesE2e.entries()) {
    // la recherche est déjà ouverte tant que la séance est vide
    if (index > 0) await page.getByRole('button', { name: 'Ajouter une ligne' }).click();
    await page.getByRole('button', { name: ligne.nom }).click();
    // exact : le résumé de la carte dit « pas enchaînée »
    const enchainee = page.getByRole('button', { name: 'Enchaînée', exact: true });
    await enchainee.click();
    await expect(enchainee).toHaveAttribute('aria-pressed', 'true');
  }
}

async function verifierLaBase() {
  const seances = await seancesEnBase();
  expect(seances).toHaveLength(1);
  expect(seances[0].supprimeLe).toBeNull();
  expect(seances[0].tentatives).toEqual(
    lignesE2e.map((ligne) => ({ enchainee: true, supprimeLe: null, ligne: { nom: ligne.nom } })),
  );
}

// le témoin posé sur la page montre ensuite qu'elle ne s'est pas rechargée
async function revenirEnLigne(page: Page, context: BrowserContext) {
  await page.evaluate(() => (document.body.dataset.temoin = 'avant le réseau'));
  await context.setOffline(false);
}

async function attendreLEnvoi(page: Page) {
  await expect(page.getByText('Tout est envoyé')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('body')).toHaveAttribute('data-temoin', 'avant le réseau');
  await expect(page.getByText('en attente')).toBeHidden();
  await expect(page.getByText(/^À corriger/)).toHaveCount(0);
}

test('une séance notée sans réseau arrive entière dans le carnet', async ({ page, context }) => {
  await ouvrirLaSaisie(page);
  await context.setOffline(true);
  // la page revient du cache du service worker, les sites d'IndexedDB
  await page.reload();
  await noterDeuxCroix(page);
  await expect(page.getByText('Pas de réseau, envoi au retour')).toBeVisible();
  await expect(page.getByText('en attente')).toBeVisible();

  await revenirEnLigne(page, context);
  await attendreLEnvoi(page);
  await verifierLaBase();

  await page.goto('/carnet');
  const croix = page.getByRole('main').getByRole('listitem');
  await expect(croix).toHaveCount(lignesE2e.length);
  for (const ligne of lignesE2e) await expect(croix.filter({ hasText: ligne.nom })).toHaveCount(1);
});

test('un lot dont la réponse se perd est renvoyé sans doublon', async ({ page, context }) => {
  await ouvrirLaSaisie(page);
  await context.setOffline(true);
  await noterDeuxCroix(page);

  // le premier envoi atteint le serveur, qui l'enregistre, mais sa réponse ne revient jamais
  let coupes = 0;
  await context.route('**/api/sync', async (route) => {
    if (route.request().method() !== 'POST' || coupes > 0) return route.fallback();
    coupes++;
    await route.fetch();
    await route.abort('connectionreset');
  });

  await revenirEnLigne(page, context);
  await expect.poll(() => coupes).toBe(1);
  await attendreLEnvoi(page);
  await verifierLaBase();

  // ce que le téléphone a gardé après le renvoi : une seule séance, deux croix
  await page.goto('/seance');
  await expect(page.getByRole('link', { name: /2 lignes, 2 croix/ })).toBeVisible();
});

test('une réponse perdue après l’envoi ne ramène pas d’anciennes données', async ({
  page,
  context,
}) => {
  await ouvrirLaSaisie(page);
  // dès la deuxième ouverture, les lectures passent par le service worker
  await page.reload();
  await expect(page.getByText('Tout est envoyé')).toBeVisible();
  await context.setOffline(true);
  await noterDeuxCroix(page);

  // l'envoi passe, puis le réseau lâche avant que le téléphone ne relise ses données
  let lectures = 0;
  await context.route('**/api/sync', (route) => {
    if (route.request().method() === 'POST') return route.fallback();
    lectures++;
    return route.abort('connectionreset');
  });
  await revenirEnLigne(page, context);
  await expect.poll(async () => (await seancesEnBase()).length).toBe(1);
  await expect.poll(() => lectures).toBeGreaterThan(0);
  await expect(page.getByText('en attente')).toBeHidden();

  // la séance envoyée reste sur le téléphone, au lieu de laisser place à la lecture d'avant
  await page.goto('/seance');
  await expect(page.getByRole('link', { name: /2 lignes, 2 croix/ })).toBeVisible();
  expect(await page.evaluate(async () => Boolean(await caches.match('/api/sync')))).toBe(false);
});
