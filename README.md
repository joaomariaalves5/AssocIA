# AssocIA: configuração do Claude Code

Este pacote é o workflow de desenvolvimento do AssocIA: instruções gerais (`CLAUDE.md`), subagentes por papel (`.claude/agents/`), comandos (`.claude/skills/`), regras por pasta (`.claude/rules/`), um hook que regista os prompts para o anexo de IA (`.claude/hooks/`) e os documentos de produto (`docs/`).

## Instalação
1. Copiar o conteúdo desta pasta para a raiz do projeto. Depois segue o `GUIA-GITHUB.md` para criar o repositório privado no GitHub.
2. Copiar para `docs/_fonte/` os ficheiros `AssocIA_CVPBT_contexto.md` e `AssocIA_CVPBT_Contexto_Anexos.md` (ver `docs/_fonte/LEIA-ME.md`).
2b. Copiar para `docs/mockups/` os PNG dos mockups do projeto, com os nomes indicados em `docs/produto/ecras.md`.
2c. Copiar para `docs/arquitetura/` o diagrama da arquitetura, se existir.
3. Pré-requisitos no Windows: Git for Windows (o Claude Code usa o Bash dele), Node.js LTS, GitHub CLI (`gh auth login`) e o projeto criado no Supabase.
4. Abrir o Claude Code na pasta do projeto. Não correr `/init`: o `CLAUDE.md` já existe e o `/init` substitui-o.
5. Quando o projeto Node existir, confirmar os comandos em `CLAUDE.md`.
6. Confirmar que os subagentes aparecem: pedir "lista os subagentes do projeto".
7. Primeiro teste: `/planear-sprint 1`.

## Ciclo de trabalho
1. `/clear` no início de cada história.
2. `/planear-sprint N` no início de cada sprint. Escreve as histórias com critérios de aceitação em `docs/sprints/`.
3. `/desenvolver AS-X`. Fase 1: plano e perguntas. Só avança para a implementação depois de aprovares.
4. `/concluir AS-X`: commit, pull request e merge, com confirmação antes do merge.
5. `/anexo-ia N` antes de cada entrega da UC.

Modelos: a conversa principal fica em Sonnet. Opus só no `/planear-sprint` e em histórias complexas, na fase de planeamento. Os subagentes usam o modelo escrito no cabeçalho de cada ficheiro. Não definir `CLAUDE_CODE_SUBAGENT_MODEL` no `settings.json`: pode sobrepor-se a esses modelos e o revisor-associa deixaria de ser Opus.

## Ficheiros
| Ficheiro | Para que serve |
|---|---|
| `CLAUDE.md` | Regras gerais e mapa dos docs. Lido em todas as conversas. |
| `.claude/agents/explorador.md` | Procura no código e nos docs (Haiku). |
| `.claude/agents/dev-supabase.md` | Migrations, tabelas, RLS (Sonnet). |
| `.claude/agents/dev-api.md` | API, permissões, Stripe, email, alertas (Sonnet). |
| `.claude/agents/dev-ia-documentos.md` | Gemini, extração, propostas, pgvector (Sonnet). |
| `.claude/agents/dev-ecras.md` | Ecrãs React e Tailwind (Sonnet). |
| `.claude/agents/corredor-testes.md` | Corre testes e devolve só as falhas (Haiku). |
| `.claude/agents/revisor-associa.md` | Revisão final com a lista do AssocIA (Opus). |
| `.claude/agents/escriba.md` | Commit, push, PR e estado do sprint (Haiku). |
| `.claude/skills/planear-sprint/` | `/planear-sprint N` |
| `.claude/skills/desenvolver/` | `/desenvolver AS-X` |
| `.claude/skills/concluir/` | `/concluir AS-X` |
| `.claude/skills/mudar-decisao/` | `/mudar-decisao`, quando uma decisão muda |
| `.claude/skills/verificar-mockups/` | `/verificar-mockups`: compara os mockups com a especificação (Entrega 1) |
| `.claude/skills/regra-licenca/` | `/regra-licenca`: acrescenta ou atualiza uma regra de licenciamento com fonte e data |
| `.claude/skills/anexo-ia/` | `/anexo-ia N`, a partir do registo de prompts |
| `.claude/rules/*.md` | Regras que só carregam ao mexer em `supabase/`, `server/`, `client/` ou `server/ia/` |
| `.claude/hooks/registar-prompt.js` | Regista cada prompt em `docs/ia/registo-prompts.jsonl` |
| `GUIA-GITHUB.md` | Como ligar o projeto ao GitHub: instalação, login, primeiro repositório, branches e PRs |
| `.github/pull_request_template.md` | Modelo dos pull requests |
| `.claude/settings.json` | Permissões (ler `.env` bloqueado, push e merge pedem confirmação) e o hook |
| `docs/produto/` | Conhecimento do produto, dividido por tema (incluindo `fluxos.md`) |
| `docs/mockups/` | PNG dos ecrãs (referência visual) |
| `docs/arquitetura/` | Diagrama da arquitetura |
| `docs/_fonte/` | Contexto original (referência de último recurso) |
| `docs/sprints/` | Histórias por sprint e `estado.md` |

## Manutenção
- Uma decisão mudou: `/mudar-decisao`. Não editar `docs/produto/` à mão sem registar a decisão.
- O `.gitignore` já exclui `.claude/settings.local.json` (preferências pessoais) e `.env`.
- Para mudar um modelo: editar o campo `model:` do agente ou da skill.

## Seed local (dados de exemplo)
Ordem, por esta ordem:
1. `npx supabase db reset`: aplica as migrations e carrega `supabase/seed.sql`.
2. `npm run seed:checklists`: gera a checklist da festa de 31 out (10 tarefas, 5 entidades) com o motor de licenciamento. É idempotente e precisa de `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` no `.env`.

O passo 2 existe porque as tarefas dependem do motor JS e não se podem gerar em SQL. Sem ele, a festa aparece "0 de 0 tratadas".

## Dados de exemplo no Supabase remoto
Nunca correr a `seed.sql` diretamente no remoto: a password que lá está é pública no repositório. Em vez disso:
1. `npm run seed:remoto`: pede a ligação à base de dados (painel do Supabase, botão "Connect", "Session pooler", com a password da base de dados no lugar indicado) e uma password nova para as contas de exemplo, com 12 caracteres ou mais. Nada fica gravado. As migrations têm de estar aplicadas.
2. Com o `.env` a apontar para o remoto, `npm run seed:checklists`.
3. Carregar a ata no Storage (ver `supabase/seed-ficheiros/README.md`).
