#!/usr/bin/env bash
# Build na Vercel (vercel.json → buildCommand).
#
# Migrações do banco só rodam em PRODUÇÃO. Um preview (o deploy de cada PR)
# não pode aplicar migrações de um código que ainda nem foi aprovado no banco
# de produção, caso as variáveis do banco tenham ficado valendo para todos os
# ambientes. Quando o preview tem banco próprio (integração Neon criando um
# branch por preview), defina MIGRAR_EM_PREVIEW=true no ambiente Preview.
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ] || [ "${MIGRAR_EM_PREVIEW:-}" = "true" ]; then
  echo "Aplicando migrações (VERCEL_ENV=${VERCEL_ENV:-indefinido})."
  npx prisma migrate deploy
else
  echo "Migrações puladas (VERCEL_ENV=${VERCEL_ENV:-indefinido}). Preview com banco próprio: MIGRAR_EM_PREVIEW=true."
fi

# Compila sempre do zero. A Vercel restaura o cache do build anterior e o
# Turbopack reaproveitou um globals.css antigo: o CSS publicado saiu com as
# cores e regras velhas, apesar de o código novo estar no deploy. Custa uns
# segundos a mais por build e evita publicar visual desatualizado.
rm -rf .next/cache node_modules/.cache

npm run build
