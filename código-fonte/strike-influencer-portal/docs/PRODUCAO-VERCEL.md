# Produção na conta nova da Vercel

Passo a passo para colocar o portal no ar, com dados reais, na conta da Vercel criada para a
Strike. Leva cerca de 40 minutos, mais o tempo de pegar as credenciais da Yampi, da Shopify e do
Resend. O projeto de testes (Vercel do Matheus, banco `app-strike-testes`, modo demonstração)
continua existindo como ambiente de homologação.

## 0. Antes de começar

- **Plano Pro.** Pelas regras da Vercel, o plano gratuito (Hobby) é só para uso pessoal e não
  comercial; o portal serve às vendas de uma marca, então precisa do **Pro**
  (<https://vercel.com/docs/limits/fair-use-guidelines>). O Pro também libera crons mais
  frequentes e mais de um membro no time.
- **Segredos novos.** Nada do ambiente de testes é reaproveitado: `AUTH_SECRET`, `CRON_SECRET` e
  `ADMIN_PASSWORD` são gerados de novo, e o banco é outro.
- **Região.** Banco e funções em **São Paulo**, perto dos influenciadores e da equipe.

## 1. Conta e repositório

1. Crie o time na Vercel com um e-mail da Strike e ative o plano Pro.
2. **Add New → Project → Import Git Repository**. Na tela do GitHub, instale o app da Vercel só no
   repositório `MatheusMachadoOliveira/APP-STRIKE-` (ele é privado: sem esse passo, a Vercel não
   o enxerga).
3. Framework: Next.js (detectado). Não mude o comando de build: ele já está no `vercel.json`
   (`bash scripts/vercel-build.sh`). **Ainda não clique em Deploy**: falta o banco e as variáveis.

## 2. Banco de dados (Neon pela Vercel)

1. No projeto, **Storage → Create Database → Neon**. Região **São Paulo (aws-sa-east-1)**.
2. Ao ligar o banco ao projeto, marque **Production** e **Preview**, e ative a opção de criar um
   **branch do banco para cada preview**. Assim cada PR testa num banco próprio, nunca no real.
3. A integração cadastra sozinha `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` (direta); o
   `prisma.config.ts` usa a direta nas migrações.
4. Em **Settings → Environment Variables**, crie `MIGRAR_EM_PREVIEW` = `true` **só no ambiente
   Preview** (os previews têm banco próprio, então podem migrar). Em produção as migrações rodam
   sempre; sem essa variável, os previews pulam as migrações.

## 3. Variáveis de ambiente (ambiente Production)

| Variável | Valor | Como obter |
| --- | --- | --- |
| `APP_BASE_URL` | Endereço público, ex. `https://parceiros.strikeco.com.br` | Domínio da seção 5; até lá, o `*.vercel.app` do projeto |
| `AUTH_SECRET` | 44 caracteres aleatórios | `openssl rand -base64 32` |
| `CRON_SECRET` | 44 caracteres aleatórios | `openssl rand -base64 32` |
| `ADMIN_PASSWORD` | Senha do primeiro login do dono | `openssl rand -hex 12`; guardar num cofre de senhas |
| `YAMPI_ALIAS` | Alias da loja | Painel da Yampi → Perfil → Credenciais de API |
| `YAMPI_USER_TOKEN` | Token | Idem |
| `YAMPI_SECRET_KEY` | Chave secreta | Idem |
| `YAMPI_WEBHOOK_SECRET` | Segredo do webhook | Definido por vocês na seção 6 |
| `SHOPIFY_STORE_DOMAIN` | `loja.myshopify.com` | App no Dev Dashboard da Shopify (README, seção Shopify) |
| `SHOPIFY_CLIENT_ID` / `SHOPIFY_CLIENT_SECRET` | Do app da Shopify | Idem |
| `SHOPIFY_ADMIN_ACCESS_TOKEN` | Token do app | Seção 7 |
| `RESEND_API_KEY` | Chave do Resend | resend.com, com o domínio da Strike verificado |
| `EMAIL_FROM` | Ex. `Strike <parceiros@strikeco.com.br>` | Endereço do domínio verificado |
| `INFLUENCER_CONTENT_ENABLED` | Deixar vazio | Registro de conteúdo pelo influenciador segue oculto |
| `BLOQUEAR_SEMEADURA_DEMO` | `true` | Some o botão "Carregar dados de demonstração", que apaga o banco |

Com as três variáveis da Yampi preenchidas, o modo demonstração desliga sozinho. Até lá, o
sistema fica em modo demonstração (cupom digitado à mão, sem pedidos), mas com
`BLOQUEAR_SEMEADURA_DEMO=true` o botão "Carregar dados de demonstração", que apaga o banco, não
aparece e a rota recusa o pedido.

## 4. Primeiro deploy e primeiro acesso

1. **Settings → Functions → Function Region**: São Paulo (`gru1`).
2. **Deploy**. O log mostra "Aplicando migrações" e as 24 migrações; depois, o build.
3. Abra `APP_BASE_URL/admin/login`, entre com o **seu e-mail** e a `ADMIN_PASSWORD`: esse primeiro
   login cria a conta de dono. Troque a senha em **Meu perfil** e crie os gestores em
   **Usuários → Administradores**.
4. **Settings → Deployment Protection**: deixe a proteção só nos previews. Produção precisa ser
   pública, senão a Yampi não entrega o webhook e os influenciadores não entram.

## 5. Domínio próprio (opcional, recomendado)

1. **Settings → Domains → Add**, ex. `parceiros.strikeco.com.br`; crie no DNS da Strike o CNAME
   indicado pela Vercel.
2. Troque `APP_BASE_URL` pelo domínio e faça **Redeploy**: os links curtos e os e-mails de login
   usam esse endereço.

## 6. Webhook da Yampi

1. Na Yampi, crie o webhook para `https://<domínio>/api/webhooks/yampi` com os eventos
   `order.created`, `order.paid` e `order.status.updated`.
2. Use como segredo o mesmo valor de `YAMPI_WEBHOOK_SECRET` e faça **Redeploy**.
3. Toda chamada é conferida pela assinatura; chamada sem assinatura válida recebe 401.

## 7. Token da Shopify (uma vez só)

1. Crie `ENABLE_SHOPIFY_OAUTH` = `true`, faça Redeploy e abra `/api/shopify/oauth/start` logado.
2. Copie o token mostrado para `SHOPIFY_ADMIN_ACCESS_TOKEN`.
3. **Apague** `ENABLE_SHOPIFY_OAUTH` e faça Redeploy: a rota volta a responder 404.

## 8. Dados reais

1. Em **+ Novo influenciador**, cadastre cada influenciador escolhendo o cupom dele na Yampi. O
   portal puxa sozinho os pedidos antigos desse cupom.
2. Defina a meta padrão em **Metas** e, se quiser, os ajustes por influenciador.
3. Confira em **Settings → Cron Jobs** os quatro agendamentos do `vercel.json` (cupons, produtos,
   pedidos e limpeza de tentativas, uma vez por dia). No Pro dá para deixar a sincronização de
   pedidos mais frequente, se o webhook falhar com frequência.

## 9. Conferência final

- [ ] `/admin/login` entra; o aviso amarelo de modo demonstração **não** aparece.
- [ ] Um pedido de teste com um cupom vinculado aparece em **Influenciadores** em até um minuto.
- [ ] O influenciador recebe o e-mail de acesso e entra no painel.
- [ ] O link curto de um produto abre a página certa na loja e soma um clique.
- [ ] **Análises → Exportar CSV** abre no Excel com acentos corretos.
- [ ] Em **Settings → Environment Variables**, nenhuma variável de produção está marcada para
      Preview, a não ser as do banco criadas pela integração.
