'use server';

import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { nouveauJeton } from '@/serveur/partage';
import { refusLectureSeule, utilisateurConnecte, utilisateurQuiEcrit } from '@/serveur/session';

export type EtatPartage = { jeton: string | null } | { erreur: string };

const pasEncoreEnvoyee =
  'La séance n’est pas encore sur le serveur : elle se partage une fois envoyée.';

// La séance du grimpeur, si le serveur l'a déjà reçue
function seanceDe(utilisateurId: string, seanceId: unknown) {
  const id = z.uuid().safeParse(seanceId);
  if (!id.success) return null;
  return prisma.seance.findFirst({
    where: { id: id.data, utilisateurId, supprimeLe: null },
    select: { id: true, partage: { select: { jeton: true } } },
  });
}

export async function lirePartage(seanceId: string): Promise<EtatPartage> {
  const utilisateur = await utilisateurConnecte();
  const seance = await seanceDe(utilisateur.id, seanceId);
  if (!seance) return { erreur: pasEncoreEnvoyee };
  return { jeton: seance.partage?.jeton ?? null };
}

// Un seul lien par séance : partager deux fois redonne le même
export async function partagerSeance(seanceId: string): Promise<EtatPartage> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const seance = await seanceDe(utilisateur.id, seanceId);
  if (!seance) return { erreur: pasEncoreEnvoyee };

  const { jeton } = await prisma.partage.upsert({
    where: { seanceId: seance.id },
    create: { jeton: nouveauJeton(), seanceId: seance.id },
    update: {},
    select: { jeton: true },
  });
  return { jeton };
}

// Le lien cesse aussitôt de marcher. Repartager en donne un nouveau.
export async function arreterPartage(seanceId: string): Promise<EtatPartage> {
  const utilisateur = await utilisateurQuiEcrit();
  if (!utilisateur) return { erreur: refusLectureSeule };
  const seance = await seanceDe(utilisateur.id, seanceId);
  if (!seance) return { erreur: pasEncoreEnvoyee };

  await prisma.partage.deleteMany({ where: { seanceId: seance.id } });
  return { jeton: null };
}
