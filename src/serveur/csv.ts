import type { ErreurImport, Passage, PassageImporte } from '@/domaine/carnet-csv';
import { nomSecteurGeneral, type TypeSite } from '@/domaine/schemas';
import { operationSchema, type Operation, type Resultat } from '@/domaine/synchro';
import { prisma } from '@/lib/prisma';
import { traiter } from './synchro';

// Toutes les lignes essayées, réussies ou non : de quoi tout retrouver en réimportant le fichier
export async function passagesDe(utilisateurId: string): Promise<Passage[]> {
  const tentatives = await prisma.tentative.findMany({
    where: {
      supprimeLe: null,
      seance: { utilisateurId, supprimeLe: null },
      ligne: { supprimeLe: null },
    },
    orderBy: [{ seance: { date: 'asc' } }, { seance: { creeLe: 'asc' } }, { creeLe: 'asc' }],
    select: {
      essais: true,
      enchainee: true,
      style: true,
      mode: true,
      ressenti: true,
      seance: { select: { date: true } },
      ligne: {
        select: {
          nom: true,
          discipline: true,
          cotation: true,
          longueurs: true,
          couleurPrises: true,
          secteur: { select: { nom: true, site: { select: { nom: true, type: true } } } },
        },
      },
    },
  });

  return tentatives.map(({ seance, ligne, ...tentative }) => ({
    ...tentative,
    date: seance.date.toISOString().slice(0, 10),
    site: ligne.secteur.site.nom,
    typeSite: ligne.secteur.site.type,
    secteur: ligne.secteur.nom,
    ligne: ligne.nom,
    discipline: ligne.discipline,
    cotation: ligne.cotation,
    longueurs: ligne.longueurs,
    prises: ligne.couleurPrises,
  }));
}

export type BilanImport = {
  ajoutes: number;
  requalifies: number;
  dejaLa: number;
  erreurs: ErreurImport[];
};

// Les noms se comparent sans tenir compte de la casse ni des espaces autour
const cle = (nom: string) => nom.trim().toLocaleLowerCase('fr');

type Secteur = { id: string; lignes: Map<string, string> };
type Site = { id: string; type: TypeSite; secteurs: Map<string, Secteur> };
type Seance = { id: string; lignes: Set<string> };

// Chaque passage retrouve son site, son secteur, sa ligne et sa séance par leur nom et leur
// date, et crée ce qui manque. Tout passe par les opérations de la synchro : les mêmes règles
// qu'au téléphone, requalification des styles comprise. Un passage déjà noté (même ligne, même
// séance) est laissé tel quel, un fichier réimporté n'ajoute donc rien.
export async function importerPassages(
  utilisateurId: string,
  passages: PassageImporte[],
): Promise<BilanImport> {
  const sites = await indexDesSites(utilisateurId);
  const seances = await indexDesSeances(utilisateurId);
  const bilan: BilanImport = { ajoutes: 0, requalifies: 0, dejaLa: 0, erreurs: [] };
  const modifieLe = new Date().toISOString();

  // Une création refusée (une ligne sans cotation en falaise, par exemple) laisse le passage
  // de côté, avec la raison du refus
  const creer = async (
    numero: number,
    type: Operation['type'],
    donnees: { id: string } & Record<string, unknown>,
  ): Promise<Resultat | null> => {
    const operation = operationSchema.safeParse({
      type,
      action: 'creer',
      id: donnees.id,
      modifieLe,
      donnees,
    });
    const resultat: Resultat = operation.success
      ? await traiter(utilisateurId, operation.data)
      : { id: donnees.id, statut: 'refusee', raison: operation.error.issues[0].message };
    if (resultat.statut !== 'refusee') return resultat;
    const raison = resultat.raison ?? 'refusé';
    bilan.erreurs.push({ ligne: numero, message: raison[0].toLowerCase() + raison.slice(1) });
    return null;
  };

  // Du plus ancien au plus récent, comme on les a grimpés
  const chronologiques = passages.toSorted((a, b) => a.date.localeCompare(b.date));

  for (const passage of chronologiques) {
    const { numero } = passage;

    let site = sites.get(cle(passage.site));
    if (!site) {
      const id = crypto.randomUUID();
      const type = passage.typeSite ?? (passage.discipline === 'BLOC' ? 'BLOC' : 'FALAISE');
      if (!(await creer(numero, 'site', { id, nom: passage.site, type }))) continue;
      site = { id, type, secteurs: new Map() };
      sites.set(cle(passage.site), site);
    }

    if (!site.secteurs.has(cle(passage.secteur))) {
      // un site neuf reçoit aussi son secteur « Général », comme dans l'app
      const noms =
        site.secteurs.size === 0 && cle(passage.secteur) !== cle(nomSecteurGeneral)
          ? [nomSecteurGeneral, passage.secteur]
          : [passage.secteur];
      for (const nom of noms) {
        const id = crypto.randomUUID();
        if (!(await creer(numero, 'secteur', { id, siteId: site.id, nom }))) break;
        site.secteurs.set(cle(nom), { id, lignes: new Map() });
      }
    }
    const secteur = site.secteurs.get(cle(passage.secteur));
    if (!secteur) continue;

    const cleLigne = `${passage.discipline}:${cle(passage.ligne)}`;
    let ligneId = secteur.lignes.get(cleLigne);
    if (!ligneId && !passage.cotation && site.type !== 'SALLE') {
      bilan.erreurs.push({ ligne: numero, message: 'cotation manquante, obligatoire hors salle' });
      continue;
    }
    if (!ligneId) {
      const id = crypto.randomUUID();
      const ligne = {
        id,
        secteurId: secteur.id,
        nom: passage.ligne,
        discipline: passage.discipline,
        cotation: passage.cotation,
        longueurs: passage.longueurs,
        couleurPrises: passage.prises,
      };
      if (!(await creer(numero, 'ligne', ligne))) continue;
      ligneId = id;
      secteur.lignes.set(cleLigne, id);
    }

    const cleSeance = `${site.id}:${passage.date}`;
    let seance = seances.get(cleSeance);
    if (!seance) {
      const id = crypto.randomUUID();
      if (!(await creer(numero, 'seance', { id, siteId: site.id, date: passage.date }))) continue;
      seance = { id, lignes: new Set() };
      seances.set(cleSeance, seance);
    }

    if (seance.lignes.has(ligneId)) {
      bilan.dejaLa++;
      continue;
    }
    const resultat = await creer(numero, 'tentative', {
      id: crypto.randomUUID(),
      seanceId: seance.id,
      ligneId,
      essais: passage.essais,
      enchainee: passage.enchainee,
      style: passage.style,
      mode: passage.mode,
      ressenti: passage.ressenti,
    });
    if (!resultat) continue;
    seance.lignes.add(ligneId);
    bilan.ajoutes++;
    if (resultat.statut === 'requalifiee') bilan.requalifies++;
  }

  return bilan;
}

async function indexDesSites(utilisateurId: string) {
  const sites = await prisma.site.findMany({
    where: { utilisateurId, supprimeLe: null },
    orderBy: { creeLe: 'asc' },
    select: {
      id: true,
      nom: true,
      type: true,
      secteurs: {
        where: { supprimeLe: null },
        orderBy: { creeLe: 'asc' },
        select: {
          id: true,
          nom: true,
          lignes: {
            where: { supprimeLe: null },
            orderBy: { creeLe: 'asc' },
            select: { id: true, nom: true, discipline: true },
          },
        },
      },
    },
  });

  // Deux sites du même nom : le plus ancien l'emporte, le fichier ne permet pas de les distinguer
  const index = new Map<string, Site>();
  for (const site of sites) {
    if (index.has(cle(site.nom))) continue;
    const secteurs = new Map<string, Secteur>();
    for (const secteur of site.secteurs) {
      if (secteurs.has(cle(secteur.nom))) continue;
      const lignes = new Map<string, string>();
      for (const ligne of secteur.lignes) {
        const cleLigne = `${ligne.discipline}:${cle(ligne.nom)}`;
        if (!lignes.has(cleLigne)) lignes.set(cleLigne, ligne.id);
      }
      secteurs.set(cle(secteur.nom), { id: secteur.id, lignes });
    }
    index.set(cle(site.nom), { id: site.id, type: site.type, secteurs });
  }
  return index;
}

async function indexDesSeances(utilisateurId: string) {
  const seances = await prisma.seance.findMany({
    where: { utilisateurId, supprimeLe: null },
    orderBy: { creeLe: 'asc' },
    select: { id: true, siteId: true, date: true, tentatives: { select: { ligneId: true } } },
  });

  // Deux séances le même jour au même site n'en font qu'une ici : les passages ajoutés vont dans
  // la plus ancienne, et une ligne notée dans l'une ou l'autre compte comme déjà là. Une tentative
  // supprimée occupe encore sa place dans sa séance : elle compte aussi.
  const index = new Map<string, Seance>();
  for (const seance of seances) {
    const cleSeance = `${seance.siteId}:${seance.date.toISOString().slice(0, 10)}`;
    const jour = index.get(cleSeance) ?? { id: seance.id, lignes: new Set<string>() };
    for (const { ligneId } of seance.tentatives) jour.lignes.add(ligneId);
    index.set(cleSeance, jour);
  }
  return index;
}
