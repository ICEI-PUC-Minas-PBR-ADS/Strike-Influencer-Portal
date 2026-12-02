# Strike Influencer Portal

`Sistemas de Informação — PUC Minas, Campus Barreiro`

`Trabalho Interdisciplinar: Aplicações para Processos de Negócios`

`2026/2`

Portal web para a Strike, marca que trabalha com influenciadores digitais. Hoje o controle de
quem recebeu produtos, quanto cada cupom vendeu e o que cada influenciador publicou é feito à mão,
em planilhas e conversas. O sistema reúne esse processo em um só lugar: a equipe da Strike
registra os envios de produtos e acompanha o retorno de cada um (vendas do cupom nos dias
seguintes ao envio), confere os conteúdos publicados, calcula comissões e acompanha análises por
influenciador; o influenciador tem um painel próprio com as vendas do seu cupom, links curtos
com rastreamento por produto, cliques e o registro dos conteúdos que publicou (post, story, reel).

Aplicação no ar: https://strike-influencer-portal-eosin.vercel.app

## Integrantes

* Francisco Ronaldo Vasconcelos Araújo
* João Pedro Pereira Diniz
* Matheus Machado Oliveira
* Pedro Henrique Rabelo Resende Silva
* Thiago Henrique Almeida Domingos

## Orientador

* Gleisson Albergaria Amaral

## Instruções de utilização

O código está em [`código-fonte/strike-influencer-portal`](código-fonte/strike-influencer-portal).
Requisitos: Node.js 22 e um banco PostgreSQL.

```bash
cd código-fonte/strike-influencer-portal
npm install
cp .env.example .env      # preencher DATABASE_URL, AUTH_SECRET e ADMIN_PASSWORD
npx prisma migrate dev    # cria as tabelas
npm run dev               # http://localhost:3000
```

O primeiro acesso em `/admin/login` com qualquer e-mail e a senha de `ADMIN_PASSWORD` cria o
administrador dono. Sem as credenciais da Yampi o sistema funciona em modo demonstração, com o
botão "Carregar dados de demonstração" no painel administrativo. Detalhes de configuração,
publicação e testes estão no [README do código](código-fonte/strike-influencer-portal/README.md).

# Documentação

<ol>
<li><a href="documentação/1-Contexto.md"> Documentação de Contexto</a></li>
<li><a href="documentação/2-Especificação.md"> Especificação do Projeto</a></li>
<li><a href="documentação/3-Modelagem-Processos-Negócio.md"> Modelagem dos Processos de Negócio</a></li>
<li><a href="documentação/4-Projeto-Solucao.md"> Projeto da Solução</a></li>
<li><a href="documentação/5-Planejamento-Projeto.md"> Planejamento do Projeto</a></li>
<li><a href="documentação/6-Interface-Sistema.md"> Interface do Sistema</a></li>
<li><a href="documentação/7-Indicadores.md"> Indicadores</a></li>
<li><a href="documentação/8-Conclusão.md"> Conclusão</a></li>
<li><a href="documentação/9-Referências.md"> Referências</a></li>
</ol>

# Código

<li><a href="código-fonte/README.md"> Código-fonte</a></li>

# Apresentação

<li><a href="documentação/apresentação/README.md"> Apresentação da solução</a></li>

## Histórico de versões

* 1.1.0
    * Ajustes pedidos na validação com a Strike: metas mensais, registro de conteúdo pela equipe,
      comissão por influenciador, vendas recebidas pela Bestfy e aprovação com cupom da Bestfy.
    * Panorama da equipe, prospecção de influenciadores, análises com comparação de períodos e
      tela de conquistas do influenciador.
* 1.0.0
    * Documentação completa: contexto, especificação, modelagem dos processos (AS-IS e TO-BE),
      projeto da solução, planejamento, interface, indicadores, conclusão e referências.
    * Versão entregue: painel administrativo (envios e retorno, conteúdos, influenciadores,
      administradores com níveis de acesso, análises, vídeos) e painel do influenciador (vendas,
      links, conteúdos, segurança da conta), em produção na Vercel com banco Neon.
