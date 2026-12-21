import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
  type IDBPObjectStore,
  type StoreNames,
} from 'idb';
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
type NouveauSecteur = z.infer<typeof secteurSchema>;
// la photo manque sur un secteur créé pendant la séance, ou gardé d'une ancienne version
export type SecteurLocal = NouveauSecteur & Partial<Pick<Donnees['secteurs'][number], 'photo'>>;
export type LigneLocale = Donnees['lignes'][number];
export type NouvelleLigne = z.infer<ReturnType<typeof ligneSchema>>;
export type NouvelleSeance = z.infer<typeof seanceSchema>;
export type SeanceLocale = NouvelleSeance & { creeLe: string };
export type TentativeLocale = Donnees['tentatives'][number];
export type Compte = Donnees['compte'];
// refusée ou requalifiée, l'opération sort de l'envoi et reste affichée jusqu'à ce qu'on l'écarte
type Suivi = { refusee?: string; requalifiee?: string };
export type OperationEnAttente = Operation & Suivi & { numero: number };

interface BaseCroix extends DBSchema {
  sites: { key: string; value: SiteLocal };
  secteurs: { key: string; value: SecteurLocal; indexes: { parSite: string } };
  lignes: { key: string; value: LigneLocale; indexes: { parSecteur: string } };
  seances: { key: string; value: SeanceLocale; indexes: { parDate: string } };
  tentatives: { key: string; value: TentativeLocale };
  file: { key: number; value: Operation & Suivi & { numero?: number } };
  compte: { key: string; value: Compte };
}

type Magasin = 'sites' | 'secteurs' | 'lignes' | 'seances' | 'tentatives';

let base: Promise<IDBPDatabase<BaseCroix>> | undefined;

function ouvrir() {
  base ??= openDB<BaseCroix>('croix', 4, {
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
      if (version < 4) {
        db.createObjectStore('compte');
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
    couleurPrises: null,
    degaines: null,
    longueurs: [],
    photoX: null,
    photoY: null,
    retireeLe: null,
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
  tx.objectStore('tentatives').put(tentative);
  if (action === 'modifier') await oublierModifications(tx.objectStore('file'), tentative.id);
  tx.objectStore('file').add({
    type: 'tentative',
    action,
    id: tentative.id,
    donnees,
    modifieLe: new Date().toISOString(),
  });
  await tx.done;
}

type File = IDBPObjectStore<BaseCroix, ArrayLike<StoreNames<BaseCroix>>, 'file', 'readwrite'>;

// une modification remplace la précédente qui attend encore : le serveur n'a besoin que de la
// dernière version, et la file reste courte après une séance passée hors ligne
async function oublierModifications(file: File, id: string) {
  for (const operation of (await file.getAll()) as OperationEnAttente[]) {
    if (operation.id === id && operation.action === 'modifier' && estEnAttente(operation)) {
      await file.delete(operation.numero);
    }
  }
}

export async function modifierSeance(seance: SeanceLocale) {
  const { creeLe, ...donnees } = seance;
  const db = await ouvrir();
  const tx = db.transaction(['seances', 'file'], 'readwrite');
  tx.objectStore('seances').put({ ...donnees, creeLe });
  await oublierModifications(tx.objectStore('file'), seance.id);
  tx.objectStore('file').add({
    type: 'seance',
    action: 'modifier',
    id: seance.id,
    donnees,
    modifieLe: new Date().toISOString(),
  });
  await tx.done;
}

// Le serveur supprime aussi les tentatives de la séance : une seule opération suffit
export async function supprimerSeance(id: string) {
  const db = await ouvrir();
  const tx = db.transaction(['seances', 'tentatives', 'file'], 'readwrite');
  tx.objectStore('seances').delete(id);
  const tentatives = tx.objectStore('tentatives');
  for (const tentative of await tentatives.getAll()) {
    if (tentative.seanceId === id) await tentatives.delete(tentative.id);
  }
  await oublierModifications(tx.objectStore('file'), id);
  tx.objectStore('file').add({
    type: 'seance',
    action: 'supprimer',
    id,
    modifieLe: new Date().toISOString(),
  });
  await tx.done;
}

// La création reste dans la file même si elle n'est pas encore partie : elle est peut-être
// en cours d'envoi, et le serveur traite la suppression après elle
export async function supprimerTentative(id: string) {
  const db = await ouvrir();
  const tx = db.transaction(['tentatives', 'file'], 'readwrite');
  tx.objectStore('tentatives').delete(id);
  await oublierModifications(tx.objectStore('file'), id);
  tx.objectStore('file').add({
    type: 'tentative',
    action: 'supprimer',
    id,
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

// La copie du serveur remplace celle du téléphone : ce qui a été supprimé ailleurs disparaît.
// Ce qui attend dans la file est plus récent et reste tel quel, création pas encore envoyée comprise.
export async function enregistrerDonnees(donnees: Donnees) {
  const db = await ouvrir();
  const magasins: Magasin[] = ['sites', 'secteurs', 'lignes', 'seances', 'tentatives'];
  const tx = db.transaction([...magasins, 'file', 'compte'], 'readwrite');
  const file = (await tx.objectStore('file').getAll()) as OperationEnAttente[];
  const enAttente = new Set(file.filter(estEnAttente).map((operation) => operation.id));

  async function remplacer<M extends Magasin>(magasin: M, copies: BaseCroix[M]['value'][]) {
    const store = tx.objectStore(magasin);
    const recues = new Set(copies.map((copie) => copie.id));
    for (const id of await store.getAllKeys()) {
      if (!recues.has(id) && !enAttente.has(id)) await store.delete(id);
    }
    for (const copie of copies) {
      if (!enAttente.has(copie.id)) await store.put(copie);
    }
  }

  await remplacer('sites', donnees.sites);
  await remplacer('secteurs', donnees.secteurs);
  await remplacer('lignes', donnees.lignes);
  await remplacer('seances', donnees.seances);
  await remplacer('tentatives', donnees.tentatives);
  await tx.objectStore('compte').put(donnees.compte, 'actuel');
  await tx.done;
}

export async function lireCompte() {
  return (await ouvrir()).get('compte', 'actuel');
}

// File comprise : rien ne doit partir au nom du compte suivant
export async function oublierTout() {
  const db = await ouvrir();
  const magasins = [...db.objectStoreNames];
  const tx = db.transaction(magasins, 'readwrite');
  await Promise.all(magasins.map((magasin) => tx.objectStore(magasin).clear()));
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
