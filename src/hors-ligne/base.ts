import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { z } from 'zod';
import type { Discipline } from '@/domaine/cotations';
import {
  nomSecteurGeneral,
  tentativeSchema,
  type ligneSchema,
  type seanceSchema,
  type secteurSchema,
  type siteSchema,
} from '@/domaine/schemas';
import type { Operation } from '@/domaine/synchro';
import type { Donnees } from '@/serveur/synchro';

export type SiteLocal = z.infer<typeof siteSchema>;
export type SecteurLocal = z.infer<typeof secteurSchema>;
export type LigneLocale = Donnees['lignes'][number];
export type NouvelleLigne = z.infer<ReturnType<typeof ligneSchema>>;
export type NouvelleSeance = z.infer<typeof seanceSchema>;
export type SeanceLocale = NouvelleSeance & { creeLe: string };
export type TentativeLocale = Donnees['tentatives'][number];
// refusée ou requalifiée, l'opération sort de l'envoi et reste affichée jusqu'à ce qu'on l'écarte
export type OperationEnAttente = Operation & {
  numero: number;
  refusee?: string;
  requalifiee?: string;
};

interface BaseCroix extends DBSchema {
  sites: { key: string; value: SiteLocal };
  secteurs: { key: string; value: SecteurLocal; indexes: { parSite: string } };
  lignes: { key: string; value: LigneLocale; indexes: { parSecteur: string } };
  seances: { key: string; value: SeanceLocale; indexes: { parDate: string } };
  tentatives: { key: string; value: TentativeLocale };
  file: { key: number; value: Omit<OperationEnAttente, 'numero'> & { numero?: number } };
}

let base: Promise<IDBPDatabase<BaseCroix>> | undefined;

function ouvrir() {
  base ??= openDB<BaseCroix>('croix', 3, {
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
      if (version < 3) {
        db.createObjectStore('tentatives', { keyPath: 'id' });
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

export async function creerSeance(seance: NouvelleSeance) {
  const modifieLe = new Date().toISOString();
  const db = await ouvrir();
  const tx = db.transaction(['seances', 'file'], 'readwrite');
  tx.objectStore('seances').put({ ...seance, creeLe: modifieLe });
  tx.objectStore('file').add({
    type: 'seance',
    action: 'creer',
    id: seance.id,
    donnees: seance,
    modifieLe,
  });
  await tx.done;
}

// Ligne créée pendant la séance, sans ses détails : ils se complètent depuis la page du site
export function versLigneLocale(ligne: NouvelleLigne): LigneLocale {
  return {
    hauteur: null,
    departAssis: false,
    circuitCouleur: null,
    circuitNumero: null,
    degaines: null,
    ...ligne,
  };
}

// Un site encore sans secteur reçoit le sien dans la même écriture
export async function creerLigne(ligne: NouvelleLigne, secteur?: SecteurLocal) {
  const modifieLe = new Date().toISOString();
  const db = await ouvrir();
  const tx = db.transaction(['secteurs', 'lignes', 'file'], 'readwrite');
  if (secteur) {
    tx.objectStore('secteurs').put(secteur);
    tx.objectStore('file').add({
      type: 'secteur',
      action: 'creer',
      id: secteur.id,
      donnees: secteur,
      modifieLe,
    });
  }
  tx.objectStore('lignes').put(versLigneLocale(ligne));
  tx.objectStore('file').add({
    type: 'ligne',
    action: 'creer',
    id: ligne.id,
    donnees: ligne,
    modifieLe,
  });
  await tx.done;
}

// Chaque essai noté réécrit la tentative : seule sa dernière modification attend dans la file.
// La création y reste, sans elle le serveur ne connaîtrait pas la tentative.
export async function enregistrerTentative(
  tentative: TentativeLocale,
  discipline: Discipline,
  action: 'creer' | 'modifier',
) {
  const donnees = tentativeSchema(discipline).parse(tentative);
  const db = await ouvrir();
  const tx = db.transaction(['tentatives', 'file'], 'readwrite');
  const file = tx.objectStore('file');
  tx.objectStore('tentatives').put(tentative);
  if (action === 'modifier') {
    for (const operation of (await file.getAll()) as OperationEnAttente[]) {
      if (
        operation.id === tentative.id &&
        operation.action === 'modifier' &&
        estEnAttente(operation)
      ) {
        file.delete(operation.numero);
      }
    }
  }
  file.add({
    type: 'tentative',
    action,
    id: tentative.id,
    donnees,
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

export async function listerTentatives() {
  return (await ouvrir()).getAll('tentatives');
}

// Tout ce que l'écran de saisie affiche, lu dans une seule transaction
export async function lireSeance(id: string) {
  const db = await ouvrir();
  const tx = db.transaction(['sites', 'secteurs', 'lignes', 'seances', 'tentatives']);
  const seance = await tx.objectStore('seances').get(id);
  if (!seance) return null;

  const [site, secteurs, lignes, seances, tentatives] = await Promise.all([
    tx.objectStore('sites').get(seance.siteId),
    tx.objectStore('secteurs').index('parSite').getAll(seance.siteId),
    tx.objectStore('lignes').getAll(),
    tx.objectStore('seances').getAll(),
    tx.objectStore('tentatives').getAll(),
  ]);
  if (!site) return null;

  const secteursDuSite = new Set(secteurs.map((secteur) => secteur.id));
  const lignesDuSite = lignes.filter((ligne) => secteursDuSite.has(ligne.secteurId));
  const idsLignes = new Set(lignesDuSite.map((ligne) => ligne.id));
  const general = (secteur: SecteurLocal) => (secteur.nom === nomSecteurGeneral ? 0 : 1);
  return {
    seance,
    site,
    // le secteur Général d'abord, c'est celui où vont les lignes sans secteur précis
    secteurs: secteurs.sort((a, b) => general(a) - general(b) || a.nom.localeCompare(b.nom, 'fr')),
    lignes: lignesDuSite,
    seances,
    tentatives: tentatives.filter((tentative) => idsLignes.has(tentative.ligneId)),
  };
}

export type SeanceLue = NonNullable<Awaited<ReturnType<typeof lireSeance>>>;

export function estEnAttente(operation: OperationEnAttente) {
  return !operation.refusee && !operation.requalifiee;
}

// Ce qui attend dans la file est plus récent que la copie du serveur : le téléphone garde sa version.
// put n'efface rien, une création pas encore envoyée reste en place.
export async function enregistrerDonnees(donnees: Donnees) {
  const db = await ouvrir();
  const tx = db.transaction(
    ['sites', 'secteurs', 'lignes', 'seances', 'tentatives', 'file'],
    'readwrite',
  );
  const file = (await tx.objectStore('file').getAll()) as OperationEnAttente[];
  const enAttente = new Set(file.filter(estEnAttente).map((operation) => operation.id));
  const aJour = <T extends { id: string }>(copies: T[]) =>
    copies.filter((copie) => !enAttente.has(copie.id));

  aJour(donnees.sites).forEach((site) => tx.objectStore('sites').put(site));
  aJour(donnees.secteurs).forEach((secteur) => tx.objectStore('secteurs').put(secteur));
  aJour(donnees.lignes).forEach((ligne) => tx.objectStore('lignes').put(ligne));
  aJour(donnees.seances).forEach((seance) => tx.objectStore('seances').put(seance));
  aJour(donnees.tentatives).forEach((tentative) => tx.objectStore('tentatives').put(tentative));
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
    } else if (resultat.statut === 'requalifiee') {
      tx.store.put({ ...operation, requalifiee: resultat.raison ?? 'Croix requalifiée' });
    } else {
      tx.store.delete(operation.numero);
    }
  });
  await tx.done;
}

export async function ecarter(numero: number) {
  await (await ouvrir()).delete('file', numero);
}
