## 4. Projeto da Solução

<span style="color:red">Pré-requisitos: <a href="3-Modelagem-Processos-Negócio.md"> Modelagem do Processo de Negócio</a></span>

## 4.1. Arquitetura da solução

O Strike Influencer Portal é uma aplicação web única, construída com Next.js, que reúne front-end
e back-end no mesmo projeto. As telas são renderizadas no servidor (React Server Components) e só
os componentes interativos (menus, botões de copiar, confirmações, avisos) rodam no navegador. As
ações que gravam dados são formulários enviados a rotas de API do próprio sistema, que validam a
entrada, conferem a sessão e o nível de acesso do usuário e gravam no banco PostgreSQL por meio do
Prisma.

```mermaid
flowchart LR
    subgraph Usuarios["Usuários"]
        A["Equipe Strike<br/>(Dono, Gestor, Leitura)"]
        I["Influenciador"]
        V["Cliente final<br/>(clica no link)"]
    end

    subgraph Vercel["Vercel (hospedagem)"]
        subgraph App["Aplicação Next.js"]
            ADM["/admin<br/>painel da equipe"]
            DASH["/dashboard<br/>painel do influenciador"]
            PUB["Páginas públicas<br/>login, inscrição, privacidade"]
            API["Rotas de API<br/>/api/admin, /api/dashboard,<br/>/api/login, /api/webhooks, /api/cron"]
            LINK["/l/[slug]<br/>redirecionamento dos links"]
            LIB["Regras de negócio (src/lib)<br/>comissão, ROI, retorno do envio,<br/>pontuação, metas, carga de conteúdo,<br/>sessão, limite de tentativas"]
        end
        CRON["Agendador (cron)"]
    end

    DB[("PostgreSQL<br/>Neon")]
    YAMPI["Yampi<br/>checkout, pedidos, cupons"]
    BESTFY["Bestfy<br/>meio de pagamento"]
    SHOP["Shopify<br/>catálogo de produtos"]
    MAIL["Resend<br/>e-mail de acesso"]

    A --> ADM
    I --> DASH
    I --> PUB
    V --> LINK
    ADM --> API
    DASH --> API
    PUB --> API
    API --> LIB
    LINK --> LIB
    LIB -->|Prisma| DB
    YAMPI -->|webhook de pedido| API
    BESTFY -->|aviso de venda| API
    CRON -->|sincronizações diárias| API
    API -->|consulta pedidos e cupons| YAMPI
    API -->|consulta produtos| SHOP
    API -->|link de acesso| MAIL
    LINK -->|redireciona com UTM| SHOP
```

**Módulos**

| Módulo | Responsabilidade |
| --- | --- |
| Painel administrativo (`/admin`) | Panorama do mês, influenciadores e aprovação de cadastros, metas mensais, envios de produtos e retorno de cada envio, registro e conferência de conteúdos, comissões (com taxa por influenciador), análises, prospecção de novos influenciadores, vídeos tutoriais, administradores com níveis de acesso e histórico de ações. |
| Painel do influenciador (`/dashboard`) | Vendas e comissão do mês pelo cupom, meta do mês, conquistas (carga de conteúdo, envios recebidos e comissões pagas), links curtos por produto com contagem de cliques, vídeos tutoriais e troca de senha. |
| Páginas públicas | Inscrição do influenciador (com consentimento da política de privacidade), login por senha ou por link enviado ao e-mail, política de privacidade. |
| Links curtos (`/l/[slug]`) | Registra o clique (ignorando robôs e prévias de links) e redireciona para a página do produto na loja com os parâmetros UTM do influenciador. |
| Integrações | Webhook e sincronização de pedidos da Yampi, avisos de venda da Bestfy (só venda paga vira pedido, sem dados pessoais do cliente), catálogo do Shopify, envio de e-mail pela Resend. Sem as credenciais da Yampi o sistema entra em **modo demonstração**, com dados fictícios carregados pelo painel. |
| Tarefas agendadas | Sincronização diária de cupons, produtos e pedidos e limpeza dos registros vencidos do limite de tentativas. |
| Regras de negócio (`src/lib`) | Cálculo de comissão, ROI, retorno do envio, pontuação de desempenho, metas e ritmo, carga de conteúdo e níveis, sessão e níveis de acesso, limite de tentativas contra força bruta, validação de CPF. |

### 4.2. Protótipos de telas

As telas foram desenhadas a partir dos dois perfis levantados com a Strike: a **equipe**, que
precisa registrar o que foi enviado a cada influenciador e medir o retorno, e o **influenciador**,
que precisa acompanhar as próprias vendas e registrar o conteúdo que produziu sem depender da
equipe. Por isso o sistema tem duas áreas separadas, cada uma com menu próprio, e o mesmo padrão
visual nas duas (cartões de indicadores no topo, listas com busca e paginação, formulários
curtos). Todas as telas funcionam no celular, onde as tabelas viram cartões.

O fluxo de navegação entre as telas é o seguinte:

```mermaid
flowchart TD
    H["Página inicial"] --> L["Login do influenciador"]
    H --> INS["Inscrição"]
    H --> LA["Login da equipe"]
    INS -->|cadastro pendente| P["Cadastros pendentes"]

    LA --> PAN["Panorama da equipe"]
    PAN --> AV["Influenciadores"]
    AV --> PERF["Perfil do influenciador<br/>(comissão, meta, atalhos)"]
    PAN --> AM["Metas"]
    PAN --> AP["Prospecção"]
    AV --> AU["Usuários: influenciadores,<br/>pendentes, administradores, perfil"]
    AV --> AE["Envios"] --> AED["Detalhe do envio<br/>(retorno e conteúdos)"]
    AV --> AC["Conteúdos<br/>(registro pela equipe e conferência)"]
    AV --> AA["Análises<br/>(vendas, ROI, pontuação)"]
    AV --> AVI["Vídeos tutoriais"]
    P -->|aprovar com cupom| AU

    L --> DV["Painel do influenciador"]
    DV --> DQ["Conquistas"]
    DV --> DL["Meus links"]
    DV --> DVI["Vídeos"]
    DV --> DS["Segurança (senha)"]
```

As telas implementadas estão na seção [6. Interface do Sistema](6-Interface-Sistema.md).

## Diagrama de Classes

O sistema não usa classes no sentido da orientação a objetos: as entidades são modelos do Prisma
e as regras ficam em funções. O diagrama abaixo mostra as entidades do domínio com seus
principais atributos, as operações de negócio associadas a cada uma e as associações.

```mermaid
classDiagram
    class Influenciador {
        nome
        email
        status: PENDENTE | ATIVO | INATIVO
        telefone, cpf, endereço
        cupomDesejado
        consentimentoPrivacidade
        +inscrever()
        +aprovar(cupom, senhaInicial)
        +ativarOuDesativar()
        +trocarSenha()
    }
    class Cupom {
        codigo
        tipoDesconto
        valorDesconto
        ativo
    }
    class Pedido {
        status
        valorTotal
        valorProdutos
        dataPedido
        estornadoEm
        +contaComoVenda()
    }
    class ItemPedido {
        titulo
        quantidade
        valorUnitario
    }
    class Produto {
        titulo
        urlLoja
        custoPorItem
    }
    class LinkUTM {
        slug
        utmSource, utmMedium, utmCampaign
        +registrarClique()
    }
    class Clique {
        dataClique
        origem
    }
    class Envio {
        dataEnvio
        frete
        observacao
        observacaoRetorno
        +investimento()
        +retorno(janelaDias)
    }
    class ItemEnvio {
        quantidade
        custoUnitario
    }
    class Colecao {
        nome
    }
    class Conteudo {
        tipo: POST | STORY | REEL
        rede: INSTAGRAM | TIKTOK | OUTRA
        dataPublicacao
        url
        status: AGUARDANDO | CONFERIDO
        +conferir()
    }
    class PagamentoComissao {
        mes
        pago
        +comissao() taxa do mês sobre os produtos
    }
    class TaxaComissao {
        mes
        taxaPontosBase
        +taxaVigente(mes) 5% sem taxa própria
    }
    class MetaMensal {
        mes
        metaVendas
        metaConteudos
        +progresso()
        +ritmo()
    }
    class Prospecto {
        nome
        perfil
        rede
        seguidores
        potencial: 0 a 100
        etapa: IDENTIFICADO | CONTATADO | NEGOCIANDO | FECHADO | DESCARTADO
        proximoContato
        +mudarEtapa()
        +converterEmInfluenciador()
    }
    class AvisoBestfy {
        recebidoEm
        idTransacao
        status
        +virarPedido() só venda paga
    }
    class Administrador {
        nome
        email
        nivel: DONO | GESTOR | LEITURA
        ativo
    }
    class HistoricoAdmin {
        acao
        alvo
        detalhes
    }
    class VideoTutorial {
        titulo
        url
        ordem
    }

    Influenciador "1" -- "0..1" Cupom
    Cupom "1" -- "*" Pedido
    Pedido "1" *-- "*" ItemPedido
    Influenciador "1" -- "*" LinkUTM
    Produto "1" -- "*" LinkUTM
    LinkUTM "1" *-- "*" Clique
    Influenciador "1" -- "*" Envio
    Colecao "0..1" -- "*" Envio
    Envio "1" *-- "*" ItemEnvio
    Produto "1" -- "*" ItemEnvio
    Influenciador "1" -- "*" Conteudo
    Envio "0..1" -- "*" Conteudo
    Produto "0..1" -- "*" Conteudo
    Influenciador "1" -- "*" PagamentoComissao
    Administrador "1" -- "*" HistoricoAdmin
    Influenciador "1" -- "*" TaxaComissao
    Influenciador "1" -- "*" MetaMensal
    Influenciador "0..1" -- "0..1" Prospecto
    Administrador "0..1" -- "*" Prospecto
    AvisoBestfy "*" ..> "0..1" Pedido : gera
```

O `Conteudo` tem ainda a operação de **carga**: os conteúdos conferidos do mês somam pontos (reel
3, post 2, story 1), que definem o nível mostrado ao influenciador na tela de conquistas. Essa
conta não tem tabela própria; sai dos conteúdos, envios e pagamentos já gravados.

### 4.3. Modelo de dados

O modelo de dados é único e atende aos dois processos do sistema: o **acompanhamento das vendas
do influenciador** (cupom, pedidos, links e cliques, comissões) e o **controle de envios e do
retorno** (envios, itens, conteúdos publicados). O controle de acesso está no próprio modelo:
`Influencer` guarda a senha e o status do influenciador, e `AdminUser` guarda a equipe da Strike
com o nível de acesso (Dono, Gestor ou Leitura), conforme os papéis dos processos.

#### 4.3.1 Modelo ER

```mermaid
erDiagram
    Influencer ||--o| Coupon : "possui"
    Coupon ||--o{ Order : "gera"
    Order ||--|{ OrderItem : "contém"
    Influencer ||--o{ UtmLink : "divulga"
    Product ||--o{ UtmLink : "aponta para"
    UtmLink ||--o{ ClickEvent : "recebe"
    Influencer ||--o{ Shipment : "recebe"
    Collection |o--o{ Shipment : "agrupa"
    Shipment ||--|{ ShipmentItem : "contém"
    Product ||--o{ ShipmentItem : "é enviado em"
    Influencer ||--o{ ContentPost : "publica"
    Shipment |o--o{ ContentPost : "motiva"
    Product |o--o{ ContentPost : "aparece em"
    Influencer ||--o{ CommissionPayment : "recebe"
    Influencer ||--o{ LoginToken : "usa"
    AdminUser |o--o{ AdminAuditLog : "registra"
    Influencer ||--o{ InfluencerGoal : "tem meta"
    Influencer ||--o{ InfluencerCommissionRate : "tem taxa"
    Influencer |o--o| Prospect : "veio de"
    AdminUser |o--o{ Prospect : "acompanha"
```

#### 4.3.2 Esquema Relacional

Chaves primárias em **negrito**, chaves estrangeiras em _itálico_.

| Tabela | Colunas | Restrições |
| --- | --- | --- |
| Influencer | **id**, name, email, passwordHash, sessionVersion, status, phone, cpf, shirtSize, addressStreet, addressNumber, addressComplement, addressNeighborhood, addressCity, addressState, addressZip, desiredCouponCode, privacyConsentAt, privacyPolicyVersion, createdAt, updatedAt | email único e normalizado (CHECK) |
| Coupon | **id**, yampiPromoId, code, discountType, discountValue, active, _influencerId_, createdAt, updatedAt | code, yampiPromoId e influencerId únicos (um cupom por influenciador) |
| Order | **id**, yampiOrderId, _couponId_, status, valueTotal, valueDiscount, valueProducts, orderedAt, reversedAt, rawItems, createdAt, updatedAt | yampiOrderId único; índice (couponId, orderedAt) |
| OrderItem | **id**, _orderId_, itemKey, productRef, title, quantity, unitValue, createdAt, updatedAt | único (orderId, itemKey) |
| Product | **id**, shopifyGid, handle, title, imageUrl, onlineStoreUrl, costPerItem, syncedAt | shopifyGid e handle únicos |
| UtmLink | **id**, slug, _influencerId_, _productId_, utmSource, utmMedium, utmCampaign, createdAt | slug único |
| ClickEvent | **id**, _utmLinkId_, clickedAt, referrer, userAgent | índice (utmLinkId, clickedAt) |
| Collection | **id**, name, createdAt | name único |
| Shipment | **id**, _influencerId_, _collectionId_, shippedAt, shippingFee, note, returnNote, createdAt, updatedAt | |
| ShipmentItem | **id**, _shipmentId_, _productId_, quantity, unitCost, createdAt | |
| ContentPost | **id**, _influencerId_, _shipmentId_, _productId_, type, network, publishedAt, url, note, status, reviewedAt, createdAt, updatedAt | type, network e status por enumeração |
| CommissionPayment | **id**, _influencerId_, month, paid, paidAt, createdAt, updatedAt | único (influencerId, month) |
| TutorialVideo | **id**, title, description, url, order, createdAt, updatedAt | |
| LoginToken | **id**, tokenHash, _influencerId_, expiresAt, usedAt, createdAt | tokenHash único (só o hash é guardado) |
| AdminUser | **id**, name, email, passwordHash, role, active, sessionVersion, createdAt, updatedAt | email único; role por enumeração |
| AdminAuditLog | **id**, _adminId_, adminName, action, target, details, createdAt | |
| RateLimitBucket | **key**, count, resetAt | |
| GoalDefault | **month**, revenueTarget, contentTarget, updatedAt | meta padrão do mês |
| InfluencerGoal | **_influencerId_**, **month**, revenueTarget, contentTarget, updatedAt | chave composta (influencerId, month) |
| InfluencerCommissionRate | **_influencerId_**, **month**, rateBasisPoints, updatedAt | chave composta (influencerId, month); taxa em pontos-base |
| Prospect | **id**, name, handle, network, followers, engagementRate, niche, city, state, email, phone, source, fitScore, stage, stageChangedAt, _ownerId_, nextContactAt, note, _influencerId_, createdAt, updatedAt | único (network, handle); influencerId único; stage por enumeração |
| BestfyEvento | **id**, recebidoEm, evento, transactionId, status, payload, transacao, erro | índices em transactionId e recebidoEm |

As metas e as taxas de comissão valem a partir do mês em que são gravadas: a consulta usa a linha
mais recente até o mês pedido, e os meses anteriores não são reescritos. Sem taxa própria, a
comissão é de 5%. A tabela `BestfyEvento` guarda os avisos de venda recebidos do meio de pagamento,
sem os dados pessoais do cliente; cada aviso de venda paga vira um pedido em `Order`.

Exclusões em cascata: apagar um influenciador apaga cupom, links, cliques, envios, conteúdos e
pagamentos dele. Conteúdos perdem o vínculo (ficam nulos) quando o envio ou o produto é apagado,
e o histórico do admin mantém o nome de quem fez a ação mesmo que o usuário seja excluído.

#### 4.3.3 Modelo Físico

O script completo de criação das tabelas, índices e chaves estrangeiras está em
[`código-fonte/db/schema.sql`](../código-fonte/db/schema.sql). Ele é gerado a partir do esquema do
Prisma ([`schema.prisma`](../código-fonte/strike-influencer-portal/prisma/schema.prisma)); as
migrações aplicadas em produção, em ordem, estão em
[`prisma/migrations`](../código-fonte/strike-influencer-portal/prisma/migrations). Trecho:

```sql
CREATE TABLE "Influencer" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "status" "InfluencerStatus" NOT NULL DEFAULT 'ACTIVE',
    ...
    CONSTRAINT "Influencer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Shipment" (
    "id" TEXT NOT NULL,
    "influencerId" TEXT NOT NULL,
    "collectionId" TEXT,
    "shippedAt" TIMESTAMP(3) NOT NULL,
    "shippingFee" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "note" TEXT,
    "returnNote" TEXT,
    ...
    CONSTRAINT "Shipment_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Shipment" ADD CONSTRAINT "Shipment_influencerId_fkey"
    FOREIGN KEY ("influencerId") REFERENCES "Influencer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

### 4.4. Tecnologias

| **Dimensão** | **Tecnologia** |
| --- | --- |
| Linguagem | TypeScript |
| Front end | Next.js 16 (App Router) + React 19, Tailwind CSS 4 |
| Back end | Next.js 16 (rotas de API), Node.js 22 |
| SGBD | PostgreSQL (Neon em produção) |
| Acesso a dados | Prisma 7 (ORM e migrações) |
| Validação | Zod 4 |
| Autenticação | Cookies assinados com `jose`, senhas com scrypt (`node:crypto`), link de acesso por e-mail |
| Serviços externos | Yampi (checkout, pedidos, cupons), Bestfy (meio de pagamento), Shopify (catálogo), Resend (e-mail) |
| Testes | Vitest (unitários) e roteiro E2E com `curl` contra o sistema rodando |
| Deploy | Vercel, com publicação automática a cada atualização da branch principal; alternativa em contêineres (Docker) |
| Ferramentas | Visual Studio Code, Git e GitHub (issues, quadro Kanban, pull requests, GitHub Actions) |

Caminho de uma interação, do clique do usuário até a resposta:

```mermaid
sequenceDiagram
    actor U as Usuário
    participant N as Navegador
    participant S as Next.js (Vercel)
    participant R as Regras (src/lib)
    participant B as PostgreSQL

    U->>N: envia o formulário (ex.: registrar envio)
    N->>S: POST /api/admin/shipments
    S->>S: confere a sessão e o nível de acesso
    S->>R: valida os dados (Zod) e aplica a regra
    R->>B: grava pelo Prisma
    B-->>R: confirmação
    R-->>S: resultado
    S-->>N: redireciona para a tela com aviso de sucesso
    N-->>U: tela atualizada
```
