# 5. Planejamento do Projeto

O projeto foi organizado em cinco sprints, uma para cada tarefa da disciplina. As tarefas de
desenvolvimento foram registradas como issues no GitHub, acompanhadas em um quadro Kanban
(A fazer / Em andamento / Concluído) e entregues por Pull Request, com verificação automática
(lint, tipos, testes e build) antes de entrar na versão principal. As melhorias do sistema foram
agrupadas em "ondas" de prioridade, descritas no
[plano de melhorias](../código-fonte/strike-influencer-portal/docs/SPEC-MELHORIAS.md).

## 5.1. Divisão de Papéis

Cada integrante assumiu uma frente fixa durante todo o projeto, o que permitiu aprofundar o
conhecimento em uma área e revisar o trabalho dos colegas nas demais:

| Integrante | Papel |
| --- | --- |
| Francisco Ronaldo Vasconcelos Araújo | Telas (front-end) e modelagem dos processos (BPMN) |
| João Pedro Pereira Diniz | Banco de dados (modelo relacional, migrações, consultas e hospedagem do banco) |
| Matheus Machado Oliveira | Regras de negócio e programação (back-end) |
| Pedro Henrique Rabelo Resende Silva | Escrita dos documentos e relatórios |
| Thiago Henrique Almeida Domingos | Testes e análise de vulnerabilidades |

### Sprint 1
- Modelagem e contato com o estabelecimento: Francisco
- Documentação: Pedro

### Sprint 2
- Levantamento dos processos e telas: Francisco
- Banco de dados: João
- Regras de negócio e programação: Matheus
- Testes e segurança: Thiago
- Documentação: Pedro

### Sprint 3
- Modelagem AS-IS e TO-BE e telas: Francisco
- Banco de dados: João
- Regras de negócio e programação: Matheus
- Testes automatizados: Thiago
- Documentação e apresentação: Pedro

### Sprint 4
- Telas: Francisco
- Banco de dados: João
- Regras de negócio e programação: Matheus
- Testes e análise de vulnerabilidades: Thiago
- Relatório: Pedro

### Sprint 5
- Validação com o estabelecimento: Francisco
- Banco de dados e produção: João
- Ajustes pós-validação: Matheus
- Testes finais: Thiago
- Documentação final: Pedro

## 5.2. Quadro de tarefas

## Sprint 1

Atualizado em: 08/09/2026

| Responsável | Tarefa/Requisito | Iniciado em | Prazo | Status | Terminado em |
| :---- | :---- | :----: | :----: | :----: | :----: |
| Pedro | Escolha do estabelecimento (Strike Co.) | 25/08/2026 | 08/09/2026 | ✔️ | 08/09/2026 |
| Francisco | Entrevista inicial com o responsável | 25/08/2026 | 08/09/2026 | ✔️ | 08/09/2026 |
| Pedro | Documento da Tarefa 01 e carta de apresentação | 01/09/2026 | 08/09/2026 | ✔️ | 08/09/2026 |

## Sprint 2

Atualizado em: 29/09/2026

| Responsável | Tarefa/Requisito | Iniciado em | Prazo | Status | Terminado em |
| :---- | :---- | :----: | :----: | :----: | :----: |
| Francisco | Identificação dos processos com gargalo | 09/09/2026 | 29/09/2026 | ✔️ | 29/09/2026 |
| Francisco | Levantamento de requisitos com o responsável | 09/09/2026 | 28/09/2026 | ✔️ | 28/09/2026 |
| Matheus | Envios, retorno do envio e registro de conteúdo (RF-004 a RF-008) | 27/09/2026 | 29/09/2026 | ✔️ | 28/09/2026 |
| João | Publicação na Vercel com banco Neon (RNF-009) | 28/09/2026 | 29/09/2026 | ✔️ | 28/09/2026 |
| Matheus | Modo demonstração e dados fictícios (RF-018) | 28/09/2026 | 29/09/2026 | ✔️ | 28/09/2026 |
| Thiago | Segurança: limite de tentativas, sessões, cabeçalhos (RNF-002, RNF-003) | 28/09/2026 | 29/09/2026 | ✔️ | 29/09/2026 |
| Matheus | Administradores com níveis de acesso (RF-015) | 29/09/2026 | 29/09/2026 | ✔️ | 29/09/2026 |

## Sprint 3

Atualizado em: 13/10/2026

| Responsável | Tarefa/Requisito | Iniciado em | Prazo | Status | Terminado em |
| :---- | :---- | :----: | :----: | :----: | :----: |
| Francisco | Diagramas BPMN AS-IS e TO-BE dos dois processos | 29/09/2026 | 13/10/2026 | ✔️ | 13/10/2026 |
| Pedro | Plano de melhorias, issues e quadro Kanban | 03/10/2026 | 03/10/2026 | ✔️ | 03/10/2026 |
| Thiago | Onda 0: testes automatizados e verificação no GitHub (RNF-011) | 03/10/2026 | 04/10/2026 | ✔️ | 03/10/2026 |
| Francisco | Onda 1: acessibilidade, carregamento, erros, confirmações (RNF-010) | 03/10/2026 | 05/10/2026 | ✔️ | 04/10/2026 |
| Francisco | Onda 2: menu único, versão para celular (RNF-001) | 04/10/2026 | 06/10/2026 | ✔️ | 04/10/2026 |
| Pedro | Apresentação da modelagem em sala | 13/10/2026 | 13/10/2026 | ✔️ | 13/10/2026 |

## Sprint 4

Atualizado em: 01/11/2026

| Responsável | Tarefa/Requisito | Iniciado em | Prazo | Status | Terminado em |
| :---- | :---- | :----: | :----: | :----: | :----: |
| João | Onda 3: agregados no banco, paginação e busca, ROI e pontuação (RF-014, RNF-006) | 05/10/2026 | 15/10/2026 | ✔️ | 06/10/2026 |
| Matheus | Itens dos pedidos e desempenho por modelo | 05/10/2026 | 15/10/2026 | 📝 | |
| Matheus | Correções de comissão, estorno e cliques de robôs (RF-011, RF-013) | 06/10/2026 | 15/10/2026 | ✔️ | 08/10/2026 |
| Thiago | Segurança do link de acesso e das sessões (RF-016) | 06/10/2026 | 15/10/2026 | ✔️ | 08/10/2026 |
| Thiago | LGPD: consentimento e CPF validado (RNF-004) | 06/10/2026 | 15/10/2026 | ✔️ | 08/10/2026 |
| Pedro | Relatório da Tarefa 4 com evidências das telas e do banco | 25/10/2026 | 01/11/2026 | ✔️ | 01/11/2026 |

## Sprint 5

Atualizado em: 01/12/2026

| Responsável | Tarefa/Requisito | Iniciado em | Prazo | Status | Terminado em |
| :---- | :---- | :----: | :----: | :----: | :----: |
| Pedro | Repositório da disciplina e documentação final | 29/11/2026 | 01/12/2026 | ✔️ | 01/12/2026 |
| Francisco | Validação da solução com o responsável da Strike (on-line) | 01/11/2026 | 01/12/2026 | ✔️ | 01/12/2026 |
| Matheus | Ajustes pedidos na validação | 01/11/2026 | 01/12/2026 | ✔️ | 01/12/2026 |
| João | Credenciais da Yampi, Shopify e e-mail em produção | 01/11/2026 | 01/12/2026 | ❌ | |

Legenda:
- ✔️: terminado
- 📝: em execução
- ⌛: atrasado
- ❌: não iniciado
