#!/usr/bin/env bash
# Backup diário do banco: pg_dump comprimido em /backups, guardado BACKUP_DIAS dias.
# Roda dentro do contêiner "backup" (imagem do Postgres). Restaurar: ver docs/PRODUCAO-DOCKER.md.
set -uo pipefail

fazer_backup() {
  local arquivo="/backups/strike-$(date -u +%Y-%m-%d_%H%M).dump"
  if pg_dump --format=custom --file="$arquivo.tmp" && mv "$arquivo.tmp" "$arquivo"; then
    echo "[backup] ok: $arquivo ($(du -h "$arquivo" | cut -f1))"
  else
    rm -f "$arquivo.tmp"
    echo "[backup] FALHOU em $(date -u)" >&2
  fi
  find /backups -name 'strike-*.dump' -mtime "+${BACKUP_DIAS:-14}" -delete
}

mkdir -p /backups
fazer_backup
while true; do
  agora=$(date -u +%s)
  alvo=$(date -u -d "today ${BACKUP_HORA_UTC:-5}:00" +%s)
  [ "$alvo" -le "$agora" ] && alvo=$(date -u -d "tomorrow ${BACKUP_HORA_UTC:-5}:00" +%s)
  sleep $((alvo - agora))
  fazer_backup
done
