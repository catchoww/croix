import type { BetterAuthPlugin } from 'better-auth';
import { APIError, createAuthEndpoint, formCsrfMiddleware } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { emailDemo } from './demo';

// Le compte démo est public : on y entre sans code, et il ne peut rien modifier
export const compteDemo = () =>
  ({
    id: 'compte-demo',
    endpoints: {
      entrerEnDemo: createAuthEndpoint(
        '/demo',
        { method: 'POST', use: [formCsrfMiddleware] },
        async (ctx) => {
          const trouve = await ctx.context.internalAdapter.findUserByEmail(emailDemo);
          // c'est le drapeau en base qui compte : jamais de session sans code sur un compte ordinaire
          if (!trouve || !('lectureSeule' in trouve.user) || trouve.user.lectureSeule !== true) {
            throw new APIError('NOT_FOUND', { message: 'Pas de compte démo sur ce serveur' });
          }
          const session = await ctx.context.internalAdapter.createSession(trouve.user.id);
          await setSessionCookie(ctx, { session, user: trouve.user });
          return ctx.json({ utilisateurId: trouve.user.id });
        },
      ),
    },
  }) satisfies BetterAuthPlugin;
