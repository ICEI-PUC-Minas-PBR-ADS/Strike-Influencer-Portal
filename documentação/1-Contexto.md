# Introdução

A Strike Co. é uma marca de vestuário (camisetas, moletons, bonés, calças e jaquetas) que vende
pela internet. O catálogo fica no Shopify e o checkout, os pedidos e os cupons de desconto ficam
na Yampi. A loja tem cerca de 2.000 clientes e uma equipe de 3 a 5 pessoas, e uma parte importante
das vendas vem de um programa de marketing de influência: a marca envia produtos aos
influenciadores, cada um recebe um cupom próprio (por exemplo, ANA10) e ganha comissão de 5% sobre
o valor dos produtos vendidos com esse cupom.

Este trabalho levantou e modelou os processos desse programa junto ao responsável pela loja e
desenvolveu o **Strike Influencer Portal**, um sistema web que centraliza o controle dos envios, o
retorno de cada envio, os conteúdos publicados, as comissões e os indicadores dos
influenciadores.

## Problema

O programa de influenciadores funciona com várias ferramentas que não conversam entre si: Yampi,
Shopify, Melhor Envio, Correios, Bling, planilhas do Google Sheets/Excel e conversas de WhatsApp.
Parte dos dados é integrada automaticamente, mas outra parte ainda é transferida e conferida à
mão. No levantamento com o responsável pela Strike, foram identificados estes problemas:

- **Envios sem controle.** Os produtos enviados aos influenciadores são anotados em planilha ou
  em conversa, sem rastreio vinculado e sem confirmação de recebimento. Ninguém sabe dizer quanto
  cada envio devolveu em vendas, e o atraso só é percebido quando a equipe cobra a publicação.
- **Conteúdo não registrado.** O que o influenciador publica (post, story, reel) não fica
  registrado em lugar nenhum; a equipe precisa perguntar e editar planilhas.
- **Conciliação financeira manual.** Os números das vendas por cupom são copiados para uma
  planilha, onde o ROI é recalculado à mão e comparado aos dados do portal. As divergências geram
  retrabalho, atrasam o pagamento das comissões e não deixam claro o motivo da diferença.
- **Influenciador sem visibilidade.** O influenciador não acompanha as próprias vendas nem a
  comissão a receber; depende de a equipe mandar os números.

Nas palavras do responsável, na conversa de levantamento de requisitos:

> "Eu queria que tivesse essa tela bem intuitiva, que a gente conseguisse registrar o que foi
> enviado pro influenciador e o quanto de retorno com aquele envio, algum espaço para eu falar o
> quanto de conteúdo ele produziu com o que a gente mandou para ele."

## Objetivos

**Objetivo geral:** desenvolver um sistema web que centralize a gestão do programa de
influenciadores da Strike, do cadastro do influenciador ao pagamento da comissão, eliminando os
controles paralelos em planilha.

**Objetivos específicos:**

1. Registrar no sistema cada envio de produtos (itens, custos e frete) e medir o retorno em vendas
   do cupom nos dias seguintes ao envio, com o ROI calculado automaticamente.
2. Permitir que o próprio influenciador registre os conteúdos publicados (post, story, reel) e que
   a equipe os confira, sem edição manual.
3. Calcular a comissão mensal a partir dos pedidos da Yampi e registrar o pagamento, tornando o
   sistema a fonte única de verdade para comissão e ROI.
4. Oferecer ao influenciador um painel com as vendas do cupom, a comissão e links rastreáveis por
   produto.
5. Apresentar indicadores por influenciador (receita, ROI, conversão, pontuação) para apoiar a
   decisão de quem continuar recebendo produtos.

## Justificativa

O marketing de influência é uma das principais fontes de venda da Strike, mas hoje a loja não
consegue responder com segurança a perguntas básicas do programa: quanto cada envio devolveu,
quem publicou o que foi combinado e qual comissão é devida. A informação existe, espalhada entre a
Yampi, planilhas e conversas, e juntá-la exige digitação duplicada e conferências repetidas.

A escolha dos objetivos veio diretamente da entrevista com o responsável e da modelagem dos
processos (Tarefas 02 e 03): os dois gargalos encontrados, o envio sem controle e a conciliação
financeira manual, têm a mesma causa, que são etapas que existem mas não estão integradas. Por
isso o foco foi integrar e centralizar, aproveitando as ferramentas que a loja já usa (Yampi e
Shopify), em vez de propor a troca de todo o sistema.

## Público-Alvo

| Perfil | Quem é | Relação com a tecnologia | Necessidade principal |
| --- | --- | --- | --- |
| Responsável pela loja | Dono e gestor da Strike; decide quem entra no programa e quem recebe produtos | Usa diariamente as plataformas de e-commerce (Yampi, Shopify, Bling) e planilhas | Saber o retorno de cada envio e de cada influenciador |
| Equipe operacional | 3 a 5 pessoas que separam e enviam produtos, conferem publicações e cuidam do financeiro | Familiarizada com planilhas e painéis web | Registrar envios e conferir conteúdos sem retrabalho; fechar as comissões sem divergência |
| Influenciadores | Criadores de conteúdo de moda, em geral jovens, que divulgam a marca no Instagram e no TikTok | Usam principalmente o celular | Ver as próprias vendas e comissão, gerar links e registrar o que publicaram |

**Mapa de stakeholders**

```mermaid
flowchart TB
    subgraph Centro["Usam o sistema"]
        R["Responsável pela Strike"]
        E["Equipe operacional / financeiro"]
        I["Influenciadores"]
    end
    subgraph Externo["Influenciam ou fornecem dados"]
        C["Clientes da loja<br/>(compram com cupom)"]
        Y["Yampi / Shopify<br/>(pedidos e catálogo)"]
        T["Transportadoras<br/>(Correios, Melhor Envio)"]
    end
    R --- E
    E --- I
    C --> Y
    Y --> R
    T --> E
```
