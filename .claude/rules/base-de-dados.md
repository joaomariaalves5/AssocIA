---
paths:
  - "supabase/**"
---
# Regras da base de dados (Supabase)

- Alterações só por migration nova em `supabase/migrations/`. Nunca editar migrations já aplicadas.
- Toda a tabela com dados de associação tem `associacao_id` e RLS ativo. Sem exceções sem pergunta.
- As políticas RLS refletem a matriz de `docs/produto/perfis-permissoes.md`.
- Regras de licenciamento têm `fonte` e `data_verificacao`.
- Seeds só com os dados de exemplo de `docs/produto/arquitetura-e-dados.md`.
- Nomes de tabelas e colunas em minúsculas, sem acentos, em português (`associacao`, `evento`, `tarefa_checklist`).
