import { headers } from 'next/headers';
import { NextResponse } from 'next/server';
import { lotSchema } from '@/domaine/synchro';
import { auth } from '@/lib/auth';
import { refusLectureSeule } from '@/serveur/session';
import { donneesDe, refuserLot, traiterLot } from '@/serveur/synchro';

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ erreur: 'Connexion requise' }, { status: 401 });
  }

  const lot = lotSchema.safeParse(await request.json().catch(() => null));
  if (!lot.success) {
    return NextResponse.json({ erreur: 'Lot illisible ou version inconnue' }, { status: 400 });
  }

  if (session.user.lectureSeule) {
    return NextResponse.json(refuserLot(lot.data.operations, refusLectureSeule));
  }
  return NextResponse.json(await traiterLot(session.user.id, lot.data.operations));
}

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ erreur: 'Connexion requise' }, { status: 401 });
  }

  return NextResponse.json(await donneesDe(session.user.id));
}
