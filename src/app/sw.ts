/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { defaultCache } from '@serwist/turbopack/worker';
import type { PrecacheEntry, RuntimeCaching, SerwistGlobalConfig } from 'serwist';
import { CacheFirst, ExpirationPlugin, Serwist } from 'serwist';

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

// Une photo ne change jamais d'adresse : vue une fois, elle reste sur le téléphone pour choisir
// une ligne au pied du rocher. Le cache se vide à la déconnexion avec les autres.
const photos: RuntimeCaching = {
  matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/api/photos/'),
  handler: new CacheFirst({
    cacheName: 'photos',
    plugins: [
      new ExpirationPlugin({ maxEntries: 150, maxAgeFrom: 'last-used', purgeOnQuotaError: true }),
    ],
  }),
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // /seance?id=... doit retomber sur la page mise en cache
  precacheOptions: { ignoreURLParametersMatching: [/.*/] },
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [photos, ...defaultCache],
  fallbacks: {
    entries: [{ url: '/hors-ligne', matcher: ({ request }) => request.destination === 'document' }],
  },
});

serwist.addEventListeners();
