---
name: historia
description: Implementa uma user story do AssocIA de ponta a ponta (planear, implementar com subagentes, testar, rever). Usar com /desenvolver AS-X.
argument-hint: <ID da história, por exemplo AS-12>
disable-model-invocation: true
---
Vais trabalhar a história $ARGUMENTS. Faz as fases por ordem. Não avances da fase 1 para a fase 2 sem a aprovação do João.

## Fase 1: planear (conversa principal)
1. Procura $ARGUMENTS em `docs/sprints/`. Se não existir, para e pergunta.
2. Pede ao subagente `explorador` o mapa do que já existe para esta história.
3. Escreve um plano curto: ficheiros a criar ou alterar, por camada (base de dados, backend, IA, frontend), decisões que tomas e riscos.
4. Lista as dúvidas sobre modelo, formato e âmbito. Se houver alguma, pergunta antes de avançar.
5. Pede aprovação: "Aprovas este plano?"

## Fase 2: implementar (só depois de aprovado)
1. Cria a branch a partir de main atualizado: `feature/$ARGUMENTS-descricao-curta`.
2. Delega por camada, pela ordem, com um briefing escrito por ti. Cada briefing inclui o plano aprovado, os critérios de aceitação e os ficheiros a tocar:
   - `dev-supabase`, se houver alterações à base de dados
   - `dev-api`
   - `dev-ia-documentos`, se envolver Gemini, extração de documentos ou pgvector
   - `dev-ecras`
   Subagentes independentes podem correr em paralelo. Se o frontend depende de uma API nova, espera pelo backend.
3. Pede ao `corredor-testes`. Se houver falhas, devolve-as ao agente da camada que falhou. No máximo dois ciclos. Ao terceiro, pára e mostra o problema ao João.
4. Pede ao `revisor-associa` uma única revisão. Corrige só os problemas bloqueantes, com o agente da camada certa. O resto fica anotado.
5. Confere cada critério de aceitação e marca ✅, ❌ ou ⚠️ com o motivo.
6. Resume em até 10 linhas e pergunta: "Está pronto para `/concluir $ARGUMENTS`?"

Regras:
- Os subagentes não veem esta conversa. O briefing tem de dizer tudo o que precisam.
- Não fazes commits aqui. Isso é do `/concluir`.
- Não cries subagentes fora dos listados.
