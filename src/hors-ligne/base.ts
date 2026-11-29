import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { z } from 'zod';
import type { seanceSchema, siteSchema } from '@/domaine/schemas';
import type { Operation } from '@/domaine/synchro';

export type SiteLocal = z.infer<typeof siteSchema>;
export type SeanceLocale = z.infer<typeof seanceSchema>;
export type OperationEnAttente = Operation & { numero: number; refusee?: string };

interface BaseCroix extends DBSchema {
  sites: { key: string; value: SiteLocal };
  seances: { key: string; value: SeanceLocale; indexes: { parDate: string } };
  file: { key: number; value: Omit<OperationEnAttente, 'numero'> & { numero?: number } };
}

let base: Promise<IDBPDatabase<BaseCroix>> | undefined;

function ouvrir() {
  base ??= openDB<BaseCroix>('croix', 1, {
    upgrade(db) {
      db.createObjectStore('sites', { keyPath: 'id' });
      db.createObjectStore('seances', { keyPath: 'id' }).createIndex('parDate', 'date');
      db.createObjectStore('file', { keyPath: 'numero', autoIncrement: true });
    },
  });
  return base;
}

export async function creerSite(site: SiteLocal) {
  const db = await ouvrir();
  const tx = db.transaction(['sites', 'file'], 'readwrite');
  tx.objectStore('sites').put(site);
  tx.objectStore('file').add({
    type: 'site',
    action: 'creer',
    id: site.id,
    donnees: site,
    modifieLe: new Date().toISOString(),
  });
  await tx.done;
}

export async function creerSeance(seance: SeanceLocale) {
  const db = await ouvrir();
  const tx = db.transaction(['seances', 'file'], 'readwrite');
  tx.objectStore('seances').put(seance);
  tx.objectStore('file').add({
    type: 'seance',
    action: 'creer',
    id: seance.id,
    donnees: seance,
    modifieLe: new Date().toISOString(),
  });
  await tx.done;
}

export async function listerSites() {
  const sites = await (await ouvrir()).getAll('sites');
  return sites.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
}

export async function listerSeances() {
  return (await (await ouvrir()).getAllFromIndex('seances', 'parDate')).reverse();
}

export async function lireFile() {
  return (await (await ouvrir()).getAll('file')) as OperationEnAttente[];
}

export async function appliquerResultats(
  envoyees: OperationEnAttente[],
  resultats: { statut: string; raison?: string }[],
) {
  const db = await ouvrir();
  const tx = db.transaction('file', 'readwrite');
  envoyees.forEach((operation, i) => {
    const resultat = resultats[i];
    if (!resultat) return;
    if (resultat.statut === 'refusee') {
      tx.store.put({ ...operation, refusee: resultat.raison ?? 'Refusée par le serveur' });
    } else {
      tx.store.delete(operation.numero);
    }
  });
  await tx.done;
}
