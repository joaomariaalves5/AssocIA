---
name: regra-licenca
description: Acrescenta ou atualiza uma regra de licenciamento de eventos (tipo de evento × concelho) com fonte e data de verificação. Usar quando o João traz uma regra nova ou confirmada da câmara, do IGAC, da SPA, da PassMúsica ou de uma seguradora.
argument-hint: <tipo de evento e concelho, por exemplo "festa com DJ, Sardoal">
disable-model-invocation: true
---
Vais registar uma regra de licenciamento para $ARGUMENTS.

1. Lê `docs/produto/licenciamento.md` para ver se a regra já existe.
2. Pede ao João, se não vierem na mensagem: entidade, requisito ou tarefa, prazo (antecedência), fonte (link, regulamento ou nome do documento) e data em que foi verificada. Sem fonte, a regra não entra: fica como "Enquadramento a confirmar", com "Quem perguntar" preenchido.
3. Mostra o texto que vais acrescentar ou alterar, e pede confirmação.
4. Depois de aprovado, atualiza `docs/produto/licenciamento.md`, com a fonte e a data no formato "Fonte: … · verificada a <data>".
5. Avisa se a regra afeta algum evento de exemplo ou a seed da base de dados. Não alteres seeds: isso é do `dev-supabase`, numa história.

Regras:
- A IA não decide licenças. Só entram regras confirmadas por uma fonte.
- Não inventes prazos, taxas ou valores. Se o João não souber, a regra fica por confirmar.
