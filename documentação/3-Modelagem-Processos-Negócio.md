## 3. Modelagem dos Processos de Negócio

<span style="color:red">Pré-requisitos: <a href="2-Especificação.md"> Especificação do Projeto</a></span>

O levantamento foi feito por entrevista com o responsável pela Strike e pela observação do painel
administrativo e das planilhas usadas hoje. Dos processos do programa de influenciadores, o grupo
escolheu os dois com mais trabalho manual e retrabalho:

| Processo | Gargalo (AS-IS) | Melhoria (TO-BE) |
| --- | --- | --- |
| 1. Envio de produtos aos influenciadores | Envio registrado só em planilha, sem rastreio vinculado e sem confirmação de recebimento; o atraso só é percebido na cobrança manual da publicação | Envio registrado no portal, retorno medido por envio, conteúdo registrado pelo influenciador e conferido pela equipe; rastreio automático pela transportadora |
| 2. Conciliação financeira e cálculo de ROI | Dados do portal copiados à mão para uma planilha; ROI recalculado sem o cachê; divergências geram retrabalho e atraso no pagamento | Portal como fonte única de verdade para comissão e ROI; aprovação do pagamento dentro do portal |

### 3.1. Modelagem da situação atual (Modelagem AS IS)

Hoje os dois processos dependem de etapas manuais que não estão integradas.

**Processo 1 — Envio de produtos.** Depois que um influenciador é aprovado, a equipe escolhe o
produto e o endereço na planilha e envia o pacote sem registrar o rastreio. Não há como responder
se o produto chegou: o influenciador recebe sem confirmar, e a equipe só percebe o atraso quando
cobra a publicação manualmente. Com frequência, o post sai atrasado ou não sai. Também não existe
registro do que foi publicado nem do quanto cada envio devolveu em vendas.

**Processo 2 — Conciliação financeira.** No fechamento do mês, o portal antigo já calcula a
comissão a partir das vendas por cupom, mas o financeiro copia os números para uma planilha e
recalcula o ROI sem considerar o cachê do influenciador. Quando os valores não batem com o portal,
a conferência é refeita, e a comissão acaba paga com atraso.

Atendendo à sugestão do professor, os dois processos AS-IS estão reunidos em uma única figura:

![Visão geral dos processos AS-IS](imagem/processos/visao-geral-as-is.png "Processos 1 e 2, situação atual (AS-IS)")

### 3.2. Descrição geral da proposta (Modelagem TO BE)

A causa comum dos dois gargalos é a mesma: as etapas existem, mas cada uma vive em uma ferramenta
diferente (planilha, WhatsApp, portal antigo), e a informação é redigitada de uma para outra. A
proposta é tornar o Strike Influencer Portal o lugar único onde o envio, o conteúdo, as vendas por
cupom, a comissão e o ROI são registrados e calculados, integrado às plataformas que a loja já usa
(Yampi para pedidos e cupons, Shopify para o catálogo).

**Oportunidades de melhoria do Processo 1:** registrar o envio no portal com itens e custos;
calcular automaticamente o investimento e as vendas do cupom nos dias seguintes ao envio (ROI do
envio); permitir que o influenciador registre o conteúdo publicado, que a equipe confere; e, como
próxima etapa, gerar etiqueta e rastreio pela API da transportadora e iniciar o prazo de
publicação a partir da entrega.

**Oportunidades de melhoria do Processo 2:** importar os pedidos da Yampi automaticamente;
calcular a comissão e o ROI no portal, com o mesmo critério para todas as telas; aprovar e
registrar o pagamento da comissão no portal; eliminar a planilha paralela e a dupla digitação.

**Limites da solução.** O rastreio automático das entregas e a inclusão do cachê no ROI dependem de
integrações e dados que a loja ainda não disponibilizou, e ficaram como próxima etapa. Enquanto as
credenciais da Yampi não forem cadastradas em produção, o portal funciona em modo demonstração,
com dados fictícios.

**Alinhamento com o negócio.** A Strike depende das vendas por influenciadores. Medir o retorno de
cada envio e de cada influenciador permite investir os produtos em quem dá resultado, e pagar as
comissões no prazo melhora a relação com os parceiros.

Os dois processos TO-BE, reunidos em uma única figura:

![Visão geral dos processos TO-BE](imagem/processos/visao-geral-to-be.png "Processos 1 e 2, situação proposta (TO-BE)")

### 3.3. Modelagem dos processos

[PROCESSO 1 - Envio de produtos aos influenciadores](./processo/processo-1-envio-de-produtos.md "Detalhamento do Processo 1.")

[PROCESSO 2 - Conciliação financeira e cálculo de ROI](./processo/processo-2-conciliacao-financeira.md "Detalhamento do Processo 2.")
