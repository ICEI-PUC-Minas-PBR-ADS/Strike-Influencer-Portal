## 7. Indicadores de desempenho

Os indicadores abaixo medem o resultado da parceria com cada influenciador e o andamento do
processo de envios e conteúdos. Todos são calculados pelo próprio sistema a partir das tabelas do
modelo relacional (seção [4.3](4-Projeto-Solucao.md#43-modelo-de-dados)) e aparecem nas telas
de Panorama, Influenciadores, Envios, Metas, Análises e no painel do influenciador.

Em todos os cálculos de venda, entram apenas os pedidos que contam como venda: pedidos
aguardando pagamento, cancelados, recusados, estornados ou com chargeback ficam de fora.

| **Indicador** | **Objetivos** | **Descrição** | **Fonte de dados** | **Fórmula de cálculo** |
| --- | --- | --- | --- | --- |
| Receita por influenciador | Saber quanto cada influenciador vende para a Strike | Soma do valor dos pedidos feitos com o cupom do influenciador no período | Tabelas `Order` e `Coupon` | Σ `valueTotal` dos pedidos do cupom no período |
| ROI do envio | Medir se o produto enviado ao influenciador se pagou | Retorno das vendas do cupom nos N dias seguintes ao envio (padrão 30) em relação ao custo do envio | Tabelas `Shipment`, `ShipmentItem`, `Order` | ((receita na janela − investimento) / investimento) × 100, com investimento = frete + Σ (quantidade × custo unitário) |
| Taxa de conversão dos links | Avaliar se o público do influenciador compra, e não só clica | Pedidos do cupom em relação aos cliques nos links curtos do influenciador no período | Tabelas `ClickEvent`, `UtmLink`, `Order` | (número de pedidos / número de cliques) × 100 |
| Comissão do mês | Pagar o influenciador de forma correta e transparente | Taxa do influenciador no mês (5% quando não há taxa combinada) sobre o valor dos produtos vendidos com o cupom, sem frete | Tabelas `Order`, `InfluencerCommissionRate`, `CommissionPayment` | Σ `valueProducts` do mês × taxa do mês |
| Conteúdos por envio | Verificar se o influenciador divulgou o que recebeu | Quantidade de posts, stories e reels registrados e vinculados a cada envio | Tabelas `ContentPost`, `Shipment` | número de conteúdos vinculados / número de envios do período |
| Taxa de conteúdos conferidos | Manter a conferência da equipe em dia | Percentual dos conteúdos registrados que a equipe já conferiu | Tabela `ContentPost` | (conteúdos com status CONFERIDO / total de conteúdos) × 100 |
| Carga de conteúdo | Reconhecer quem produz conteúdo com frequência | Pontos dos conteúdos conferidos do influenciador no mês, pela data de publicação | Tabela `ContentPost` | 3 × reels + 2 × posts + 1 × stories conferidos no mês |
| Progresso da meta mensal | Acompanhar se o influenciador está no ritmo combinado | Vendas e conteúdos conferidos do mês em relação à meta do influenciador (ou à meta padrão do mês) | Tabelas `GoalDefault`, `InfluencerGoal`, `Order`, `ContentPost` | (realizado no mês / meta do mês) × 100, comparado com a parte do mês já decorrida |
| Pontuação de desempenho | Comparar influenciadores com perfis diferentes numa só nota | Nota de 0 a 100 que combina receita (30%), ROI (25%), conteúdo conferido (20%), número de pedidos (15%) e conversão (10%), normalizados entre o menor e o maior valor do grupo; a medida sem dado (sem envio, sem clique ou sem conteúdo conferido no período) tem o peso redistribuído entre as demais | Tabelas `Order`, `Shipment`, `ShipmentItem`, `ClickEvent`, `ContentPost` | 100 × (0,30 × receita + 0,25 × ROI + 0,20 × conteúdo + 0,15 × pedidos + 0,10 × conversão), cada termo normalizado |

**Metas propostas**

| **Indicador** | **Meta** |
| --- | --- |
| ROI do envio | Envio com ROI positivo (acima de 0%) em até 30 dias |
| Taxa de conversão dos links | Acima de 2% dos cliques virando pedido |
| Conteúdos por envio | Pelo menos 1 conteúdo registrado por envio |
| Taxa de conteúdos conferidos | 100% dos conteúdos conferidos em até 7 dias |
| Carga de conteúdo | Pelo menos 6 pontos no mês (nível "Em série") |
| Progresso da meta mensal | Meta de vendas e de conteúdos batida até o fim do mês |
| Comissão do mês | 100% das comissões do mês marcadas como pagas até o dia 10 do mês seguinte |

### 7.1. Gráficos dos Indicadores de desempenho

Os gráficos abaixo usam os dados de demonstração do sistema (5 influenciadores fictícios, 90 dias
de pedidos), carregados pelo botão "Carregar dados de demonstração" do painel administrativo. Os
valores são os que o próprio sistema mostra nas telas de Análises e de Envios.

**Receita por influenciador (novembro de 2026)**

```mermaid
xychart-beta
    title "Receita por influenciador (R$)"
    x-axis ["Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Rocha"]
    y-axis "R$" 0 --> 2600
    bar [2392.88, 839.61, 0, 0]
```

**ROI de cada envio (vendas do cupom nos 30 dias seguintes ao envio)**

```mermaid
xychart-beta
    title "ROI do envio (%)"
    x-axis ["Ana Souza (04/11)", "Bruno Lima (11/11)", "Carla Mendes (20/11)"]
    y-axis "%" 0 --> 2400
    bar [2191.5, 256.6, 139.3]
```

Os três envios do mês ficaram acima da meta de ROI positivo. A diferença entre eles mostra por
que o professor pediu métricas por influenciador: o mesmo tipo de envio gerou
retornos muito diferentes conforme o público de cada um.

**Taxa de conversão dos links (novembro de 2026)**

```mermaid
xychart-beta
    title "Conversão clique → pedido (%)"
    x-axis ["Ana Souza", "Bruno Lima", "Carla Mendes"]
    y-axis "%" 0 --> 8
    bar [4.7, 4.8, 0]
    line [2, 2, 2]
```

A linha marca a meta de 2%. A Carla recebeu o envio em 20/11 e teve 21 cliques sem pedido até o
fim do mês; a primeira venda dela depois do envio entrou em dezembro e aparece no ROI do envio.

**Vendas do programa por mês**

```mermaid
xychart-beta
    title "Vendas com cupom de influenciador (R$)"
    x-axis ["Set/2026", "Out/2026", "Nov/2026"]
    y-axis "R$" 0 --> 5000
    bar [3175.59, 4828.06, 3232.49]
```

**Conteúdos, conferência e carga**

| Indicador | Valor | Meta |
| --- | --- | --- |
| Conteúdos por envio | 6 conteúdos vinculados / 4 envios = 1,5 | ≥ 1 |
| Taxa de conteúdos conferidos | 3 de 7 = 42,9% | 100% em 7 dias |
| Carga de conteúdo em novembro | Ana Souza 4 pontos (1 reel e 1 story); Bruno Lima 3 pontos (1 reel) | ≥ 6 pontos no mês |

A conferência de conteúdos está abaixo da meta nos dados de demonstração, e é justamente o que a
tela "Conteúdos" do painel administrativo ajuda a resolver, mostrando no menu quantos ainda
aguardam conferência. Como só o conteúdo conferido soma na carga, conferir em dia também muda o
que o influenciador vê na tela de conquistas.

**Metas do mês (início de dezembro de 2026)**

| Influenciador | Meta de vendas | Vendas no mês | Situação |
| --- | --- | --- | --- |
| Ana Souza | R$ 3.000,00 (ajustada) | R$ 150,72 (5%) | No ritmo |
| Bruno Lima | R$ 1.500,00 (padrão) | R$ 424,66 (28%) | No ritmo |
| Carla Mendes | R$ 1.500,00 (padrão) | R$ 294,40 (20%) | No ritmo |

A situação compara o que já foi vendido com a parte do mês que já passou, por isso os três aparecem
no ritmo logo nos primeiros dias. A meta de conteúdos (3 conferidos no mês) aparece abaixo do
ritmo para os três, porque ainda não há conteúdo conferido em dezembro.

A tela de Análises do sistema reúne os indicadores do período:

![Análises](imagem/telas/24-admin-analises.png)
