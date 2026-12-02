# syntax=docker/dockerfile:1.7
#
# Imagens do Strike Portal. Dois alvos:
#   - runner:  o app (servidor Next.js "standalone"), também usado pelo agendador;
#   - migrate: aplica as migrações do banco (prisma migrate deploy) e sai.
# Build: docker build --target runner -t app-strike .
#        docker build --target migrate -t app-strike-migrate .

ARG NODE_IMAGE=node:22-bookworm-slim

# --- dependências (todas, inclusive as de desenvolvimento, para o build) ---
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
# openssl: o Prisma detecta a versão para baixar o motor de migração certo.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# O postinstall roda "prisma generate" (gera src/generated/prisma).
RUN npm ci

# --- build do Next.js em modo standalone ---
FROM deps AS build
COPY . .
# Valores só para o build passar sem banco nem segredos reais; não vão para a imagem final.
ENV BUILD_STANDALONE=1 \
    NEXT_TELEMETRY_DISABLED=1 \
    DATABASE_URL=postgresql://build:build@localhost:5432/build \
    AUTH_SECRET=somente-para-o-build-nao-usar \
    APP_BASE_URL=http://localhost:3000
RUN npx prisma generate && npm run build

# --- migrações: o mínimo para rodar "prisma migrate deploy" ---
FROM deps AS migrate
ENV NODE_ENV=production
USER node
CMD ["npx", "prisma", "migrate", "deploy"]

# --- app ---
FROM ${NODE_IMAGE} AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# Agendador das tarefas diárias (mesma imagem, outro comando) e os horários do vercel.json.
COPY --from=build --chown=node:node /app/scripts/agendador.mjs ./scripts/agendador.mjs
COPY --from=build --chown=node:node /app/vercel.json ./vercel.json
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/saude').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
