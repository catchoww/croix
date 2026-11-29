import { headers } from 'next/headers';
import { exporterCarnet } from '@/domaine/carnet-csv';
import { auth } from '@/lib/auth';
import { passagesDe } from '@/serveur/csv';

// Le carnet en CSV, à ouvrir dans un tableur ou à réimporter
export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return new Response(null, { status: 401 });

  const csv = exporterCarnet(await passagesDe(session.user.id));
  const jour = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="croix-carnet-${jour}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
