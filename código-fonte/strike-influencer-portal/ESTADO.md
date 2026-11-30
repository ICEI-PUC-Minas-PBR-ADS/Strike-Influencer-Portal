# Estado do projeto — Strike Influencer Portal

> Este arquivo é o ponto de partida de quem entra no projeto. Diz o que o sistema
> faz, onde paramos, o que foi decidido e o que falta. Atualizar ao fim de cada
> sessão de trabalho.

**Criado em:** 2026-09-28
**Repositório:** https://github.com/rronaldovasconcelos-star/strike-influencer-portal
**Disciplina:** Trabalho 3 (faculdade)

---

## O que é

Portal para influenciadores da loja Strike acompanharem as vendas geradas pelos
seus cupons, métricas de cupom, links curtos com UTM por produto e cliques, e
registrarem o conteúdo que publicaram. Os dados vêm do Shopify (catálogo) e da
Yampi (checkout, pedidos e cupons).

Duas áreas:

- `/admin` — painel da equipe da Strike (influenciadores, envios de produtos e o
  retorno de cada um, conferência de conteúdos, vídeos, comissões, análises).
- `/dashboard` — painel do influenciador (vendas, links, registro de conteúdos,
  vídeos, senha).

O `README.md` detalha a stack, a instalação, cada integração, a publicação na
Vercel e o funcionamento de cada tela.

## Onde paramos

- **2026-09-28**: projeto versionado e publicado no GitHub para o grupo colaborar.
  Análise completa do código feita (ver "Pendências" abaixo).
- **2026-09-28**: implementado o pedido do Trabalho 3, em 8 commits:
  1. validação e custo de envio extraídos para `src/lib/shipments/`;
  2. modelo `ContentPost` (conteúdo publicado) e campo `returnNote` no envio, com migração;
  3. navegação compartilhada do painel do influenciador (`DashboardNav`);
  4. tela `/dashboard/content`: influenciador registra post, story ou reel;
  5. tela `/admin/content`: equipe confere, desfaz ou exclui; contador na navegação;
  6. e 7. detalhe do envio `/admin/shipments/[id]` com vendas na janela, ROI,
     conteúdos e observação de retorno; listagem de envios com as mesmas colunas;
  8. documentação (este arquivo e o README) e preparação para a Vercel.
  Tudo testado ponta a ponta num Postgres local (login, registro, validações,
  conferência, cálculo de retorno em três janelas diferentes, observação).

- **2026-09-28 (noite)**: **PUBLICADO** em https://strike-influencer-portal-eosin.vercel.app
  (Vercel Hobby + Neon pelo marketplace da Vercel). Provado por fora: login do admin, telas de
  influenciadores, envios, conteúdos e análises lendo do banco migrado. Integrações (Yampi,
  Shopify, Resend) ainda sem credenciais em produção.

- **2026-09-28 (noite, 2)**: **modo demonstração** implementado e publicado: sem credenciais da
  Yampi, o admin cadastra/aprova influenciador com cupom digitado e senha inicial, o login do
  influenciador é só por senha, resincronização e crons viram no-op, faixa amarela no admin.
  Antes disso a tela "Novo influenciador" dava erro 500 em produção. Roteiro de 33 verificações
  por curl contra Postgres local, todas verdes; provado também em produção.

- **2026-09-28 (noite, 3)**: botão **Carregar dados de demonstração** no admin (só em modo
  demonstração): apaga e recria o cenário fictício (4 influenciadores + 1 pendente, 6 produtos,
  49 pedidos, 4 envios, links com cliques, 7 conteúdos, 3 vídeos; senha `demo12345`). Testado
  localmente (33 verificações, idempotente) e carregado em produção.

- **2026-09-29 (madrugada)**: **revisão de segurança aplicada** (ver seção "Segurança"). Next
  16.2.10 → 16.3.6 (dois avisos críticos fechados); influenciador desativado perde o acesso na
  hora; trocar a senha do admin derruba as sessões antigas; limite de tentativas no banco para
  login do admin (por IP e por e-mail), login do influenciador e inscrição pública; link mágico atômico; três rotas do
  admin conferem a sessão dentro da rota; cabeçalhos de segurança; comparação do segredo do cron
  em tempo constante; tamanho máximo em todos os campos livres. Suíte de 26 verificações escrita
  vermelha antes (15 falhas) e verde depois, sem regressão nas outras duas suítes.

- **2026-09-29 (tarde)**: **administradores por pessoa com níveis de acesso e menu Usuários**.
  Tabela `AdminUser` (dono, gestor, leitura) e `AdminAuditLog` (histórico), migração
  `20260929192534`. Login do admin passa a ser e-mail + senha; com a tabela vazia, qualquer e-mail
  + `ADMIN_PASSWORD` cria o primeiro dono (a variável vira só semente). Menu **Usuários** no admin
  com as abas Influenciadores (filtro por status, editar, ativar/desativar, aprovar), Cadastros
  pendentes (o fluxo público de inscrição continua igual), Administradores (só dono: criar, nível,
  ativar/desativar, redefinir senha, histórico) e Meu perfil (nome, e-mail, troca de senha).
  Toda rota de escrita exige Gestor e as de administradores exigem Dono, conferido no banco a cada
  requisição; desativar, rebaixar ou redefinir a senha de alguém tem efeito imediato. Semeadura de
  demonstração cria `admin@demo.strike` (dono), `gestor@demo.strike` e `leitura@demo.strike`, senha
  `demo12345`, sem apagar quem está logado. Suíte nova de 90 verificações por curl verde; as três
  suítes anteriores seguem verdes (ajustadas ao login por e-mail e ao item "Usuários").

- **2026-10-03**: **spec de melhorias versionada** em `docs/SPEC-MELHORIAS.md`. Consolida os dois
  relatórios de análise (frontend e arquitetura, 29/09), a árvore de `src` e o pedido do grupo
  (FT-01, desempenho por modelo) em itens com ID (`FE-01…12`, `AR-01…08`, `TD-01…07`, `FT-01a…e`),
  critérios de aceite e plano por ondas (seção 7 da spec). A partir daqui o trabalho é por
  **branch + Pull Request, um item por PR** — nunca commit direto na `main`, porque cada push
  publica em produção. Issues criadas no GitHub, uma por item, com milestone por onda.

- **2026-10-03 (noite)**: **Onda 0 da spec executada** (PRs #33, #34, #36, #37, todos com as
  verificações verdes antes do merge):
  - **AR-06**: Vitest com 53 testes unitários (`tests/unit/`: datas/períodos e cálculos puros),
    suíte ponta a ponta versionada em `tests/e2e/verificar.sh` (37 verificações por curl — os
    roteiros antigos viviam fora do repositório) e CI no GitHub Actions (lint → tipos → testes →
    build → suíte E2E contra Postgres de serviço) em cada push e PR.
  - **FE-11**: `ui.tsx` quebrado em um arquivo por primitivo em `components/ui/` (imports
    preservados), componentes agrupados em `layout/`, `admin/` e `shared/` com `git mv`, e
    `dashboard/layout.tsx` novo concentrando a navegação do painel do influenciador.
  - **AR-08**: `src/lib` agrupado por domínio (`auth/`, `admin/`, `demo/`, `dates/`, `shared/`,
    `influencers/`, `analytics/`, `orders/`); na raiz só `prisma.ts` e `email.ts`.
  - **AR-07 (etapas 1–3)**: baseline refeita incluindo as rotas `[id]`; saída das telas congelada
    com dados de demonstração; **nenhuma `page.tsx` importa mais o Prisma** — consultas em
    `lib/<domínio>/queries.ts`. Prova de não regressão: 10 páginas capturadas no código anterior e
    no novo contra o mesmo banco, DOM visível idêntico byte a byte. Etapas 4–6 ficam para a Onda 1.
  - **Limitação descoberta**: proteção formal de branch não existe para repositório privado no
    plano gratuito do GitHub. A regra **"todo item entra por Pull Request com o CI verde, nunca
    push direto na `main`"** vale como disciplina do grupo a partir daqui.
  - **Pendência de infraestrutura**: conferir no painel da Vercel em que banco os Preview
    Deployments escrevem (Settings > Environment Variables, escopo de `DATABASE_URL`). Até lá,
    **não usar telas de preview que escrevem e não fazer login em preview** — com a tabela de
    administradores vazia em produção, o primeiro login criaria o dono.

- **2026-10-03 (madrugada de 04/10)**: **Onda 1 da spec executada** (PRs #38–#45, empilhados,
  um item por PR):
  - **FE-02**: foco visível global (anel amarelo em `:focus-visible`), contraste do texto
    secundário corrigido (#666666, ≥4,5:1), skip link "Pular para o conteúdo" + `#main-content`,
    `ErrorText` com `role=alert` e ligação `aria-describedby` no login.
  - **FE-01**: `loading.tsx` no dashboard, admin, login e inscrição; `Skeleton`/`TableSkeleton`/
    `Spinner` em `components/shared` (respeitam "reduzir movimento"). Descoberta: com
    `loading.tsx`, redirect de página vira 200 + redirect no corpo do stream; a suíte prova que
    nenhum conteúdo vaza.
  - **FE-12**: `not-found.tsx`, `global-error.tsx` e `error.tsx` do admin e do dashboard, em
    pt-BR, sem detalhe técnico.
  - **FE-03**: `ConfirmButton` com confirmação inline (teclado completo, Esc cancela) nas 8 ações
    destrutivas; sem JS nada dispara.
  - **FE-05**: `CopyButton` em /dashboard/links com aria-label por produto e fallback sem
    clipboard.
  - **FE-04**: convenção `?ok=<código>` nos redirects de sucesso + `Toast` com mapa
    código→mensagem (texto nunca vem da URL), auto-fecha, não repete no refresh.
  - **AR-01 + TD-01 + TD-07**: data malformada na URL cai no período padrão (verificação E2E
    escrita vermelha antes da correção); webhook da Yampi validado com Zod depois do HMAC
    (payload rejeitado → log com o corpo + 400); teste que varre todas as rotas de /api/admin e
    /api/dashboard e falha se faltar guarda de sessão (provado vermelho por sabotagem).
  - **FT-01a**: tabela `OrderItem` (migração aditiva, gravação idempotente), extrator tolerante
    de itens do payload, `rawItems` passa a guardar o bruto, backfill pede `include=items`.
    Formato real dos itens a confirmar quando houver credencial da Yampi.
  - Suíte E2E foi a 38 verificações; testes unitários somam 106.

- **2026-10-04 (madrugada, 2)**: **Onda 2 da spec executada** (PRs #46–#49, empilhados):
  - **AR-03**: `lib/errors.ts` — `AppError` (código estável + status) com subclasses e
    `mapErrorToResponse` único nas rotas; erro desconhecido vira 500 genérico sem vazar detalhe.
  - **AR-02**: aprovar (demo e real), recusar e ativar/desativar viram serviços em
    `lib/influencers/service.ts`; rotas finas (sessão → validação → serviço → mapeamento).
    Duplo clique na aprovação não duplica ("já decidido"); e-mail de boas-vindas e backfill são
    melhor esforço (falha não desfaz a aprovação; e-mail falho vira aviso na tela). Suíte E2E
    ganhou o bloco F de aprovação/recusa (44 verificações no total).
  - **FE-06**: menu hambúrguer no mobile com **uma lista única** de itens para desktop e mobile
    (`NavMenu`); aria-expanded/controls, Esc devolve o foco, fecha ao navegar, alvos ≥ 44 px,
    contadores de pendência também no mobile.
  - **FE-07**: tabelas em **cards no mobile** (só CSS, Server Components, mesmos dados e ações)
    em /admin, envios, /dashboard e /dashboard/links; Análises mantém scroll no container com a
    primeira coluna fixa. As listas viraram seções em `components/` (etapa 5 do AR-07): as
    páginas grandes caíram para ~110 linhas.
  - Lição de processo: a saída do ESLint lida pela última linha esconde a contagem de erros —
    verificadores agora se conferem pelo exit code (o CI pegou um erro que o lint "verde" local
    escondia, no Toast).

- **2026-10-06**: **Bloco A — bugs reais** (branch `bloco-a/correcoes`):
  - **E-mail do influenciador normalizado** (sem espaços, minúsculas) em toda gravação e busca,
    por `lib/auth/normalizarEmail.ts`/`emailSchema.ts`. Banco: `CHECK ... NOT VALID` (migração
    `20261006120000`) + o `@unique` existente = unicidade sem diferenciar maiúsculas. Dados
    antigos: `scripts/sql/normalizar-emails-{1,2,3}-*.sql` (relatório de colisões sem mesclar,
    backfill idempotente, validação). Roteiro em `docs/DEPLOY-BLOCOS-ABC.md`.
  - **Cliques dos links curtos** gravados com `after()` e sem robôs/prévias
    (`lib/links/robos.ts`; navegador interno do Instagram/Facebook conta como pessoa).
  - **Estornos**: lista única de status ampliada (`refunded`, `chargeback`...) e
    `Order.reversedAt` (migração `20261006120100`); a listagem do /admin sinaliza "Estorno
    após pagamento" com o valor em centavos, sem reescrever o histórico. **Decisão pendente**
    abaixo.
- **2026-10-06**: **Bloco B — segurança** (branch `bloco-b/seguranca`):
  - **Link mágico**: o e-mail leva a `/login/entrar`, que não consome o token; só o botão
    Entrar (POST) consome. Banco guarda só o SHA-256 (`LoginToken.tokenHash`, migração
    `20261006120200`, que apaga os tokens antigos em texto puro).
  - **`Influencer.sessionVersion`** (migração `20261006120300`): trocar a senha derruba as
    outras sessões; cookie antigo sem versão vale como 1 na transição.
  - **OAuth do Shopify** desligado fora do desenvolvimento (`ENABLE_SHOPIFY_OAUTH=true` liga).
  - **Cron `/api/cron/limpar-tentativas`** (diário) apaga baldes vencidos do `RateLimitBucket`.
  - **Falha do Resend** no login vira mensagem amigável (`/login?error=envio`), não erro 500.
  - **Inscrição** responde igual para e-mail novo e já cadastrado.
- **2026-10-06**: **Bloco C — LGPD e desempenho** (branch `bloco-c/lgpd`):
  - **Consentimento** obrigatório na inscrição, com data e versão da política gravadas
    (`privacyConsentAt`, `privacyPolicyVersion`, migração `20261006120400`) e exibidas na tela
    de aprovação. Página `/privacidade` com texto-base **a revisar com o jurídico**.
  - **CPF** da inscrição validado pelos dígitos verificadores (`lib/shared/cpf.ts`) e gravado
    como `000.000.000-00`. A edição no admin continua aceitando texto livre.
  - **Índices compostos** `Order(couponId, orderedAt)` e `ClickEvent(utmLinkId, clickedAt)`
    (migração `20261006120500`).

## Como rodar

```bash
npm install
cp .env.example .env      # preencher os valores
npx prisma migrate dev    # cria as tabelas no banco
npm run dev
```

Sem conta no Neon, um Postgres em `localhost` funciona (criar o banco em UTF-8).

## Próximos passos

- [x] Publicar na Vercel com banco no Neon (28/09): https://strike-influencer-portal-eosin.vercel.app
- [x] `APP_BASE_URL` em produção corrigida para o endereço real (`-eosin`) e redeploy feito (28/09).
- [x] App da Vercel instalado no GitHub e repositório conectado ao projeto (28/09): cada push na
      `main` publica sozinho.
- [ ] Cadastrar em produção as credenciais da Yampi, do Shopify e do Resend quando existirem.
      Até lá o portal roda em modo demonstração (ver README).
- [x] Convidar os integrantes do grupo como colaboradores (28/09): JoaoPedroPereiraDiniz,
      Rabelooph e MatheusMachadoOliveira convidados com permissão de escrita.
- [x] Convidar o Thiago (`Thiaguim00`), convidado em 28/09 com permissão de escrita.
- [x] Convidar o Diogo (`diogo-lana`), convidado em 29/09 com permissão de escrita.
- Situação em 29/09: João Pedro, Rabelo e Matheus aceitaram; Thiago e Diogo pendentes.
- [ ] **Análise de segurança e vulnerabilidades do sistema no ar**, feita com revisão de código
      focada em segurança, `npm audit` e uma varredura OWASP das rotas públicas: inscrição, login, webhook da Yampi, links
      curtos). Objetivo: relatório de vulnerabilidades com gravidade, correção com teste vermelho
      antes e verde depois, e registro na seção "Segurança". Repetir a cada mudança grande.
- [ ] Traduzir para o português os comentários herdados que ainda estão em inglês
      (cerca de 250 linhas em `src/lib`, `src/app` e `prisma/schema.prisma`).
- [ ] Correções apontadas na análise de código de 28/09 (ver abaixo) — agora rastreadas como
      itens `TD-xx` em `docs/SPEC-MELHORIAS.md` e nas issues do GitHub.
- [ ] Executar a spec de melhorias (`docs/SPEC-MELHORIAS.md`) na ordem das ondas: reunião do
      grupo para as decisões da seção 10, depois Onda 0 (CI, proteção da `main`, janela de
      congelamento para mover arquivos).

## Decisões tomadas (e por quê)

- Repositório privado com colaboradores convidados: o projeto usa credenciais
  de loja real e não deve ficar público.
- Nenhum valor de segredo entra no repositório; só o `.env.example` com nomes.
- Commits, comentários e documentação nova em português do Brasil.
- **Retorno por envio** = vendas do cupom do influenciador nos N dias após o envio
  (padrão 30), com a janela como parâmetro da tela e não gravada no banco, para
  todos os envios serem comparáveis. Base da receita: total do pedido, a mesma
  das "Vendas" e do ROI da página de Análises.
- **Modo demonstração** é decidido pela ausência das credenciais da Yampi, sem chave própria:
  não existe como "esquecer ligado" em produção quando as credenciais chegarem. O cupom criado
  à mão leva id `demo-<CÓDIGO>` para nunca colidir com um id real da Yampi.
- **Conteúdo** é registrado pelo próprio influenciador e nasce "aguardando
  conferência"; a equipe confere no admin. Assim o admin não precisa editar nada.
- Cálculo de retorno em lote (`src/lib/shipments/returns.ts`): três consultas
  para a listagem inteira, sem consulta por linha.
- O client Prisma escolhe o driver pelo host: Neon serverless em produção, `pg`
  em `localhost`, para o grupo desenvolver sem conta no Neon.

## Segurança

Revisão feita em 28/09 e correções aplicadas em 29/09:

- Sessões em JWT (HS256, 7 dias) em cookie `HttpOnly`, `Secure`, `SameSite=Lax`. A sessão do admin
  carrega o id e a versão da senha e é conferida no banco a cada requisição: desativar o admin,
  mudar o nível ou trocar/redefinir a senha vale na hora. A sessão do influenciador confere o
  status no banco a cada tela: desativar encerra o acesso na hora.
- Níveis de acesso conferidos no servidor (`verifyAdminSession(nível)` nas páginas,
  `verificarAcessoDaRota(request, nível)` nas rotas), não só escondendo botões. Senhas de admin com
  scrypt; `ADMIN_PASSWORD` só semeia o primeiro dono.
- Limite de tentativas em `src/lib/rateLimit.ts`, guardado na tabela `RateLimitBucket` (na Vercel
  cada requisição pode cair numa instância diferente): admin 5 por IP em 15 min, influenciador 10
  por IP e por e-mail em 15 min, inscrição 5 por IP em 1 hora. Login certo zera o contador.
- Link mágico: uso único garantido por `updateMany` condicional (duas requisições simultâneas, só
  uma entra) e só para influenciador ativo. Desde 06/10: banco guarda só o SHA-256 do token, e
  abrir o link não consome (só o botão Entrar, por POST), para antivírus de e-mail não gastarem
  o acesso.
- Sessão do influenciador com versão (06/10): trocar a senha derruba as outras sessões.
- Rotas `/api/shopify/oauth/*` desligadas fora do desenvolvimento (`ENABLE_SHOPIFY_OAUTH`).
- Inscrição pública não revela se um e-mail já está cadastrado (06/10).
- Cabeçalhos em `next.config.ts`: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`; `X-Powered-By` desligado. Sem CSP ainda (o Next usa scripts inline).
- Toda rota de escrita confere a sessão dentro da rota, além do `proxy.ts`.
- Todos os campos de texto têm tamanho máximo. Webhook da Yampi valida HMAC em tempo constante.
- `npm audit --omit=dev`: os avisos restantes são em dependências de build e da CLI do Prisma.

## Decisões pendentes (06/10)

- **Estorno após pagamento**: hoje só é sinalizado. Política recomendada: abater o valor
  sinalizado da comissão do mês seguinte e registrar o abatimento (exige um campo de ajuste em
  `CommissionPayment`). Alternativas: cobrar à parte, ou absorver abaixo de um valor mínimo.
- **Colisões de e-mail**: cadastros que só diferem em maiúsculas/espaços são listados pelo
  `scripts/sql/normalizar-emails-1-relatorio.sql` e NÃO são mesclados. A equipe decide qual
  fica (normalmente o ACTIVE com cupom) antes do passo 3 (validar a restrição).
- **Texto da política de privacidade** (`/privacidade`): revisar com o jurídico, preencher os
  campos entre colchetes (razão social, CNPJ, encarregado, prazos) e trocar
  `VERSAO_POLITICA_PRIVACIDADE`.
- **Status da Yampi**: confirmar os aliases reais de cancelamento/estorno com
  `GET /{alias}/checkout/statuses` quando houver credencial, e se reembolso parcial deve contar.

## Pendências da análise de código (28/09)

Não fazem parte do Trabalho 3, mas foram mapeadas:

- Webhook da Yampi sem validação do corpo (a assinatura é validada, o JSON não); backfill grava
  pedidos sem cupom.
- Painel do influenciador aceita datas malformadas na URL (erro 500) e formata
  datas sem fuso.
- Análises somam pedidos e cliques em memória em vez de agregar no banco.
- Sem CSP.
- Dependências sem uso: `ws`, `@types/ws`, `@neondatabase/serverless`.

## Armadilhas conhecidas

- Depois deste deploy, o login do admin em produção pede e-mail. O primeiro login com o e-mail
  escolhido + a `ADMIN_PASSWORD` da Vercel cria o dono; guardar esse e-mail. Quem entrar depois
  com outro e-mail e a mesma senha é recusado.
- O Postgres local de teste é WIN1252: texto com símbolo fora dessa tabela (ex.: seta "→") falha
  ao gravar. Em produção (Neon, UTF-8) não acontece, mas o histórico usa só texto simples.

- Resend em modo sandbox só envia para o e-mail da própria conta até verificar
  um domínio; o login por link do influenciador não chega para outras pessoas.
  Alternativa em desenvolvimento: cadastrar senha para o influenciador.
- No Shopify, o token via `client_credentials` vem sem escopos em loja de
  produção; usar o fluxo OAuth em `/api/shopify/oauth/start` (ver README).
- A Yampi não devolve `scroll_id`; a paginação usa `page`/`total_pages`.
- Postgres local criado com codificação WIN1252 (padrão do Windows) rejeita
  alguns caracteres; criar o banco com `ENCODING 'UTF8'`.

## Segredos — onde estão

Nenhum valor de segredo entra neste repositório. Cada integrante mantém o
próprio `.env` local, fora do git.

| segredo | onde fica |
|---|---|
| todas as variáveis do `.env.example` | `.env` local de cada integrante (não versionado) |
| variáveis de produção (inclusive a senha do admin) | painel da Vercel, projeto `strike-influencer-portal`, Settings > Environment Variables |
