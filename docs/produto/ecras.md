# Ecrãs previstos (38 para o relatório)

A numeração é a da especificação. A tabela no fim liga cada ecrã ao mockup correspondente, em `docs/mockups/`. Os mockups seguem em parte um modelo antigo, e o estado de cada um é decidido com `/verificar-mockups`.

## A · Acesso e registo (10)
1. Página inicial
2. Criar conta
3. Configuração em 4 passos: associação
4. Configuração em 4 passos: plano
5. Configuração em 4 passos: equipa
6. Configuração em 4 passos: pagamento
7. Entrar
8. Recuperar password
9. Aceitar convite
10. Pedido de conta municipal

## B · Associação (22)
1. Painel da Direção
2. Painel da Mesa da AG
3. Painel do Colaborador
4. Calendário
5. Documentos e propostas da IA (contado como 1 ecrã)
6. Eventos
7. Novo evento
8. Evento e checklist de licenças
9. Sócios
10. Ficha de sócio
11. Quotas
12. AG e convocatórias
13. Burocracias
14. Utilizadores e perfis
15. Notificações
16. Definições e subscrição
17. Assistente (em breve, fora do MVP)
18. Tesouraria (em breve, fora do MVP)
19. Email de alerta
20. Painel no telemóvel
21. Checklist no telemóvel
22. Passagem de testemunho (fora do MVP)

## C · Câmara (1)
1. Regras do concelho, por categoria

## D · Administrador AssocIA (5)
1. Painel de administração
2. Contas
3. Concelhos
4. Regras de concelhos sem conta
5. Base verificada nacional

## Menus por perfil
- **Direção:** Painel, Calendário, Documentos, Eventos e licenças, Sócios e quotas, Tesouraria (em breve), Burocracias, Assistente (em breve), Utilizadores e perfis, Definições.
- **Mesa da AG:** Painel, Calendário, Documentos, Assembleia Geral, Sócios (só leitura), Burocracias (só leitura).
- **Colaborador:** Painel, Calendário, Eventos e licenças, Sócios (só leitura).

Permissões de cada ecrã: `perfis-permissoes.md`. Fluxos entre ecrãs: `fluxos.md`.

## Ligação aos mockups

Os ficheiros de origem estão no projeto AssocIA. Copia-os para `docs/mockups/` com o nome da coluna "Destino". Os nomes sem espaços nem acentos evitam problemas de caminho no Claude Code.

| Ecrã (spec) | Ficheiro de origem no projeto | Destino em `docs/mockups/` | Nota |
|---|---|---|---|
| A1 Página inicial | A1 · Página inicial.png | A1-pagina-inicial.png | |
| A2 Criar conta | A2 · Criar conta.png | A2-criar-conta.png | |
| A2 (variante) | A2 · Criar conta · estado câmara.png | A2-criar-conta-estado-camara.png | Variante de estado |
| A3 Configuração: associação | A3 · Configuração_ associação.png | A3-configuracao-associacao.png | |
| A4 Configuração: plano | — | — | **Falta** |
| A5 Configuração: equipa | A4 · Configuração_ direção e áreas.png | A4-configuracao-direcao-areas.png | Diverge: mostra áreas da direção (modelo antigo) |
| A6 Configuração: pagamento | A5 · Pagamento da anualidade.png | A5-pagamento-anualidade.png | Diverge: plano único de 300 € |
| A6 (variante) | A5 · Pagamento · estado de sucesso.png | A5-pagamento-sucesso.png | Variante de estado |
| A7 Entrar | A6 · Entrar.png | A6-entrar.png | |
| A8 Recuperar password | A7 · Recuperar password.png | A7-recuperar-password.png | |
| A8 (variante) | A7 · Recuperar password · enviado.png | A7-recuperar-password-enviado.png | Variante de estado |
| A9 Aceitar convite | A8 · Aceitar convite para a direção.png | A8-aceitar-convite.png | |
| A10 Pedido de conta municipal | A9 · Pedido de conta municipal.png | A9-pedido-conta-municipal.png | |
| A10 (variante) | A9 · Pedido de conta municipal · enviado.png | A9-pedido-conta-municipal-enviado.png | Variante de estado |
| B1 Painel da Direção | B1 · Painel.png | B1-painel.png | Painel genérico; confirmar se é da Direção |
| B2 Painel da Mesa da AG | — | — | **Falta** |
| B3 Painel do Colaborador | — | — | **Falta** |
| B4 Calendário | B2 · Calendário.png | B2-calendario.png | |
| B5 Documentos e propostas da IA | B3 · Documentos e propostas da IA.png | B3-documentos-propostas-ia.png | |
| B6 Eventos | B4 · Eventos.png | B4-eventos.png | |
| B7 Novo evento | B5 · Novo evento.png | B5-novo-evento.png | |
| B8 Evento e checklist | B6 · Evento e checklist de licenças.png | B6-evento-checklist.png | |
| B9 Sócios | B7 · Sócios.png | B7-socios.png | |
| B10 Ficha de sócio | B8 · Ficha de sócio.png | B8-ficha-socio.png | |
| B11 Quotas | B9 · Quotas.png | B9-quotas.png | |
| B12 AG e convocatórias | B10 · Convocatórias.png | B10-convocatorias.png | |
| B13 Burocracias | B11 · Burocracias.png | B11-burocracias.png | |
| B14 Utilizadores e perfis | B12 · Direção e áreas.png | B12-direcao-areas.png | Diverge: áreas da direção |
| B15 Notificações | B13 · Notificações.png | B13-notificacoes.png | |
| B16 Definições e subscrição | B14 · Definições e subscrição.png | B14-definicoes-subscricao.png | |
| B17 Assistente | B15 · Assistente fase seguinte.png | B15-assistente.png | Fora do MVP |
| B18 Tesouraria | — | — | **Falta** (fora do MVP) |
| B19 Email de alerta | B17 · Email de alerta.png | B17-email-alerta.png | |
| B20 Painel no telemóvel | — | — | **Falta** |
| B21 Checklist no telemóvel | — | — | **Falta** |
| B22 Passagem de testemunho | B16 · Passagem de testemunho fase seguinte.png | B16-passagem-testemunho.png | Fora do MVP |
| C1 Regras do concelho | C2 · Regras do concelho.png | C2-regras-concelho.png | |
| C1 (variante) | C2 · Regras do concelho · publicada.png | C2-regras-concelho-publicada.png | Variante de estado |
| — (sem ecrã na lista) | C1 · Painel da câmara.png | C1-painel-camara.png | **A mais?** |
| — (sem ecrã na lista) | C3 · Nova regra.png | C3-nova-regra.png | **A mais?** |
| — (sem ecrã na lista) | C4 · Histórico de alterações.png | C4-historico.png | **A mais?** |
| — (sem ecrã na lista) | C5 · Equipa e contactos.png | C5-equipa-contactos.png | **A mais?** |
| D1 Painel de administração | D1 · Painel de administração.png | D1-painel-admin.png | |
| D2 Contas | D2 · Contas.png | D2-contas.png | |
| D3 Concelhos | D3 · Concelhos.png | D3-concelhos.png | |
| D4 Regras de concelhos sem conta | D4 · Regras de concelhos sem conta.png | D4-regras-sem-conta.png | |
| D5 Base verificada nacional | D5 · Base verificada nacional.png | D5-base-nacional.png | |

Resumo: faltam 7 ecrãs no mockup (A4, B2, B3, B18, B20, B21 e a parte de tesouraria), e 4 mockups da câmara (C1, C3, C4, C5) não constam da lista de 38. A verificação completa é o trabalho do `/verificar-mockups`.
