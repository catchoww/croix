import { test as base } from '@playwright/test';
import { remettreLesLieux } from './compte';

export { expect } from '@playwright/test';

// Chaque test part du compte tel que la préparation l'a laissé, quel que soit celui qui l'a
// précédé dans le même worker
export const test = base.extend<{ compteRemisEnEtat: void }>({
  compteRemisEnEtat: [
    async ({}, lancer) => {
      await remettreLesLieux();
      await lancer();
    },
    { auto: true },
  ],
});
