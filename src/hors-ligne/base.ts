import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { z } from 'zod';
import {
  nomSecteurGeneral,
  type seanceSchema,
  type secteurSchema,
  type siteSchema,
} from '@/domaine/schemas';
import type { Operation } from '@/domaine/synchro';
import type { Donnees } from '@/serveur/synchro';

export type SiteLocal = z.infer<typeof siteSchema>;
export type SecteurLocal = z.infer<typeof secteurSchema>;
export type LigneLocale = Donnees['lignes'][number];
export type SeanceLocale = z.infer<typeof seanceSchema>;
export type OperationEnAttente = Operation & { numero: number; refusee?: string };

interface BaseCroix extends DBSchema {
  sites: { key: string; value: SiteLocal };
  secteurs: { key: string; value: SecteurLocal; indexes: { parSite: string } };
  lignes: { key: string; value: LigneLocale; indexes: { parSecteur: string } };
  seances: { key: string; value: SeanceLocale; indexes: { parDate: string } };
  file: { key: number; value: Omit<OperationEnAttente, 'numero'> & { numero?: number } };
}

let base: Promise<IDBPDatabase<BaseCroix>> | undefined;

function ouvrir() {
  base ??= openDB<BaseCroix>('croix', 2, {
    upgrade(db, version) {
      if (version < 1) {
        db.createObjectStore('sites', { keyPath: 'id' });
        db.createObjectStore('seances', { keyPath: 'id' }).createIndex('parDate', 'date');
        db.createObjectStore('file', { keyPath: 'numero', autoIncrement: true });
      }
      if (version < 2) {
        db.createObjectStore('secteurs', { keyPath: 'id' }).createIndex('parSite', 'siteId');
        db.createObjectStore('lignes', { keyPath: 'id' }).createIndex('parSecteur', 'secteurId');
      }
    },
  });
  return base;
}

export async function creerSite(site: SiteLocal) {
  const general = { id: crypto.randomUUID(), siteId: site.id, nom: nomSecteurGeneral };
  const modifieLe = new Date().toISOString();
  const db = await ouvrir();
  const tx = db.transaction(['sites', 'secteurs', 'file'], 'readwrite');
  tx.objectStore('sites').put(site);
  tx.objectStore('secteurs').put(general);
  tx.objectStore('file').add({
    type: 'site',
    action: 'creer',
    id: site.id,
    donnees: site,
    modifieLe,
  });
  tx.objectStore('file').add({
    type: 'secteur',
    action: 'creer',
    id: general.id,
    donnees: general,
    modifieLe,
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

export function estEnAttente(operation: OperationEnAttente) {
  return !operation.refusee;
}

// Ce qui attend dans la file est plus récent que la copie du serveur : le téléphone garde sa version.
// put n'efface rien, une création pas encore envoyée reste en place.
export async function enregistrerDonnees(donnees: Donnees) {
  const db = await ouvrir();
  const tx = db.transaction(['sites', 'secteurs', 'lignes', 'seances', 'file'], 'readwrite');
  const file = (await tx.objectStore('file').getAll()) as OperationEnAttente[];
  const enAttente = new Set(file.filter(estEnAttente).map((operation) => operation.id));
  const aJour = <T extends { id: string }>(copies: T[]) =>
    copies.filter((copie) => !enAttente.has(copie.id));

  aJour(donnees.sites).forEach((site) => tx.objectStore('sites').put(site));
  aJour(donnees.secteurs).forEach((secteur) => tx.objectStore('secteurs').put(secteur));
  aJour(donnees.lignes).forEach((ligne) => tx.objectStore('lignes').put(ligne));
  aJour(donnees.seances).forEach((seance) => tx.objectStore('seances').put(seance));
  await tx.done;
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
