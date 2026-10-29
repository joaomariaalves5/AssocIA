---
paths:
  - "server/**"
---
# Regras do backend (Node.js)

- Cada endpoint valida sessão, perfil e pertença da associação no servidor.
- Chaves de API e segredos vêm de variáveis de ambiente (`process.env`), nunca de constantes no código.
- Erros devolvem mensagens em português de Portugal, sem stack traces para o cliente.
- Stripe só em modo de teste.
- A lógica de licenciamento segue `docs/produto/licenciamento.md`: regras fixas, sem decisões da IA.
