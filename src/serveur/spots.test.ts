import { afterEach, describe, expect, it, vi } from 'vitest';
import { spotsAutour } from './spots';

vi.mock('next/cache', () => ({ cacheLife: () => {} }));

const cuvier = {
  type: 'node',
  id: 1,
  lat: 48.44,
  lon: 2.63,
  tags: { sport: 'climbing', name: 'Bas Cuvier', climbing: 'boulder' },
};

function serveursQuiRepondent(...reponses: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>();
  for (const reponse of reponses) fetch.mockResolvedValueOnce(reponse);
  vi.stubGlobal('fetch', fetch);
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('spotsAutour', () => {
  it('passe au serveur suivant quand le premier répond par une page d’erreur', async () => {
    const fetch = serveursQuiRepondent(
      new Response('<html>runtime error</html>', { headers: { 'Content-Type': 'text/html' } }),
      Response.json({ elements: [cuvier] }),
    );
    const spots = await spotsAutour({ lat: 48.446, lng: 2.637 });
    expect(spots).toMatchObject([{ nom: 'Bas Cuvier', type: 'BLOC' }]);

    const hotes = fetch.mock.calls.map(([url]) => new URL(String(url)).host);
    expect(new Set(hotes).size).toBe(2);
  });

  it('ne rend rien quand aucun serveur ne répond', async () => {
    serveursQuiRepondent(new Response('', { status: 502 }), new Response('', { status: 504 }));
    expect(await spotsAutour({ lat: 48.446, lng: 2.637 })).toBeNull();
  });
});
