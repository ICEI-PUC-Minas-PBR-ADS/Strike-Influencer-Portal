# Especificações do Projeto

<span style="color:red">Pré-requisitos: <a href="1-Contexto.md"> Documentação de Contexto</a></span>

A especificação foi construída a partir da entrevista com o responsável pela Strike, da observação
do painel administrativo e das planilhas usadas hoje, e da modelagem dos processos (AS-IS e TO-BE).
Com essas informações, o grupo definiu as personas, escreveu as histórias de usuário e derivou os
requisitos funcionais e não funcionais. A priorização usou a técnica **MoSCoW**, adaptada para três
níveis: **ALTA** (deve ter: sem ele o processo não fecha), **MÉDIA** (deveria ter: melhora muito o
processo) e **BAIXA** (poderia ter: desejável, pode ficar para depois).

## Personas

**Keller, responsável pela Strike.** Dono da marca, cuida das parcerias com influenciadores e
decide quem recebe produtos. Usa Yampi, Shopify e Bling no dia a dia, mas o controle dos envios e
do retorno de cada influenciador está em planilhas e conversas de WhatsApp. Quer uma tela simples
que mostre o que foi enviado, quanto voltou em vendas e o que cada influenciador produziu, para
decidir em quem continuar investindo.

**Juliana, 29 anos, analista financeira da equipe.** Fecha as comissões no começo de cada mês.
Hoje copia os números do relatório da Yampi para uma planilha, recalcula o ROI e confere com o
portal; quando os valores não batem, refaz tudo. Precisa de um número único e confiável para
aprovar o pagamento no prazo.

**Rafael, 24 anos, operador de expedição.** Separa e envia os produtos aos influenciadores e
acompanha as publicações. Perde tempo perguntando a cada influenciador se o post já saiu. Quer
registrar o envio uma vez e ver em um lugar só o que cada um publicou.

**Ana, 22 anos, influenciadora de moda.** Tem cerca de 40 mil seguidores no Instagram e divulga a
Strike com o cupom ANA10. Faz tudo pelo celular. Não sabe quanto vendeu nem quanto vai receber de
comissão até alguém da equipe mandar mensagem. Quer acompanhar as próprias vendas e mostrar à
marca que está entregando o combinado.

## Histórias de Usuários

**Gestão de influenciadores**

| EU COMO... `PERSONA` | QUERO/PRECISO ... `FUNCIONALIDADE` | PARA ... `MOTIVO/VALOR` |
| --- | --- | --- |
| Influenciadora (Ana) | me inscrever no programa por um formulário | ser avaliada pela marca sem depender de conversa no WhatsApp |
| Responsável (Keller) | aprovar ou recusar inscrições definindo o cupom | controlar quem entra no programa |
| Responsável (Keller) | ativar e desativar influenciadores | encerrar parcerias sem apagar o histórico |
| Responsável (Keller) | cadastrar usuários da equipe com níveis de acesso | dar acesso a cada pessoa só ao que ela precisa |

**Envios e retorno**

| EU COMO... `PERSONA` | QUERO/PRECISO ... `FUNCIONALIDADE` | PARA ... `MOTIVO/VALOR` |
| --- | --- | --- |
| Operador (Rafael) | registrar cada envio com itens, custos e frete | parar de anotar envios em planilha |
| Responsável (Keller) | ver as vendas do cupom nos dias seguintes a um envio e o ROI | saber se o envio se pagou |
| Responsável (Keller) | anotar uma observação sobre o retorno de cada envio | guardar o que funcionou para o próximo envio |
| Influenciadora (Ana) | registrar o post, story ou reel que publiquei | comprovar a divulgação sem depender da equipe |
| Operador (Rafael) | conferir os conteúdos registrados pelos influenciadores | saber quem cumpriu a contrapartida |

**Vendas, comissões e indicadores**

| EU COMO... `PERSONA` | QUERO/PRECISO ... `FUNCIONALIDADE` | PARA ... `MOTIVO/VALOR` |
| --- | --- | --- |
| Analista financeira (Juliana) | ver a comissão de cada influenciador calculada automaticamente | não recalcular à mão nem divergir da planilha |
| Analista financeira (Juliana) | marcar a comissão do mês como paga | registrar o pagamento e saber o que está pendente |
| Influenciadora (Ana) | ver minhas vendas, pedidos e comissão do mês | acompanhar quanto vou receber |
| Influenciadora (Ana) | gerar um link curto por produto e ver os cliques | divulgar produtos específicos e medir o interesse |
| Responsável (Keller) | comparar influenciadores por receita, ROI e conversão | decidir em quem investir mais |
| Influenciadora (Ana) | assistir a vídeos de orientação da marca | saber como divulgar do jeito que a marca espera |

## Requisitos

### Requisitos Funcionais

| ID | Descrição do Requisito | Prioridade |
| --- | --- | --- |
| RF-001 | Permitir que o influenciador se inscreva por formulário público, com consentimento da política de privacidade | ALTA |
| RF-002 | Permitir que a equipe aprove ou recuse inscrições, definindo cupom, tipo e valor do desconto | ALTA |
| RF-003 | Permitir que a equipe cadastre, edite, ative e desative influenciadores | ALTA |
| RF-004 | Registrar envios de produtos com influenciador, data, coleção, itens (quantidade e custo unitário), frete e observação | ALTA |
| RF-005 | Calcular o retorno de cada envio: vendas do cupom em uma janela de dias após o envio, número de pedidos e ROI | ALTA |
| RF-006 | Permitir que a equipe registre uma observação sobre o retorno de cada envio | MÉDIA |
| RF-007 | Permitir que o influenciador registre conteúdos publicados (tipo, rede, data, link, envio e produto relacionados) | ALTA |
| RF-008 | Permitir que a equipe confira os conteúdos registrados e veja quantos aguardam conferência | ALTA |
| RF-009 | Receber os pedidos da Yampi por webhook e sincronização diária, associando cada pedido ao cupom do influenciador | ALTA |
| RF-010 | Calcular a comissão mensal (5% sobre o valor dos produtos dos pedidos válidos) | ALTA |
| RF-011 | Registrar o pagamento da comissão do mês e sinalizar estornos ocorridos após o pagamento | MÉDIA |
| RF-012 | Exibir ao influenciador as vendas, pedidos, comissão do mês e histórico de pagamentos | ALTA |
| RF-013 | Gerar links curtos com parâmetros UTM por produto e contar os cliques, ignorando robôs | MÉDIA |
| RF-014 | Exibir indicadores do programa: vendas, pedidos, ticket médio, comissão, investimento, ROI, tendência e rankings por influenciador | MÉDIA |
| RF-015 | Gerenciar administradores com níveis de acesso (Dono, Gestor, Leitura) e registrar o histórico de ações | MÉDIA |
| RF-016 | Permitir login do influenciador por senha ou por link de acesso enviado ao e-mail, e troca de senha | ALTA |
| RF-017 | Cadastrar vídeos tutoriais exibidos no painel do influenciador | BAIXA |
| RF-018 | Funcionar em modo demonstração, com dados fictícios, enquanto as credenciais da Yampi não forem cadastradas | MÉDIA |
| RF-019 | Gerar etiqueta e rastreio do envio pela API da transportadora e notificar a entrega | BAIXA |
| RF-020 | Incluir o cachê pago ao influenciador no cálculo do ROI | BAIXA |
| RF-021 | Definir meta mensal de vendas e de conteúdos, com padrão geral e ajuste por influenciador, e mostrar o progresso | ALTA |
| RF-022 | Permitir que a equipe registre o conteúdo em nome do influenciador, já conferido | ALTA |
| RF-023 | Permitir uma taxa de comissão por influenciador, válida a partir do mês em que é definida | ALTA |
| RF-024 | Receber as vendas do meio de pagamento Bestfy e transformá-las em pedidos ligados ao cupom, sem guardar dados pessoais do cliente | ALTA |
| RF-025 | Mostrar à equipe um panorama do mês com o que precisa de atenção | MÉDIA |
| RF-026 | Acompanhar candidatos a influenciador em um funil de prospecção | MÉDIA |
| RF-027 | Mostrar ao influenciador a sua evolução de conteúdos conferidos, envios recebidos e comissões pagas | MÉDIA |

Os requisitos RF-019 e RF-020 vieram do modelo TO-BE e ficaram para uma próxima etapa (ver
[Conclusão](8-Conclusão.md)). Os requisitos RF-021 a RF-027 foram incluídos depois da validação
da solução com a Strike. O RF-022 substituiu, no uso da loja, o registro feito pelo próprio
influenciador (RF-007), que continua no sistema e pode ser religado por configuração.

### Requisitos não Funcionais

| ID | Descrição do Requisito | Prioridade |
| --- | --- | --- |
| RNF-001 | O sistema deve ser responsivo e utilizável no celular (tabelas viram cartões, menu compacto) | ALTA |
| RNF-002 | As senhas devem ser guardadas apenas como hash, e as sessões em cookie assinado e protegido (HttpOnly, HTTPS) | ALTA |
| RNF-003 | O sistema deve limitar tentativas de login e de inscrição para impedir força bruta | ALTA |
| RNF-004 | Os dados pessoais devem seguir a LGPD: consentimento registrado com data e versão, CPF validado | ALTA |
| RNF-005 | Toda entrada de dados deve ser validada no servidor, com tamanho máximo por campo | ALTA |
| RNF-006 | Os cálculos de dinheiro devem ser exatos ao centavo, independentemente da ordem das somas | ALTA |
| RNF-007 | Os períodos (mês, dia) devem seguir o fuso horário do Brasil | MÉDIA |
| RNF-008 | As páginas devem responder em até 3 segundos com o volume de dados atual da loja | MÉDIA |
| RNF-009 | O sistema deve estar publicado na internet, com atualização automática a cada versão aprovada | MÉDIA |
| RNF-010 | As telas devem seguir boas práticas de acessibilidade (contraste, foco visível, textos alternativos) | MÉDIA |
| RNF-011 | Cada alteração no código deve passar por verificação automática (lint, tipos, testes e build) antes de entrar na versão principal | MÉDIA |

## Restrições

| ID | Restrição |
| --- | --- |
| 01 | O projeto deve ser entregue até o fim do semestre letivo 2026/2 |
| 02 | O sistema deve aproveitar as plataformas que a loja já usa (Yampi e Shopify), sem substituí-las |
| 03 | A hospedagem deve usar planos gratuitos (Vercel Hobby e Neon), o que limita as tarefas agendadas a uma execução por dia |
| 04 | As credenciais reais da Yampi, do Shopify e do serviço de e-mail dependem da loja; até lá o sistema roda em modo demonstração |
| 05 | Dados comerciais, financeiros e pessoais da loja e dos influenciadores não podem ser divulgados no material acadêmico |
