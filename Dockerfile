FROM node:24.21.0-alpine AS base
WORKDIR /app

# Toutes les dépendances, celles de dev comprises : le build et la migration en ont besoin.
# postinstall génère le client Prisma, d'où le schéma copié avant npm ci.
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

FROM deps AS build
COPY . .
# Next évalue les routes pendant le build et Better Auth réclame alors un secret. Celui-ci ne sert
# qu'à cette commande : le vrai arrive à l'exécution par .env.production.
RUN STANDALONE=1 \
    BETTER_AUTH_SECRET=secret-du-build-jamais-utilise-ensuite \
    BETTER_AUTH_URL=http://localhost:3000 \
    npm run build

# Lancé avant l'app : la sortie standalone n'embarque pas la CLI Prisma
FROM build AS migration
CMD ["npx", "prisma", "migrate", "deploy"]

FROM base AS app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
