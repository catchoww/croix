import { withSerwist } from '@serwist/turbopack';
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // pour l'image Docker, qui ne copie que le serveur et ce qu'il utilise ; next start sert le build
  // habituel, celui des tests de bout en bout
  output: process.env.STANDALONE ? 'standalone' : undefined,
  agentRules: false,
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
