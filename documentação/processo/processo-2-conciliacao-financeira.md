### 3.3.2 Processo 2 – Conciliação financeira e cálculo de ROI

O processo acontece no fechamento de cada mês, entre o portal e o financeiro da Strike.
**Participantes:** Portal (sistema), Financeiro / responsável pela loja e, como consulta,
o Influenciador. **Início:** vendas do mês fechadas. **Fim:** comissão do mês paga e registrada.

Na situação atual, o financeiro copia os dados do portal para uma planilha, recalcula o ROI à mão
(sem o cachê) e refaz a conferência sempre que os números divergem, o que atrasa o pagamento. Na
situação proposta, os pedidos da Yampi entram no portal automaticamente (webhook e sincronização
diária), o portal calcula a comissão de cada influenciador e o ROI com o mesmo critério em todas as
telas, o financeiro revisa no próprio portal e marca a comissão como paga, e o influenciador
acompanha tudo no seu painel. **Produtos do processo:** comissão do mês por influenciador,
registro do pagamento, indicadores de ROI e conversão.

##### 3.3.2.1 Modelagem BPMN

**Situação atual (AS-IS)**

![Processo 2 AS-IS](../imagem/processos/processo2-as-is.png "Conciliação financeira, situação atual (AS-IS).")

**Situação proposta (TO-BE)**

![Processo 2 TO-BE](../imagem/processos/processo2-to-be.png "Conciliação financeira, situação proposta (TO-BE).")

| Aspecto | AS-IS | TO-BE |
| --- | --- | --- |
| Fonte dos dados | Portal + planilha paralela | Portal como fonte única |
| Digitação | Cópia manual | Pedidos importados da Yampi automaticamente |
| Cálculo do ROI | Manual, sem o cachê | Automático, com produtos e frete (cachê na próxima etapa) |
| Conferência | Repetida a cada divergência | Revisão única no portal |
| Pagamento da comissão | Com atraso | No prazo, marcado como pago no portal |

##### 3.3.2.2 Detalhamento das atividades do usuário (user tasks)

**Revisar comissões do mês** (Financeiro — tela "Influenciadores" do painel administrativo)

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| busca | Caixa de texto | opcional; nome, e-mail ou cupom | |
| mês | Seleção única | meses com movimento | mês atual |
| pedidos, vendas, comissão | Tabela | somente leitura; comissão = 5% dos produtos dos pedidos válidos | |
| pagamento | Seleção única | Pendente ou Pago | Pendente |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| filtrar | Mesma tela, com o mês e a busca escolhidos | default |
| marcar pago | Registra o pagamento da comissão do mês | |
| desfazer pagamento | Volta a comissão para pendente | |

**Analisar ROI e desempenho** (Responsável — tela "Análises")

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| granularidade | Seleção única | Semana, Mês, Trimestre, Semestre ou Ano | Mês |
| período | Seleção única | períodos com dados | período atual |
| indicadores | Tabela | somente leitura: vendas, pedidos, ticket médio, comissão, investimento, ROI, cliques, conversão, pontuação | |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| filtrar | Mesma tela, com o período escolhido | default |
| nome do influenciador | Edição do influenciador | |

**Acompanhar vendas e comissão** (Influenciador — tela "Painel")

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| de | Data | obrigatório | primeiro dia do mês |
| até | Data | obrigatório; maior ou igual a "de" | último dia do mês |
| pedidos do período | Tabela | somente leitura; só pedidos do cupom do próprio influenciador | |
| histórico de pagamentos | Tabela | somente leitura; últimos 12 meses | |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| filtrar | Mesma tela, com o período escolhido | default |

##### 3.3.2.3 Wireframes (user tasks)

**Revisar comissões do mês**

![Visão geral do painel administrativo](../imagem/telas/10-admin-visao-geral.png)

**Analisar ROI e desempenho**

![Análises](../imagem/telas/24-admin-analises.png)

**Acompanhar vendas e comissão**

![Painel do influenciador](../imagem/telas/30-influenciador-painel.png)
