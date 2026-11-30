## 7. Indicadores de desempenho

Os indicadores abaixo medem o resultado da parceria com cada influenciador e o andamento do
processo de envios e conteúdos. Todos são calculados pelo próprio sistema a partir das tabelas do
modelo relacional (seção [4.3](4-Projeto-Solucao.md#43-modelo-de-dados)) e aparecem nas telas
de Visão geral, Envios, Análises e no painel do influenciador.

Em todos os cálculos de venda, entram apenas os pedidos que contam como venda: pedidos
aguardando pagamento, cancelados, recusados, estornados ou com chargeback ficam de fora.

| **Indicador** | **Objetivos** | **Descrição** | **Fonte de dados** | **Fórmula de cálculo** |
| --- | --- | --- | --- | --- |
| Receita por influenciador | Saber quanto cada influenciador vende para a Strike | Soma do valor dos pedidos feitos com o cupom do influenciador no período | Tabelas `Order` e `Coupon` | Σ `valueTotal` dos pedidos do cupom no período |
| ROI do envio | Medir se o produto enviado ao influenciador se pagou | Retorno das vendas do cupom nos N dias seguintes ao envio (padrão 30) em relação ao custo do envio | Tabelas `Shipment`, `ShipmentItem`, `Order` | ((receita na janela − investimento) / investimento) × 100, com investimento = frete + Σ (quantidade × custo unitário) |
| Taxa de conversão dos links | Avaliar se o público do influenciador compra, e não só clica | Pedidos do cupom em relação aos cliques nos links curtos do influenciador no período | Tabelas `ClickEvent`, `UtmLink`, `Order` | (número de pedidos / número de cliques) × 100 |
| Comissão do mês | Pagar o influenciador de forma correta e transparente | 5% sobre o valor dos produtos vendidos com o cupom no mês (sem frete) | Tabelas `Order`, `CommissionPayment` | Σ `valueProducts` do mês × 0,05 |
| Conteúdos por envio | Verificar se o influenciador divulgou o que recebeu | Quantidade de posts, stories e reels registrados e vinculados a cada envio | Tabelas `ContentPost`, `Shipment` | número de conteúdos vinculados / número de envios do período |
| Taxa de conteúdos conferidos | Manter a conferência da equipe em dia | Percentual dos conteúdos registrados que a equipe já conferiu | Tabela `ContentPost` | (conteúdos com status CONFERIDO / total de conteúdos) × 100 |
| Pontuação de desempenho | Comparar influenciadores com perfis diferentes numa só nota | Nota de 0 a 100 que combina receita (35%), ROI (30%), número de pedidos (20%) e conversão (15%), normalizados entre o menor e o maior valor do grupo; quem ainda não tem envio ou clique tem o peso desse item redistribuído entre os demais | Tabelas `Order`, `Shipment`, `ShipmentItem`, `ClickEvent` | 100 × (0,35 × receita normalizada + 0,30 × ROI normalizado + 0,20 × pedidos normalizados + 0,15 × conversão normalizada) |

**Metas propostas**

| **Indicador** | **Meta** |
| --- | --- |
| ROI do envio | Envio com ROI positivo (acima de 0%) em até 30 dias |
| Taxa de conversão dos links | Acima de 2% dos cliques virando pedido |
| Conteúdos por envio | Pelo menos 1 conteúdo registrado por envio |
| Taxa de conteúdos conferidos | 100% dos conteúdos conferidos em até 7 dias |
| Comissão do mês | 100% das comissões do mês marcadas como pagas até o dia 10 do mês seguinte |

### 7.1. Gráficos dos Indicadores de desempenho

Os gráficos abaixo usam os dados de demonstração do sistema (5 influenciadores fictícios, 90 dias
de pedidos), carregados pelo botão "Carregar dados de demonstração" do painel administrativo.

**Receita por influenciador (novembro de 2026)**

```mermaid
xychart-beta
    title "Receita por influenciador (R$)"
    x-axis ["Ana Souza", "Bruno Lima", "Carla Mendes", "Diego Rocha"]
    y-axis "R$" 0 --> 3200
    bar [2909.23, 1264.27, 294.40, 0]
```

**ROI de cada envio (vendas do cupom nos 30 dias seguintes ao envio)**

```mermaid
xychart-beta
    title "ROI do envio (%)"
    x-axis ["Ana Souza (02/11)", "Bruno Lima (09/11)", "Carla Mendes (18/11)"]
    y-axis "%" 0 --> 2800
    bar [2520.9, 256.6, 139.3]
```

Os três envios do mês ficaram acima da meta de ROI positivo. A diferença entre eles mostra por
que o professor e a Strike pediram métricas por influenciador: o mesmo tipo de envio gerou
retornos muito diferentes conforme o público de cada um.

**Taxa de conversão dos links (novembro de 2026)**

```mermaid
xychart-beta
    title "Conversão clique → pedido (%)"
    x-axis ["Ana Souza", "Bruno Lima", "Carla Mendes"]
    y-axis "%" 0 --> 8
    bar [6.4, 6.7, 5.0]
    line [2, 2, 2]
```

A linha marca a meta de 2%.

**Vendas do programa por mês**

```mermaid
xychart-beta
    title "Vendas com cupom de influenciador (R$)"
    x-axis ["Set/2026", "Out/2026", "Nov/2026"]
    y-axis "R$" 0 --> 5000
    bar [3787.23, 4056.79, 4467.90]
```

**Conteúdos e conferência**

| Indicador | Valor | Meta |
| --- | --- | --- |
| Conteúdos por envio | 6 conteúdos vinculados / 4 envios = 1,5 | ≥ 1 |
| Taxa de conteúdos conferidos | 3 de 7 = 42,9% | 100% em 7 dias |

A conferência de conteúdos está abaixo da meta nos dados de demonstração, e é justamente o que a
tela "Conteúdos" do painel administrativo ajuda a resolver, mostrando no menu quantos ainda
aguardam conferência.

A tela de Análises do sistema reúne os indicadores do período:

![Análises](imagem/telas/24-admin-analises.png)
