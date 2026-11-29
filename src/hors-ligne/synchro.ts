import { VERSION_SYNCHRO, type Resultat } from '@/domaine/synchro';
import { appliquerResultats, enregistrerDonnees, lireFile } from './base';

export type EtatSynchro = 'a-jour' | 'hors-ligne' | 'connexion-requise' | 'erreur';

let enCours: Promise<EtatSynchro> | null = null;

// online, visibilitychange et une écriture peuvent tomber en même temps : un seul envoi à la fois
export function synchroniser() {
  enCours ??= envoyerPuisRecevoir().finally(() => {
    enCours = null;
  });
  return enCours;
}

async function envoyerPuisRecevoir(): Promise<EtatSynchro> {
  const operations = (await lireFile()).filter((operation) => !operation.refusee);
  if (operations.length > 0) {
    const reponse = await appeler({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        version: VERSION_SYNCHRO,
        operations: operations.map(({ type, action, id, donnees, modifieLe }) => ({
          type,
          action,
          id,
          donnees,
          modifieLe,
        })),
      }),
    });
    if (typeof reponse === 'string') return reponse;

    const resultats: Resultat[] = await reponse.json();
    await appliquerResultats(operations, resultats);
  }

  const reponse = await appeler({ cache: 'no-store' });
  if (typeof reponse === 'string') return reponse;
  await enregistrerDonnees(await reponse.json());
  return 'a-jour';
}

// c'est l'échec de la requête qui dit qu'on est hors ligne, pas navigator.onLine
async function appeler(init: RequestInit): Promise<Response | EtatSynchro> {
  let reponse: Response;
  try {
    reponse = await fetch('/api/sync', init);
  } catch {
    return 'hors-ligne';
  }
  if (reponse.status === 401) return 'connexion-requise';
  if (!reponse.ok) return 'erreur';
  return reponse;
}
