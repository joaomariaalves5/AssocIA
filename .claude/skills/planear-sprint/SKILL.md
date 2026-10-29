---
name: planear-sprint
description: Escreve as user stories de um sprint do AssocIA, com critérios de aceitação, a partir de docs/produto. Usar quando o João pede para planear um sprint.
argument-hint: <número do sprint>
disable-model-invocation: true
model: opus
---
Vais planear o sprint $ARGUMENTS do AssocIA. Não escrevas nada antes da aprovação do João.

1. Lê `CLAUDE.md`, a secção de prazos de `docs/produto/visao-e-ambito.md` e `docs/sprints/estado.md`. Lê os outros docs de produto só na parte que as histórias precisam.
2. Propõe o objetivo do sprint e a lista de histórias. Para cada história:
   - ID `AS-<n>`, contínuo. Nunca reutilizar um ID.
   - "Como <perfil>, quero <ação>, para <benefício>".
   - Pelo menos dois critérios de aceitação verificáveis (um teste ou um ecrã consegue confirmá-los).
   - Dependências e o que fica fora.
3. Liga cada história a uma das 3 funcionalidades principais ou ao suporte. Não incluas nada das fases seguintes (assistente, tesouraria, MB Way, sócios menores, mais concelhos) sem confirmação.
4. Mostra a proposta e pergunta o que mudar. Se houver dúvidas sobre a ordem ou o âmbito (por exemplo, o que fica até 11 dez e o que fica para fev–mai 2027), pergunta antes.
5. Depois de aprovado, escreve `docs/sprints/sprint-$ARGUMENTS.md` e atualiza `docs/sprints/estado.md`.

Nota: a UC pede a descrição de todas as user stories de cada sprint se o MVP usar Scrum. Este ficheiro pode servir de base para essa parte do EI1-4.
