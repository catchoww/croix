import { createServer, type Server } from 'node:http';
import { portOverpass } from './comptes';
import { expect, test } from './test';

const spots = [
  { type: 'node', id: 1, lat: 48.46, lon: 2.64, tags: { name: 'Rocher du Loup' } },
  {
    type: 'way',
    id: 2,
    center: { lat: 48.45, lon: 2.63 },
    tags: { name: 'Mur du Parc', leisure: 'sports_centre' },
  },
  { type: 'node', id: 3, lat: 48.45, lon: 2.64, tags: { name: 'Rocher d’essai' } },
];
const bloc = { climbing: 'area', 'climbing:boulder': 'yes' };

let overpass: Server;
let requetes: string[] = [];
let enPanne = false;

test.beforeAll(async () => {
  overpass = createServer((requete, reponse) => {
    let corps = '';
    requete.on('data', (morceau) => (corps += morceau));
    requete.on('end', () => {
      requetes.push(new URLSearchParams(corps).get('data') ?? '');
      reponse.writeHead(enPanne ? 504 : 200, { 'Content-Type': 'application/json' });
      const elements = spots.map((spot) => ({ ...spot, tags: { ...bloc, ...spot.tags } }));
      reponse.end(enPanne ? '' : JSON.stringify({ elements }));
    });
  });
  await new Promise<void>((pret) => overpass.listen(portOverpass, pret));
});

test.afterAll(() => new Promise((fini) => overpass.close(fini)));

test.beforeEach(() => {
  requetes = [];
  enPanne = false;
});

test('un spot proche se choisit et arrive placé sur la carte', async ({ page, context }) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 48.44663, longitude: 2.63782 });
  await page.goto('/sites');
  await page.getByRole('button', { name: 'Près d’ici' }).click();

  // du plus proche au plus loin, sans le site déjà dans le compte
  const liste = page.getByRole('list', { name: 'Spots près d’ici' });
  await expect(liste.getByRole('button')).toHaveText([
    /Mur du Parc.*Salle/,
    /Rocher du Loup.*Bloc/,
  ]);

  // la position exacte ne quitte pas le téléphone
  expect(requetes).toHaveLength(1);
  expect(requetes[0]).toContain('(48.16,2.24,48.64,2.96)');
  expect(requetes[0]).not.toContain('48.44');

  await liste.getByRole('button', { name: /Rocher du Loup/ }).click();
  await expect(page.getByRole('textbox', { name: 'Nom du site' })).toHaveValue('Rocher du Loup');
  await expect(page.getByText('Placé sur la carte par OpenStreetMap')).toBeVisible();
  await page.getByRole('button', { name: 'Ajouter le site' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Rocher du Loup' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Vues du site' })
    .getByRole('link', { name: 'Infos' })
    .click();
  await expect(page.getByRole('link', { name: 'Y aller' })).toHaveAttribute(
    'href',
    /48\.46(,|%2C)2\.64/,
  );
});

test('les spots se cherchent aussi près d’une commune', async ({ page, context }) => {
  await context.route('https://nominatim.openstreetmap.org/**', (route) =>
    route.fulfill({
      json: [{ display_name: 'Milly', lat: '48.4', lon: '2.47', address: { town: 'Milly' } }],
    }),
  );
  await page.goto('/sites');
  await page.getByRole('textbox', { name: 'Chercher un spot connu près de' }).fill('Milly');
  await page.getByRole('button', { name: 'Chercher' }).click();
  const liste = page.getByRole('list', { name: 'Spots près de Milly' });
  await expect(liste.getByRole('button')).toHaveCount(2);

  // une salle n'a pas sa place sur la carte
  await liste.getByRole('button', { name: /Mur du Parc/ }).click();
  await expect(page.getByRole('radio', { name: 'Salle' })).toBeChecked();
  await expect(page.getByText('Placé sur la carte par OpenStreetMap')).toHaveCount(0);
});

test('une commune inconnue et une recherche en panne ne disent pas la même chose', async ({
  page,
  context,
}) => {
  let panne = false;
  await context.route('https://nominatim.openstreetmap.org/**', (route) =>
    panne ? route.abort() : route.fulfill({ json: [] }),
  );
  await page.goto('/sites');
  await page.getByRole('textbox', { name: 'Chercher un spot connu près de' }).fill('Nulle-Part');
  await page.getByRole('button', { name: 'Chercher' }).click();
  await expect(page.getByText('Lieu introuvable.')).toBeVisible();
  panne = true;
  await page.getByRole('button', { name: 'Chercher' }).click();
  await expect(page.getByText('OpenStreetMap ne répond pas.')).toBeVisible();
});

test('sans réponse d’OpenStreetMap, le site se note à la main', async ({ page, context }) => {
  enPanne = true;
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 44.2, longitude: 5.1 });
  await page.goto('/sites');
  await page.getByRole('button', { name: 'Près d’ici' }).click();
  await expect(page.getByText('OpenStreetMap ne répond pas.')).toBeVisible();

  await page.getByRole('textbox', { name: 'Nom du site' }).fill('Falaise d’essai');
  await page.getByRole('button', { name: 'Ajouter le site' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Falaise d’essai' })).toBeVisible();
});
