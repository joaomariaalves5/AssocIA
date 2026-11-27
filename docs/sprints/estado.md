# Estado do desenvolvimento

Atualizado: 2026-11-27

## Sprint atual
Sprint 4 (27 nov a 10 dez 2026): entrega de 10 dez, só com as funcionalidades do cronograma e o resto escondido por um modo de entrega. Detalhe em `docs/sprints/sprint-4.md`.
Sprints 1, 2 e 3 concluídos (`sprint-1.md`, `sprint-2.md`, `sprint-3.md`).
Próximo passo: `/desenvolver AS-25`. Por fazer pelo João: segredos da tarefa de alertas no GitHub (as execuções de 23 a 27 nov falharam por falta de `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `URL_CLIENTE`); pôr `MODO_ENTREGA=true` no `.env` e criar a variável de repositório `MODO_ENTREGA=true` no GitHub. A verificação da AS-21 no browser não foi feita (fica para o ensaio, AS-27). A verificação da AS-23 no browser e no telemóvel também não foi feita (fica para o ensaio, AS-27). A verificação da AS-24 no browser e no telemóvel também não foi feita (fica para o ensaio, AS-27).

Decidido no planeamento: sprints de 2 semanas. Até 11 dez entram as 3 funcionalidades principais e os alertas. Stripe, convocatórias, burocracias, câmara, administração e telemóvel ficam para fev–mai 2027. De 26 nov a 11 dez fica uma reserva para acabamentos e para ensaiar a demonstração. A quota cobra-se por mandato (ver `sprint-3.md`). Alterado a 27 nov: as convocatórias (só pré-visualização) e os prazos inseridos à mão entram na apresentação de 10 dez (ver `sprint-4.md`).

## Histórias
| ID | História | Sprint | Estado |
|---|---|---|---|
| AS-1 | Estrutura do projeto | 1 | Feito |
| AS-2 | Modelo de dados base e isolamento por associação | 1 | Feito |
| AS-3 | Criar conta, entrar e recuperar password | 1 | Feito |
| AS-4 | Registar a associação (sem pagamento) | 1 | Feito |
| AS-5 | Permissões por perfil e navegação | 1 | Feito |
| AS-6 | Convidar utilizadores com perfis (opcional) | 1 | Feito |
| AS-7 | Base de regras de licenciamento com fonte e data | 2 | Feito |
| AS-8 | Criar e consultar eventos (B6, B7) | 2 | Feito |
| AS-9 | Checklist de licenças do evento (B8) | 2 | Feito |
| AS-10 | Tratar tarefas com rasto de quem fez | 2 | Feito |
| AS-11 | Alertas por email 30, 15 e 7 dias antes (B19) | 2 | Feito |
| AS-12 | Painéis com o estado dos eventos (B1, B3) | 2 | Feito |
| AS-13 | Carregar documentos (B5) | 3 | Feito |
| AS-14 | A IA lê o documento e propõe prazos | 3 | Feito |
| AS-15 | Confirmar, editar ou rejeitar propostas (B5) | 3 | Feito |
| AS-16 | Calendário (B4) | 3 | Feito |
| AS-17 | Alertas dos prazos confirmados | 3 | Feito |
| AS-18 | Sócios: lista e ficha (B9, B10) | 3 | Feito |
| AS-19 | Registar quotas por mandato (B11) | 3 | Feito |
| AS-20 | Lembrete de quota em atraso (opcional) | 3 | Feito (2026-11-12) |
| AS-21 | Modo de entrega | 4 | Feito (2026-11-27) |
| AS-22 | Prazos inseridos à mão (servidor) | 4 | Feito (2026-11-27) |
| AS-23 | Calendário: criar, editar e apagar prazos (B4) | 4 | Feito (2026-11-27) |
| AS-24 | Painel de próximos prazos (B1, B2, B3) | 4 | Feito (2026-11-27) |
| AS-25 | Convocatórias da AG (servidor) | 4 | Por fazer |
| AS-26 | Convocatórias (B12) | 4 | Por fazer |
| AS-27 | Integração e ensaio | 4 | Por fazer |

AS-13: critério "PDF com texto" parcial; a recusa de PDF digitalizado ficou resolvida na AS-14 (ver abaixo).

AS-14: a IA recebe o texto do documento tal como está; só há o aviso no ecrã para usar documentos fictícios. Anonimização antes do envio fica para depois do MVP (decisão do João, 12 nov 2026). Por testar com a Gemini real (precisa de GEMINI_API_KEY, só ata fictícia).

AS-15: testada com Supabase simulado e Postgres local nos testes RLS (`server/test/prazos-rls.test.js`), não contra um Supabase real. A falha em `server/test/ia-leitura.test.js:288` já existe em master (fixture `ata-ficticia.txt` com CRLF), não é desta história. Anotações não bloqueantes da revisão: (a) `inferida=false` após confirmar é um update separado em `server/src/documentos.js`; convém mover para a função SQL; (b) o ecrã B5 monta "quem confirmou" no cliente em vez de usar `confirmado_por_nome` e `confirmado_perfil_rotulo` da resposta; (c) fixture de teste do cliente com rótulo de perfil igual à chave; (d) B5 só mostra quem decidiu na mensagem logo após decidir, e `total_propostas` não atualiza no cliente.

AS-16: calendário com os prazos dos documentos e dos eventos. Filtro por perfil no servidor: Direção vê tudo, Mesa da AG vê documentos, Colaborador vê eventos. A distinção AG/legal dos prazos de documentos fica para a AS-17 (usa `documento.tipo`). Falha anterior e não relacionada em `server/test/ia-leitura.test.js:288` (fixture `tests/fixtures/ata-ficticia.txt` com CRLF no Windows) por resolver. Ecrã não verificado no browser. Não bloqueantes da revisão: título do mês com `capitalize` ("Novembro De 2026"); papéis ARIA da grelha sem `role="row"`; filtro de datas feito em memória em `calendario.js`; teste "abre o evento" fraco; mês inicial pelo relógio do browser; cores de atrasado e urgente semelhantes.

AS-17: alertas por email 30, 15 e 7 dias antes dos prazos confirmados dos documentos (B19), só para a Mesa da AG (`ata_ag` = prazo da AG). Idempotência com a tabela nova `alerta_prazo_documento_enviado`. Testes: alertas 35 e RLS 21 a passar; build OK. Falha anterior e não relacionada em `server/test/ia-leitura.test.js:288` mantém-se. Não bloqueantes da revisão: RLS da tabela nova usa `pode_ver_eventos` em vez de `pode_ver_documentos`; falta FK composta `associacao_id`/`prazo_documento_id`; rótulos dos tipos de documento duplicados em `email.js`; falha na leitura de `prazo_documento` trava os alertas da checklist; `docs/produto/fluxos.md:13` desatualizado.

AS-18: sócios com lista (B9, pesquisa e filtro "com direito a voto") e ficha (B10, estado da quota do mandato atual). Direção cria e edita; Mesa da AG e Colaborador só leem (403 testado). Tabela mínima `pagamento_quota` criada na AS-18; o registo de pagamentos é da AS-19, que terá de validar `acesso_financas` na API. `data_entrada` é obrigatória; sócio nunca se apaga, só fica inativo. Colaborador lê sempre; a opção "Colaboradores podem ver os sócios" fica para depois. Testes: client 183/183; server 528/529, com a falha anterior em `server/test/ia-leitura.test.js` (já existe em master, anterior à AS-18). Ecrãs não verificados no browser. Não bloqueantes da revisão: pesquisa sem espera entre teclas; `formatarMoeda` a mover para módulo partilhado na AS-19; pesquisa por número só exata.

AS-19: registo de quotas por mandato (B11) e pagamentos. Decisões: valor da quota em `associacao.valor_quota` (migration `20261116100000`, 10,00 € na seed); o valor do pagamento vem sempre do servidor. Com pagamentos no mandato atual, o início do mandato só muda para data >= fim atual (abre novo mandato). Mesa da AG e Colaborador recebem 403 em B11 mas veem a quota em B9/B10. A migration ainda não foi aplicada ao Supabase remoto (por aplicar). Falha preexistente e sem relação em `server/test/ia-leitura.test.js:288`. Testes: client 195 ok; servidor 562 ok, com a falha acima. Melhorias anotadas da revisão, não bloqueantes: (a) quota de 0,00 € aceite no PUT mas recusada no pagamento; (b) data de "hoje" calculada no browser vs servidor; (c) teste com a resposta real de "mandato com pagamentos"; (d) grant na migration talvez desnecessário.

AS-20: lembrete de quota em atraso (B11), opcional. Só por clique de quem tem acesso a finanças, um sócio de cada vez; sem envio automático nem em massa (o botão "enviar a todos" do mockup p_b2 ficou de fora). Tabela `lembrete_quota` (migration `20261117100000`) com quem enviou e quando. B11 mostra o último lembrete do mandato atual. Reenvio permitido (o ecrã avisa). Guarda sempre ligado contra domínios reservados (example.org/.com/.net, exemplo.pt, .test, .invalid, .localhost) em vez de depender de `NODE_ENV`. Por aplicar ao Supabase remoto: migrations `20261116100000` (AS-19) e `20261117100000` (AS-20). Falha preexistente e sem relação em `server/test/ia-leitura.test.js:288`. Timeouts intermitentes nos testes do client na 1.ª execução em paralelo (passam na 2.ª). Testes: servidor 601 ok (com a falha acima); client 202 ok. Melhorias anotadas da revisão, não bloqueantes: (a) a mensagem de erro perde-se quando o sócio passa a "em dia" (`quota_em_dia`) em B11; (b) se o email sai mas a gravação falha, um novo clique duplica o email (fica registo no log); (c) `lembrete_quota` é legível pelo Colaborador, como `pagamento_quota`, sem respeitar a opção ³ de `perfis-permissoes.md`.

Acabamentos (12 nov 2026, fora das histórias): teste `server/test/ia-leitura.test.js` corrigido (fixture com CRLF normalizada no teste e `.gitattributes` com LF em `tests/fixtures/**`), a falha preexistente deixa de existir; título do calendário "Novembro de 2026"; B5 usa `confirmado_por_nome`/`confirmado_perfil_rotulo` da resposta e rejeitar devolve `decidido_por_nome`/`decidido_perfil_rotulo`, contador `total_propostas` atualiza no cliente, fixture de teste com rótulos reais (resolve AS-15 (b), (c) e a parte do contador de (d); mostrar quem decidiu de forma permanente no B5 continua por fazer); RLS de `alerta_prazo_documento_enviado` passa a `pode_ver_documentos` e FK composta `(prazo_documento_id, associacao_id)` (migration `20261118100000`, resolve AS-17); quota de 0,00 € recusada no PUT do mandato (resolve AS-19 (a)). Migrations `20261116100000`, `20261117100000` e `20261118100000` já aplicadas ao Supabase remoto. Testes: client 202 ok, servidor 604 ok, lint e build ok. Ecrãs B4, B5, B9 e B11 abertos no browser sem erros, contra o Supabase local (não o remoto). Os dados de exemplo do Supabase remoto ainda estão por verificar.

Gemini real (12 nov 2026): testada de ponta a ponta no Supabase local com a ata fictícia `supabase/seed-ficheiros/ata-ag-ficticia.pdf` (ler com IA, editar a data, confirmar, ver no calendário). O modelo por omissão passa a `gemini-3.5-flash` (`gemini-2.5-flash` já não está disponível para chaves novas; 3.7 e 3.8 passam dos 30 s do limite). O `npm run dev` do servidor vigia só `src` e `ia`: no Windows o `--watch` reiniciava o servidor a meio da leitura ao carregar módulos de `node_modules`, o que dava 500. A IA propôs o ano 2027 para uma data sem ano na ata; a pessoa corrige ao editar. Migration `20261118100000` aplicada também ao Supabase local. 'Rejeitar' só testado nos testes automáticos (a ata gerou uma proposta). Testes: servidor 604 ok, lint ok.

AS-22 (27 nov 2026): prazos inseridos à mão, só servidor. Tabelas novas `prazo_manual` e `alerta_prazo_manual_enviado` (migration `20261127100000`, aplicada ao Supabase remoto a 2026-11-27). Rotas POST, PATCH e DELETE `/api/prazos`: a Direção cria, edita e apaga nas duas áreas (AG e legal); a Mesa da AG só na AG; o Colaborador recebe 403. `GET /api/calendario` devolve os itens com `tipo: 'manual'`, filtrados por perfil. Alertas 30, 15 e 7 dias antes: os da AG para a Mesa da AG, os legais para a Direção; aparecem também em modo de entrega. Decisões: quem tem os dois perfis fica registado como Direção; a Mesa edita qualquer prazo da AG; sem estado "tratado"; datas passadas aceites; mudar a data repete os alertas; sem prazos na seed. Até à AS-23, o B4 mostra um prazo à mão como se fosse de documento. Testes: servidor 792 ok, cliente 215 ok, lint e build ok.

AS-23 (27 nov 2026): B4 com "Novo prazo" para a Direção e a Mesa da AG (a Mesa só cria na área AG), detalhe com quem criou e com que perfil, editar e apagar com confirmação só para quem tem permissão, erros do servidor no formulário. Corrigido "Documento: null" nos prazos à mão; datas dos prazos limitadas a 2000–2100 no servidor. Testes: 1034 ok (cliente 230, servidor 804), lint e build ok (aviso de chunk > 500 kB). Revisão sem bloqueantes. Não verificado no browser nem no telemóvel (fica para o ensaio, AS-27). Notas não bloqueantes da revisão: (a) falha na leitura de `prazo_manual` trava todos os alertas; (b) numa corrida rara a Mesa recebe 404 em vez de 403 no PATCH; (c) a RLS de `alerta_prazo_manual_enviado` deixa a Mesa ler os ids de quem recebeu alertas da AG; (d) data A para B para A não volta a avisar para A.

Atualizado pelo `escriba` em cada `/concluir`.

AS-24 (27 nov 2026): painel com próximos prazos (B1, B2, B3). A rota `/api/painel/eventos` foi substituída por `/api/painel/resumo` (um pedido por painel). No máximo 5 próximos prazos, sem limite de 30 dias; os contadores são a 30 dias. Prazos de documentos e prazos à mão já passados ficam fora do painel. Tarefas e prazos à mão juntam-se por data, com dias e urgência; cada linha abre o evento ou o prazo no calendário. Testes: cliente 251 ok, servidor 816 ok (inclui 6 de um ficheiro local do seed remoto, não incluído na história), lint e build ok. Por corrigir, não bloqueantes: (a) membro sem perfil vê erro no painel; (b) "Sem eventos próximos." em B1/B3 pode esconder contadores de tarefas por tratar; (c) "Em 1 eventos".

Regras da câmara (26 nov 2026, decisão fora das histórias): as regras do concelho passam a ser os modelos dos pedidos da câmara (ver o histórico em `docs/produto/visao-e-ambito.md`). A implementação da página da câmara continua em fev–mai 2027. Já feito: docs de produto atualizados; migration `20261126100000` (aplicada ao Supabase local e remoto) com as regras do Sardoal pelos requerimentos da câmara: ruído e recinto com 15 dias corridos, Audiogest em vez de PassMúsica, SPA, Audiogest e seguros com o prazo do requerimento nas festas do Sardoal, prova desportiva com 30 dias; o motor aceita `substitui_regra_id` (uma regra do concelho substitui a nacional). No caso de referência, o prazo crítico passa de 9 out para 16 out. Os eventos já existentes só recalculam as tarefas quando são editados. Os modelos reais da AJS ficam em `docs/_fonte/camara-sardoal/`, fora do git (têm dados pessoais). Testes: servidor 608 ok, client 202 ok, lint ok.

Correções à parte (26 nov 2026, fora das histórias): eliminar documentos com confirmação (apaga ficheiro, propostas e prazos confirmados), pedido à parte e fora do âmbito do Sprint 3; permissão de eliminar igual à de carregar o tipo, por isso Mesa da AG e Direção podem eliminar planos e relatórios uma da outra. O leitor com IA carrega no arranque do servidor de desenvolvimento, para não reiniciar a meio de um pedido; o servidor regista a causa das leituras falhadas; o pedido repete-se quando a Gemini responde 503. Sem migrations. Testes: servidor e cliente passam; eliminação testada na app local com um documento fictício; leitura com a Gemini real após a repetição ainda não testada. Por resolver: o servidor de desenvolvimento reiniciou por um ficheiro temporário do client (suspeita não confirmada: vigilância do .env na raiz).
