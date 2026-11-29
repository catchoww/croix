import 'dotenv/config';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { FullConfig } from '@playwright/test';
import { prisma } from '@/lib/prisma';
import { preparerCompte } from './compte';

const DUREE_SESSION = 24 * 60 * 60 * 1000;

// Aucune connexion de test n'existe dans l'app : la session est écrite en base, et son cookie
// signé comme le fait Better Auth, avec le même secret que le serveur.
export default async function preparation(config: FullConfig) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error('BETTER_AUTH_SECRET manque pour signer le cookie de session');

  const utilisateur = await preparerCompte();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + DUREE_SESSION);
  await prisma.session.create({
    data: { id: randomUUID(), token, expiresAt, userId: utilisateur.id },
  });
  await prisma.$disconnect();

  const signature = createHmac('sha256', secret).update(token).digest('base64');
  const { baseURL, storageState } = config.projects[0].use;
  const chemin = String(storageState);
  await mkdir(dirname(chemin), { recursive: true });
  await writeFile(
    chemin,
    JSON.stringify({
      cookies: [
        {
          name: 'better-auth.session_token',
          value: encodeURIComponent(`${token}.${signature}`),
          domain: new URL(String(baseURL)).hostname,
          path: '/',
          expires: Math.floor(expiresAt.getTime() / 1000),
          httpOnly: true,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    }),
  );
}
