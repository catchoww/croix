import { VERSION_SYNCHRO, type Resultat } from '@/domaine/synchro';
import { appliquerResultats, lireFile } from './base';

export type EtatSynchro = 'a-jour' | 'hors-ligne' | 'connexion-requise' | 'erreur';

let enCours: Promise<EtatSynchro> | null = null;

// online, visibilitychange et une écriture peuvent tomber en même temps : un seul envoi à la fois
export function synchroniser() {
  enCours ??= envoyer().finally(() => {
    enCours = null;
  });
  return enCours;
}

async function envoyer(): Promise<EtatSynchro> {
  const operations = (await lireFile()).filter((operation) => !operation.refusee);
  if (operations.length === 0) return 'a-jour';

  let reponse: Response;
  try {
    reponse = await fetch('/api/sync', {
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
  } catch {
    return 'hors-ligne';
  }

  if (reponse.status === 401) return 'connexion-requise';
  if (!reponse.ok) return 'erreur';

  const resultats: Resultat[] = await reponse.json();
  await appliquerResultats(operations, resultats);
  return 'a-jour';
}
