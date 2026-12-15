# Záložní cesta mimo Vercel (např. Cloud Run). Při startu proběhnou migrace a demo účty s ukázkovými daty.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/migrations ./migrations
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/lib/demo-accounts.mjs /app/lib/demo-provision.mjs /app/lib/demo-reset.mjs ./lib/
COPY --from=build /app/seed.sql ./seed.sql
COPY --from=build /app/seed/photos ./seed/photos
CMD ["sh", "-c", "node scripts/migrate.mjs && node scripts/demo-setup.mjs && node server.js"]
