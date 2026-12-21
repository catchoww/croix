import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

// Vérification rapide sur la présence du cookie : chaque page relit la session côté serveur
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL('/connexion', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    // s/ : les séances partagées par lien, ouvertes sans compte
    '/((?!api|connexion|_next|favicon.ico|manifest.webmanifest|icons|topos|serwist|hors-ligne|seance|s/).*)',
  ],
};
