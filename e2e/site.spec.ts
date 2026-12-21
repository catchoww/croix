import { randomUUID } from 'node:crypto';
import { rang } from '@/domaine/cotations';
import { prisma } from '@/lib/prisma';
import { nomSiteE2e, viderSeances } from './compte';
import { emailE2e } from './comptes';
import { expect, test } from './test';

const nomSecteur = 'Le Pignon';

async function leSite() {
  return prisma.site.findFirstOrThrow({
    where: { nom: nomSiteE2e, utilisateur: { email: emailE2e } },
    select: {
      id: true,
      utilisateurId: true,
      secteurs: { select: { lignes: { where: { nom: 'La Fissure' }, select: { id: true } } } },
    },
  });
}

test.afterEach(async () => {
  const site = await leSite();
  await viderSeances();
  await prisma.secteur.deleteMany({ where: { siteId: site.id, nom: nomSecteur } });
});

test('un site se parcourt secteur par secteur, ce qui reste à faire à part', async ({ page }) => {
  const site = await leSite();
  const fissure = site.secteurs.flatMap((secteur) => secteur.lignes)[0];
  await prisma.secteur.create({
    data: {
      id: randomUUID(),
      siteId: site.id,
      nom: nomSecteur,
      lignes: {
        create: {
          id: randomUUID(),
          discipline: 'BLOC',
          nom: 'La Dalle',
          cotation: '5+',
          rang: rang('BLOC', '5+'),
        },
      },
    },
  });
  await prisma.seance.create({
    data: {
      id: randomUUID(),
      utilisateurId: site.utilisateurId,
      siteId: site.id,
      date: new Date('2026-05-16'),
      tentatives: {
        create: { id: randomUUID(), ligneId: fissure.id, essais: 2, enchainee: true },
      },
    },
  });

  await page.goto(`/sites/${site.id}`);
  await expect(page.getByRole('link', { name: 'Séance ici' })).toHaveAttribute(
    'href',
    `/seance?site=${site.id}`,
  );

  // le premier secteur d'abord, ses lignes numérotées, la croix avec sa date
  const lignes = page.getByRole('list').filter({ hasText: 'La Fissure' });
  await expect(lignes.getByRole('listitem')).toHaveCount(2);
  await expect(lignes.getByRole('listitem').first()).toContainText('Faite le16 mai');
  await expect(page.getByText('La Dalle')).toHaveCount(0);

  const filtres = page.getByRole('navigation', { name: 'Filtrer les lignes' });
  await filtres.getByRole('link', { name: /À faire/ }).click();
  await expect(page.getByRole('link', { name: /Le Toit/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /La Fissure/ })).toHaveCount(0);
  await filtres.getByRole('link', { name: /Faites/ }).click();
  await expect(page.getByRole('link', { name: /La Fissure/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Le Toit/ })).toHaveCount(0);

  await page
    .getByRole('navigation', { name: 'Secteurs' })
    .getByRole('link', { name: /Le Pignon/ })
    .click();
  await expect(page.getByRole('link', { name: /La Dalle/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /La Fissure/ })).toHaveCount(0);
  await expect(page).toHaveURL(/secteur=/);
});
