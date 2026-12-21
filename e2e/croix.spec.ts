import { prisma } from '@/lib/prisma';
import { creerSeanceE2e, nomSiteE2e } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

const passerEnLecture = (lectureSeule: boolean) =>
  prisma.utilisateur.update({ where: { email: emailE2e }, data: { lectureSeule } });

test.afterEach(async () => {
  await passerEnLecture(false);
});

test('la croix se trace quand la ligne passe, et une répétition n’en compte pas une de plus', async ({
  page,
}) => {
  // La Fissure y est déjà enchaînée, Le Toit seulement essayé
  await creerSeanceE2e('');
  await page.goto('/seance');
  await expect(page.getByText('Tout est envoyé')).toBeVisible();
  await page.getByRole('button', { name: 'Commencer' }).click();

  const enchainee = page.getByRole('button', { name: 'Enchaînée', exact: true });
  await page.getByRole('button', { name: 'La Fissure' }).click();
  await enchainee.click();
  await expect(page.getByRole('button', { name: /La Fissure/ })).toContainText('répétition');
  await expect(enchainee.locator('.croix-tracee')).toHaveCount(0);

  await page.getByRole('button', { name: 'Ajouter une ligne' }).click();
  await page.getByRole('button', { name: 'Le Toit' }).click();
  await enchainee.click();
  await expect(enchainee.locator('.croix-tracee')).toHaveCount(1);
  await expect(page.getByText('1 croix')).toBeVisible();

  // rouverte, la carte montre la croix sans la retracer
  const carte = page.getByRole('button', { name: /Le Toit/ });
  await carte.click();
  await carte.click();
  await expect(enchainee).toHaveAttribute('aria-pressed', 'true');
  await expect(enchainee.locator('.croix-tracee')).toHaveCount(0);
});

test('en lecture seule, une séance se lit sans rien déplier', async ({ page }) => {
  const seanceId = await creerSeanceE2e('Rocher sec, belle lumière');
  await passerEnLecture(true);

  await page.goto(`/seance?id=${seanceId}`);
  await expect(page.getByRole('heading', { level: 1, name: nomSiteE2e })).toBeVisible();
  await expect(page.getByText('Rocher sec, belle lumière')).toBeVisible();

  const lignes = page.getByRole('main').getByRole('listitem');
  await expect(lignes.filter({ hasText: 'La Fissure' })).toContainText('croix');
  await expect(lignes.filter({ hasText: 'La Fissure' })).toContainText('flash');
  await expect(lignes.filter({ hasText: 'Le Toit' })).toContainText('4 essais');
  await expect(lignes.filter({ hasText: 'Le Toit' })).toContainText('essayée');
  await expect(page.getByRole('main').getByRole('button')).toHaveCount(0);
});
