import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { nomSiteE2e, remettreLesLieux, tentativesEnBase } from './compte';

test.beforeEach(remettreLesLieux);
test.afterAll(remettreLesLieux);

// Un carnet tenu dans un tableur : un essai raté puis un flash sur la même ligne, que l'app
// doit requalifier, et une falaise que le compte ne connaît pas encore
const carnet = [
  'date;site;type de site;secteur;ligne;discipline;cotation;essais;enchaînée;style;mode;ressenti',
  `2026-10-01;${nomSiteE2e};bloc;;La Fissure;bloc;6A;3;non;;;`,
  `2026-10-08;${nomSiteE2e};bloc;;La Fissure;bloc;6A;1;oui;flash;;juste`,
  `2026-10-08;${nomSiteE2e};bloc;;Le Toit;bloc;6B;1;oui;flash;;`,
  '2026-10-09;Falaise d’essai;falaise;Rive gauche;La Dalle;voie;6a;1;oui;à vue;tête;',
].join('\n');

async function importer(page: Page, nom: string, contenu: Buffer) {
  await page.goto('/reglages');
  const formulaire = page.locator('form').filter({ has: page.locator('input[name=fichier]') });
  // le bouton reste inactif tant que la page ne répond pas
  await expect(formulaire.locator('input[name=fichier]')).toBeEnabled();
  await formulaire
    .locator('input[name=fichier]')
    .setInputFiles({ name: nom, mimeType: 'text/csv', buffer: contenu });
  return formulaire.getByRole('status');
}

test('un carnet importé puis réexporté se réimporte sans doublon', async ({ page }) => {
  const bilan = await importer(page, 'carnet.csv', Buffer.from(carnet));
  await expect(bilan).toContainText('4 passages ajoutés.');
  await expect(bilan).toContainText('passent en après travail');

  expect(await tentativesEnBase()).toEqual([
    {
      enchainee: false,
      style: null,
      seance: { date: new Date('2026-10-01'), site: { nom: nomSiteE2e } },
      ligne: { nom: 'La Fissure' },
    },
    {
      enchainee: true,
      style: 'APRES_TRAVAIL',
      seance: { date: new Date('2026-10-08'), site: { nom: nomSiteE2e } },
      ligne: { nom: 'La Fissure' },
    },
    {
      enchainee: true,
      style: 'FLASH',
      seance: { date: new Date('2026-10-08'), site: { nom: nomSiteE2e } },
      ligne: { nom: 'Le Toit' },
    },
    {
      enchainee: true,
      style: 'A_VUE',
      seance: { date: new Date('2026-10-09'), site: { nom: 'Falaise d’essai' } },
      ligne: { nom: 'La Dalle' },
    },
  ]);

  const [telechargement] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Exporter' }).click(),
  ]);
  expect(telechargement.suggestedFilename()).toMatch(/^croix-carnet-\d{4}-\d{2}-\d{2}\.csv$/);
  const exporte = await readFile(await telechargement.path());
  expect(exporte.toString('utf8').split('\r\n')).toHaveLength(6);

  const relu = await importer(page, telechargement.suggestedFilename(), exporte);
  await expect(relu).toHaveText('Rien de nouveau. 4 passages déjà dans le carnet.');
  expect(await tentativesEnBase()).toHaveLength(4);
});

test('les lignes fautives sont signalées sans bloquer les autres', async ({ page }) => {
  const fautes = [
    'date,site,ligne,discipline,cotation,style',
    `2026-10-01,${nomSiteE2e},La Fissure,bloc,6A,flash`,
    `31/02/2026,${nomSiteE2e},Le Toit,bloc,6B,`,
    `2026-10-01,${nomSiteE2e},Le Toit,bloc,6B,à vue`,
  ].join('\n');
  const bilan = await importer(page, 'fautes.csv', Buffer.from(fautes));
  await expect(bilan).toContainText('1 passage ajouté.');
  await expect(bilan).toContainText('ligne 3, date illisible « 31/02/2026 »');
  await expect(bilan).toContainText('ligne 4, à vue n’existe qu’en voie');
  expect(await tentativesEnBase()).toHaveLength(1);
});
