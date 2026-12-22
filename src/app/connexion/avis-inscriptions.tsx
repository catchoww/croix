import { connection } from 'next/server';
import { inscriptionsFermees } from '@/lib/inscriptions';

// connection() : le réglage se lit sur le serveur qui tourne, pas pendant le build de l'image
export async function AvisInscriptions() {
  await connection();
  if (!inscriptionsFermees()) return null;
  return (
    <p className="text-sm text-gris">
      Les inscriptions sont fermées : seuls les comptes existants reçoivent un code.
    </p>
  );
}
