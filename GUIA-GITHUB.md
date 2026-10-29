# Guia de integração com o GitHub (AssocIA)

Este guia liga o projeto ao GitHub, para que o Claude Code consiga criar branches, commits, pull requests e merges através do `/desenvolver` e do `/concluir`. Foi escrito para quem nunca usou o GitHub a partir do terminal.

## 1. Conceitos em 30 segundos
- **Git**: o histórico de alterações do projeto, guardado no teu computador.
- **GitHub**: o sítio online onde o repositório fica guardado e partilhado.
- **Branch (ramo)**: uma linha de trabalho separada. Cada história tem a sua branch, para não mexer em `main` diretamente.
- **Commit**: um ponto guardado no histórico, com uma mensagem.
- **Pull request (PR)**: um pedido para juntar uma branch a `main`, com descrição e espaço para revisão.
- **Merge**: a junção da branch em `main`. O `/concluir` usa *squash*: todos os commits da história ficam num só em `main`.

## 2. Pré-requisitos (Windows)
1. **Git for Windows**: https://git-scm.com. Durante a instalação, deixa a opção padrão. O Claude Code usa o Bash que vem com ele.
2. **GitHub CLI (`gh`)**: no PowerShell, `winget install --id GitHub.cli`. Fecha e volta a abrir o terminal depois.
3. **Node.js LTS**: https://nodejs.org (já usado pelo projeto).
4. **Conta no GitHub**: https://github.com. Se tiveres acesso ao GitHub Student Developer Pack, confirma se inclui GitHub Pro.

Confirma a instalação:
```
git --version
gh --version
node --version
```

## 3. Configurar a identidade e o login
No terminal (uma vez só):
```
git config --global user.name "João Alves"
git config --global user.email "o-teu-email-do-github@exemplo.com"
git config --global core.autocrlf true
git config --global init.defaultBranch main
```
`core.autocrlf true` evita avisos de fim de linha (CRLF/LF) no Windows.

Depois, o login no GitHub:
```
gh auth login
```
Escolhe: GitHub.com → HTTPS → Login with a web browser. Confirma com `gh auth status`.

## 4. Criar o repositório (primeira vez)
Na pasta do projeto, depois de copiar o zip para lá:

```
git init
git add .
git commit -m "Configuração inicial do workflow AssocIA"
gh repo create AssocIA --private --source=. --remote=origin --push
```

- `--private`: o repositório só é visível para ti e para quem convidares. Usa sempre privado enquanto não houver decisão a tornar público.
- O último comando cria o repositório no GitHub, liga-o como `origin` e envia `main`.

Confirma que `.env` não foi enviado: `git ls-files | findstr .env` não deve mostrar nenhum ficheiro (só `.env.example`, se existir).

## 5. Como o workflow usa o GitHub
| Passo | O que acontece | Quem faz |
|---|---|---|
| `/desenvolver AS-12` | Cria a branch `feature/AS-12-descricao-curta` a partir de `main` | Conversa principal |
| implementação | Alterações ficam na branch; não há commits ainda | Subagentes |
| `/concluir AS-12` | Mostra o diff e pede confirmação da mensagem de commit | Conversa principal |
| commit e push | Commit com a mensagem em português e a linha `Co-Authored-By` | `escriba` |
| pull request | `gh pr create`, com a descrição e os critérios de aceitação | `escriba` |
| merge | Só depois de dizeres "sim": `gh pr merge --squash --delete-branch` | `escriba`, após confirmação |

Convenção de nomes:
- Branches: `feature/AS-<número>-<descricao-curta>`, por exemplo `feature/AS-12-calendario-ia`.
- Commits: uma linha de resumo com o ID da história, por exemplo `AS-12 Calendário: confirmar propostas da IA`.
- `main` está sempre funcional. Nada entra em `main` sem passar pelo PR.

## 6. Proteger o `main` (recomendado)
No site do repositório: **Settings → Branches → Add branch ruleset**, aplica-se a `main`, e ativa:
- *Restrict deletions*
- *Block force pushes*

Não atives "Require approvals": com um só programador, não consegues aprovar o teu próprio PR e os merges ficam bloqueados. Quando houver um segundo programador, reavalia.

## 7. Modelo de pull request
Cria o ficheiro `.github/pull_request_template.md` (já vem no zip). Quando o `escriba` abre um PR, usa este modelo como base.

## 8. Quando entrar um colega
1. No site: **Settings → Collaborators → Add people**, com o username dele.
2. Ele clona o repositório: `gh repo clone <owner>/AssocIA`.
3. O fluxo é o mesmo: uma branch por história, PR, merge. Os PRs de cada um são revistos pelo outro antes do merge.

## 9. Segurança
- **Nunca** commits de `.env`, chaves da Gemini, da Stripe ou do Supabase. O `.gitignore` e as permissões do `.claude/settings.json` já bloqueiam a leitura de `.env`, mas confirma antes de cada push.
- Se uma chave for enviada por engano: revoga-a no painel do serviço (Stripe, Google AI Studio, Supabase) e gera uma nova. Apagar o commit não basta, porque o histórico fica guardado.
- Para chaves em produção no futuro, usa **Settings → Secrets and variables → Actions**.
- Ativa **Settings → Code security → Secret scanning**, se estiver disponível na tua conta.

## 10. Website da Entrega 2
A UC pede o website alojado de graça, no GitHub Pages ou no Netlify. Com um repositório privado, o GitHub Pages pode exigir um plano pago. Duas opções:
- Repositório público só para o site, separado do repositório do MVP.
- Netlify, ligado ao GitHub, com o plano gratuito.

Decide antes da Entrega 2 (14 dez 2026).

## 11. Problemas comuns
| Sintoma | Causa provável | Solução |
|---|---|---|
| `gh: command not found` | `gh` não instalado ou terminal antigo | Instala com `winget` e reabre o terminal |
| `gh auth status` falha | Login não feito | `gh auth login` |
| `git push` rejeitado (`non-fast-forward`) | `main` mudou no GitHub | `git pull --rebase` na branch e volta a enviar |
| `warning: LF will be replaced by CRLF` | Configuração de fins de linha | `git config --global core.autocrlf true` |
| `/concluir` não abre o PR | Branch sem commits ou sem push | Pede ao Claude para verificar com `git status` e `git log` |
| Merge bloqueado | Regra de branch muito restritiva | Ver a secção 6 |

## 12. Ficheiros relacionados no projeto
- `.claude/skills/desenvolver/SKILL.md`: cria a branch.
- `.claude/skills/concluir/SKILL.md`: pede confirmações antes do commit e do merge.
- `.claude/agents/escriba.md`: faz commit, push, PR e merge.
- `.claude/settings.json`: `git push` e `gh pr merge` pedem confirmação; `git push --force` está bloqueado.
- `.github/pull_request_template.md`: modelo dos PRs.
