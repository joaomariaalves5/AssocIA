---
paths:
  - "server/ia/**"
---
# Regras da IA (Gemini e pgvector)

- A IA propõe; uma pessoa confirma. Nenhuma proposta é gravada no calendário sem confirmação.
- Cada proposta guarda o trecho do documento de origem.
- Datas inferidas levam o aviso "verifique".
- A IA não decide licenças.
- Só dados fictícios ou anonimizados vão à Gemini API (nível gratuito).
- Os testes usam `tests/fixtures/` com documentos fictícios.
- A chave da API vem de `process.env.GEMINI_API_KEY`.
