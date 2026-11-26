# Arquitetura, dados e segurança

## Arquitetura
Utilizador (browser no computador ou telemóvel) → **frontend React + Tailwind** → API REST → **backend Node.js** (lógica de negócio, permissões por perfil, regras de licenciamento, tarefa diária de alertas) → **PostgreSQL no Supabase**, com pgvector, armazenamento de ficheiros e autenticação.

Linguagens: JavaScript e SQL.

## Integrações
- **Gemini API** (nível gratuito, Google AI Studio): extração estruturada de documentos e vetores.
- **Stripe**: modo de teste.
- **Email**: Resend ou Brevo.
- **Tarefas agendadas diárias**: alertas.
- **GitHub**: repositório.

## Segurança
- Autenticação do Supabase.
- Permissões validadas no servidor.
- Acesso por associação na base de dados (RLS).
- Os modelos da câmara são lidos por todas as associações do mesmo concelho. Só a conta da câmara e a equipa AssocIA os alteram.
- Modelos preenchidos com dados reais (por exemplo, os da AJS em `docs/_fonte/camara-sardoal/`) não entram no repositório, nas seeds nem na IA. A câmara carrega os modelos em branco.
- HTTPS.
- Dados fictícios nos testes com IA.
- Gemini gratuito: os dados podem ser usados pela Google. Só dados fictícios ou anonimizados.

## Operação
- **Alojamento do MVP:** local (portátil na demonstração). O website da Entrega 2 fica à parte, gratuito (GitHub Pages ou Netlify).
- **Supabase gratuito:** 500 MB de base de dados, 1 GB de ficheiros, 2 projetos ativos. Pausa ao fim de 1 semana sem uso: reativar antes da demonstração.
- **Custo efetivo do MVP:** 0 €.

## Modelo de dados (entidades)
Associação, plano, utilizador, perfil, sócio, quota, documento, proposta da IA, prazo, evento, tarefa da checklist, alerta enviado, regra (nacional ou do concelho), modelo da câmara (ficheiro, ficha e versões), concelho, conta de câmara.

Cada entidade com dados de associação tem `associacao_id`. O desenho das tabelas é da responsabilidade de `dev-supabase`.

## Dados de exemplo (usar sempre os mesmos)
- "Hoje" nos dados de exemplo: 28 set 2026. Só para seeds e demonstração; a aplicação usa sempre a data real.
- Associação: Estímulo, plano Premium, 84 sócios, 72 com quota em dia, quota de 10 €, mandato de 15 mar 2025 a 15 mar 2027.
- Utilizadores: Inês Martins (Presidente, administradora); Tiago Lopes (VP); Ana Costa (Tesoureira); Rui Fernandes (Presidente da Mesa); Marta Sousa (Colaboradora); Pedro Nunes (convite pendente).
- Câmara: Paula Ribeiro.
- Administrador AssocIA: João Alves.

## Próximo passo técnico
Projeto no Supabase e repositório (React e Node.js); modelo de dados; começar pelo fluxo do caso de uso 1.
