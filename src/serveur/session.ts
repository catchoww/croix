import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';

export async function utilisateurConnecte() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect('/connexion');
  return session.user;
}

export const refusLectureSeule = 'Le compte démo est en lecture seule';

// Pour écrire : null quand le compte ne peut rien modifier, comme le compte démo
export async function utilisateurQuiEcrit() {
  const utilisateur = await utilisateurConnecte();
  return utilisateur.lectureSeule ? null : utilisateur;
}
