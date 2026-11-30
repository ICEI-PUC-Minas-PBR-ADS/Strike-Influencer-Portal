# Roteiro de deploy — Blocos A, B e C (06/10/2026)

Cada Pull Request mergeado na `main` publica sozinho, e o build da Vercel roda
`npx prisma migrate deploy` antes do `next build`. Por isso as migrações de cada bloco entram
em produção **no merge do PR**. Siga a ordem abaixo, um PR por vez.

**Antes de cada merge: backup.** No Neon, crie um branch do banco de produção (Branches > New
branch, a partir de `main`): é uma cópia instantânea para voltar se algo der errado.

## PR A — `bloco-a/correcoes`

Migrações (só acrescentam; nada é apagado):

| ordem | migração | o que faz | risco |
|---|---|---|---|
| 1 | `20261006120000_email_do_influenciador_normalizado` | `CHECK (email = lower(btrim(email))) NOT VALID` | Nenhum no deploy (não confere linhas antigas). Ver nota abaixo. |
| 2 | `20261006120100_pedido_estornado_em` | coluna opcional `Order.reversedAt` | Nenhum. |

E-mails já gravados fora do padrão. Os scripts são SQL puro e podem ser colados no console SQL
do Neon:

1. **Antes do merge**, rode `scripts/sql/normalizar-emails-1-relatorio.sql` (só leitura).
   - Primeira tabela: **colisões** (cadastros que viram o mesmo e-mail). Leve para o grupo
     decidir; nada é mesclado sozinho.
   - Segunda tabela: o que será corrigido automaticamente.
2. **Antes do merge**, rode `scripts/sql/normalizar-emails-2-aplicar.sql` (idempotente). Assim
   ninguém fica sem conseguir entrar entre o deploy e o backfill.
3. Faça o merge do PR A (deploy).
4. Quando o passo 1 não listar mais colisões, rode `scripts/sql/normalizar-emails-3-validar.sql`.
   Se ainda houver e-mail fora do padrão, o comando falha sem mudar nada.

Nota: enquanto uma linha em colisão continuar fora do padrão, qualquer `UPDATE` nela (ativar,
desativar, editar) falha pela restrição. Resolva as colisões antes de mexer nesses cadastros.

## PR B — `bloco-b/seguranca`

| ordem | migração | o que faz | risco |
|---|---|---|---|
| 3 | `20261006120200_token_de_login_com_hash` | **apaga os tokens de login existentes**, troca `token` por `tokenHash` | Quem tinha um link recebido nos últimos 15 min precisa pedir outro. |
| 4 | `20261006120300_versao_de_sessao_do_influenciador` | coluna `Influencer.sessionVersion` (padrão 1) | Nenhum: cookies atuais continuam valendo. |

Configuração na Vercel (Settings > Environment Variables):

- `CRON_SECRET`: já existe; a rota nova `/api/cron/limpar-tentativas` usa o mesmo segredo.
  Depois do deploy, confira em **Cron Jobs** que são **quatro** agendamentos.
- `ENABLE_SHOPIFY_OAUTH`: **não cadastrar** em produção. Só se for refazer o fluxo OAuth do
  Shopify: cadastrar `true`, publicar, fazer o fluxo e apagar a variável.

E-mails já enviados com o link antigo (`/api/login/verify?token=...`) passam a levar à página
intermediária e, como os tokens foram apagados, mostram "Link vencido ou já usado".

## PR C — `bloco-c/lgpd`

| ordem | migração | o que faz | risco |
|---|---|---|---|
| 5 | `20261006120400_consentimento_de_privacidade` | colunas opcionais `privacyConsentAt`, `privacyPolicyVersion` | Nenhum. |
| 6 | `20261006120500_indices_compostos` | dois índices novos | Trava escritas em `Order` e `ClickEvent` enquanto cria (instantâneo no volume atual). |

Antes de divulgar a inscrição para o público: aprovar o texto de `/privacidade` com o jurídico.

## Reverter

Cada `migration.sql` traz no cabeçalho o SQL para desfazer. O Prisma não tem migração "para
baixo": para voltar um bloco, restaure o branch de backup do Neon ou rode o SQL de reversão e
apague a linha correspondente em `_prisma_migrations`.
