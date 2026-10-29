---
name: anexo-ia
description: Gera o anexo de utilização de IA de uma entrega da UC a partir do registo de prompts em docs/ia. Usar quando o João pede o anexo de IA da Entrega 1 ou da Entrega 2.
argument-hint: <número da entrega: 1 ou 2>
disable-model-invocation: true
model: haiku
---
Vais gerar o anexo de IA da Entrega $ARGUMENTS.

1. Lê `docs/ia/registo-prompts.jsonl`. Cada linha é um prompt, com data e sessão. Se a entrega tiver um período (desde a entrega anterior), filtra por data.
2. Agrupa os prompts por tema (por exemplo: modelo de dados, ecrãs, IA de extração, textos do relatório). Para cada grupo escreve:
   - o que foi pedido à IA;
   - em que parte do trabalho foi usado;
   - o que o grupo reviu ou alterou. Se não houver registo disso, escreve "a preencher".
3. Inclui a lista dos prompts, resumidos, com a data.
4. Escreve `docs/entregas/anexo-ia-entrega-$ARGUMENTS.md`.

Regras:
- Não inventes usos que não estejam no registo.
- Se algum prompt tiver dados pessoais reais, anonimiza-o antes de escrever o anexo e diz ao João que o fizeste.
