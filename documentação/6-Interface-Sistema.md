
# 6. Interface do Sistema

<span style="color:red">Pré-requisitos: <a href="4-Projeto-Solucao.md"> Projeto da Solução</a></span>

O sistema tem três áreas: as **páginas públicas** (início, inscrição e login), o **painel
administrativo** da equipe da Strike e o **painel do influenciador**. As telas abaixo foram
capturadas com os dados de demonstração do sistema (influenciadores, pedidos e envios fictícios),
por isso aparece a faixa amarela de "modo demonstração" no topo do painel administrativo. Em
produção, com a Yampi conectada, a faixa some e os pedidos chegam sozinhos.

Sistema no ar: https://strike-influencer-portal-eosin.vercel.app

## 6.1. Tela principal do sistema

A página inicial apresenta o programa de influenciadores da Strike e leva às três entradas do
sistema: inscrição de novo influenciador, login do influenciador e login da equipe.

![Tela inicial](imagem/telas/01-inicio.png)

**Login da equipe.** Acesso ao painel administrativo por e-mail e senha. Tentativas erradas
repetidas bloqueiam o acesso por alguns minutos.

![Login da equipe](imagem/telas/04-login-equipe.png)

**Visão geral do painel administrativo.** Primeira tela da equipe depois do login: lista dos
influenciadores com cupom, pedidos, vendas e comissão do mês, status e situação do pagamento da
comissão, com botões para ativar/desativar e marcar a comissão como paga.

![Visão geral do painel administrativo](imagem/telas/10-admin-visao-geral.png)

## 6.2. Telas do processo 1 — Cadastro e acompanhamento de vendas do influenciador

**Inscrição.** O influenciador preenche os próprios dados (nome, e-mail, telefone, CPF validado,
endereço, tamanho de camiseta e cupom desejado) e aceita a política de privacidade (LGPD). O
cadastro nasce como pendente.

![Inscrição do influenciador](imagem/telas/02-inscricao.png)

**Cadastros pendentes e aprovação.** A equipe vê as inscrições aguardando análise e aprova cada
uma definindo o cupom, o tipo e o valor do desconto e a senha inicial; ou recusa a inscrição.

![Cadastros pendentes](imagem/telas/12-admin-pendentes.png)

![Aprovação de cadastro](imagem/telas/13-admin-aprovar.png)

**Usuários e novo influenciador.** Lista de todos os influenciadores com filtro por status e
busca, e cadastro direto pela equipe, sem passar pela inscrição pública.

![Usuários](imagem/telas/11-admin-usuarios.png)

![Novo influenciador](imagem/telas/14-admin-novo-influenciador.png)

**Login do influenciador.** Entrada por senha ou por um link de acesso enviado ao e-mail.

![Login do influenciador](imagem/telas/03-login-influenciador.png)

**Painel do influenciador.** Comissão do mês (5% sobre os produtos vendidos), vendas, pedidos,
ticket médio, desconto concedido e cliques no período escolhido, lista de pedidos do cupom e
histórico de pagamentos das comissões.

![Painel do influenciador](imagem/telas/30-influenciador-painel.png)

**Meus links.** O influenciador gera links curtos para cada produto da loja, já com os parâmetros
de rastreamento (UTM), copia com um clique e acompanha os cliques de cada link.

![Meus links](imagem/telas/31-influenciador-links.png)

**Vídeos e senha.** Vídeos tutoriais cadastrados pela equipe e troca de senha (que encerra as
sessões abertas em outros aparelhos).

![Vídeos do influenciador](imagem/telas/33-influenciador-videos.png)

![Segurança da conta](imagem/telas/34-influenciador-seguranca.png)

## 6.3. Telas do processo 2 — Envio de produtos e retorno da ação

**Envios.** Lista dos envios de produtos aos influenciadores com investimento (produtos + frete),
vendas do cupom nos dias seguintes e ROI de cada envio, com busca e paginação.

![Envios](imagem/telas/20-admin-envios.png)

**Novo envio.** A equipe registra para quem enviou, a data, a coleção, os produtos com quantidade
e custo unitário e o frete.

![Novo envio](imagem/telas/21-admin-novo-envio.png)

**Detalhe do envio (retorno).** Investimento, vendas do cupom na janela escolhida (padrão 30
dias), ROI, quantidade de conteúdos produzidos, itens enviados, observação livre da equipe sobre o
retorno e os conteúdos que o influenciador vinculou a este envio.

![Detalhe do envio](imagem/telas/22-admin-envio-detalhe.png)

**Meus conteúdos (influenciador).** O influenciador registra o que publicou: tipo (post, story ou
reel), rede, data, link, o envio que motivou a publicação e o produto que aparece. O conteúdo
nasce "aguardando conferência".

![Conteúdos do influenciador](imagem/telas/32-influenciador-conteudos.png)

**Conferência de conteúdos (equipe).** A equipe vê os conteúdos registrados por todos os
influenciadores e marca cada um como conferido, sem precisar editar nada à mão.

![Conferência de conteúdos](imagem/telas/23-admin-conteudos.png)

**Análises.** Indicadores do programa no período (vendas, pedidos, ticket médio, comissão,
investimento em envios, ROI), tendência de vendas e rankings por volume, pedidos, comissão, ROI e
pontuação geral, além da tabela com todos os influenciadores.

![Análises](imagem/telas/24-admin-analises.png)

## 6.4. Telas de apoio

**Administradores.** O dono cadastra os demais usuários da equipe com nível de acesso (Dono,
Gestor ou Leitura); toda ação no painel fica registrada no histórico.

![Administradores](imagem/telas/15-admin-administradores.png)

**Vídeos tutoriais.** Cadastro dos vídeos que aparecem no painel do influenciador.

![Vídeos tutoriais](imagem/telas/25-admin-videos.png)

## 6.5. Versão para celular

Todas as telas se adaptam ao celular: o menu vira um botão e as tabelas viram cartões.

<p>
<img src="imagem/telas/40-celular-influenciador-painel.png" alt="Painel do influenciador no celular" width="300">
&nbsp;&nbsp;
<img src="imagem/telas/41-celular-admin-envios.png" alt="Envios no celular" width="300">
</p>
