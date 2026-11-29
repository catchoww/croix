import { withSerwist } from '@serwist/turbopack';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // pour l'image Docker, qui ne copie que le serveur et ce qu'il utilise ; next start sert le build
  // habituel, celui des tests de bout en bout
  output: process.env.STANDALONE ? 'standalone' : undefined,
  agentRules: false,
  // en bas, le badge de développement cacherait l'onglet Accueil de la barre de navigation
  devIndicators: { position: 'top-right' },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default withSerwist(nextConfig);
