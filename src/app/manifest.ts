import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Croix',
    short_name: 'Croix',
    description: 'Carnet de grimpe, bloc et voie',
    lang: 'fr',
    start_url: '/',
    display: 'standalone',
    background_color: '#fbfbfc',
    theme_color: '#fbfbfc',
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
