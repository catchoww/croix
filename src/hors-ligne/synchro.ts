import { TAILLE_MAX_LOT, VERSION_SYNCHRO, type Operation, type Resultat } from '@/domaine/synchro';
import {
  appliquerResultats,
  enregistrerDonnees,
  estEnAttente,
  lireFile,
  type OperationEnAttente,
} from './base';

export type EtatSynchro = 'a-jour' | 'hors-ligne' | 'connexion-requise' | 'erreur';

let enCours: Promise<EtatSynchro> | null = null;
let suivant: Promise<EtatSynchro> | null = null;

// online, visibilitychange et les écritures peuvent tomber en même temps : un seul envoi à la fois.
// Ce qui est noté pendant un envoi part juste après, en un seul envoi de plus.
export function synchroniser(): Promise<EtatSynchro> {
  if (!enCours) {
    enCours = envoyerPuisRecevoir()
      .catch((): EtatSynchro => 'erreur')
      .finally(() => {
        enCours = null;
      });
    return enCours;
  }
  suivant ??= enCours.then(() => {
    suivant = null;
    return synchroniser();
  });
  return suivant;
}

async function envoyerPuisRecevoir(): Promise<EtatSynchro> {
  // une longue journée hors ligne peut dépasser la taille d'un lot : elle part en plusieurs fois
  for (;;) {
    const operations = (await lireFile()).filter(estEnAttente).slice(0, TAILLE_MAX_LOT);
    if (operations.length === 0) break;

    const reponse = await appeler({
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        version: VERSION_SYNCHRO,
        operations: operations.map(versEnvoi),
      }),
    });
    if (typeof reponse === 'string') return reponse;

    const resultats: Resultat[] = await reponse.json();
    if (resultats.length !== operations.length) return 'erreur';
    await appliquerResultats(operations, resultats);
    if (operations.length < TAILLE_MAX_LOT) break;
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

// le numéro et le suivi restent sur le téléphone, le serveur reçoit l'opération seule
function versEnvoi(operation: OperationEnAttente): Operation {
  const { type, action, id, modifieLe } = operation;
  if (operation.action === 'supprimer') return { type, action: 'supprimer', id, modifieLe };
  return { type, action, id, donnees: operation.donnees, modifieLe } as Operation;
}
