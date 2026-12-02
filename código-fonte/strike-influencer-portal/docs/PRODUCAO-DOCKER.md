# Produção em contêineres (VPS)

O portal inteiro roda em contêineres Docker numa VPS: app, banco Postgres, migrações, tarefas
diárias, backup diário e HTTPS automático. Cada atualização da `main` que passa nos testes é
publicada sozinha na VPS pelo GitHub Actions. O site de testes na Vercel continua como
homologação.

```
Internet ──► caddy (HTTPS, portas 80/443) ──► app (Next.js) ──► db (Postgres 17)
                                               ▲                 ▲
                              agendador ───────┘     backup ─────┘ (pg_dump diário)
             migrate (roda a cada deploy, antes do app subir)
```

## O que vocês precisam

- **Uma VPS** com Ubuntu 24.04, 2 vCPU e 2 GB de RAM ou mais, de preferência em São Paulo.
- **Um domínio** apontando para o IP da VPS (registro A), ex. `parceiros.strikeco.com.br`. Sem
  domínio dá para começar com o endereço `<IP-com-hífens>.sslip.io`, que também recebe HTTPS.
- **Acesso de administrador ao repositório** no GitHub, para cadastrar 4 segredos.

## 1. Preparar a VPS (uma vez, uns 5 minutos)

1. No GitHub, abra `deploy/instalar-vps.sh`, clique em **Raw** e copie o conteúdo (o repositório é
   privado, então a VPS não consegue baixar sozinha).
2. Entre na VPS como root (`ssh root@<IP>`), crie o arquivo com `nano instalar-vps.sh`, cole e
   salve.
3. Rode, trocando pelo seu domínio:

```bash
bash instalar-vps.sh parceiros.strikeco.com.br
```

O script instala o Docker, liga o firewall (portas 22, 80 e 443), cria 2 GB de swap, liga as
atualizações automáticas de segurança, cria o usuário `deploy` e a pasta `/opt/strike` com o
`.env` e **segredos novos gerados na própria VPS** (banco, sessão, cron, senha inicial). No fim
ele imprime os 4 segredos do passo 2. Pode rodar de novo sem estragar nada.

## 2. Cadastrar os segredos no GitHub

Repositório → **Settings → Secrets and variables → Actions → New repository secret**:

| Segredo | Valor (o script imprime) |
| --- | --- |
| `VPS_HOST` | IP da VPS |
| `VPS_USER` | `deploy` |
| `VPS_SSH_KEY` | A chave privada inteira, da linha `BEGIN` até `END` |
| `VPS_KNOWN_HOSTS` | As linhas de identificação da VPS |

## 3. Publicar

GitHub → **Actions → Contêiner → Run workflow** (branch `main`). O workflow constrói as imagens,
roda a suíte completa contra elas, envia para a VPS, aplica as migrações, sobe tudo e confere
`https://<domínio>/api/saude`. Daí em diante, cada merge na `main` publica sozinho.

## 4. Primeiro acesso

1. Na VPS: `grep ADMIN_PASSWORD /opt/strike/.env` mostra a senha inicial.
2. Abra `https://<domínio>/admin/login`, entre com **o seu e-mail** e essa senha: esse login
   cria a conta de dono. Troque a senha em **Meu perfil** e crie os gestores.
3. Até a Yampi ser configurada o sistema fica em modo demonstração, mas o botão "Carregar dados
   de demonstração" (que apaga o banco) não aparece: `BLOQUEAR_SEMEADURA_DEMO=true`.

## 5. Ligar as integrações

Edite `/opt/strike/.env` na VPS (`sudo -u deploy nano /opt/strike/.env`), preencha as variáveis
da Yampi, Shopify e Resend (como obter: `docs/PRODUCAO-VERCEL.md`, seção 3) e aplique:

```bash
cd /opt/strike && sudo -u deploy docker compose up -d
```

O webhook da Yampi vai para `https://<domínio>/api/webhooks/yampi`.

## Operação do dia a dia

| Tarefa | Comando (na VPS, em `/opt/strike`, como `deploy`) |
| --- | --- |
| Ver o que está rodando | `docker compose ps` |
| Logs do app | `docker compose logs -f app` |
| Logs das tarefas diárias | `docker compose logs agendador` |
| Reiniciar o app | `docker compose restart app` |
| Voltar para uma versão anterior | No `.env`, `IMAGE_TAG=<SHA do commit>`; depois `docker compose up -d` |
| Listar backups | `docker compose exec backup ls -lh /backups` |
| Copiar um backup para fora | `docker compose cp backup:/backups/<arquivo>.dump .` |

**Restaurar um backup** (apaga o banco atual e põe o do arquivo):

```bash
docker compose stop app agendador
docker compose exec -T backup pg_restore --clean --if-exists -d strike /backups/<arquivo>.dump
docker compose start app agendador
```

Os backups ficam na própria VPS. Para se proteger de perder a VPS inteira, copie um backup por
semana para fora dela (um drive da empresa, por exemplo).

## Segurança

- Segredos só no `/opt/strike/.env` da VPS (permissão 600); nunca no GitHub.
- O GitHub Actions entra na VPS com uma chave própria, usuário `deploy`, e confere a identidade da
  VPS (`VPS_KNOWN_HOSTS`).
- As imagens ficam privadas no GitHub (ghcr.io); a VPS faz login só durante cada deploy.
- O app roda sem privilégios de root; o banco não é exposto para fora da VPS.
- Recomendado: desligar o login por senha no SSH da VPS depois de confirmar o acesso por chave.
