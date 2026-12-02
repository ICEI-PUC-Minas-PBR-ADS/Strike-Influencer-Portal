## 8. Conclusão

<span style="color:red">Pré-requisitos: <a href="6-Interface-Sistema.md"> Interface do Sistema</a></span>

O trabalho partiu de um problema concreto da Strike Co.: o programa de influenciadores, uma das
principais fontes de venda da loja, era controlado em planilhas e conversas, sem saber quanto cada
envio de produtos devolvia em vendas, sem registro do que cada influenciador publicava e com a
conciliação das comissões feita à mão. A modelagem dos processos mostrou que os dois gargalos
escolhidos, o envio de produtos e a conciliação financeira, tinham a mesma causa: etapas que já
existiam, mas não estavam integradas.

**Principais resultados.** O Strike Influencer Portal, publicado em
https://strike-influencer-portal-eosin.vercel.app, implementa a maior parte do processo proposto
(TO-BE):

- o envio passou a ser registrado no sistema, com itens, custos e frete, e o retorno de cada envio
  (vendas do cupom nos dias seguintes, pedidos e ROI) é calculado automaticamente;
- o conteúdo publicado (post, story ou reel) fica registrado no portal e ligado ao envio que o
  motivou; depois da validação, a Strike preferiu que a própria equipe faça esse registro, e o
  influenciador acompanha o resultado na tela de conquistas;
- a comissão é calculada pelo portal a partir dos pedidos da Yampi, com o mesmo critério em todas
  as telas, e o pagamento é registrado no próprio portal, eliminando a planilha paralela;
- o influenciador acompanha as próprias vendas, comissão e links rastreáveis pelo celular;
- a equipe compara os influenciadores por receita, ROI, conversão e uma pontuação geral, o que
  responde à necessidade, apontada pelo professor, de medir as ações de cada influenciador
  considerando que cada um tem um público e um tempo de venda diferentes.

Na validação com a Strike, feita de forma remota, a solução foi considerada adequada e a loja
pediu ajustes de regra de negócio, todos atendidos: metas mensais por influenciador, registro do
conteúdo pela equipe, comissão combinada por influenciador e a entrada das vendas pelo meio de
pagamento que a loja passou a usar (Bestfy).

O sistema foi construído com banco relacional de 22 tabelas, controle de acesso por nível, cuidados
de segurança e LGPD, testes automatizados e verificação automática a cada alteração.

**Limitações.** Algumas partes do TO-BE ainda não foram implementadas: a geração de etiqueta e o
rastreio automático pela API da transportadora, com o prazo de publicação começando na entrega, e a
inclusão do cachê do influenciador no cálculo do ROI. Além disso, enquanto a loja não cadastra as
credenciais da Yampi, do Shopify e do serviço de e-mail em produção, o portal funciona em modo
demonstração, com dados fictícios; os indicadores apresentados neste documento vêm desse cenário e
não dos números reais da loja.

**Sugestões de trabalhos futuros.**

- Integrar a API dos Correios / Melhor Envio para rastrear os envios e notificar a entrega.
- Registrar o cachê pago a cada influenciador e incluí-lo no ROI e no custo por aquisição (CPA).
- Definir com a loja como abater estornos ocorridos depois do pagamento da comissão.
- Medir o tempo entre a entrega do produto e a publicação, e o tempo de venda de cada
  influenciador depois de cada conteúdo, para comparar públicos com ritmos diferentes.
- Acompanhar os indicadores com dados reais por alguns meses e ajustar os pesos da pontuação de
  desempenho junto com a equipe da Strike.

Para o grupo, o trabalho mostrou na prática como a modelagem de processos apoia o diagnóstico de
problemas reais e orienta o desenvolvimento de um sistema, e como trabalhar em equipe num mesmo
código, com banco de dados e ambiente de produção reais, exige organização, testes e documentação.
