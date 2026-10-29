# AssocIA

Plataforma web (SaaS) para pequenas associações geridas por voluntários: prazos e licenças de eventos, RCBE, IPDJ, mandatos, sócios e quotas, com leitura de documentos por IA. Projeto da UC Empreendedorismo e Inovação I / CVPBT (ISCTE). Programador: João (único no MVP). MVP demonstrável a 11 dez 2026.

## Stack
- Frontend: React + Tailwind CSS, em `client/`
- Backend: Node.js, API REST, em `server/`
- Base de dados, autenticação e ficheiros: Supabase (PostgreSQL + pgvector), em `supabase/`
- Integrações: Gemini API (nível gratuito), Stripe (modo de teste), email (Resend ou Brevo), tarefa diária de alertas, GitHub

Se o repositório usar outras pastas, ajustar aqui e nas regras em `.claude/rules/`.

## Comandos
- `npm run dev`: arranca frontend e backend
- `npm test`: testes
- `npm run lint`: lint
- `npm run build`: build de produção

(Confirmar estes comandos no primeiro setup do projeto Node.)

## Conhecimento do produto
Ler só o que a tarefa precisa:
- `docs/produto/visao-e-ambito.md`: problema, MVP (dentro e fora), planos, prazos
- `docs/produto/perfis-permissoes.md`: perfis e matriz de permissões
- `docs/produto/funcionalidades.md`: as 3 funcionalidades principais, complementares e princípios
- `docs/produto/licenciamento.md`: regras de licenciamento de eventos
- `docs/produto/arquitetura-e-dados.md`: arquitetura, modelo de dados, segurança, dados de exemplo
- `docs/produto/ecras.md`: os 38 ecrãs, os menus por perfil e a ligação aos mockups
- `docs/produto/fluxos.md`: passos de cada caso de uso, de ecrã em ecrã
- `docs/mockups/`: PNG dos ecrãs (referência visual). `docs/mockups/_fonte-html/` tem o HTML e o script que os gera
- `docs/arquitetura/`: diagrama da arquitetura
- `docs/sprints/`: user stories por sprint. `docs/sprints/estado.md`: estado atual
- `docs/_fonte/`: contexto original. Não ler no dia a dia; só quando houver conflito ou uma dúvida que os docs de produto não resolvem

Os mockups em `docs/mockups/` foram refeitos a 29 out 2026 para seguirem `docs/produto/` (os do Figma são anteriores e estão desatualizados). São referência visual, não especificação. Se um mockup contradizer `docs/produto/`, vale `docs/produto/`.

## Regras de trabalho
- Só se implementa a história do sprint ativo. Não avançar para fases seguintes nem refazer o que já existe sem perguntar antes.
- Se houver dúvida sobre modelo, formato ou âmbito, perguntar antes de codificar.
- Nada de valores fixos na interface: tudo o que aparece nos ecrãs vem da aplicação. Dados de exemplo só em seeds e fixtures de teste.
- A IA propõe, a pessoa decide. Nenhuma proposta da IA é gravada sem confirmação. A IA não decide licenças.
- Cada regra de licenciamento tem fonte e data de verificação.
- Permissões validam-se no servidor, nunca só no ecrã. Toda a tabela com dados de associação isola por associação (RLS).
- Dados reais de pessoas não entram em prompts nem em chamadas à Gemini. Só dados fictícios ou anonimizados.
- Segredos (chaves de API, passwords) nunca no código nem em ficheiros versionados. Os ficheiros `.env` estão bloqueados para leitura.
- Texto visível em português de Portugal ("registo", "telemóvel", "ecrã", "password"). Datas: "9 out" ou "31 dez 2026". Moeda: "300,00 €".
- Commits, pull requests e merges só via `/concluir`.

## Fluxo de trabalho
- História do sprint: `/clear` → `/planear-sprint N` (uma vez por sprint) → `/desenvolver AS-X` → aprovar → `/concluir AS-X`.
- Tarefa pequena (um bug, um texto, um ajuste): pedir diretamente, sem o fluxo completo.
- Os subagentes estão em `.claude/agents/`. Quem coordena é a conversa principal: os subagentes não se falam entre si.
