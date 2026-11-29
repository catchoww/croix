'use server';

import { refresh } from 'next/cache';
import { analyserImport, TAILLE_MAX_IMPORT } from '@/domaine/carnet-csv';
import { importerPassages, type BilanImport } from '@/serveur/csv';
import { refusLectureSeule, utilisateurQuiEcrit } from '@/serveur/session';

export type EtatImport = { erreur?: string; bilan?: BilanImport };

export async function importerCarnet(_etat: EtatImport, formData: FormData): Promise<EtatImport> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };

  const fichier = formData.get('fichier');
  if (!(fichier instanceof File) || fichier.size === 0) return { erreur: 'Choisis un fichier CSV' };
  if (fichier.size > TAILLE_MAX_IMPORT) return { erreur: 'Fichier trop lourd : 2 Mo au plus' };

  // jusqu'à demain en temps universel : il est déjà demain à Tokyo quand on importe le soir
  const limite = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
  const analyse = analyserImport(await fichier.text(), limite);
  if ('erreur' in analyse) return { erreur: analyse.erreur };

  const bilan = await importerPassages(utilisateur.id, analyse.passages);
  refresh();
  return {
    bilan: {
      ...bilan,
      erreurs: [...analyse.erreurs, ...bilan.erreurs].sort((a, b) => a.ligne - b.ligne),
    },
  };
}
