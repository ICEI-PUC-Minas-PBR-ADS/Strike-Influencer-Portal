### 3.3.1 Processo 1 – Envio de produtos aos influenciadores

O processo acontece entre a equipe da Strike e o influenciador, a partir do momento em que um
influenciador é aprovado no programa. **Participantes:** Time Strike (responsável e operador de
expedição), Sistema/Transportadora e Influenciador. **Início:** influenciador aprovado.
**Fim:** conteúdo publicado e conferido pela equipe, com o retorno do envio medido.

Na situação atual, o envio é anotado em planilha, sem rastreio e sem confirmação de recebimento, e
a publicação é cobrada manualmente. Na situação proposta, a equipe registra o envio no portal (o
que foi enviado, para quem, quando e a que custo), o influenciador registra no próprio painel o
conteúdo que publicou e vincula ao envio, a equipe confere o conteúdo, e o portal calcula as vendas
do cupom nos dias seguintes ao envio e o ROI. **Produtos do processo:** registro do envio, registro
dos conteúdos publicados, retorno do envio (vendas, pedidos, ROI) e observação da equipe.

##### 3.3.1.1 Modelagem BPMN

**Situação atual (AS-IS)**

![Processo 1 AS-IS](../imagem/processos/processo1-as-is.png "Envio de produtos, situação atual (AS-IS).")

**Situação proposta (TO-BE)**

![Processo 1 TO-BE](../imagem/processos/processo1-to-be.png "Envio de produtos, situação proposta (TO-BE).")

| Aspecto | AS-IS | TO-BE |
| --- | --- | --- |
| Registro do envio | Planilha manual | Portal, com itens, custos e frete |
| Rastreio | Inexistente | Código vinculado ao envio e status pela API da transportadora (próxima etapa) |
| Confirmação da contrapartida | Cobrança manual | Influenciador registra o conteúdo; equipe confere no portal |
| Retorno do envio | Desconhecido | Vendas do cupom em N dias após o envio, pedidos e ROI calculados |
| Cobrança ao influenciador | Manual e tardia | Baseada nos conteúdos registrados e no prazo |

**Ajuste após a validação.** O modelo acima é o que foi desenhado com a Strike. No uso do sistema,
a loja preferiu que a equipe registre o conteúdo em nome do influenciador, já conferido; o
influenciador acompanha os conteúdos conferidos, os envios e as comissões na tela de conquistas.
O registro pelo próprio influenciador continua disponível no sistema e pode ser religado.

##### 3.3.1.2 Detalhamento das atividades do usuário (user tasks)

**Registrar envio** (Time Strike — tela "Novo envio")

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| influenciador | Seleção única | obrigatório; influenciadores cadastrados | |
| data do envio | Data | obrigatório | data de hoje |
| coleção | Seleção única | opcional; coleções cadastradas | nenhuma |
| nova coleção | Caixa de texto | opcional; se preenchida, cria a coleção | |
| produto | Seleção única | obrigatório; ao menos um item; produtos do catálogo | |
| quantidade | Número | inteiro, mínimo 1 | 1 |
| custo unitário | Número | mínimo 0 | custo do produto no catálogo |
| frete | Número | mínimo 0 | 0 |
| observação | Área de texto | opcional | |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| adicionar item | Mesma atividade (nova linha de produto) | |
| salvar envio | Lista de envios | default |
| cancelar | Lista de envios | cancel |

**Registrar conteúdo publicado** (Influenciador — tela "Conteúdos")

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| tipo | Seleção única | Post, Story ou Reel | Post |
| rede | Seleção única | Instagram, TikTok ou Outra | Instagram |
| data da publicação | Data | obrigatório | data de hoje |
| link da publicação | Link | opcional; http/https; até 2048 caracteres | |
| modelo mostrado | Seleção única | opcional; produtos do catálogo | sem modelo específico |
| envio relacionado | Seleção única | opcional; envios do próprio influenciador | nenhum |
| observação | Área de texto | opcional; até 500 caracteres | |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| registrar conteúdo | Lista "Registrados" (status aguardando conferência) | default |
| excluir | Remove o conteúdo ainda não conferido | |

**Conferir conteúdo** (Time Strike — tela "Conteúdos" ou detalhe do envio)

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| status | Seleção única | Aguardando conferência ou Conferido (filtro) | Aguardando conferência |
| influenciador | Seleção única | filtro opcional | todos |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| marcar conferido | Mesma lista, conteúdo passa a "Conferido" | default |
| desfazer | Volta para "Aguardando conferência" | |
| excluir | Remove o conteúdo | |

**Avaliar o retorno do envio** (Time Strike — tela "Detalhe do envio")

| **Campo** | **Tipo** | **Restrições** | **Valor default** |
| --- | --- | --- | --- |
| janela de retorno (dias) | Número | inteiro de 1 a 365 | 30 |
| observação de retorno | Área de texto | opcional | |

| **Comandos** | **Destino** | **Tipo** |
| --- | --- | --- |
| aplicar | Recalcula vendas, pedidos e ROI na janela | default |
| salvar observação | Mesma tela, com aviso de sucesso | |
| editar envio | Atividade "Registrar envio" | |
| todos os envios | Lista de envios | cancel |

##### 3.3.1.3 Wireframes (user tasks)

As telas abaixo são as telas implementadas para cada atividade (ver também a seção
[6. Interface do Sistema](../6-Interface-Sistema.md)).

**Registrar envio**

![Novo envio](../imagem/telas/21-admin-novo-envio.png)

**Registrar conteúdo publicado**

![Registro de conteúdo pela equipe](../imagem/telas/26-admin-registrar-conteudo.png)

**Conferir conteúdo**

![Conferência de conteúdos](../imagem/telas/23-admin-conteudos.png)

**Avaliar o retorno do envio**

![Detalhe do envio](../imagem/telas/22-admin-envio-detalhe.png)
