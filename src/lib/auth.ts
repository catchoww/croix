import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP } from 'better-auth/plugins';
import { compteDemo } from './auth-demo';
import { inscriptionsFermees } from './inscriptions';
import { envoyerCode } from './mail';
import { prisma } from './prisma';

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  user: {
    modelName: 'utilisateur',
    // input: false : personne ne se met en lecture seule, ni ne s'en sort, depuis l'API
    additionalFields: { lectureSeule: { type: 'boolean', defaultValue: false, input: false } },
  },
  // on ne se reconnecte pas au pied d'un bloc
  session: { expiresIn: 60 * 60 * 24 * 90 },
  plugins: [
    emailOTP({
      sendVerificationOTP: ({ email, otp }) => envoyerCode(email, otp),
      disableSignUp: inscriptionsFermees(),
    }),
    compteDemo(),
    nextCookies(),
  ],
});
