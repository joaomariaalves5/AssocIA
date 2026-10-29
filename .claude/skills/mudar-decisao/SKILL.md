---
name: mudar-decisao
description: Atualiza docs/produto quando uma decisão do projeto muda, a partir do contexto original em docs/_fonte. Usar quando o João diz que o contexto ou uma decisão mudou.
disable-model-invocation: true
---
Vais atualizar os docs de produto com a mudança que o João indicar.

1. Lê `docs/_fonte/AssocIA_CVPBT_contexto.md` e a decisão nova. Se o João não disse qual é, pergunta.
2. Identifica os ficheiros de `docs/produto/` afetados. Mostra a lista e as alterações propostas. Pergunta antes de escrever.
3. Aplica só o aprovado. Cada tema fica num só ficheiro. Não repitas texto entre ficheiros.
4. Se a mudança afeta uma história em curso ou no sprint, avisa o João e não mexes nela.
5. Acrescenta uma linha em "Histórico de decisões" de `docs/produto/visao-e-ambito.md`, com a data e o motivo.
