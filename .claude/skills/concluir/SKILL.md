---
name: fechar
description: Fecha uma história do AssocIA com commit, push, pull request e merge, depois de confirmação. Usar com /concluir AS-X quando o João aprova a história.
argument-hint: <ID da história, por exemplo AS-12>
disable-model-invocation: true
---
Vais fechar a história $ARGUMENTS.

1. Confirma que `/desenvolver $ARGUMENTS` passou os testes e que o João aprovou. Se não, para e diz o que falta.
2. Mostra `git status` e um resumo do diff. Pergunta se a mensagem de commit está bem.
3. Delega ao subagente `escriba`: commit, push, pull request e atualização de `docs/sprints/estado.md`.
4. Pergunta antes do merge: "Fazemos merge para main?" Só com um "sim" explícito é que o `escriba` faz `gh pr merge --squash`.
5. Depois do merge, volta a main, atualiza-o e confirma em uma ou duas frases.

Se o `gh` não estiver instalado ou autenticado, diz ao João e para.
