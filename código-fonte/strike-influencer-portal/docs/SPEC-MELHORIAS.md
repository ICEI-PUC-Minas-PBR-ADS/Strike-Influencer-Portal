# Spec de Desenvolvimento — Melhorias de Arquitetura e Frontend

**Projeto:** Strike Influencer Portal (em produção: https://strike-influencer-portal-eosin.vercel.app)
**Base:** `ESTADO.md`, `MELHORIAS-ARQUITETURA.md`, `MELHORIAS-FRONTEND.md` (29/09/2026), árvore de `src` e conversa do grupo (funcionalidade FT-01)
**Status desta spec:** rascunho para revisão do grupo
**Como usar:** cada requisito tem um ID (`FE-xx`, `AR-xx`, `TD-xx`) para virar issue/PR. Sugestão de local no repositório: `docs/SPEC-MELHORIAS.md`.

> **Aviso de escopo da análise:** esta spec foi escrita a partir dos três arquivos `.md`, sem acesso ao código.
> Onde um requisito depende de como o código está hoje, ele aparece na seção 9 ("Verificar antes de começar").
> Trechos de código dos relatórios são **ponto de partida**, não implementação final. Vários têm ajustes obrigatórios (ver notas de cada item).

---

## 1. Contexto e objetivo

O portal já está publicado e funcionando (modo demonstração, Neon + Vercel, deploy automático a cada push na `main`).
As duas análises apontaram melhorias em **frontend** (UX, mobile, acessibilidade, componentes) e **arquitetura** (camadas, validação, integrações).

**Objetivo desta spec:** aplicar as melhorias de forma incremental, **sem quebrar o que já está em produção**, priorizando o que tem mais valor por esforço para um projeto com 5 integrantes e sem prazo de escala imediato.

**Métricas de sucesso**
- Nenhuma regressão nas três suítes de verificação existentes (Trabalho 3, modo demonstração, segurança).
- Todas as telas usáveis em 375 px de largura sem scroll horizontal da página (tabelas largas podem rolar dentro do próprio container).
- Todo fluxo principal operável só com teclado, com foco sempre visível.
- Toda entrada externa (webhook, formulários, query string) validada por schema.
- Lógica de negócio das operações críticas (aprovar, ativar/desativar, retorno de envio, métricas) coberta por testes automatizados que rodam sem HTTP.

### 1.1 Inventário da estrutura atual (árvore de `src`, 29/09)

**Tamanho:** 24 páginas, cerca de 38 route handlers, 12 componentes, 22 arquivos soltos em `src/lib` mais 5 subpastas (`content`, `cron`, `shipments`, `shopify`, `yampi`).

**Já existe e será aproveitado (a spec não deve recriar):**
- Convenção de domínio em `lib/content` e `lib/shipments`, com `schema.ts` (validação) e helpers ao lado; é o modelo para as demais áreas.
- `commission.ts` (comissão), `shipments/returns.ts` e `shipments/investment.ts` (retorno e investimento), `format.ts` (formatação), `dal.ts` (acesso autenticado), `demoMode.ts` (decisão do modo demonstração), `auditLog.ts`, `yampi/verifyWebhook.ts`, `yampi/parseYampiDate.ts`, `cron/authorize.ts`.
- Rotas de mutação já finas por ação (`approve`, `reject`, `toggle-status`, `delete`…), que as suítes por `curl` exercitam.

**Não existe (lacunas):**
- `loading.tsx`, `error.tsx`, `not-found.tsx` e `global-error.tsx` em qualquer nível.
- `dashboard/layout.tsx` (só o admin tem layout próprio), então a navegação do influenciador é repetida página a página.
- Pastas `hooks/` e de testes.
- Agrupamento em `src/lib`: 22 arquivos de áreas diferentes lado a lado (sessão, admin, demonstração, datas, formatação).

---

## 2. Decisões de escopo

O relatório de arquitetura propõe uma Clean Architecture completa (domain / application / infrastructure, entidades ricas, value objects, container de DI, event bus, monorepo). O próprio relatório reconhece que isso não se justifica para projeto pequeno e recomenda começar só pela Fase 1. Além disso, **o projeto já iniciou uma camada de serviço** em `src/lib/shipments/` (validação, custo, retorno em lote), e as pastas `src/lib/yampi` e `src/lib/shopify` já separam `client` de sincronização.

**Decisão:** evoluir a estrutura atual (`src/lib/<domínio>/`) em vez de criar quatro pastas de topo novas. Ganha-se os mesmos benefícios (testabilidade, rota fina, integrações trocáveis) com muito menos churn e menos conflito de merge entre 5 pessoas.

> **Revisão (29/09), depois de ver a árvore de pastas e ouvir o grupo:** `src/components/` é uma pasta única e plana (12 arquivos, com primitivos de interface misturados a componentes de tela) e o código está concentrado em arquivos grandes, sem separação de responsabilidades. Logo, **o passo zero é decompor esses arquivos**, algo que os dois relatórios tratam só de passagem. Foram adicionados **AR-07** e **FE-11**, e a ordem das ondas mudou (seção 7). A decisão de não adotar a Clean Architecture completa continua valendo; se o grupo quiser separação mais forte (por exemplo, repositórios), o AR-07 é a base que evita retrabalho.

| Proposta do relatório | Decisão | Motivo |
|---|---|---|
| Validação Zod em toda entrada | **Adotar** (AR-01) | Corrige falha real do webhook; baixo custo |
| Camada de serviço / use cases | **Adotar, adaptado** (AR-02) | Como funções em `src/lib/<domínio>/`, seguindo o padrão de `shipments/` |
| Páginas e rotas grandes com consulta, regra e tela no mesmo arquivo | **Adotar, como passo zero** (AR-07, FE-11) | O grupo relata código "em blocos"; sem decompor, as demais camadas não têm onde encaixar |
| Erros tipados + mapeamento HTTP | **Adotar, adaptado** (AR-03) | Exceções tipadas, sem `Result`/`isErr()` |
| Interface para o checkout (Yampi) | **Adotar, mínimo** (AR-04) | O modo demonstração já é uma 2ª implementação natural |
| Calculadoras puras (ROI, comissão, janela de retorno) | **Adotar** (AR-05) | Alto valor de teste, custo baixo |
| Testes automatizados + CI | **Adotar** (AR-06) | Hoje só há suítes por `curl` |
| Repository pattern com interface por entidade | **Adiar** | O Prisma já é a abstração; repositórios in-memory duplicam trabalho. Testar contra o Postgres local que o grupo já usa |
| Entidades ricas e Value Objects (`Influencer`, `Email`, `CPF`, `Money`) | **Adiar** | Exigem mapeamento Prisma↔domínio; só vale se surgirem bugs de valor monetário/documento |
| Container de DI | **Descartar** | Injeção por parâmetro/import basta neste tamanho |
| Event bus / handlers de evento | **Descartar** | Webhook chama o serviço direto; nenhuma notificação por pedido foi pedida |
| Reorganizar em `(admin)`/`(dashboard)` e mover `app/` | **Descartar** | Churn sem benefício mensurável |
| Monorepo / API separada | **Fora de escopo** | O relatório recomenda esperar 5+ devs ou problema real de escala |

Do relatório de frontend, tudo é adotado, com **correções técnicas** em cinco itens (FE-04, FE-07, FE-08, FE-09, FE-10) e **dois itens descartados** (prefetch em `<Link>` e `DateInput`) — ver seção 8.

---

## 3. Regras de trabalho (valem para todos os itens)

### 3.1 Fluxo de Git e deploy
- Cada push na `main` **publica em produção**. Portanto: **branch por item + Pull Request**, nunca commit direto na `main` para estas melhorias.
- Usar o **Preview Deployment** da Vercel de cada PR para validar. Confirmar que previews **não apontam para o banco de produção** com escrita destrutiva (usar branch do Neon ou variáveis por ambiente). Ver seção 9.
- PRs pequenos (um `ID` por PR, ou um grupo coeso como `FE-02`). Commits e comentários em português do Brasil.
- Comentários herdados em inglês (TD-06) são traduzidos **apenas nos arquivos que o PR já toca**, para evitar um PR gigante que conflita com tudo.

### 3.2 Definition of Done (todo PR)
- [ ] `lint`, `tsc --noEmit` e `next build` passam.
- [ ] As **três suítes de verificação existentes** passam (sem regressão).
- [ ] Testes novos para a lógica adicionada (AR-06, quando disponível).
- [ ] Para mudança visual: testado por teclado (Tab/Shift+Tab/Enter/Esc) e em 375 px de largura.
- [ ] Nenhum segredo no código; `.env.example` atualizado se surgir variável nova.
- [ ] `ESTADO.md` atualizado ("Onde paramos" e checklist) e `README.md` se o comportamento mudou.

### 3.3 Invariantes de segurança (não podem regredir)
Estabelecidos na revisão de 29/09 (seção "Segurança" do `ESTADO.md`):
- Toda rota de escrita confere a sessão **dentro da rota**, além do `proxy.ts`.
- Limite de tentativas em login e inscrição continua ativo.
- Todo campo livre novo tem tamanho máximo (inclusive o parâmetro de busca `q`).
- Mensagens de feedback vindas da URL **nunca** são renderizadas como texto livre: só códigos mapeados (ver FE-04).
- Modo demonstração continua sendo decidido pela ausência das credenciais da Yampi, sem chave própria.

### 3.4 Pontos de conflito entre pessoas
`ui.tsx`, `globals.css`, `layout.tsx` e a navegação (`TopBar`/`DashboardNav`) serão tocados por vários itens. **Uma pessoa faz e mergeia primeiro a base compartilhada (FE-02)**; os demais rebaseiam a partir dela.

---

## 4. Trilha A — Frontend

Esforço: **P** ≤ 0,5 dia · **M** 1–2 dias · **G** 3+ dias.

### FE-01 — Estados de carregamento · Alta · P
**Objetivo:** o usuário sempre vê que a tela está carregando.
**Requisitos**
- Criar `loading.tsx` em `src/app/dashboard`, `src/app/admin`, `src/app/login`, `src/app/inscricao`.
- Nas telas com tabela (admin e dashboard), usar o `Skeleton`/`TableSkeleton` (FE-09) em vez de spinner; onde não houver estrutura previsível, spinner.
- Spinner com `role="status"` e texto acessível ("Carregando…") para leitor de tela.
- `admin/loading.tsx` também cobre `admin/login` (a página está sob `admin/`); conferir que o `admin/layout.tsx` não mostra a navegação para quem não está logado.
**Aceite**
- [ ] Ao navegar entre telas do admin com rede lenta (throttling "Slow 3G"), aparece indicador sem tela em branco e a navegação superior permanece.
- [ ] Nenhum layout shift brusco na troca do skeleton pelo conteúdo.

### FE-02 — Base de acessibilidade · Alta · M
Agrupa 3.2, 3.3, 3.4, 3.5 e 3.1 do relatório. **Primeiro PR da trilha** (base compartilhada).
**Requisitos**
- **Foco visível:** `focus-visible` com anel amarelo em `Button`, `Input`, `Select`, `Textarea`, links de navegação e `CopyButton`. Não remover o outline sem substituto.
- **Contraste:** escurecer `--strike-muted` de `#7b7b7b` para `#666666`. *Nota:* meu cálculo aproximado dá ≈3,7:1 → ≈5,0:1 sobre `#f0f0f0` (o relatório cita ~4,0 e ~5,7). A direção está certa e o resultado passa de 4,5:1; **confirmar com DevTools/axe**. Rever também texto `muted` sobre superfícies escuras.
- **Skip link** "Pular para o conteúdo" no `layout.tsx` e `id="main-content"` no `<main>` de cada layout/página (de preferência nos layouts, não página a página).
- **Erros de formulário:** `ErrorText` aceita `id`; campo recebe `aria-describedby` e `aria-invalid` quando há erro; erro de envio em `role="alert"`.
- **Botões só de ícone:** `aria-label` + `title`.
**Aceite**
- [ ] Percorrer login, inscrição, dashboard e admin só com Tab: sempre há foco visível e a ordem é lógica.
- [ ] Tab na primeira interação revela o skip link e Enter leva ao conteúdo.
- [ ] Leitor de tela anuncia a mensagem de erro ao focar o campo inválido.
- [ ] Axe/Lighthouse de acessibilidade sem violações de contraste ou de nome acessível nas telas principais.

### FE-03 — Confirmação em ações destrutivas · Alta · P
**Alvos** (rotas de mutação já mapeadas em `src/app/api`): desativar influenciador (`influencers/[id]/toggle-status`), **rejeitar** influenciador (`influencers/[id]/reject`), excluir envio (`shipments/[id]/delete`), excluir vídeo (`videos/[id]/delete`), excluir conteúdo pelo influenciador (`dashboard/content/[id]/delete`) e pelo admin (`content/[id]/delete`), desfazer conferência (`content/[id]/review`) e **registrar pagamento de comissão** (`influencers/[id]/commission-payment`, por ser financeiro).
**Requisitos**
- Componente `ConfirmButton` cliente (base no relatório) com confirmação **inline**.
- Ao entrar em modo de confirmação, mover o foco para o botão de confirmar; `Esc` cancela e devolve o foco ao botão original.
- O `<form>` de confirmação não pode ficar **aninhado** em outro `<form>` (HTML inválido). Se o botão atual estiver dentro de um form de linha, reestruturar.
- Texto de confirmação específico ("Excluir este conteúdo?"), não genérico.
**Aceite**
- [ ] Nenhuma dessas ações dispara com um único clique.
- [ ] Fluxo completo por teclado; `Esc` cancela.
- [ ] Sem JS a ação **não** é executada silenciosamente (aceitável falhar fechado nesses botões).
- [ ] As suítes existentes que exercitam essas rotas por `curl` continuam passando (a rota POST não muda).

### FE-04 — Feedback após ações (toast) · Alta · M
**Correção ao relatório:** o `Toast` proposto lê `?success=1`/`?error=` e mostra mensagem genérica. Isso (a) perde as mensagens específicas que as telas provavelmente já mostram e (b) abre risco de **injeção de texto por URL** se alguém passar a mensagem na query.
**Requisitos**
- Antes de implementar, **levantar como o app sinaliza sucesso/erro hoje** (seção 9) e padronizar.
- Convenção: redirecionar com `?ok=<codigo>` / `?erro=<codigo>`; um **mapa código→mensagem em pt-BR** no cliente. Código desconhecido → mensagem genérica.
- `Toast` em `<Suspense>` (necessário para `useSearchParams` no build), `role="status"` (sucesso) / `role="alert"` (erro), fecha sozinho em ~5 s e tem botão de fechar.
- Após exibir, limpar o parâmetro com `router.replace` para o toast não reaparecer em refresh/voltar.
- Mensagens de erro de formulário que já aparecem inline continuam inline; o toast é para resultado de ação.
**Aceite**
- [ ] Aprovar, desativar, criar envio, registrar/excluir conteúdo mostram toast correto.
- [ ] `?erro=<script>` ou texto arbitrário não é renderizado literalmente.
- [ ] Recarregar a página não repete o toast.

### FE-05 — Copiar link com um clique · Alta · P
**Requisitos**
- `CopyButton` em `/dashboard/links` (e onde houver link/cupom exibido para copiar).
- `aria-label` "Copiar link de <produto>"; anúncio "Link copiado" em região `aria-live="polite"`.
- Tratar falha: `navigator.clipboard` indisponível (contexto não seguro/navegador antigo) → fallback com seleção do texto e mensagem de erro; `await` dentro de `try/catch`.
- Limpar o `setTimeout` ao desmontar.
**Aceite**
- [ ] Copia o link completo com UTM; feedback visível ≤ 2 s.
- [ ] Em falha, o usuário recebe mensagem e consegue copiar manualmente.

### FE-06 — Navegação mobile · Média · M
**Requisitos**
- Menu hambúrguer abaixo de `md`. Existem **três** componentes de navegação (`TopBar`, `AdminNav`, `DashboardNav`): antes de implementar, entender o papel de cada um e **unificar** em uma base só (ver FE-11), com **uma única lista de itens** compartilhada entre desktop e mobile (evitar divergência).
- Mostrar o contador de conferência do admin também no mobile.
- `aria-expanded`, `aria-controls`, fecha com `Esc`, ao clicar em item e ao mudar de rota; foco preso ou retornado ao botão ao fechar.
- Botão "Sair" (POST) dentro do menu. Alvos de toque ≥ 44 px.
- Corrigir no relatório: `item.count && item.count > 0` pode renderizar `0`; usar comparação booleana explícita. O painel absoluto exige ancestral `relative`.
**Aceite**
- [ ] Em 375 px nenhum link é cortado nem sobreposto.
- [ ] Navegação e logout funcionam só com teclado e por toque.

### FE-07 — Tabelas responsivas · Baixa · G
**Correção técnica obrigatória:** o `ResponsiveTable` do relatório é um Client Component que recebe `render` e `mobileRender` como **funções via props**. Um Server Component **não pode** passar funções a um Client Component (não serializam), e `useMediaQuery` causa piscada de hidratação.
**Requisitos**
- Abordagem **só CSS, em Server Components**: renderizar a tabela em `hidden md:block` e a lista de cards em `md:hidden` (ou uma tabela com `data-label` transformada por CSS). Remover `useMediaQuery` deste caso.
- Aplicar por tela:
  - `/dashboard` (pedidos, cupom), `/dashboard/links`, `/admin` (influenciadores), lista de envios → **versão em cards** no mobile.
  - `/admin/analytics` (`min-w-[1100px]`) → **manter scroll horizontal dentro do container**, com primeira coluna fixa (`sticky`) e indicação visual de que rola. Card por linha não faz sentido para tabela de métricas.
- Remover `min-w-[…]` forçado das telas que ganharem cards.
**Aceite**
- [ ] Em 375 px a **página** não rola horizontalmente em nenhuma tela; só o container da tabela de análises.
- [ ] Sem flash/troca de layout na hidratação.
- [ ] Mesmos dados e ações nas duas versões.

### FE-08 — Paginação e busca · Média · G
Depende de **TD-02** (agregar no banco) para a parte de Análises. Priorizar listas do admin: influenciadores, envios, conteúdos e pedidos.
**Correções ao relatório**
- `Pagination`: **`<Link>` estilizado como botão**, não `<Button>` dentro de `<Link>` (HTML inválido). Preservar os demais parâmetros da URL (`q`, datas, filtros). Para muitas páginas, janela com reticências em vez de listar todas.
- `SearchInput`: o relatório promete debounce no checklist mas o código **não tem**; implementar debounce (~300 ms), `router.replace` (não `push`, para não poluir o histórico), resetar `page` para 1 ao buscar, `aria-label` e `role="search"`.
**Requisitos**
- Paginação **no servidor** (`skip`/`take`, tamanho padrão 20) com `page` **validado e limitado** (valor inválido → página 1; acima do total → última). Isso também resolve a classe de erro de "parâmetro malformado gera 500" (TD-01).
- Busca no servidor (`contains`, `mode: "insensitive"`), `q` com **tamanho máximo** (ex.: 100) e trim.
- Total para a paginação via `count` separado; avaliar índices (migração aditiva, testada em branch do banco antes).
**Aceite**
- [ ] Página 1, última e inválida (`?page=abc`, `?page=-1`, `?page=9999`) respondem sem erro 500.
- [ ] Buscar mantém filtros e volta para a página 1.
- [ ] Listas grandes (usar "Carregar dados de demonstração" e ampliar) não degradam o tempo de resposta.

### FE-09 — Polimento visual · Média/Baixa · M
Agrupa 5.4, 6.1, 6.2, 6.3.
- **`EmptyState`** com título, descrição e ação opcional, aplicado nas listas vazias (sem conteúdos, sem pedidos, sem links, sem envios).
- **`Skeleton`/`TableSkeleton`** reutilizados pelo FE-01. Adicionar `motion-safe:animate-pulse`.
- **Badges de status:** o relatório usa `bg-green-100 text-green-800` etc. (cores cruas do Tailwind). Preferir **tokens semânticos** no `globals.css` (`--strike-success`, `--strike-warning`, `--strike-neutral`) para manter o design system. **Nunca depender só da cor:** o texto do badge ("Ativo", "Pendente") permanece; validar contraste do texto sobre o fundo.
- **Transições:** o relatório sugere `transition: all` em `button, a, input, select, textarea`. Evitar `all` (anima propriedades indesejadas, custa desempenho). Usar `transition-colors`/`transition-shadow` e envolver animações em `@media (prefers-reduced-motion: no-preference)`.
**Aceite**
- [ ] Toda lista vazia mostra `EmptyState`.
- [ ] Com "reduzir movimento" ativado no sistema operacional, nenhuma animação roda.
- [ ] Status distinguíveis também em escala de cinza.

### FE-10 — Performance de fonte e logo · Baixa · P
- **Fontes:** a pasta `src/fonts` tem **6 arquivos `.otf`** (Light, Regular, Medium, Bold, ExtraBold, Black). Duas ações: (1) **converter para `.woff2`**, que costuma reduzir bem o tamanho em relação ao OTF sem perda visual (medir antes/depois); (2) antes de remover variantes, **auditar o uso real** (`font-light`, `font-medium`, `font-extrabold`, `font-black` e `font-*` em CSS). Remover só as que ninguém usa; caso contrário o navegador sintetiza o peso e o visual muda. `next/font/local` já usa `display: "swap"` por padrão; declarar explicitamente não faz mal, mas não é a correção.
- **Licença:** Helvetica Now Display é fonte comercial e os arquivos estão versionados no repositório. Confirmar que a licença da Strike cobre esse uso e, se o repositório algum dia ficar público, retirar as fontes dele.
- **Logo:** dimensionar `width`/`height` próximos ao tamanho exibido e remover `priority` onde não for LCP. Ganho pequeno.
**Aceite**
- [ ] Peso total de fontes carregadas reduzido e medido antes/depois (aba Network).
- [ ] Comparação visual das telas principais sem diferença perceptível.

### FE-11 — Organização da pasta de componentes · Alta · M
**Situação vista:** `src/components/` tem 12 arquivos soltos: `AdminNav`, `ContentBadges`, `ContentReviewActions`, `DashboardNav`, `DemoBanner`, `DemoCouponFields`, `PeriodFilterFields`, `ShipmentItemsFields`, `TopBar`, `TrendBarChart`, `ui.tsx`, `UsersTabs`. Primitivos genéricos (em `ui.tsx`) convivem com componentes específicos de uma tela, e não há pasta para hooks.
**Estrutura-alvo (sugestão; ajustar conforme o uso real de cada arquivo)**
```
src/components/
├── ui/          # primitivos: Button, Input, Label, Card, ErrorText, Badge, ...
│   └── index.ts # reexporta tudo: os imports de "@/components/ui" continuam funcionando
├── layout/      # TopBar, AdminNav, DashboardNav, MobileMenu, DemoBanner
├── admin/       # ContentReviewActions, UsersTabs, ShipmentItemsFields, DemoCouponFields
├── shared/      # PeriodFilterFields, TrendBarChart, ContentBadges, ConfirmButton,
│                # CopyButton, Toast, Pagination, SearchInput, EmptyState, Skeleton
└── (hooks em src/hooks, só se surgir necessidade real)
```
**Requisitos**
- Quebrar `ui.tsx` em um arquivo por primitivo, mantendo um `ui/index.ts` que reexporta: assim **nenhum import existente precisa mudar** e o PR fica pequeno.
- Primitivos que funcionam no servidor **não** recebem `"use client"`; a diretiva fica só nos componentes que precisam de estado/efeito.
- Todo componente novo dos itens FE-01…FE-10 já nasce na pasta certa.
- **Criar `dashboard/layout.tsx`** (só o admin tem layout): concentra `DashboardNav`, `<main id="main-content">` e o menu mobile, e elimina a repetição da navegação em cada página do painel. **Atenção:** a checagem de sessão continua **nas páginas e rotas** (via `dal`), não só no layout, porque layouts não reexecutam a cada navegação entre páginas filhas.
- **PR só de mover arquivos** (`git mv` + ajuste de imports), sem mudar comportamento (ver AR-07 sobre a janela de congelamento).
**Aceite**
- [ ] `tsc`, `lint`, `build` e as três suítes passam com resultado idêntico ao anterior.
- [ ] `git log --follow` ainda acompanha o histórico dos arquivos movidos.
- [ ] Nenhum componente de tela fica em `ui/`, nenhum primitivo fica em `admin/`.

### FE-12 — Páginas de erro e de "não encontrado" · Alta · P
**Situação:** a árvore não tem `error.tsx`, `not-found.tsx` nem `global-error.tsx`. Hoje qualquer falha inesperada (por exemplo, data malformada na URL, TD-01) cai na tela padrão do Next, e um `[id]` inexistente pode virar erro 500 em vez de 404.
**Requisitos**
- `app/not-found.tsx` e `app/global-error.tsx`; `admin/error.tsx` e `dashboard/error.tsx` (dentro do layout, mantendo a navegação) com mensagem em pt-BR e botão "Tentar novamente".
- Não exibir mensagem técnica nem stack ao usuário; registrar o erro no servidor.
- Páginas `[id]` (`admin/shipments/[id]`, `.../edit`, `admin/influencers/[id]/edit`, `.../approve`) chamam `notFound()` quando o registro não existe.
**Aceite**
- [ ] `/admin/shipments/inexistente` mostra 404 amigável, não 500.
- [ ] Forçar um erro numa página do painel mostra a tela de erro com navegação e botão de nova tentativa.
- [ ] Nenhum detalhe interno aparece na tela.

---

## 5. Trilha B — Arquitetura

### Estrutura-alvo (evolução, não reescrita)

Nomes reais dos arquivos atuais; a coluna de destino é **sugestão** a validar ao abrir cada arquivo.

```
src/lib/
├── auth/          # session, dal, password, magicLink, rateLimit, returnTo, adminRoles
├── admin/         # adminCounts, adminUsers, auditLog
├── demo/          # demoMode, demoSeed
├── dates/         # dateRanges (dividido em parse/validação, períodos, formatação)
├── shared/        # format, forms, brazilStates, videoEmbed
├── errors.ts      # AppError e subclasses (AR-03)
├── influencers/   # commission + queries.ts + service.ts (aprovar, rejeitar, ativar/desativar)
├── analytics/     # analytics + cálculo de ROI (AR-05)
├── orders/        # orderStatus + queries
├── content/       # já existe (labels, schema) + service
├── shipments/     # já existe (describe, investment, returns, schema) + service
├── checkout/      # provider.ts, yampi.ts, demo.ts (AR-04)
├── yampi/ shopify/  # já existem: clients, mapper puro, persistência
├── cron/          # já existe
└── email.ts
```

Os passos para chegar aqui estão no **AR-07** (páginas e rotas) e no **AR-08** (agrupar `lib`); a organização de `components/` está no **FE-11**.

Regra de dependência: **páginas e rotas chamam `queries`/`service`; `service` chama Prisma e provedores; funções em `domain/` não importam Prisma nem `next/*`**.

### AR-07 — Separar responsabilidades em páginas e rotas grandes · Alta · G (**executar primeiro**)
**Problema:** páginas e rotas concentram, no mesmo arquivo, leitura de sessão, leitura de parâmetros, consultas ao banco, regra de negócio, formatação e JSX. Isso impede testar, reaproveitar e dividir trabalho entre pessoas sem conflito.
**Regra-alvo por tipo de arquivo**

| Arquivo | Deve conter | Não deve conter | Limite de referência |
|---|---|---|---|
| `page.tsx` | sessão, parse de `searchParams`, chamada a `queries`, composição de seções | `prisma.*`, cálculo, formatação repetida | ~150 linhas |
| Seção da página (componente em `components/<área>/`) | JSX e props já prontas | acesso a banco | ~150 linhas |
| `route.ts` | sessão, validação, chamada ao serviço, resposta | `prisma.*`, regra de negócio | ~40 linhas |
| `lib/<domínio>/queries.ts` | leituras com Prisma, devolvendo dados prontos | JSX, `next/*` | — |
| `lib/<domínio>/service.ts` | mutações e regras, transações | JSX, `NextResponse` | — |
| `lib/domain/*` | funções puras (AR-05) | Prisma, `next/*` | — |

Os limites de linhas são referência para revisão, não regra rígida.
**Procedimento (uma etapa por PR, todas sem mudar comportamento)**
1. **Baseline:** listar os maiores arquivos e registrar no PR. No PowerShell é preciso `-LiteralPath`, porque os colchetes de `[id]` e `[slug]` são tratados como curinga (foi o que deixou essas rotas de fora do primeiro levantamento):
   ```powershell
   Get-ChildItem src -Recurse -File -Include *.ts,*.tsx | ForEach-Object {
     [PSCustomObject]@{
       Linhas  = @(Get-Content -LiteralPath $_.FullName).Count
       Arquivo = $_.FullName.Replace((Get-Location).Path + '\', '')
     }
   } | Sort-Object Linhas -Descending | Select-Object -First 25
   ```
2. **Congelar saída:** para cada página alvo, guardar o HTML/JSON de resposta com os **dados de demonstração** antes da mudança e comparar depois (mesma sessão, mesmos parâmetros). Diferença = regressão.
3. **Mover consultas** da página para `lib/<domínio>/queries.ts`, com a mesma forma de retorno.
4. **Consolidar formatação e helpers repetidos** em `lib/format.ts` (já existe; passa para `lib/shared/` no AR-08), com datas em fuso único e moeda `pt-BR`.
5. **Dividir o JSX** da página em seções dentro de `components/<área>/`.
6. **Mover validação** para `lib/validation` (AR-01) e **mutações** para `service.ts` (AR-02).
**Alvos identificados (baseline parcial de 29/09)**
O levantamento não incluiu os arquivos sob `[id]`/`[slug]` (erro de curinga do PowerShell), então a lista abaixo **está incompleta**. Falta ver, em especial, `admin/shipments/[id]/page.tsx` (detalhe com vendas na janela, ROI e conteúdos), `admin/influencers/[id]/edit/page.tsx` e `admin/shipments/[id]/edit/page.tsx`. A coluna "Provável" é hipótese a confirmar ao abrir o arquivo.

| Arquivo | Linhas | Provável | Ação |
|---|---|---|---|
| `app/admin/analytics/page.tsx` | 327 | Página com seções e cálculos; já existe `lib/analytics.ts` (240), então conferir o que ainda sobrou na página | Dividir em seções; tratar junto com TD-02 |
| `app/dashboard/page.tsx` | 266 | Consultas de pedidos/cupom diretamente na página (o relatório de arquitetura cita este arquivo) | Consultas para `lib/…/queries.ts`; seções em componentes |
| `app/admin/page.tsx` | 254 | Lista de influenciadores + ações | Consultas para `queries.ts`; alvo de FE-03 e FE-08 |
| `app/admin/shipments/page.tsx` | 215 | Listagem de envios (já usa `lib/shipments/returns`) | Seções; alvo de FE-08 |
| `app/admin/users/admins/page.tsx` | 208 | Gestão de administradores (formulário + lista) | Separar formulário e lista |
| `app/dashboard/content/page.tsx` | 168 | Formulário de registro + lista | Separar formulário e lista |
| `app/admin/content/page.tsx` | 150 | No limite de referência | Só se sobrar tempo |
| `lib/dateRanges.ts` | 322 | Muito para um utilitário de datas: provável mistura de parse/validação, cálculo de períodos e formatação | Dividir por responsabilidade; **primeiro candidato a testes unitários**; resolve TD-01 |
| `lib/analytics.ts` | 240 | Agregação em memória | TD-02 |
| `lib/demoSeed.ts` | 439 | Dados fictícios de demonstração | Não mexer; no máximo separar dados de lógica (baixa prioridade) |
| `lib/session.ts` | 117 | Sessão | Sem ação |

Nenhum arquivo passa de 440 linhas e só **seis páginas** ultrapassam o limite de referência de ~150. O problema é real, mas **o escopo é contido**: não é uma reescrita, são seis páginas e um utilitário de datas.
**Janela de congelamento:** os PRs de mover arquivos (este item e FE-11) tocam muitos arquivos. Combinar um período curto em que **ninguém mantém PR aberto** que mexa neles; mergear os movimentos primeiro e só depois todos rebaseiam.
**Não renomear rotas públicas:** em especial `/l/[slug]` (`src/app/l/[slug]/route.ts`; links curtos já distribuídos aos influenciadores). Mudar a URL quebra links em circulação.
**Aceite**
- [ ] Nenhuma `page.tsx` com `prisma.` diretamente; nenhum `route.ts` com regra de negócio inline.
- [ ] Saída das páginas alvo idêntica antes e depois, com dados de demonstração.
- [ ] Queries e helpers movidos têm ao menos um teste ou são exercitados por suíte existente.
- [ ] As três suítes continuam verdes a cada etapa.

### AR-08 — Agrupar `src/lib` por domínio · Média · P/M
**Problema:** 22 arquivos de áreas diferentes na raiz de `lib` (sessão, admin, demonstração, datas, formatação) dificultam achar onde algo mora e onde colocar código novo. `content/` e `shipments/` já mostram o padrão desejado.
**Requisitos**
- Mover conforme a estrutura-alvo da seção 5, **sem alterar lógica**. Usar o arrastar-e-soltar do VS Code, que atualiza os imports automaticamente (opção `typescript.updateImportsOnFileMove`), e conferir com `tsc --noEmit`.
- Um PR só, dentro da mesma **janela de congelamento** do FE-11/AR-07.
- Validar o destino de cada arquivo abrindo-o (ex.: `adminRoles` e `adminUsers` podem ficar em `auth/` ou `admin/`, conforme o que fazem).
- Não deixar arquivos "reexportando" de caminho antigo: o compilador aponta todo import quebrado.
**Aceite**
- [ ] `tsc`, `lint`, `build` e as três suítes verdes.
- [ ] Raiz de `src/lib` com no máximo `errors.ts` e `email.ts` (ou equivalente) e pastas.
- [ ] `git log --follow` preserva o histórico dos arquivos.

### AR-01 — Validação Zod em toda entrada · Alta · M
**Requisitos**
- **Webhook da Yampi:** validar o corpo com Zod (`safeParse`) depois da assinatura HMAC. **Risco:** schema rígido demais rejeita pedido legítimo e o pedido se perde. Portanto: (1) construir o schema a partir de **payloads reais** capturados (log em ambiente controlado), (2) campos não essenciais `optional`/`passthrough`, (3) em falha, **registrar o corpo/erro** e responder com o status que a Yampi trata como "reentregar" quando aplicável (confirmar na documentação da Yampi antes de escolher 400 vs 200).
- **Seguir a convenção existente `lib/<domínio>/schema.ts`** (já há em `content/` e `shipments/`), em vez de uma pasta central de validação. Criar schemas para influenciador/inscrição (nome, e-mail, telefone, CPF, tamanho de camisa), webhook (`lib/yampi/webhookSchema.ts`) e parâmetros de query (`page`, `q`, datas). Antes, ler `lib/forms.ts` para não duplicar o que ele já faz.
- Os campos `phone`/`cpf` do exemplo do relatório assumem um formato com máscara. **Conferir com o formulário e o `schema.prisma`** antes de exigir regex (não rejeitar dados já cadastrados).
- Todo campo livre com tamanho máximo (mantém invariante de segurança).
**Aceite**
- [ ] Payload real de `order.created`/`order.paid` continua sendo processado (teste com fixture).
- [ ] Payload malformado gera resposta controlada, nunca exceção não tratada.
- [ ] Testes unitários dos schemas com casos válidos e inválidos.

### AR-02 — Camada de serviço nas operações críticas · Alta · G
Extrair lógica das rotas/páginas para funções em `src/lib/<domínio>/`, seguindo `shipments/`. Ordem de migração (uma por PR):
1. **Aprovar e rejeitar influenciador** (`approve`, `reject`; mais valor; ver fluxo abaixo).
2. **Ativar/desativar influenciador** (`toggle-status`).
3. **Métricas do painel do influenciador** (`/dashboard`): mover as queries da página para `queries.ts`.
4. Registro e conferência de conteúdo.
5. Demais rotas: `commission-payment`, `shipments/[id]/{update,delete,return-note}`, `users/[id]/{update,password}`, `videos/[id]/delete`, `dashboard/content/[id]/delete`.

**Rotas finas:** sessão → parse/validação (Zod) → chamar serviço → mapear resultado/erro para resposta. Sem Prisma na rota.

**Fluxo "aprovar influenciador" (requisitos de robustez que o relatório não cobre)**
1. Validar entrada e estado (`PENDING`).
2. Criar cupom no provedor de checkout. Se o código **já existir** no provedor (tentativa anterior que falhou no meio), **reaproveitar** em vez de falhar.
3. Numa **transação** do banco: gravar o cupom e mudar o status para `ACTIVE` (e senha inicial, se houver).
4. Enviar e-mail de boas-vindas **como melhor esforço**: falha é registrada e vira aviso na tela, **não desfaz a aprovação**.
5. Modo demonstração: mesmo fluxo com o provedor demo (id `demo-<CÓDIGO>`).
**Aceite**
- [ ] Aprovar duas vezes seguidas (duplo clique) resulta em uma única aprovação.
- [ ] Falha do e-mail não deixa influenciador "meio aprovado".
- [ ] Falha na Yampi não deixa cupom órfão no banco.
- [ ] O serviço tem testes sem HTTP (provedor e e-mail substituídos por fakes).

### AR-03 — Erros tipados e mapeamento para HTTP · Média · P
- `src/lib/errors.ts`: `AppError` com `ValidationError`, `NotFoundError`, `BusinessRuleError`, `IntegrationError` (com `status` sugerido).
- Função única `mapErrorToResponse` usada pelas rotas. Serviços **lançam** erros tipados; erro desconhecido → 500 sem vazar detalhe interno.
- **Decisão:** exceções em vez de `Result`/`ok()`/`err()`. O relatório usa `Result` com `isErr()` sem definir o tipo; adotar exigiria criar e dominar mais uma abstração.
**Aceite**
- [ ] Rotas migradas retornam o mesmo status/redirect de antes nos casos existentes (suítes verdes).
- [ ] Mensagens de erro ao usuário em pt-BR e sem detalhes internos.

### AR-04 — Interface mínima de checkout · Média · M
- `CheckoutProvider` com **apenas o que o app usa hoje** (criar cupom, buscar cupom, listar pedidos desde uma data), sem generalizar para hipóteses futuras.
- Duas implementações: `yampi.ts` e `demo.ts`. Isso **substitui os `if` espalhados** que hoje checam "credenciais ausentes" (cadastro/aprovação, resincronização, crons).
- Escolha da implementação num único ponto, mantendo a regra: **demo = ausência das credenciais da Yampi**.
- Separar **mapper puro** (payload da Yampi → formato interno normalizado) de **persistência** (`upsertOrder`), para testar o mapeamento com fixtures.
- Shopify (catálogo): mesma separação, sem interface por enquanto.
**Aceite**
- [ ] Nenhum `isConfigured()` restante fora do ponto de escolha.
- [ ] Cadastro, aprovação, resincronização e crons no modo demonstração se comportam como hoje (suíte de 33 verificações verde).
- [ ] Mapper coberto por testes com payloads reais de exemplo.

### AR-05 — Consolidar e testar os cálculos · Média · P
**Situação:** boa parte já está extraída: `commission.ts`, `shipments/returns.ts` (janela de retorno), `shipments/investment.ts` e `format.ts`. Falta localizar o cálculo de **ROI** (provavelmente em `analytics.ts` ou na página de Análises) e garantir que exista **uma única implementação** por regra.
**Requisitos**
- Confirmar que ROI, comissão e retorno por envio têm cada um uma função só, sem cópia na página; se houver, unificar (mesma definição já decidida: base da receita = total do pedido; janela = parâmetro da tela).
- Não importar Prisma nem `next/*` nessas funções; a leitura do banco fica em `queries`.
- Dinheiro: usar o **mesmo tipo** que o banco/Prisma usa (verificar `Decimal`, `Float` ou centavos) e formatar só em `format.ts`.
- Cobrir com testes (AR-06): janela vazia, pedido na borda do primeiro/último dia, envio sem pedidos, arredondamento, comissão com valor zero.
**Aceite**
- [ ] Cada regra tem uma implementação e um teste.
- [ ] Números de Análises e do detalhe do envio **idênticos** aos de antes nos dados de demonstração.

### AR-06 — Testes e integração contínua · Alta · M
- Adicionar **Vitest**. Testes unitários (schemas, mappers, calculadoras) e de serviço (com fakes de provedor/e-mail e, quando precisar de banco, o Postgres local em UTF-8).
- Workflow do GitHub Actions: `lint` → `tsc` → `vitest` → `next build` em cada PR. Bloquear merge se falhar (proteção de branch).
- **Primeiros testes:** `lib/dateRanges.ts` (funções de data, fronteiras de dia e fuso, entradas inválidas) e `lib/shipments/returns.ts`. São o melhor custo-benefício: lógica pura, sem banco.
- Manter as suítes por `curl` como testes de ponta a ponta; documentar no README como rodá-las e, se possível, rodá-las também no CI contra um Postgres de serviço.
**Aceite**
- [ ] PR com teste quebrado não pode ser mergeado.
- [ ] Tempo do CI aceitável (< 5 min).

---

## 6. Trilha C — Débitos técnicos já mapeados (`ESTADO.md`)

Entram aqui porque se sobrepõem às melhorias acima.

| ID | Item | Prioridade | Esforço | Observação |
|---|---|---|---|---|
| **TD-01** | Datas malformadas na URL do painel do influenciador dão erro 500; datas formatadas sem fuso | Alta | P | Resolver junto com AR-01 (schema de query) e FE-08. **`lib/dateRanges.ts` (322 linhas) é o lugar natural da correção.** Definir fuso único (ex.: `America/Sao_Paulo`) para formatar e para fronteiras de dia |
| **TD-02** | Análises somam pedidos/cliques em memória | Média | M | Agregar no banco (`groupBy`/`_sum`/`_count`); pré-requisito da paginação em Análises. Comparar resultados antes/depois nos dados de demonstração |
| **TD-03** | Backfill grava pedidos sem cupom | Média | P | **Decisão de produto pendente** (seção 10): ignorar pedidos sem cupom conhecido ou gravar com `couponId` nulo? |
| **TD-04** | Sem CSP | Baixa | M | Começar em **`Content-Security-Policy-Report-Only`**; o Next usa scripts inline, então nonce/hash é necessário antes de impor. Só endurecer depois de ver relatórios limpos |
| **TD-05** | Dependências sem uso: `ws`, `@types/ws`, `@neondatabase/serverless` | Baixa | P | **Cuidado:** o `ESTADO.md` diz que o client Prisma usa driver Neon serverless em produção, e o `ws` é normalmente exigido pelo driver Neon em Node. Antes de remover, `grep` no código, checar o adaptador do Prisma e validar num **preview deploy** com acesso ao banco. Pode ser dependência transitiva legítima |
| **TD-06** | Comentários herdados em inglês (~250 linhas) | Baixa | P | Fazer de forma oportunista (seção 3.1) |
| **TD-07** | Garantia automática de sessão nas rotas de escrita | Média | P | Teste (Vitest) que percorre `src/app/api/admin/**` e `src/app/api/dashboard/**` e falha se algum `route.ts` não chamar a verificação de sessão (função de `dal`/`session`, nome a confirmar). Protege o invariante da seção 3.3 durante as refatorações, com ~38 route handlers |

---

## 6B. Trilha D — Funcionalidades novas

Diferente das trilhas A–C (melhorias sobre o que existe), esta trilha acrescenta comportamento novo. Entra na spec porque o grupo pediu, mas **depende da estrutura das trilhas anteriores** (consulta em `queries`, cálculo em função pura, período validado).

### FT-01 — Desempenho por modelo: mais vendido × vídeos feitos · Média · G
**Origem:** conversa do grupo. O influenciador poderia ver **qual modelo de camiseta vendeu mais e quantos vídeos fez com ele**. Seria uma métrica para os mais detalhistas: "essa aqui a galera gostou mais, vou focar nela".
**Objetivo:** dar ao influenciador uma visão por modelo que responda "onde estou vendendo mais e onde já investi conteúdo".

**Definições adotadas (default até o grupo decidir, ver seção 10)**
- **Modelo** = produto do catálogo (Shopify), somando todas as variações de tamanho/cor.
- **Venda** = item de pedido do cupom do influenciador, com o **mesmo critério de status** que já alimenta a métrica "Vendas" (`orderStatus.ts`), para os totais baterem.
- **Vídeo** = conteúdo registrado do tipo `reel` (confirmar se `post`/`story` em vídeo também contam).
- **Período** = o mesmo filtro do painel (`PeriodFilterFields`/`dateRanges.ts`): vendas pela data do pedido, vídeos pela data de publicação.
- Conteúdo conta **independentemente de conferido**, mostrando o total; mudar se o grupo preferir só os conferidos.

**Situação conhecida:** o `ESTADO.md` diz que a receita é calculada pelo **total do pedido** e que o conteúdo é registrado como post, story ou reel. **Não sabemos** se hoje o pedido guarda os itens nem se o conteúdo indica sobre qual produto é. Provavelmente **nenhum dos dois**, o que torna a etapa de dados a maior (seção 9, itens 21–24).

**Etapas (um PR cada)**

*FT-01a — Guardar os itens do pedido* (começar cedo: só pedidos processados a partir daí terão itens sem depender de backfill)
- Migração **aditiva**: tabela `OrderItem` (pedido, referência do produto, título como registrado no pedido, quantidade, valor do item), com chave única por pedido + identificador do item (ou SKU) para ser idempotente.
- `yampi/upsertOrder.ts` passa a gravar os itens; o schema do webhook (AR-01) inclui `items` como **opcional**, para não rejeitar pedido sem itens.
- Estender `yampi/backfillOrders.ts` para preencher itens de pedidos antigos, rodável mais de uma vez sem duplicar.
- Definir como o item da Yampi se liga ao produto do catálogo (SKU? id do produto?). **Se não houver correspondência, agrupar pelo título** do item e registrar o caso.

*FT-01b — Vincular conteúdo ao modelo*
- Migração aditiva: `ContentPost.productId` **opcional**.
- Formulário `dashboard/content` ganha campo "Modelo" (lista do catálogo + "Sem modelo específico"); `content/schema.ts` valida que o produto existe. Conteúdos antigos ficam sem modelo e aparecem como "Sem modelo informado".
- Tela de conferência do admin e `ContentBadges` mostram o modelo.

*FT-01c — Cálculo e consulta*
- Consulta por período agregada **no banco** (`groupBy`), escopada ao cupom do influenciador da sessão: unidades e valor por modelo; vídeos por modelo. Índices para `OrderItem` (pedido) e `ContentPost` (influenciador, modelo, data), em migração aditiva testada antes num branch do banco.
- Função pura `buildProductPerformance(vendas, vídeos)` em `lib/` que junta as duas listas. Regras: ordenar por unidades e, em empate, por valor e depois por título; incluir modelo com vídeos e **sem** vendas; incluir "Sem modelo informado" para conteúdo sem vínculo; excluir pedidos fora do critério de venda.

*FT-01d — Tela*
- Página nova `dashboard/products` (segue os nomes das irmãs `content`, `links`, `videos`), item "Modelos" no `DashboardNav`. **Não** aumentar `dashboard/page.tsx` (já com 266 linhas; ver AR-07).
- Destaque no topo: "Seu modelo mais vendido: X, N unidades, M vídeos". Abaixo, tabela: modelo · unidades · valor dos itens · vídeos. Indicar visualmente "vendeu e ainda sem vídeo".
- Mobile: cards (padrão do FE-07); estado vazio com `EmptyState` (FE-09); carregamento com skeleton (FE-01); período pelo filtro existente.
- Texto explicativo na tela: as vendas são as do **cupom no período**, sem ligação direta com um vídeo específico.

*FT-01e — Demonstração e testes*
- `demoSeed.ts` passa a gerar itens de pedido e conteúdos com modelo, para o recurso aparecer no modo demonstração.
- Testes unitários da função pura (casos acima) e uma **suíte de verificação** nova, no estilo das existentes, cobrindo: login do influenciador, período válido/ inválido, isolamento entre influenciadores e conferência de totais.

**Critérios de aceite**
- [ ] Com os dados de demonstração, a página lista os modelos ordenados por unidades e mostra a contagem de vídeos de cada um.
- [ ] A soma de unidades da tabela **é igual** ao total de unidades dos pedidos válidos do período.
- [ ] Um influenciador nunca vê dados de outro (teste com dois influenciadores).
- [ ] Período malformado na URL não gera erro 500 (TD-01/FE-12).
- [ ] Registrar conteúdo sem modelo continua funcionando; conteúdos antigos aparecem como "Sem modelo informado".
- [ ] Pedido sem itens (antigo ou sem backfill) não quebra a página.
- [ ] As três suítes existentes continuam verdes.

**Cuidados**
- **Valor por modelo não fecha com "Vendas":** o total do pedido inclui frete e desconto, o valor por item não. A tela deve chamar de "valor dos itens" e a **unidade é a métrica principal**.
- **Não exibir "vendas por vídeo" ou taxa de conversão:** não dá para atribuir a venda a um vídeo, então isso sugeriria uma causalidade que os dados não sustentam.
- Sem novas rotas de escrita, exceto a extensão da existente `api/dashboard/content`, que segue as regras de sessão, validação e tamanho máximo da seção 3.3.

**Fora do primeiro corte:** visão do admin (ranking geral de modelos e por influenciador), gráfico, conteúdo com vários modelos, exportação.

---

## 7. Plano de entrega

Sem datas fixas (o prazo do trabalho não consta nos arquivos): as **ondas** são ordenadas por dependência e valor. Cada onda cabe em ~1 semana para 5 pessoas em paralelo; ajuste ao calendário real.

| Onda | Conteúdo | Dependências | Quem pode paralelizar |
|---|---|---|---|
| **0 — Preparação** | AR-06 (Vitest + CI + proteção de `main`), suítes verdes como linha de base, decidir ambiente de preview/banco. Em seguida, **janela de congelamento** para **FE-11 (mover componentes), AR-08 (agrupar `lib`)** e a etapa 1–3 do **AR-07** (baseline, saída congelada, mover consultas) | — | 2 pessoas na preparação; movimentos feitos por 1–2 pessoas com os demais sem PR aberto |
| **1 — Base e ganhos rápidos** | (AR-07 etapas 4–6 continuam página a página) · **FE-02 primeiro** (base compartilhada), depois FE-01, FE-12, FE-03, FE-05, FE-04. Em paralelo: AR-01 (webhook) + TD-01 · **FT-01a** (começar a guardar itens do pedido, depois do schema do webhook) | FE-02 antes dos demais FE que mexem em `ui.tsx` | FE (3) · AR (1–2) |
| **2 — Estrutura e mobile** | FE-06, FE-07 · AR-03, AR-02 (aprovar e toggle) | FE-02; AR-03 antes de AR-02 | FE (2) · AR (2–3) |
| **3 — Escala de dados e integração** | FE-08 + TD-02 · AR-04, AR-05, AR-02 (métricas do dashboard, conteúdo) · **FT-01b/c/d/e** | AR-01 (schema de query); TD-02 antes da paginação de Análises | Trilhas independentes |
| **4 — Acabamento** | FE-09, FE-10, TD-04 (report-only), TD-05, tradução residual (TD-06) | — | Livre |

**Corte mínimo recomendado** se o tempo apertar: Onda 0 (com FE-11 e AR-07 nas telas maiores) + Onda 1 completa + AR-02 (aprovar). Entrega o maior ganho de UX/acessibilidade e a primeira demonstração de serviço testável.

### Riscos e mitigação

| Risco | Prob. | Impacto | Mitigação |
|---|---|---|---|
| Push na `main` publica regressão | Média | Alto | PR + preview + CI obrigatório; proteção de branch |
| Preview escreve no banco de produção | Média | Alto | Branch do Neon por preview ou variáveis separadas; verificar antes da Onda 1 |
| Schema Zod do webhook rejeita pedido válido | Média | Alto | Schema a partir de payload real, campos opcionais, log de rejeitados, teste com fixture |
| Conflitos de merge em `ui.tsx`/`globals.css`/nav | Alta | Médio | FE-02 mergeado primeiro; PRs pequenos; rebase frequente |
| PRs de mover arquivos (FE-11/AR-07) geram conflito em todo PR aberto | Alta | Médio | Janela de congelamento; movimentos primeiro, em PR só de `git mv`; demais rebaseiam depois |
| Refatoração de serviço muda comportamento | Média | Médio | Migrar uma operação por PR; suítes existentes como rede de segurança; comparar saída antes/depois |
| Remover dependência que o driver Neon usa | Baixa | Alto | Validar TD-05 em preview antes de mergear |
| Itens da Yampi não correspondem ao catálogo do Shopify (FT-01) | Média | Médio | Agrupar pelo título do item como plano B; registrar casos sem correspondência |
| Sem histórico de itens: modelo mais vendido só vale dos pedidos em diante (FT-01) | Alta | Médio | Começar FT-01a cedo e rodar o backfill; avisar na tela quando o período tiver pedidos sem itens |
| Escopo de arquitetura crescer para "Clean Architecture completa" | Média | Médio | Seção 2 é o contrato; itens "adiar/descartar" só reabrem com bug ou necessidade concreta |

---

## 8. Fora de escopo e itens descartados

- Monorepo, API standalone, workers separados.
- **Migrar as rotas POST para Server Actions:** reduziria arquivos de rota, mas as suítes por `curl` e os formulários atuais dependem dessas URLs. Reavaliar depois da Onda 3.
- Entidades ricas/Value Objects/Repository por interface, container de DI, event bus (reabrir apenas com motivo concreto).
- **Prefetch em `<Link>` (relatório 4.3):** `<Link>` já faz prefetch por padrão; nada a fazer além de não desabilitar.
- **`DateInput` customizado (relatório 5.3):** o próprio relatório conclui que o `type="date"` nativo funciona; `min`/`max`/`required` nativos bastam. A validação que importa é **no servidor** (TD-01/AR-01).
- Internacionalização, tema escuro, redesign visual.
- Novas funcionalidades de negócio, **exceto as da Trilha D** (`FT-xx`).

---

## 9. Verificar antes de começar

Confirmar no código (impactam requisitos acima):

1. **`ui.tsx`:** API atual de `Button` (variantes, `cx`), `Input`, `ErrorText` (aceita `id`?), tokens `strike-*` em `globals.css` e versão do Tailwind.
2. **Feedback atual:** como as telas sinalizam sucesso/erro (query string? cookies? nada?) — define FE-04.
3. **Navegação:** estrutura de `TopBar` e `DashboardNav` e onde vive o contador de conferência — FE-06.
4. **Botões destrutivos:** estão dentro de `<form>` de linha? — FE-03.
5. **`schema.prisma`:** campos e tipos de `cpf`, `phone`, `shirtSize`, valores monetários (`Decimal`/`Float`/centavos), índices em `Order.orderedAt` — AR-01, AR-05, FE-08.
6. **Payloads reais da Yampi** (`order.created`, `order.paid`, `order.status.updated`) para montar o schema do webhook — AR-01.
7. **Vercel/Neon:** o build roda `prisma migrate deploy`? previews usam qual banco? — Onda 0 e qualquer migração de índice.
8. **Uso real de `ws` / `@neondatabase/serverless`** — TD-05.
9. **Uso real de pesos de fonte** — FE-10.
10. **Tamanho dos arquivos:** baseline parcial feito em 29/09; **reexecutar com `-LiteralPath`** (comando no AR-07) para incluir as rotas `[id]`/`[slug]`.
11. **Papel de `TopBar`, `AdminNav` e `DashboardNav`:** o que cada um faz e onde se sobrepõem — FE-06 e FE-11.
12. **Uso de cada componente** (`ContentBadges`, `PeriodFilterFields`, `TrendBarChart`…): em quantas telas aparece, para decidir entre `admin/` e `shared/` — FE-11.
13. **Rota `/l` (links curtos):** como resolve o código, se registra clique a cada acesso e se filtra bots. É caminho público e sensível a volume; entra na validação (AR-01) e no cuidado do AR-07.
14. **Origem da pasta:** o nome `strike-influencer-portal-main` é o típico de download em ZIP do GitHub. Confirmar que cada integrante trabalha num **clone com Git** (o fluxo de branch/PR da seção 3.1 depende disso).
15. **Alertas do editor:** o ícone amarelo na barra lateral do VS Code pode indicar avisos de TypeScript/ESLint; abrir o painel Problems e tratar antes de começar.
16. **`.github/` e testes:** o print não mostra pasta de workflows nem de testes; se já existirem, ajustar AR-06.
17. **`admin/layout.tsx`:** envolve `admin/login`? Como decide exibir a navegação? — FE-01, FE-06.
18. **`lib/dal.ts` e `lib/session.ts`:** quais funções expõem; e se os pares `api/admin/login|logout` e `api/login|logout` duplicam lógica — AR-07, TD-07.
19. **`lib/forms.ts` e `lib/returnTo.ts`:** o que fazem (leitura de formulário? redirecionamento seguro?), para não duplicar em FE-04 e AR-01.
20. **Páginas `[id]`:** já chamam `notFound()` quando o registro não existe? — FE-12.
21. **Itens do pedido:** o payload da Yampi traz os itens (SKU, id do produto, quantidade, valor)? O modelo `Order` guarda algo além do total? — FT-01a.
22. **Ligação Yampi ↔ Shopify:** que chave relaciona o item da Yampi ao produto do catálogo (SKU, id)? — FT-01a.
23. **`ContentPost`:** campos atuais, tipos existentes (post/story/reel) e se já há relação com produto ou com envio — FT-01b.
24. **"Vídeos" no app:** as telas `videos` (admin e dashboard) são vídeos da marca para o influenciador, e não os que ele produz; confirmar para não misturar com o conteúdo registrado — FT-01.

---

## 10. Decisões em aberto (para o grupo)

1. **TD-03:** pedidos sem cupom no backfill: ignorar ou gravar sem cupom? (Afeta relatórios de Análises.)
2. **Prazo do trabalho** e quantas ondas cabem (define o corte da seção 7).
3. **Preview deploys:** aceitam escrever num banco de teste (branch do Neon)?
4. **Testes E2E no CI:** vale rodar as suítes `curl` contra Postgres de serviço no GitHub Actions, ou ficam manuais antes do merge?
5. **FT-01, definição de "vídeo":** só `reel`, ou também `post` e `story` em vídeo?
6. **FT-01, definição de "modelo":** produto do catálogo (somando tamanhos) ou cada variação?
7. **FT-01, conteúdo com vários modelos:** basta um modelo por conteúdo no primeiro corte?
8. **FT-01, quais conteúdos contam:** todos os registrados ou só os já conferidos pela equipe?

---

## Apêndice — Rastreabilidade dos itens originais

| Relatório | Item | Destino |
|---|---|---|
| Frontend 1.1 | Loading states | FE-01 |
| Frontend 1.2 | Confirmação destrutiva | FE-03 |
| Frontend 1.3 | Toast | FE-04 (corrigido) |
| Frontend 1.4 | Copiar link | FE-05 |
| Frontend 2.1 | Tabelas mobile | FE-07 (corrigido) |
| Frontend 2.2 | Menu mobile | FE-06 |
| Frontend 2.3 | Formulários em coluna | Já correto (`sm:grid-cols-2`); revisar campos na FE-07 |
| Frontend 3.1–3.5 | Acessibilidade | FE-02 |
| Frontend 4.1 / 4.2 | Logo / fontes | FE-10 |
| Frontend 4.3 | Prefetch | Descartado |
| Frontend 5.1 / 5.2 | Paginação / busca | FE-08 (corrigido) |
| Frontend 5.3 | DateInput | Descartado |
| Frontend 5.4 | Empty state | FE-09 |
| Frontend 6.1–6.3 | Badges, skeleton, animações | FE-09 (corrigido) |
| Arquitetura 1.1 / 1.2 | Acoplamento / fat controllers | AR-02 |
| Arquitetura 1.3 | Integrações acopladas | AR-04 |
| Arquitetura 1.4 | Sem camada de serviço | AR-02 |
| Arquitetura 1.5 / 6 | Validação inconsistente / Zod | AR-01 |
| Arquitetura 2.2 | Repository pattern | Adiado |
| Arquitetura 2.5 / 2.6 | Entidades / Value Objects | Adiado (AR-05 cobre o essencial) |
| Arquitetura 3.1 | Adapter de checkout | AR-04 |
| Arquitetura 3.2 | Event-driven | Descartado |
| Arquitetura 4 | Monorepo | Fora de escopo |
| Arquitetura 5 | Container de DI | Descartado |
| Arquitetura 7 (Fase 4) | Testes | AR-06 |
| `ESTADO.md` Pendências | Webhook, datas, análises, CSP, deps, backfill | AR-01, TD-01…TD-06 |
| Observação do grupo / árvore de pastas | Código "em blocos", sem separação de responsabilidades | AR-07 |
| Árvore de pastas | `components/` plano e `ui.tsx` único | FE-11 |
| Árvore de pastas | 3 componentes de navegação | FE-06, FE-11 |
| Árvore de pastas | 6 fontes `.otf` em `src/fonts` | FE-10 (conversão para woff2, licença) |
| Baseline de linhas (29/09) | 6 páginas > 150 linhas; `dateRanges.ts` com 322 | AR-07 (tabela de alvos), TD-01, AR-06 |
| Árvore de rotas de API | Rotas de mutação por ação (`reject`, `commission-payment`, `videos/delete`…) | FE-03 (alvos), AR-02 (ordem) |
| Árvore de `src` (29/09) | Ausência de `error.tsx`/`not-found.tsx`/`loading.tsx` | FE-12, FE-01 |
| Árvore de `src` (29/09) | `dashboard` sem layout próprio | FE-11 |
| Árvore de `src` (29/09) | 22 arquivos soltos em `src/lib` | AR-08 |
| Árvore de `src` (29/09) | `schema.ts` por domínio, `commission.ts`, `format.ts` já existem | AR-01 (convenção), AR-05 (reduzido) |
| Árvore de `src` (29/09) | ~38 route handlers | TD-07 |
| Conversa do grupo (print) | Modelo mais vendido e vídeos feitos por modelo | FT-01 |
