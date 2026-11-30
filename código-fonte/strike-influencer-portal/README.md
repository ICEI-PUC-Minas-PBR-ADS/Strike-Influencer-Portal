# Strike Influencer Portal

Portal para os influenciadores da Strike acompanharem as vendas geradas pelos seus cupons, os links
curtos com UTM por produto e os cliques, e registrarem o conteúdo que publicaram. Para a equipe da
Strike, um painel administrativo com envios de produtos, retorno de cada envio, conferência de
conteúdos, comissões e análises. Os dados vêm do Shopify (catálogo) e da Yampi (checkout, pedidos
e cupons).

O arquivo `ESTADO.md` diz onde o projeto está e o que falta. Este README cobre a instalação, a
configuração e o funcionamento.

## Stack

| camada | tecnologia |
|---|---|
| framework | Next.js 16 (App Router) + React 19 |
| linguagem | TypeScript |
| banco | PostgreSQL (Neon em produção, qualquer Postgres em desenvolvimento) via Prisma 7 |
| estilo | Tailwind CSS 4 |
| validação | Zod 4 |
| autenticação | cookies assinados com `jose`; influenciador entra por link mágico (Resend) ou senha |
| hospedagem | Vercel (cron em `vercel.json`) |

## Rodando localmente

```bash
npm install
cp .env.example .env      # preencher pelo menos DATABASE_URL, AUTH_SECRET, ADMIN_PASSWORD (semente do 1º dono)
npx prisma migrate dev    # cria as tabelas no banco
npm run dev               # http://localhost:3000
```

Para desenvolver sem conta no Neon, basta um Postgres local: com `DATABASE_URL` apontando para
`localhost`, o projeto usa automaticamente o driver `pg` em vez do driver serverless do Neon
(ver `src/lib/prisma.ts`). Crie o banco com codificação UTF-8 (`CREATE DATABASE strike_dev
ENCODING 'UTF8'`), senão textos com acento podem falhar.

As integrações (Yampi, Shopify, Resend) podem ficar sem credencial em desenvolvimento: o sistema
sobe e funciona, só não sincroniza pedidos e produtos nem envia e-mail de login. Para entrar como
influenciador sem e-mail, cadastre uma senha para ele (a tela "Senha" do painel, ou direto no banco).

Comandos úteis:

```bash
npm run lint              # ESLint
npx tsc --noEmit          # verificação de tipos
npm test                  # testes unitários (Vitest, tests/unit/)
npx prisma studio         # navegar no banco
npx prisma migrate dev --name <descricao>   # criar migração após mudar o schema
```

### Testes

- **Unitários** (`tests/unit/`, Vitest): funções puras de datas, períodos, comissão, investimento
  e ROI. Rodam sem banco e sem servidor: `npm test`.
- **Ponta a ponta** (`tests/e2e/verificar.sh`): bateria por `curl` que percorre login, níveis de
  acesso, modo demonstração, semeadura e limites de tentativa. Precisa do servidor no ar e de um
  banco local **de desenvolvimento** (a semeadura apaga tudo): `bash tests/e2e/verificar.sh`.
  **Nunca rodar contra produção.**
- **CI** (`.github/workflows/ci.yml`): cada push e Pull Request roda lint, tipos, testes
  unitários, build e a suíte ponta a ponta contra um Postgres de serviço. A branch `main` é
  protegida: só entra código por Pull Request com o CI verde.

## Configuração das integrações

Cada variável está descrita no `.env.example`. Nenhum valor de segredo entra no repositório.

### 1. Banco de dados (Neon)

1. Crie um projeto gratuito em [neon.tech](https://neon.tech).
2. Copie a string de conexão **pooled** para `DATABASE_URL` e a **direct** para
   `DIRECT_DATABASE_URL` (as migrações precisam da conexão direta).

### 2. Yampi

1. No painel da Yampi: **Perfil > Credenciais de API**. Copie o token e a chave secreta para
   `YAMPI_USER_TOKEN` e `YAMPI_SECRET_KEY`. O alias da loja (o slug da URL do painel) vai em
   `YAMPI_ALIAS`.
2. Crie um webhook apontando para `https://<seu-dominio>/api/webhooks/yampi`, assinando os eventos
   `order.created`, `order.paid` e `order.status.updated`. O segredo definido no webhook vai em
   `YAMPI_WEBHOOK_SECRET`; toda chamada recebida é validada pelo cabeçalho `X-Yampi-Hmac-SHA256`
   e rejeitada com 401 quando não confere.

Observações verificadas contra pedidos reais: o pedido não tem campo `paid_at`, e o cursor
`scroll_id` da listagem vem sempre `null` nesta conta, então a paginação usa `page` e
`meta.pagination.total_pages`, como no endpoint de cupons.

### 3. Shopify

Os apps personalizados agora são criados no [Dev Dashboard](https://dev.shopify.com/dashboard).

1. **Apps > Create app > Start from Dev Dashboard**, com um nome como "Strike Influencer Portal".
2. Aba **Versions**: escopo `read_products` (e `read_inventory`, opcional, para preencher o custo
   por item nos envios), versão mais nova da API, **Release**.
3. Aba **Home**: **Install app** na loja da Strike.
4. Aba **Settings**: copie **Client ID** e **Client secret** para `SHOPIFY_CLIENT_ID` e
   `SHOPIFY_CLIENT_SECRET`. `SHOPIFY_STORE_DOMAIN` é `sua-loja.myshopify.com`.
5. Em **Configuration**, adicione `http://localhost:3000/api/shopify/oauth/callback` (e depois a
   URL de produção) às redirect URLs permitidas.
6. Em loja de produção, o token via `client_credentials` vem sem escopos. Rode o app localmente e
   abra `http://localhost:3000/api/shopify/oauth/start`; após aprovar, a página de retorno mostra o
   token permanente, que vai em `SHOPIFY_ADMIN_ACCESS_TOKEN`. É um passo único.
   Em desenvolvimento (`npm run dev`) as rotas `/api/shopify/oauth/*` já funcionam; fora dele
   respondem 404, a não ser que `ENABLE_SHOPIFY_OAUTH=true`. Se precisar fazer o fluxo direto em
   produção, cadastre a variável, publique, faça o fluxo e apague a variável em seguida.

### 4. Resend (e-mail de login)

1. Crie uma conta em [resend.com](https://resend.com) e uma chave de API (`RESEND_API_KEY`).
2. Até verificar um domínio de envio, o Resend só entrega para o e-mail da própria conta (modo
   sandbox). Verifique o domínio (alguns registros DNS) antes de liberar para influenciadores reais.
3. `EMAIL_FROM` fica como `Strike Influencer Portal <login@dominio-verificado>`.

### 5. Segredos do app

- `AUTH_SECRET`: `openssl rand -base64 32`. Assina os cookies de sessão do admin e do influenciador.
- `CRON_SECRET`: `openssl rand -base64 32`. O Vercel Cron envia como `Authorization: Bearer`, e é
  assim que as rotas `/api/cron/*` autorizam as execuções agendadas.
- `ADMIN_PASSWORD`: `openssl rand -hex 12`. Semente do primeiro administrador: no primeiro login em
  `/admin/login`, e-mail escolhido + esta senha criam o dono. Depois disso a variável não é mais lida.
- `APP_BASE_URL`: URL pública, usada nos links curtos e nos links de login.

## Publicação na Vercel

O portal está publicado em **https://strike-influencer-portal-eosin.vercel.app** (projeto
`strike-influencer-portal` na conta Vercel do Ronaldo, plano Hobby, banco Neon `strike-db` criado
pelo marketplace da Vercel). Para reproduzir a publicação do zero:

1. Na Vercel, **Add New Project** e importe o repositório do GitHub. O framework Next.js é detectado.
2. O comando de build já está em `vercel.json`: `npx prisma migrate deploy && npm run build`. O
   `postinstall` roda `prisma generate`. Se uma migração falhar, o deploy falha: é o comportamento
   desejado.
3. Banco: **Integrations > Neon > Install** (ou `vercel integration add neon`). A integração
   cadastra sozinha `DATABASE_URL` (pooled) e `DATABASE_URL_UNPOOLED` (direta), e o
   `prisma.config.ts` usa a direta nas migrações.
4. Em **Settings > Environment Variables**, cadastre as demais variáveis do `.env.example`, com
   `APP_BASE_URL` igual ao endereço público real (a Vercel só revela o endereço definitivo no
   primeiro deploy). Pelo CLI no Windows, use `npx.cmd vercel env add NOME production`: o `npx`
   sem extensão é barrado pela política de execução do PowerShell.
5. Cada push na branch `main` publica, desde que o app da Vercel esteja instalado na conta do
   GitHub. Sem ele, `npx.cmd vercel deploy --prod` publica pelo CLI.
6. Depois do primeiro deploy: aponte o webhook da Yampi e a redirect URL do Shopify para o domínio
   novo e confira em **Cron Jobs** os quatro agendamentos de `vercel.json` (o plano Hobby aceita no
   máximo uma execução por dia, que é o que está configurado).

## Segurança

Resumo do que o sistema faz para se proteger (detalhes no `ESTADO.md`, seção "Segurança"):
sessões assinadas em cookie `HttpOnly`/`Secure`; influenciador desativado perde o acesso na hora;
administradores por pessoa com três níveis de acesso e histórico de ações; admin desativado ou com
senha trocada perde as sessões na hora; limite de tentativas nos logins e na inscrição
pública (tabela `RateLimitBucket`); link mágico de uso único; cabeçalhos de segurança; tamanho
máximo em todo campo de texto. Mantenha o Next.js atualizado: `npm audit --omit=dev`.

## Modo demonstração

Quando as três credenciais da Yampi (`YAMPI_ALIAS`, `YAMPI_USER_TOKEN`, `YAMPI_SECRET_KEY`) não
estão definidas, o sistema entra sozinho em **modo demonstração**, sinalizado por uma faixa amarela
no topo do admin. Serve para apresentar e testar o portal sem as contas das integrações:

- **Novo influenciador** e **Aprovar inscrição**: o admin digita o código do cupom, o tipo e o
  valor do desconto, e define uma **senha inicial** para o influenciador. O cupom recebe um id
  interno com prefixo `demo-`, que nunca colide com um id real da Yampi.
- **Login do influenciador**: só por e-mail e senha; o link de acesso por e-mail fica desativado,
  porque depende do Resend.
- **Resincronizar pedidos** some do admin e os crons da Yampi respondem `skipped` sem chamar a API.
- Vendas, comissões e retorno de envio ficam zerados: não há de onde puxar pedidos.

- **Carregar dados de demonstração** (botão no topo do admin): apaga o banco inteiro e recria um
  cenário fictício com datas relativas a hoje: 4 influenciadores com cupom (Ana, Bruno, Carla e
  Diego, este inativo) mais uma inscrição pendente (Eduarda), 6 produtos, 49 pedidos nos últimos
  90 dias, 4 envios com ROI, links curtos com cliques, 7 conteúdos e 3 vídeos tutoriais. Todos os
  influenciadores entram com a senha `demo12345`. Pode ser repetido à vontade: o resultado é sempre
  o mesmo. A lógica está em `src/lib/demoSeed.ts` e a rota em `/api/admin/demo-seed`.

Ao cadastrar as credenciais da Yampi (e do Resend para o e-mail), tudo volta ao fluxo real sem
mudar código. A lógica está em `src/lib/demoMode.ts`.

## Sincronização de dados

- **Pedidos**: em tempo real pelo webhook da Yampi. O histórico anterior ao mapeamento do cupom
  entra pelo backfill.
- **Backfill de pedidos** (`src/lib/yampi/backfillOrders.ts`): percorre todos os pedidos da Yampi e
  grava os que têm cupom. Roda ao mapear um influenciador novo, no botão **Resincronizar pedidos**
  do admin e uma vez por dia em `/api/cron/sync-orders`, como rede de segurança para webhooks que a
  Yampi não entregou.
- **Cupons**: uma vez por dia em `/api/cron/sync-coupons`. Só atualiza cupons já mapeados a um
  influenciador; o vínculo influenciador–cupom é sempre uma decisão da equipe no painel.
- **Produtos**: uma vez por dia em `/api/cron/sync-products` (Shopify Admin GraphQL). Produtos não
  publicados no canal Online Store são ignorados, porque não têm página para linkar.

- **Limpeza do limite de tentativas**: uma vez por dia em `/api/cron/limpar-tentativas`, apaga da
  tabela `RateLimitBucket` os registros com janela vencida (não muda nenhum limite, só evita que a
  tabela cresça para sempre).

Receita, contagem de pedidos e comissão, em qualquer tela, excluem os status de pedido não pago,
cancelado, recusado, estornado ou com chargeback. A lista é uma só, em
`src/lib/orders/orderStatus.ts`.

## Painel administrativo (`/admin`)

Cada pessoa da equipe tem o próprio acesso (tabela `AdminUser`), com e-mail, senha e um **nível**:

| Nível | O que pode |
| --- | --- |
| **Dono** | Tudo, inclusive criar, editar, desativar e redefinir a senha de outros administradores. |
| **Gestor** | Opera o portal inteiro (influenciadores, envios, conteúdos, vídeos, comissões), sem mexer em administradores. |
| **Leitura** | Só vê painéis e relatórios. Os botões de escrita somem e as rotas recusam. |

**Primeiro acesso**: com a tabela vazia, o login em `/admin/login` com qualquer e-mail e a senha de
`ADMIN_PASSWORD` cria esse e-mail como dono. A partir daí a variável não é consultada e as senhas
vivem só no banco (scrypt). A proteção de rotas fica em `src/proxy.ts` (nesta versão do Next o
arquivo `middleware.ts` foi renomeado para `proxy.ts`); cada página chama
`verifyAdminSession(nível)` e cada rota `verificarAcessoDaRota(request, nível)` de
`src/lib/dal.ts`, que conferem no banco se o admin existe, está ativo e não trocou a senha. O dono
não altera o próprio nível nem se desativa pela tela de administradores (só pelo perfil), então
sempre sobra um dono.

- **Influenciadores** (página inicial): lista com cupom, pedidos, vendas e comissão do mês;
  marcar comissão como paga. **+ Novo influenciador** escolhe um cupom da Yampi ainda não mapeado
  (lista buscada ao vivo na API) e já faz o backfill dos pedidos daquele cupom.
- **Usuários**: menu com quatro abas.
  - *Influenciadores*: todos, com filtro por status (ativos, inativos, pendentes), editar,
    ativar/desativar e aprovar.
  - *Cadastros pendentes*: os cadastros feitos pelo formulário público `/inscricao`, para aprovar
    ou recusar. O fluxo público continua o mesmo: o influenciador se inscreve, a equipe aprova.
  - *Administradores* (só o dono): lista, novo administrador, mudar nível, ativar/desativar,
    redefinir senha, e o **histórico de ações** (quem aprovou, desativou, criou admin...).
  - *Meu perfil*: nome, e-mail e troca de senha (com a atual). Trocar a senha encerra as outras
    sessões da pessoa.
- **Análises**: indicadores do programa por semana, mês, trimestre, semestre ou ano, com variação
  contra o período anterior, gráfico de tendência, rankings e tabela completa por influenciador.
  O ROI é a receita dividida pelo custo dos envios do período.
- **Envios**: o que foi enviado a cada influenciador, quando e a que custo (frete + itens). Cada
  envio pode ter uma coleção (etiqueta interna, ex.: "Drop de Verão"). O custo por item é
  preenchido a partir do Shopify quando disponível e sempre pode ser editado.
- **Conteúdos**: conteúdos registrados pelos próprios influenciadores, para conferir.
- **Vídeos**: tutoriais exibidos no painel do influenciador.

### Retorno por envio

A listagem de envios mostra, para cada envio, as **vendas** feitas com o cupom do influenciador nos
N dias após a data do envio (padrão 30, ajustável no filtro "Retorno em ... dias"), o **ROI** e a
quantidade de **conteúdos** vinculados. Clicar na data abre o detalhe do envio, com:

- investimento (produtos + frete) e itens enviados;
- vendas na janela, número de pedidos e ROI;
- conteúdos vinculados ao envio, com ações de conferência;
- **observação de retorno**: campo livre da equipe sobre o que o influenciador produziu e como foi.

A janela não é gravada no banco: ela é um parâmetro da tela, para que todos os envios da listagem
sejam comparáveis com a mesma régua. Dois envios próximos para a mesma pessoa contam os mesmos
pedidos (é "retorno por envio", não uma divisão da receita). Envio de influenciador sem cupom mostra
traço, porque não há como medir. O cálculo fica em `src/lib/shipments/returns.ts` e é feito em lote:
três consultas para a página inteira, sem consulta por linha.

## Painel do influenciador (`/dashboard`)

Entrada em `/login` por link mágico (validade de 15 minutos, uso único) ou por senha, se o
influenciador cadastrou uma. Tudo é filtrado no servidor pelo influenciador da sessão
(`verifyInfluencerSession()`).

- **Painel**: comissão do mês, vendas por período, tabela de pedidos e histórico de pagamentos.
- **Meus links**: gera um link curto por produto (`{APP_BASE_URL}/l/{slug}`). O acesso registra um
  clique e redireciona para a página do produto na Shopify com `utm_source` (código do cupom),
  `utm_medium=influencer` e `utm_campaign` (handle do produto).
- **Conteúdos**: o influenciador registra cada post, story ou reel publicado, com rede, data, link,
  envio relacionado (opcional, só entre os envios dele) e observação. O registro nasce "aguardando
  conferência"; a equipe marca como conferido no admin. Enquanto não for conferido, o próprio
  influenciador pode excluí-lo.
- **Como usar**: vídeos tutoriais.
- **Senha**: cadastrar ou trocar a senha de acesso.

## Estrutura do projeto

```
src/
  app/
    admin/                       # páginas do admin (influenciadores, pendentes, análises, envios, conteúdos, vídeos)
    admin/shipments/[id]/        # detalhe do envio com retorno, conteúdos e observação
    dashboard/                   # painel do influenciador (painel, links, conteúdos, vídeos, senha)
    login/ inscricao/            # login do influenciador e formulário público de inscrição
    api/admin/                   # rotas do admin (login, influenciadores, envios, conteúdos, vídeos)
    api/dashboard/               # rotas do influenciador (links, conteúdos, senha)
    api/login/ api/logout/       # link mágico, senha e saída
    api/webhooks/yampi/          # recebimento do webhook de pedidos
    api/cron/                    # sincronizações agendadas (Vercel Cron)
    l/[slug]/                    # redirecionamento do link curto com registro de clique
  components/                    # TopBar, AdminNav, DashboardNav, badges, campos de formulário, ui
  lib/
    yampi/ shopify/ cron/        # clientes das APIs, verificação de webhook, sincronizações
    shipments/                   # validação do formulário, custo, descrição e retorno dos envios
    content/                     # rótulos e validação do registro de conteúdo
    analytics.ts                 # métricas por influenciador, ROI e pontuação geral
    adminCounts.ts               # contadores de pendências da navegação do admin
    dateRanges.ts                # períodos no fuso do Brasil e conversão de datas de formulário
    session.ts dal.ts            # sessões assinadas e verificação por área
    prisma.ts                    # client Prisma (Neon em produção, pg em localhost)
  proxy.ts                       # proteção das rotas /admin e /dashboard
prisma/schema.prisma             # modelos: Influencer, Coupon, Order, Product, Shipment, ContentPost, ...
prisma/migrations/               # histórico de migrações
```

## Convenções

- Commits, comentários, textos de interface e documentação em português do Brasil.
- Regra de negócio com efeito no banco fica em rota ou em `src/lib`, nunca só no componente.
- Formulários: validação com Zod na rota; erro volta com redirect 303 e `?error=`; sucesso com
  `?success=1` ou `?saved=1`.
- Nada de segredo em arquivo versionado. O `.env` é de cada integrante.
