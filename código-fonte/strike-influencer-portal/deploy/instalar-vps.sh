#!/usr/bin/env bash
# Prepara uma VPS Ubuntu 24.04 recém-criada para o Strike Portal em contêineres.
#
# Uso (como root, na VPS):   bash instalar-vps.sh parceiros.strikeco.com.br
# Sem domínio ainda:         bash instalar-vps.sh        (usa <IP>.sslip.io, com HTTPS também)
#
# O que faz: atualizações automáticas de segurança, Docker, firewall (22/80/443),
# swap de 2 GB, usuário "deploy" para o GitHub Actions publicar, a pasta
# /opt/strike e o .env com segredos novos gerados AQUI (nunca passam pelo GitHub).
# Pode rodar de novo sem estragar nada: não sobrescreve um .env que já exista.
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then echo "Rode como root (sudo bash $0 ...)"; exit 1; fi

IP=$(curl -fsS4 https://api.ipify.org || hostname -I | awk '{print $1}')
DOMINIO="${1:-${IP//./-}.sslip.io}"
PASTA=/opt/strike
USUARIO=deploy

echo "==> Atualizações do sistema e pacotes básicos"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q ca-certificates curl openssl ufw unattended-upgrades
dpkg-reconfigure -f noninteractive unattended-upgrades

echo "==> Docker"
if ! command -v docker > /dev/null; then
  curl -fsSL https://get.docker.com | sh
fi
systemctl enable --now docker

echo "==> Swap de 2 GB (folga de memória para o banco e o app)"
if ! swapon --show | grep -q /swapfile; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  grep -q '^/swapfile' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "==> Firewall: SSH, HTTP e HTTPS"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

echo "==> Usuário $USUARIO (o GitHub Actions entra por ele para publicar)"
id "$USUARIO" > /dev/null 2>&1 || useradd -m -s /bin/bash "$USUARIO"
usermod -aG docker "$USUARIO"
install -d -m 700 -o "$USUARIO" -g "$USUARIO" "/home/$USUARIO/.ssh"
CHAVE=/root/strike-deploy-key
if [ ! -f "$CHAVE" ]; then
  ssh-keygen -t ed25519 -N "" -C "github-actions-strike" -f "$CHAVE" > /dev/null
fi
grep -qF "$(cat "$CHAVE.pub")" "/home/$USUARIO/.ssh/authorized_keys" 2>/dev/null \
  || cat "$CHAVE.pub" >> "/home/$USUARIO/.ssh/authorized_keys"
chown "$USUARIO:$USUARIO" "/home/$USUARIO/.ssh/authorized_keys"
chmod 600 "/home/$USUARIO/.ssh/authorized_keys"

echo "==> Pasta $PASTA e configuração"
install -d -m 750 -o "$USUARIO" -g "$USUARIO" "$PASTA"
if [ ! -f "$PASTA/.env" ]; then
  umask 077
  cat > "$PASTA/.env" <<ENV
# Gerado por instalar-vps.sh em $(date -u +%Y-%m-%d). Modelo comentado: deploy/exemplo.env
DOMINIO=$DOMINIO
APP_BASE_URL=https://$DOMINIO
POSTGRES_DB=strike
POSTGRES_USER=strike
POSTGRES_PASSWORD=$(openssl rand -hex 24)
AUTH_SECRET=$(openssl rand -base64 32)
CRON_SECRET=$(openssl rand -hex 32)
ADMIN_PASSWORD=$(openssl rand -hex 12)
BLOQUEAR_SEMEADURA_DEMO=true
INFLUENCER_CONTENT_ENABLED=
YAMPI_ALIAS=
YAMPI_USER_TOKEN=
YAMPI_SECRET_KEY=
YAMPI_WEBHOOK_SECRET=
SHOPIFY_STORE_DOMAIN=
SHOPIFY_CLIENT_ID=
SHOPIFY_CLIENT_SECRET=
SHOPIFY_ADMIN_ACCESS_TOKEN=
ENABLE_SHOPIFY_OAUTH=
RESEND_API_KEY=
EMAIL_FROM=
BACKUP_DIAS=14
BACKUP_HORA_UTC=5
IMAGE_TAG=latest
ENV
  chown "$USUARIO:$USUARIO" "$PASTA/.env"
  echo "    .env criado com segredos novos."
else
  echo "    .env já existia: mantido como está."
fi

cat <<FIM

================================================================
 VPS pronta. Falta só cadastrar 4 segredos no GitHub:
 Repositório APP-STRIKE- → Settings → Secrets and variables → Actions → New repository secret

   VPS_HOST         $IP
   VPS_USER         $USUARIO
   VPS_KNOWN_HOSTS  (as 3 linhas abaixo, inteiras)
$(ssh-keyscan -t ed25519,ecdsa,rsa localhost 2>/dev/null | sed "s/^localhost/$IP/" | sed 's/^/                    /')
   VPS_SSH_KEY      (todo o bloco abaixo, das linhas BEGIN até END)
$(cat "$CHAVE")

 Depois: GitHub → Actions → "Contêiner" → Run workflow (branch main).
 Em ~5 minutos o portal estará em https://$DOMINIO

 Senha do primeiro login em https://$DOMINIO/admin/login:
   grep ADMIN_PASSWORD $PASTA/.env
 (entre com o seu e-mail e essa senha; troque depois em "Meu perfil")

 O domínio precisa apontar para $IP (registro A) ANTES do primeiro deploy,
 senão o certificado HTTPS não é emitido.
================================================================
FIM
