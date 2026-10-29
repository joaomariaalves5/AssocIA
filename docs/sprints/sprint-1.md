# Sprint 1: base da plataforma

**Datas:** 29 out a 11 nov 2026 (2 semanas)
**Objetivo:** uma associação regista-se, os membros entram com a sua conta pessoal e cada um vê e faz só o que o seu perfil permite, com o servidor a validar.
**Ligação às funcionalidades:** todas as histórias são de suporte e servem de base às 3 funcionalidades principais.

## Decisões do planeamento (29 out 2026)
- **Sprints de 2 semanas:** sprint 1 de 29 out a 11 nov, sprint 2 de 12 a 25 nov, sprint 3 de 26 nov a 9 dez. Folga a 10 e 11 dez.
- **Âmbito até 11 dez:** base, checklist de licenças, calendário com IA, sócios e quotas, e alertas por email.
- **Fica para fev–mai 2027:** Stripe, convocatórias, burocracias, câmara, administração e telemóvel.
- **Registo sem pagamento:** o registo começa com o mês grátis. O passo de pagamento (A6, Stripe em modo de teste) fica para fev–mai 2027.
- **AS-6 é opcional:** faz-se se houver tempo; senão passa para o sprint 2.

## Histórias

### AS-1 · Estrutura do projeto
Como programador, quero o repositório com `client/` (React e Tailwind), `server/` (Node.js) e `supabase/`, para desenvolver e testar desde o primeiro dia.

**Critérios de aceitação**
- `npm run dev` arranca o frontend e o backend, e `GET /api/saude` responde 200 e confirma a ligação ao Supabase.
- `npm test`, `npm run lint` e `npm run build` correm sem erros, com pelo menos um teste de exemplo no cliente e outro no servidor.
- `.env.example` lista todas as variáveis necessárias, sem valores secretos.

**Dependências:** nenhuma.
**Fica fora:** CI no GitHub e alojamento.

### AS-2 · Modelo de dados base e isolamento por associação
Como Direção, quero que os dados da minha associação só sejam visíveis a quem lhe pertence, para proteger os dados dos sócios.

**Critérios de aceitação**
- Há migrations para associação, plano, concelho, utilizador e membro. O plano tem o preço e os limites: Normal a 200 €/ano, com perfil Direção e até 3 contas; Premium a 300 €/ano, com os 3 perfis e contas ilimitadas. O membro guarda os perfis, se é administrador da conta e se tem acesso a finanças.
- Um teste prova que um utilizador da associação A não lê nem escreve dados da associação B (RLS).
- A seed carrega a Estímulo (Premium, concelho do Sardoal, mandato de 15 mar 2025 a 15 mar 2027) e os utilizadores de exemplo de `arquitetura-e-dados.md`, com os perfis certos.

**Dependências:** AS-1.
**Fica fora:** tabelas de eventos, sócios, quotas, documentos e regras (entram nas histórias que as usam).

### AS-3 · Criar conta, entrar e recuperar password (A2, A7, A8)
Como voluntário, quero criar a minha conta pessoal e entrar com email e password, para aceder à associação.

**Critérios de aceitação**
- Consigo criar conta, entrar e sair. Um email ou uma password errados mostram uma mensagem em português de Portugal.
- "Recuperar password" envia o email e mostra o estado "enviado".
- Sem sessão, as rotas da app redirecionam para Entrar e a API responde 401.

**Dependências:** AS-1 e AS-2.
**Fica fora:** entrada com contas Google ou outras.

### AS-4 · Registar a associação (A3, A4, A5)
Como pessoa que regista a associação, quero configurar a associação e escolher o plano, para começar o mês grátis.

**Critérios de aceitação**
- O registo tem o passo associação (nome, NIF, concelho, início e fim do mandato) e o passo plano (Normal ou Premium, com preços e limites vindos da base de dados).
- No fim, a associação fica no estado "experimental" até à data de registo + 1 mês. Quem a registou fica como administrador da conta, com o perfil Direção.
- O passo equipa pode ser saltado com "convidar mais tarde", e o registo termina no painel da Direção.

**Dependências:** AS-2 e AS-3.
**Fica fora:** o passo de pagamento A6 com Stripe (fica para fev–mai 2027) e o pedido de conta municipal (A10).

### AS-5 · Permissões por perfil e navegação
Como membro, quero ver só os menus do meu perfil, para não me perder em ecrãs que não uso.

**Critérios de aceitação**
- Um middleware no servidor valida a associação e o perfil em cada pedido. Um teste confirma que um Colaborador recebe 403 numa rota só da Direção.
- Os menus seguem `ecras.md` para cada perfil, com Tesouraria e Assistente marcados "em breve". Quem tem vários perfis vê a união dos menus.
- O painel (B1 a B3, só a estrutura) mostra o nome da associação, o utilizador e o perfil, tudo vindo da API.

**Dependências:** AS-2 e AS-3.
**Fica fora:** o conteúdo dos painéis, que entra com cada funcionalidade.

### AS-6 · Convidar utilizadores com perfis (B14, A9). Opcional
Como administradora da conta, quero convidar pessoas por email com um ou mais perfis, para dividir o trabalho.

**Critérios de aceitação**
- O convite envia um email (Resend ou Brevo). O convidado aceita, cria conta ou entra, e fica com os perfis atribuídos.
- No plano Normal, o servidor bloqueia a 4.ª conta e os perfis Mesa da AG e Colaborador.
- Quem não é administrador da conta recebe 403 ao convidar.

**Dependências:** AS-4 e AS-5.
**Fica fora:** passar o papel de administrador da conta a outro membro.

## Visão dos próximos sprints (indicativa, a confirmar em cada `/planear-sprint`)
- **Sprint 2 (12 a 25 nov):** eventos e checklist de licenças (fluxo 1), alertas por email e, se não ficar no sprint 1, a AS-6.
- **Sprint 3 (26 nov a 9 dez):** documentos com IA e calendário (fluxo 2), sócios e quotas (fluxo 4).
