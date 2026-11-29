import { lireCompte, oublierTout } from './base';

// Le service worker garde les pages et les réponses de l'API telles que le compte les a vues
async function viderCaches() {
  if (!('caches' in window)) return;
  const noms = await caches.keys();
  await Promise.all(
    noms.filter((nom) => !nom.includes('precache')).map((nom) => caches.delete(nom)),
  );
}

// À la déconnexion, rien ne reste sur le téléphone pour le compte suivant
export async function oublierLeCompte() {
  await Promise.all([oublierTout(), viderCaches()]);
}

// À la connexion, les données d'un autre compte partent. Celles du même compte restent, avec ce
// qu'il n'avait pas encore envoyé quand sa session a expiré.
export async function arriverSurLeCompte(utilisateurId: string) {
  const compte = await lireCompte();
  if (compte && compte.id !== utilisateurId) await oublierLeCompte();
}
