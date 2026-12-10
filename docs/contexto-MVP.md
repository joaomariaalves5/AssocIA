# AssocIA: contexto do projeto (MVP atual e trabalho final)

Atualizado a 7 dez 2026. Substitui `docs/contexto.md`.

Este documento junta todo o contexto do projeto num só sítio e separa sempre duas coisas:

- **Trabalho final (MVP 1.0):** o produto completo a que nos propusemos, com entrega a **31 mai 2027**.
- **MVP atual:** o que está construído e a funcionar a **7 dez 2026**, e o que se mostra na apresentação de **10 dez 2026** (MVP demonstrável a 11 dez).

Quando houver dúvida, valem os documentos de origem: `docs/produto/` (especificação), `docs/sprints/estado.md` (estado e decisões de cada história) e `docs/sprints/ensaio.md` (ensaio da apresentação). Não inclui código, documentos originais da UC (`docs/_fonte/`) nem segredos.

Legenda usada em todo o documento:
- ✅ **No MVP atual e visível** na apresentação de 10 dez
- 🟡 **Construído, mas escondido** na apresentação (aparece com a etiqueta "breve" pelo modo de entrega)
- ⏳ **Só no trabalho final** (fev–mai 2027)
- ⛔ **Fora do trabalho final** (fases seguintes, depois de mai 2027)

---

## 1. O produto

- **Nome:** AssocIA. **Slogan:** "Menos papelada, mais associação!"
- **O que é:** plataforma web (SaaS) para associações juvenis, desportivas, culturais e recreativas geridas por voluntários. Junta num só sítio a burocracia (prazos, licenças de eventos, RCBE, IPDJ, mandatos), a gestão de sócios e a leitura de documentos com IA.
- **Problema:** os voluntários não têm formação administrativa. Um evento com música obriga a tratar com a câmara, a IGAC, a SPA, a Audiogest e a seguradora, cada uma com o seu prazo. Falhar um prazo custa um apoio (até 1.500 € no apoio pontual do IPDJ), uma coima ou o cancelamento do evento. Quando a direção muda, o conhecimento perde-se.
- **Diferenciação:** junta sócios e burocracia; a IA lê os documentos da própria associação; cada regra tem fonte e data; quando não há certeza, diz a quem perguntar; as câmaras partilham os modelos dos seus pedidos e as regras do concelho saem desses modelos.
- **Piloto:** concelho do Sardoal. Associação: Estímulo – Associação de Jovens do Sardoal.
- **Contexto académico:** UC Empreendedorismo e Inovação I / CVPBT (ISCTE). Um único programador no MVP (João).

### Planos e negócio (trabalho final)
| Plano | Preço | Perfis | Contas pessoais |
|---|---|---|---|
| Normal | 200 €/ano | Direção | até 3 |
| Premium | 300 €/ano | Direção, Mesa da AG e Colaborador | ilimitadas |

- Subscrição anual, com o 1.º mês grátis nos dois planos. Não é freemium.
- Conta municipal gratuita. As quotas dos sócios não têm faturas.
- Pagamentos reais ficam fora do trabalho final: o Stripe fica em modo de teste.

**No MVP atual:** escolhe-se o plano no registo e a associação fica "experimental" durante 1 mês, **sem pagamento** (o passo do Stripe é do trabalho final).

---

## 2. Resumo: trabalho final vs MVP atual

| Área | Trabalho final (31 mai 2027) | MVP atual (10 dez 2026) | Estado |
|---|---|---|---|
| Conta pessoal, entrar, recuperar password | Sim | Sim | ✅ |
| Registo da associação | 4 passos: associação, plano, equipa, pagamento Stripe (teste) | 3 passos, sem pagamento; associação "experimental" 1 mês | ✅ (pagamento ⏳) |
| 3 perfis e permissões no servidor (RLS) | Sim | Sim | ✅ |
| Convites por email com perfis | Sim | Sim | ✅ |
| **F1. Calendário com IA:** a IA lê atas e planos e propõe prazos | Sim | Construído e testado com a Gemini real, escondido na apresentação | 🟡 |
| F1. Prazos inseridos à mão no calendário | Sim | Sim | ✅ |
| F1. Calendário filtrado por perfil | Sim | Sim (sem os prazos dos documentos na apresentação) | ✅ |
| **F2. Checklist de licenças por evento** | Sim, com os modelos da câmara para descarregar | Sim, com regras fixas nacionais e do Sardoal; sem descarregar modelos | ✅ (modelos ⏳) |
| **F3. Sócios:** lista, ficha, votantes | Sim | Sim | ✅ |
| F3. Quotas por mandato | Sim | Sim | ✅ |
| F3. Lembrete de quota em atraso | Sim | Construído, escondido na apresentação | 🟡 |
| F3. Convocatórias da AG | Rascunho, pré-visualização e envio por email | Rascunho e pré-visualização, sem envio | ✅ (envio ⏳) |
| Alertas por email 30, 15 e 7 dias antes | Sim | Sim (tarefa diária no GitHub) | ✅ |
| Painéis por perfil com próximos prazos | Sim, com blocos de sócios e documentos | Sim, com eventos e prazos à mão | ✅ |
| Repositório de documentos | Sim | Construído (carregar, ler com IA, eliminar), escondido | 🟡 |
| Burocracias: RCBE, IPDJ/RNAJ, PAJ, mandato, apoio municipal | Sim | Não | ⏳ |
| Notificações na app | Sim | Não | ⏳ |
| Definições e subscrição (plano, recibos de teste, RGPD) | Sim | Não ("breve" no menu) | ⏳ |
| Câmara municipal: modelos e regras do concelho | Sim | Só as regras do Sardoal carregadas na base de dados; sem página da câmara | ⏳ |
| Pedido de conta municipal | Sim | Não | ⏳ |
| Área de administração AssocIA | Sim | Não | ⏳ |
| Versão para telemóvel (painel e checklist) | Sim | Não dedicada; painel, calendário e B12 verificados a 375 px | ⏳ |
| Tesouraria | "Em breve" no menu | "Em breve" no menu | ⛔ |
| Assistente de perguntas (RAG) | "Em breve" no menu | "Em breve" no menu | ⛔ |
| Passagem de testemunho, sócios menores, MB Way/Multibanco, mais concelhos, pagamentos reais | Não | Não | ⛔ |

---

## 3. Trabalho final (MVP 1.0, 31 mai 2027)

Esta secção descreve o produto completo, tal como está especificado em `docs/produto/`.

### 3.1 Proposta de valor
- Todos os prazos, licenças e obrigações legais num só sítio, com avisos antes de cada prazo.
- Menos tempo em papelada e nenhum apoio perdido. O conhecimento passa entre direções.

### 3.2 As 3 funcionalidades principais

**1. Calendário de obrigações com IA.** A IA lê o plano de atividades e as atas e propõe prazos e eventos, com o trecho do documento de onde tirou cada proposta. Quem tem permissão confirma, edita ou rejeita, e só depois a data entra no calendário. Datas inferidas (por exemplo "até ao final de janeiro") aparecem com o aviso "verifique". Também se podem inserir prazos à mão, com registo de quem os criou; geram alertas como os outros.

**2. Checklist de licenças por evento.**
- Entradas: tipo de evento, local, datas, horário, lotação e o que inclui (música ao vivo, DJ, venda de bebidas ou comida, palco, via pública).
- Saída: o que tratar, com quem e até quando, agrupado por entidade.
- Cada regra mostra a fonte e a data de verificação. Os casos ambíguos aparecem como "Enquadramento a confirmar", com "Quem perguntar".
- Regras fixas (tipo de evento × concelho). **A IA não decide licenças.**
- Nas tarefas da câmara mostra o modelo do pedido para descarregar e para onde enviar. A associação preenche-o fora da app, envia-o do seu email e marca a tarefa como tratada.
- Os documentos que o modelo da câmara manda juntar (seguro, SPA, Audiogest…) aparecem como tarefas das respetivas entidades, com o prazo do requerimento.
- Cada tarefa tratada regista quem a tratou e com que perfil.

**3. Gestão de sócios.** Fichas, quotas (registar pagamentos, lembretes), convocatórias da AG e lista de sócios com direito a voto (quota em dia). A tesouraria aparece no menu como "em breve".

### 3.3 Funcionalidades de suporte
- Perfis e contas pessoais com convite por email; o papel de administrador da conta pode passar para outra pessoa.
- Alertas por email 30, 15 e 7 dias antes. Prazos legais e quotas vão para a Direção; a AG e os documentos para a Mesa da AG; os eventos para a Direção e os Colaboradores.
- Repositório de documentos, com quem carregou cada um.
- Burocracias: RCBE, IPDJ/RNAJ e PAJ, mandato com linha temporal, relatório do apoio municipal.
- Convocatórias da AG: destinatários calculados, antecedência dos estatutos, pré-visualização e envio por email.
- Modelos e regras por concelho, com conta gratuita da câmara.
- Notificações na app: IA, câmara, prazos, atividade e sistema.
- Definições e subscrição: plano, renovação, pagamento (Stripe em teste), recibos de teste, exportação de dados (RGPD) e eliminação da conta.
- Versão para telemóvel do painel e da checklist.

### 3.4 Câmara municipal
- As regras do concelho são os modelos da câmara. A câmara carrega na sua conta, em branco, os modelos dos pedidos (requerimentos de recinto, ruído, provas desportivas; formulários de apoio; minutas de cedência de espaço, de material e isenção de taxas).
- Todas as associações do concelho veem e descarregam os modelos publicados.
- Cada modelo tem uma ficha: para que serve, quando se aplica, antecedência (dias corridos ou úteis, como o modelo a escreve), para onde enviar, documentos a juntar, taxa, fonte e data de verificação.
- A IA lê o modelo e propõe a ficha, com o trecho de origem de cada campo. A câmara confirma, edita ou rejeita. Os modelos vão em branco, por isso não levam dados pessoais à IA.
- A câmara mantém os contactos por assunto. Ao substituir um modelo fica histórico; ao publicar mostra o impacto ("3 associações com 4 eventos afetados").
- As regras nacionais (IGAC, SPA, Audiogest, seguro RC, RCBE, IPDJ, RNAJ) são mantidas pela equipa AssocIA.
- Se a câmara não aderir, a equipa AssocIA carrega os modelos, marcados "verificadas pela equipa AssocIA".

### 3.5 Administração AssocIA (uso interno)
Painel (associações ativas e experimentais, câmaras, receita anual recorrente); contas (filtros, validar ou recusar pedidos de conta municipal); concelhos (estado das regras, lista de espera); regras de concelhos sem conta municipal; base verificada nacional.

### 3.6 Perfis e permissões
- **Direção:** gere a associação; eventos, quotas, sócios e burocracias.
- **Mesa da AG:** Assembleia Geral (atas da AG, convocatórias, votantes).
- **Colaborador:** tarefas da checklist de todos os eventos.

Cada pessoa tem conta pessoal e pode acumular perfis. Os alertas vão para todos os utilizadores do perfil. Cada ação regista nome e perfil. O administrador da conta é, por omissão, quem registou a associação.

| Funcionalidade | Direção | Mesa da AG | Colaborador |
|---|---|---|---|
| Criar eventos | ✅ | — | — |
| Editar eventos e tratar tarefas da checklist | ✅ | — | ✅ todos |
| Quotas (pagamentos, lembretes) | ✅ ¹ | — | — |
| Carregar atas | ✅ da Direção | ✅ da AG | — |
| Carregar plano de atividades e relatório de contas | ✅ | ✅ | — |
| Confirmar ou rejeitar propostas da IA | ✅ | ✅ só dos documentos que carregou | — |
| Consultar documentos | ✅ | ✅ | 👁 só os ligados a eventos |
| Eliminar documentos | ✅ tipos que pode carregar | ✅ tipos que pode carregar | — |
| Fichas de sócios (criar, editar) | ✅ | — | — |
| Consultar sócios | ✅ | ✅ | 👁 ³ |
| Lista de votantes | ✅ | ✅ | 👁 |
| Convocatórias da AG | ✅ | ✅ | — |
| RCBE, IPDJ, apoios municipais e mandato | ✅ | 👁 | — |
| Calendário e alertas | ✅ tudo | ✅ AG e documentos | ✅ eventos |
| Gerir utilizadores e perfis; subscrição | ✅ ² | — | — |

¹ Opção "acesso a finanças", ligada por omissão para Presidente, VP e Tesoureiro. ² Só o administrador da conta. ³ Opção "Colaboradores podem ver os sócios", ligada por omissão (no MVP atual a opção ainda não existe no ecrã: o Colaborador lê sempre).

### 3.7 Licenciamento de eventos (domínio)
| Entidade | O que lhe cabe |
|---|---|
| Câmara municipal | Cedência de espaços; licença de divertimento público ou recinto improvisado; licença especial de ruído (no Sardoal, no mesmo requerimento do recinto, 15 dias antes); provas desportivas (30 dias; 60 se abranger mais de um concelho); cedência de material; isenção de taxas; venda de bebidas; pode exigir bombeiros ou GNR. |
| IGAC | Registo de promotor de espetáculos (ocasional: até 3 por ano), classificação etária. |
| SPA | Direitos de autor. Mínimo de 2026 para festa ao ar livre até 1.000 pessoas: 81,50 €/dia. |
| Audiogest | Direitos conexos da música gravada (DJs). É a que a câmara do Sardoal pede. |
| Seguradora | Responsabilidade civil (obrigatório) e acidentes pessoais. |

Regras de interpretação: vale o modelo da câmara quando contradiz outra fonte; os anexos têm o prazo do requerimento; regras fixas por tipo de evento × concelho; fonte e data em cada regra; "Enquadramento a confirmar" quando não há certeza.

**Caso de referência:** festa com 3 DJs (22h–4h) no Mercado Municipal do Sardoal, lotação 300. Gera 10 tarefas com 5 entidades. Prazo crítico: 15 dias antes do evento (requerimento de recinto e ruído, já com seguro, SPA e Audiogest em anexo).

### 3.8 Ecrãs (38)
| Grupo | Ecrãs | Estado no MVP atual |
|---|---|---|
| **A. Acesso e registo** | A1 Página inicial, A2 Criar conta, A3–A5 Registo (associação, plano, equipa), A7 Entrar, A8 Recuperar password, A9 Aceitar convite | ✅ |
| | A6 Pagamento (Stripe teste) | ⏳ |
| | A10 Pedido de conta municipal | ⏳ |
| **B. Associação** | B1–B3 Painéis por perfil, B4 Calendário, B6 Eventos, B7 Novo evento, B8 Evento e checklist, B9 Sócios, B10 Ficha de sócio, B11 Quotas, B12 AG e convocatórias, B14 Utilizadores e perfis, B19 Email de alerta | ✅ |
| | B5 Documentos e propostas da IA | 🟡 |
| | B13 Burocracias, B15 Notificações, B16 Definições e subscrição, B20 Painel no telemóvel, B21 Checklist no telemóvel | ⏳ |
| | B17 Assistente, B18 Tesouraria (só "em breve" no menu), B22 Passagem de testemunho | ⛔ |
| **C. Câmara** | C1 Modelos e regras do concelho | ⏳ |
| **D. Administração AssocIA** | D1 Painel, D2 Contas, D3 Concelhos, D4 Regras sem conta, D5 Base nacional | ⏳ |

Os mockups de todos os 38 ecrãs estão em `docs/mockups/` (refeitos a 29 out 2026). São referência visual; a especificação prevalece.

### 3.9 Princípios que o produto mostra
1. A IA propõe, as pessoas decidem (trecho de origem; Confirmar, Editar, Rejeitar).
2. Cada regra tem fonte e data ("Fonte: regra do concelho · verificada a 12 set 2026").
3. Ambiguidade assinalada ("Enquadramento a confirmar", "Quem perguntar").
4. Urgência por cor: urgente (menos de 15 dias), próximo, distante.
5. Rasto de quem fez o quê: nome e perfil em cada ação.
6. Transparência sobre a IA (AI Act).
7. Conhecimento em camadas: base verificada; pesquisa de IA limitada a sites oficiais e marcada "não verificado"; senão, "não sei, pergunte à câmara ou à junta".

### 3.10 Fora do trabalho final (fases seguintes)
Assistente de perguntas (RAG, cita a fonte); passagem de testemunho; modelos de documentos internos (ata, convocatória, plano, relatório de contas, parecer do conselho fiscal); preencher os modelos da câmara com os dados da associação; tesouraria; MB Way e Multibanco; sócios menores; mais concelhos além do Sardoal; pagamentos reais.

---

## 4. MVP atual (10 dez 2026)

### 4.1 O que se decidiu
- **29 out 2026 (planeamento do sprint 1):** até 11 dez entram a base (registo com mês grátis, 3 perfis), as 3 funcionalidades principais e os alertas. Stripe, convocatórias, burocracias, câmara, administração e telemóvel passam para fev–mai 2027.
- **27 nov 2026:** a apresentação mostra só o que o cronograma entregue promete. Entram as convocatórias (só pré-visualização) e os prazos inseridos à mão. Documentos com IA e lembrete de quota ficam escondidos com "breve" por um **modo de entrega** (variável `MODO_ENTREGA`), sem apagar código. Motivo: mostrar exatamente o prometido e reduzir o que pode falhar ao vivo (a Gemini já respondeu 503).

### 4.2 O que está construído (27 histórias, todas em `master`)
| Sprint | Histórias | O que entregou |
|---|---|---|
| 1 | AS-1 a AS-6 | Estrutura do projeto, modelo de dados com RLS por associação, criar conta / entrar / recuperar password, registo da associação em 3 passos (sem pagamento), permissões por perfil e menus vindos do servidor, convites por email |
| 2 | AS-7 a AS-12 | Regras de licenciamento com fonte e data, eventos (B6, B7), checklist (B8), tarefas tratadas com rasto, alertas por email 30/15/7 dias (B19), painéis com estado dos eventos |
| 3 | AS-13 a AS-20 | Carregar documentos (B5), a IA (Gemini) lê e propõe prazos, confirmar/editar/rejeitar, calendário (B4), alertas dos prazos confirmados, sócios (B9, B10), quotas por mandato (B11), lembrete de quota |
| 4 | AS-21 a AS-27 | Modo de entrega, prazos inseridos à mão (servidor e B4), painel de próximos prazos (B1–B3), convocatórias da AG (servidor e B12), integração e ensaio |

Também feito fora das histórias: eliminar documentos (com propostas e prazos), regras do Sardoal pelos requerimentos da câmara (o motor aceita que uma regra do concelho substitua a nacional), correções de acabamento.

### 4.3 Como funciona hoje, por área
- **Registo e contas:** conta pessoal, registo da associação em 3 passos, associação "experimental" durante 1 mês. Uma associação por utilizador. Convites por email com perfis (B14 → A9).
- **Permissões:** validadas no servidor e na base de dados (RLS por associação). O menu é calculado no servidor pela união dos perfis.
- **Eventos e checklist:** 5 tipos de evento (festa ou baile com música, concerto, feira, atividade desportiva, outro). Regras nacionais e do Sardoal; os eventos já existentes só recalculam tarefas quando são editados. Sem descarregar modelos da câmara.
- **Calendário (B4):** tarefas dos eventos e prazos à mão (área AG ou legal), filtrados por perfil. A Direção cria nas duas áreas, a Mesa da AG só na AG, o Colaborador não cria. Sem prazos repetidos nem anexos.
- **Painéis (B1–B3):** até 5 próximos prazos (tarefas e prazos à mão), contadores a 30 dias, um pedido por painel.
- **Sócios e quotas:** lista com pesquisa e filtro de votantes, ficha, quota por mandato (valor na associação, 10,00 € na seed), votantes = quota do mandato em dia. O sócio nunca se apaga, só fica inativo.
- **Convocatórias (B12):** órgão AG, data, hora, local, ordem de trabalhos, pré-visualização ao vivo, número de votantes e "enviar até" (data menos a antecedência dos estatutos, 8 dias na seed, editável de 1 a 60). Guarda rascunhos. **Sem envio por email.**
- **Alertas:** tarefa diária no GitHub Actions (`alertas.yml`) com envio pelo Resend, 30, 15 e 7 dias antes, sem repetir. Ignora domínios reservados (emails fictícios da seed). Na apresentação mostra-se com `npm run alertas`.
- **Documentos e IA (escondido):** carregar PDF ou texto, a Gemini (`gemini-3.5-flash`) propõe prazos com trecho de origem, a pessoa confirma, edita ou rejeita. Testado com a Gemini real e uma ata fictícia. PDF digitalizado é recusado. Sem anonimização antes do envio (só aviso para usar documentos fictícios).

### 4.4 O que se mostra a 10 dez
Guião completo em `docs/guiao-apresentacao.md` e `docs/sprints/ensaio.md`. Resumo: entrar como Direção → convidar uma pessoa como Mesa da AG → aceitar o convite → criar a festa e ver a checklist → tratar tarefas → inserir um prazo → painel e calendário → registar uma quota (votantes sobem) → preparar a convocatória → correr os alertas.

Onde corre: portátil, `npm run dev`, `MODO_ENTREGA=true`, Supabase remoto. Plano B sem internet: Supabase local com a mesma seed.

### 4.5 Por fazer antes de 10 dez (tarefas manuais)
- Enviar um email real de convite e de alerta pelo Resend (até agora só simulado).
- Passar o guião completo contra o Supabase remoto (o ensaio foi no local).
- Confirmar `MODO_ENTREGA=true` no `.env`.
- Marcar como tratadas as 10 tarefas da "Festa com 3 DJs" da seed.
- A tarefa de alertas no GitHub já está confirmada (execuções diárias a passar desde 2 dez).

### 4.6 Limitações conhecidas (não bloqueantes)
- B12: "enviar até" sem ano e sem aviso de prazo passado; "os sócios da {nome}" errado em nomes masculinos; corrida rara entre guardar antecedência e convocatória.
- B5: quem decidiu uma proposta só aparece logo após a decisão.
- Uma falha ao ler `prazo_manual` trava todos os alertas; lembrete de quota pode duplicar o email se a gravação falhar.
- Opção "Colaboradores podem ver os sócios" ainda não existe (o Colaborador lê sempre).
- O guião diz 73 votantes e um rascunho; depois do ensaio no remoto serão 74 e dois.
- Build com aviso de chunk acima de 500 kB.

### 4.7 Qualidade
Testes: 1243 a passar (cliente 278, servidor 965) com base de dados em Docker; lint e build ok. Testes RLS de isolamento por associação em todas as tabelas novas.

---

## 5. O que falta entre o MVP atual e o trabalho final (fev–mai 2027)

1. Pagamento com Stripe em modo de teste (A6) e o 4.º passo do registo.
2. Envio das convocatórias por email.
3. Burocracias: RCBE, IPDJ/RNAJ, PAJ, mandato com linha temporal, relatório do apoio municipal (B13).
4. Página da câmara (C1): modelos em branco, ficha proposta pela IA, publicação com impacto, histórico; pedido de conta municipal (A10); descarregar o modelo na checklist.
5. Área de administração AssocIA (D1–D5).
6. Notificações na app (B15) e Definições e subscrição (B16), com exportação RGPD e eliminação da conta.
7. Versão para telemóvel (B20, B21).
8. Tirar o modo de entrega: documentos com IA e lembrete de quota voltam a estar visíveis (já existem).
9. Pendentes técnicos: anonimização antes de enviar texto à Gemini, opção "Colaboradores podem ver os sócios", prazos repetidos, blocos de sócios e documentos nos painéis, notas não bloqueantes das revisões.
10. Testes finais.

---

## 6. Arquitetura, dados e segurança (comum às duas fases)

- **Arquitetura:** browser → frontend React + Tailwind (`client/`) → API REST → backend Node.js (`server/`: lógica, permissões, regras de licenciamento, tarefa de alertas) → Supabase (PostgreSQL + pgvector, ficheiros, autenticação, em `supabase/`). Linguagens: JavaScript e SQL.
- **Integrações:** Gemini API (nível gratuito), Stripe em modo de teste (só no trabalho final), email com Resend, GitHub Actions para a tarefa diária.
- **Segurança:** autenticação do Supabase; permissões no servidor; RLS por associação; HTTPS; segredos só no `.env` (fora do git); dados reais de pessoas nunca vão à Gemini (o nível gratuito pode usar os dados), só dados fictícios ou anonimizados; modelos da câmara preenchidos com dados reais não entram no repositório.
- **Operação:** MVP corre no portátil; website da Entrega 2 à parte (gratuito). Supabase gratuito (500 MB de base de dados, 1 GB de ficheiros, pausa após 1 semana sem uso: reativar antes da demonstração). Custo efetivo: 0 €.
- **Entidades:** associação, plano, utilizador, perfil, sócio, quota/pagamento, documento, proposta da IA, prazo (de documento e à mão), evento, tarefa da checklist, alerta enviado, regra (nacional ou do concelho), convocatória, convite; no trabalho final também modelo da câmara (ficheiro, ficha, versões), concelho com conta municipal.

### Dados de exemplo (fictícios, só em seeds)
Associação Estímulo, plano Premium, 84 sócios (72 com quota em dia), quota de 10 €, mandato de 15 mar 2025 a 15 mar 2027. Utilizadores: Inês Martins (Presidente, administradora), Tiago Lopes (VP), Ana Costa (Tesoureira), Rui Fernandes (Presidente da Mesa), Marta Sousa (Colaboradora), Pedro Nunes (convite pendente). Câmara: Paula Ribeiro. Administrador AssocIA: João Alves.

---

## 7. Cronograma

| Data | Marco |
|---|---|
| 8 nov 2026 | Entrega 1 (20%): secções 1 e 2 e cronograma |
| 29 out – 10 dez 2026 | Sprints 1 a 4 (2 semanas cada) |
| **10 dez 2026** | **Apresentação do MVP (modo de entrega)** |
| **11 dez 2026** | **MVP demonstrável** |
| 14 dez 2026 | Entrega 2 (40%): secções 3 e 4, vídeo pitch, website |
| jan 2027 | Apresentação final (30%); data a confirmar (18 jan nos cronogramas) |
| fev – mai 2027 | Stripe, envio das convocatórias, burocracias, câmara, administração, telemóvel, testes finais |
| **31 mai 2027** | **MVP 1.0 completo (trabalho final)** |

## 8. Histórico de decisões
- 29 out 2026: dois planos e três perfis; os 38 ecrãs refeitos em HTML/PNG; a especificação prevalece sobre os mockups; âmbito até 11 dez fechado; sprints de 2 semanas.
- 30 out 2026: registo em 3 passos até haver Stripe; convites só em Utilizadores e perfis; uma associação por utilizador.
- 12 nov 2026: a IA recebe o texto do documento tal como está; anonimização fica para depois do MVP. Modelo Gemini por omissão: `gemini-3.5-flash`.
- Sprint 3: a quota cobra-se por mandato.
- 26 nov 2026: as regras do concelho passam a ser os modelos da câmara; no Sardoal, ruído e recinto a 15 dias corridos e Audiogest em vez de PassMúsica.
- 27 nov 2026: modo de entrega para a apresentação; entram convocatórias (pré-visualização) e prazos à mão.
