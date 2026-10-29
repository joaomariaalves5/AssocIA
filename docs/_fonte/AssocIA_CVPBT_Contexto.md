# AssocIA: contexto do projeto (CVPBT / EI1)

> **Atualizado a 29 de outubro de 2026.** Substitui a versão de 28 out. Reúne decisões, trabalho feito, trabalho por fazer e regras de cada aula. Os anexos estão no documento `AssocIA_CVPBT_Contexto_Anexos.md`: Anexo A (textos já redigidos das secções 1.1–2.2), Anexo B (cronogramas) e Anexo C (modelo de negócio e BMC).

---

## 0. Regras para quem continua o trabalho

### Como o João quer trabalhar (importante)
- **Não avançar para entregáveis de fases seguintes nem refazer o que já existe sem perguntar primeiro.** Já aconteceu: foram feitos sem pedido um logótipo, mockups e um cronograma provisórios, e foram descartados.
- **Perguntar quando há dúvida** sobre o modelo, o formato ou o âmbito, antes de produzir.
- **Ter atenção a todos os exercícios dos PDFs das aulas**, não só ao que o template do relatório pede. Já falharam: os exercícios "Funcionalidades da Ideia Empreendedora" (EI1-3, p. 11) e "Descrição Técnica da Ideia Empreendedora" (EI1-3, p. 19).
- **IA como apoio, não como resposta final** (exigência da UC, reforçada na aula de marca): a IA gera hipóteses com limites e riscos, o grupo escolhe e justifica.
- **O que está no documento de contexto prevalece sobre os mockups** quando os dois não batem certo (decisão do João, ver secção 2).

### Ficheiros e ferramentas
- **Ficheiros da UC no projeto:** os que começam por "EI1": EI1 - 1 (apresentação da UC), EI1 - 2 (ideação e elevator pitch), EI1 - 3 (descrição técnica), EI1 - 4 (fases do projeto e cronograma), EI1 - 6 (BMC), EI1 - Estratégia de marca_aula1. Ficheiros GPTSI pertencem a outra UC.
- **Template do relatório:** `Template Relatório Completo_v2.docx`. ⚠️ No projeto fica guardado só como texto (sem estilos nem imagens). Para trabalhar no Word original, o João tem de anexar o .docx na conversa.
- **Ferramenta do cronograma:** `cronograma_EI.html` (oficial da UC). Guarda em .eicrono (JSON) e exporta PNG. O motor de exportação pode correr num browser headless para gerar o PNG oficial a partir de um .eicrono.
- **Mockups:** PNG no projeto, com nomes A1–D5 (ver secção 9). Originais em Figma, na conta do João (plano Starter, lugar de visualização: **cerca de 20 pedidos por mês** à API do Figma). Usar os PNG para o relatório e guardar o Figma para a fase de programação (design-to-code).
- **Logótipo:** `logo_final.jpeg` e `logo_sem_fundo.png` no projeto.
- **Template do BMC:** `Captura de ecrã 2026-10-28 223247.png`.
- **Requisitos do professor:** `Captura de ecrã 2026-10-28 211716.png`.

### Escrita
- Português de Portugal ("registo", "telemóvel", "ecrã", "password"). Datas como "9 out" e "31 dez 2026". Moeda "300,00 €".
- **Uso de IA:** permitido como apoio. Cada entrega leva em anexo **o registo dos pontos em que a IA foi usada e das prompts**. Todo o conteúdo é revisto pelo grupo.
- **Limites do relatório:** as tabelas e as figuras não contam para os limites de caracteres.
- **Nada de valores fixos no MVP:** tudo o que aparece nos ecrãs entra através da aplicação.

---

## 1. Calendário de avaliação e estado

| Momento | Peso | Data | Estado |
|---|---|---|---|
| Apresentação inicial e elevator pitch (1 min) | 10% | 28 set – 2 out 2026 | ✅ Feito, correu muito bem |
| **Entrega 1:** relatório secções 1 e 2 + cronograma (anexo / 2.3) | 20% | **8 nov 2026** | ⏳ Em curso (ver secção 10) |
| MVP pronto para demonstração | — | 11 dez 2026 | ⏳ Por fazer |
| **Entrega 2:** secção 3 (BMC), secção 4 (Marketing), vídeo pitch e website | 40% | 14 dez 2026 | ⏳ BMC com 1.ª versão; resto por fazer |
| Apresentação final: pitch deck e demonstração do MVP (máx. 10 min) | 30% | 1.ª fase da época de exames (jan 2027; nos cronogramas: 18 jan, a confirmar) | ⏳ Por fazer |

- **O cronograma faz parte da Entrega 1** (confirmado nos PDFs: o slide de avaliação do EI1-1 diz "Anexo – Cronograma"; o template põe-no na secção 2.3).
- **Plano financeiro (secção 5) e propriedade intelectual (secção 6):** ⚠️ confirmar com o professor em que entrega contam.

---

## 2. Decisões

### Modelo do produto (decidido: manter este, mesmo que os mockups mostrem outro)
- **3 perfis:** **Direção**, **Mesa da AG** e **Colaborador**. Uma pessoa pode ter mais do que um perfil.
- **Cada pessoa tem a sua conta pessoal.**
- **2 planos:** **Normal, 200 €/ano** (só o perfil Direção, até 3 contas pessoais) e **Premium, 300 €/ano** (os 3 perfis, contas ilimitadas). **1.º mês grátis** nos dois. **Conta municipal gratuita.**
- **Registo com configuração em 4 passos:** associação, plano, equipa, pagamento.
- ⚠️ **Os mockups do Figma mostram outro modelo:** plano único de 300 €/ano, equipa só com membros da direção que escolhem **áreas** (Atas, Eventos e licenças, Tesouraria e quotas, Sócios, Apoios IPDJ e câmara, RCBE e mandato), alertas por área, registo em 3 passos (associação, direção, pagamento). **O João decidiu manter o modelo deste documento.** Os mockups terão de ser revistos (secção 10).
- Os alertas vão para todos os utilizadores do perfil a que o prazo diz respeito.
- O Colaborador **edita todos os eventos**; não fica associado a um evento específico.

### Matriz de permissões

| Funcionalidade | Direção | Mesa da AG | Colaborador |
|---|---|---|---|
| Criar eventos | ✅ | — | — |
| Editar eventos e tratar tarefas da checklist | ✅ | — | ✅ todos os eventos |
| Quotas (registar pagamentos, lembretes) | ✅ ¹ | — | — |
| Carregar atas (a IA lê e propõe prazos) | ✅ atas da Direção | ✅ atas da AG | — |
| Carregar plano de atividades e relatório de contas | ✅ | ✅ | — |
| Confirmar ou rejeitar propostas da IA | ✅ | ✅ só as dos documentos que carregou | — |
| Consultar documentos | ✅ | ✅ | 👁 só os ligados a eventos |
| Fichas de sócios (criar, editar) | ✅ | — | — |
| Consultar sócios (fichas, quotas, lista) | ✅ | ✅ | 👁 leitura ³ |
| Lista de sócios com direito a voto | ✅ | ✅ | 👁 |
| Convocatórias da AG | ✅ | ✅ | — |
| RCBE, IPDJ, apoios municipais e mandato | ✅ | 👁 | — |
| Calendário e alertas | ✅ tudo | ✅ AG e documentos | ✅ prazos dos eventos |
| Gerir utilizadores e perfis; subscrição | ✅ ² | — | — |

¹ Opção "acesso a finanças" dentro da Direção, ligada por defeito para Presidente, VP e Tesoureiro.
² Só o administrador da conta (por defeito, quem regista a associação). Pode passar esse papel a outro membro.
³ Opção da associação "Colaboradores podem ver os sócios", ligada por defeito.

### Modelo de negócio
- **SaaS por subscrição anual**, com 1.º mês grátis. **Não é freemium** (contas gratuitas teriam custos de IA e email com pouca conversão; o mês grátis já permite experimentar).
- As quotas dos sócios não têm faturas.

### Âmbito do MVP
- **Incluído:** registo com escolha do plano e pagamento Stripe em modo de teste; os 3 perfis com permissões; documentos lidos pela IA que geram o calendário; checklist de licenças por evento; sócios, quotas e convocatórias; RCBE, IPDJ e mandato; alertas por email; página de regras da câmara, por categoria; área de administrador AssocIA (contas, concelhos, regras nacionais).
- **Fora do MVP:** pagamentos reais; concelhos além do piloto; **tesouraria** (fecho de caixa por evento, receitas e despesas, balanço anual); **assistente de perguntas** (aparece nos ecrãs com "em breve"); **sócios menores** (stand-by); passagem de testemunho; pagamento de quotas por MB Way e Multibanco.
- **Fases no cronograma técnico:** até 11 dez, MVP demonstrável com as 3 funcionalidades principais, perfis e alertas; de fevereiro a maio de 2027, Stripe, convocatórias, burocracias, câmara, administração, telemóvel e testes finais (MVP 1.0 a 31 mai 2027).
- **Concelho piloto:** Sardoal. **Associação piloto confirmada:** Estímulo – Associação de Jovens do Sardoal.

---

## 3. O produto e o mercado

- **Nome:** **AssocIA**. **Slogan:** "Menos papelada, mais associação!"
  - ⚠️ Viabilidade do nome: "Associa" é uma grande empresa dos EUA de gestão de associações de proprietários. Existe também em Portugal a **AssociaPro** (app "Cartão Sócio", agilee ltd; associapro.com), com nome muito parecido e que é **também um concorrente direto que não estava na lista**. Pesquisar no INPI e no TMview antes de defender o nome.
- **Ideia:** plataforma web (SaaS) para pequenas associações que junta num só sítio a burocracia (prazos, licenças de eventos, RCBE, IPDJ, mandatos), a gestão de sócios e a leitura de documentos com IA.
- **Segmento inicial:** associações **juvenis, desportivas, culturais e recreativas**, geridas por voluntários. (A aula de marca pede um público mais específico: proposta por validar, "a direção voluntária de uma associação que organiza eventos com música".)

### O problema
- Associações geridas por voluntários sem formação administrativa.
- Um evento com música obriga a tratar com várias entidades (câmara, IGAC, SPA, PassMúsica, seguradora), cada uma com o seu prazo.
- Há ainda obrigações anuais: RCBE, candidaturas ao IPDJ, fim do mandato.
- Um prazo falhado custa um apoio (até 1.500 € no apoio pontual do IPDJ), uma coima ou o cancelamento do evento.
- Quando a direção muda, o conhecimento perde-se.

### Dados de mercado verificados
- **73.851 entidades da economia social** em 2020, das quais **33.063 (44,8%)** em "Cultura, comunicação e atividades de recreio". Fonte: Conta Satélite da Economia Social 2019-2020, INE/CASES, p. 20 — https://cdn.ump.pt/files/files/Conta_Satelite_INE_Economia_Social_2019_2020.pdf
- **Cerca de 695 mil voluntários (7,8%)**, dos quais ~569 mil em voluntariado formal, somando 263,7 milhões de horas. Fonte: Inquérito ao Trabalho Voluntário 2018, INE (19 jul 2019) — https://cases.pt/wp-content/uploads/2019/07/19InqTrabVol2018_.pdf
- **Estudo FNAJ 2021-22:** 68,1% das associações juvenis têm financiamento nacional (IPDJ); 9,6% vivem de meios próprios. (Sem link.)
- **Câmara do Sardoal, 2025:** cerca de 20 associações apoiadas, 28 mil € no total, a maioria entre 500 e 750 €. (Informação recolhida pelo grupo, sem link.)
- **Apoio pontual do IPDJ (PAJ):** até 1.500 €. Candidaturas em 2026 de 25 fev a 2 out.
- **RCBE:** confirmação anual até 31 de dezembro e atualização sempre que há alterações.

### Concorrência e estado da arte
- **Software de sócios em Portugal:** **SM Sócios** (mais de 2.500 clientes), **Portal do Sócio**, **QuotaGest**, **Liga-te.org**, **AssociaPro** (por confirmar o que faz). Todos fazem **só gestão de sócios, quotas e faturação/recibos**. Nenhum trata da burocracia. **É aqui que a AssocIA se diferencia.**
- **QuotaGest:** programa gratuito para Windows; gere sócios, modalidades, quotas, recibos e emails. Fonte: https://pplware.sapo.pt/software/quotagest-gestao-gratuita-para-o-associativismo/
- **Internacionais:** MemberSuite, memberplanet, My Member Software (diretório de associados, eventos, pagamentos, email marketing; pensados para organizações maiores; não conhecem o enquadramento legal português). Fonte: https://www.capterra.pt/software/120476/membersuite-system
- **Lado público:** regulamentos e formulários dispersos pelos sites das câmaras; comunicação prévia de espetáculos no ePortugal. Algumas câmaras têm plataformas do associativismo, como Lagoa (2021), focadas na divulgação; pedidos de instalações e apoios ficaram como intenção futura. Fonte: https://www.barlavento.pt/nova-plataforma-do-associativismo-de-lagoa-valoriza-coletividades-locais/
- **Académico:** MyAssoc (IPCB, 2025), app web e móvel de membros, eventos, quotas e notificações; o seu estado da arte analisa QuotasOnline, AssociaPro, QuotaGest, Portal do Sócio e Clube.pt. Fonte: https://minerva.ipcb.pt/handle/123456789/4877
- **Assistentes de IA genéricos:** respondem sobre licenças, mas sem fonte nem data e sem conhecer as regras de cada concelho.

### Requisitos técnicos do projeto (do professor)
- **Inovador:** uma solução que não existe, ou uma existente com um fator diferenciador.
- **Tecnológico:** hardware e/ou software para uma necessidade de mercado.
- **Critérios mínimos:** **3 funcionalidades principais** (login, registo, recuperação de password e perfil não contam); **integração com terceiros, hardware, ou solução colaborativa** (o que uma entidade introduz altera o que outra consulta); **não depender primariamente de uma base de dados pré-existente**; **funcionar plenamente** com valores dinâmicos.
- **Recomendação do professor:** desenvolvimento agêntico com IA (Claude, Codex, Lovable). O foco é o produto, não escrever código à mão. Arquitetura de exemplo: Utilizador → React → Node.js → PostgreSQL, com OpenAI API e Stripe.
- **Cronogramas:** o professor não quer atividades genéricas como "backend feito até X"; quer atividades específicas (ex.: "Motor da checklist: tipo de evento × concelho → tarefas e prazos").

---

## 4. Funcionalidades: o que o software tem de fazer

### Proposta de valor
- Todos os prazos, licenças e obrigações legais num só sítio, com avisos antes de cada prazo.
- Menos tempo em papelada e nenhum apoio perdido; o conhecimento passa entre direções.
- **Diferenciação:** junta sócios e burocracia; a IA lê os documentos da própria associação; cada regra tem fonte e data de verificação e, quando não há certeza, diz a quem perguntar; as câmaras mantêm as regras do concelho.

### As 3 funcionalidades principais
1. **Calendário de obrigações com IA:** a IA lê o plano de atividades e as atas e propõe prazos e eventos, com o trecho do documento de onde tirou cada proposta. Um utilizador com permissão **confirma, edita ou rejeita**; só depois entra no calendário. Datas inferidas (ex.: "até ao final de janeiro") aparecem com o aviso "verifique".
2. **Checklist de licenças por evento:** entradas = tipo de evento, local, datas, horário, lotação e o que inclui (música ao vivo, DJ, venda de bebidas/comida, palco, via pública). Saída = o que tratar, com quem e até quando, agrupado por entidade. Cada regra mostra **fonte e data de verificação**. Casos ambíguos: "Enquadramento a confirmar" + **a quem perguntar**. **Segue regras fixas** (tipo de evento × concelho); **a IA não decide licenças.** Cada tarefa tratada regista **quem e com que perfil** ("Tratada por Marta Sousa (Colaboradora) · 25 set").
3. **Gestão de sócios:** fichas, quotas (registar pagamentos, lembretes), convocatórias, lista de sócios com direito a voto (quota em dia). A tesouraria aparece nos menus como "em breve".

### Funcionalidades complementares
- **Entram no MVP (suporte):** perfis e contas pessoais com convites por email e administração da conta passável; **alertas por email 30, 15 e 7 dias antes**, para o perfil responsável (prazos legais e quotas → Direção; AG e documentos → Mesa da AG; eventos → Direção e Colaboradores); repositório de documentos com quem carregou cada um; burocracias (RCBE, IPDJ/RNAJ e PAJ, mandato com linha temporal, relatório do apoio municipal); convocatórias da AG (destinatários calculados, antecedência dos estatutos, pré-visualização); regras por concelho com conta gratuita da câmara (se a câmara não aderir, a equipa AssocIA mantém a base, "verificadas pela equipa AssocIA"); notificações na app (IA, câmara, prazos, atividade, sistema); definições e subscrição (plano, renovação, pagamento, recibos de teste, exportação RGPD, eliminação da conta).
- **Fases seguintes:** assistente de perguntas (RAG, cita sempre a fonte, "não sei, pergunte à câmara"); passagem de testemunho; modelos de documentos; tesouraria; MB Way/Multibanco; sócios menores; mais concelhos.

### Câmara municipal no MVP
- **Uma única página** com **8 categorias**: música gravada (DJ); música ao vivo; licença especial de ruído; divertimento público em recinto improvisado; cedência de espaços municipais; venda de bebidas e comida; ocupação da via pública; comunicação prévia de espetáculos.
- Cada categoria tem antecedência, onde se pede, documentos, taxa, fonte, nota para as associações e, opcionalmente, um PDF.
- Ao publicar, mostra o impacto ("3 associações com 4 eventos afetados").
- **Regras nacionais** (IGAC, SPA, PassMúsica, seguro RC, RCBE, IPDJ, RNAJ) mantidas pela equipa AssocIA, **só em leitura** para a câmara.

### Administrador AssocIA (uso interno)
- Painel (associações ativas, experimentais, câmaras, receita anual recorrente); contas (filtros, validar ou recusar pedidos de conta municipal); concelhos (estado das regras, lista de espera); regras de concelhos sem conta municipal; base verificada nacional.

### Princípios que o produto tem de mostrar
1. **A IA propõe, as pessoas decidem** (etiqueta própria, trecho de origem, Confirmar/Editar/Rejeitar).
2. **Cada regra tem fonte e data** ("Fonte: regra do concelho · verificada a 12 set 2026").
3. **Ambiguidade assinalada:** "Enquadramento a confirmar" e "Quem perguntar: …".
4. **Urgência por cor:** urgente (< 15 dias), próximo, distante.
5. **Rasto de quem fez o quê:** nome e perfil em cada ação.
6. **Transparência sobre a IA (AI Act).**
7. **Conhecimento em camadas:** base verificada; pesquisa de IA limitada a sites oficiais, marcada "não verificado"; quando nada responde, "não sei, pergunte à câmara ou à junta".

---

## 5. Conhecimento de domínio: licenciamento de eventos

| Entidade | O que lhe cabe |
|---|---|
| **Câmara municipal** | Cedência de espaços municipais; licença de divertimento público / recinto improvisado; **licença especial de ruído** (regra comum: 15 dias úteis de antecedência; o horário pode ser cortado); comunicação da venda de bebidas; pode exigir bombeiros ou GNR. Recebe também a **mera comunicação prévia** dos espetáculos artísticos, no ePortugal (DL 90/2019). |
| **IGAC** | Registo de promotor de espetáculos (promotor ocasional: até 3 por ano), classificação etária, fiscalização nacional, incluindo direitos de autor. |
| **SPA** | Direitos de autor, através de representantes locais. No Sardoal, Rui Serras Contabilidade, Lda. (provavelmente representante da SPA, não confirmado). Mínimo de 2026 para festa ou baile ao ar livre até 1.000 pessoas: **81,50 €/dia**. |
| **PassMúsica** | Direitos conexos da música gravada (ex.: DJs). |
| **Seguradora** | Seguro de responsabilidade civil (obrigatório) e de acidentes pessoais. |

- **Uma festa com DJs para dançar é "divertimento público"** (licença da câmara), não "espetáculo de natureza artística" (só comunicação prévia). Confirma-se com a câmara.
- **Caso de referência:** festa com 3 DJs (22h–4h) no Mercado Municipal do Sardoal, lotação 300, de 31 out para 1 nov ("Festa de Halloween com 3 DJs" nos mockups). Gera **10 tarefas** com **5 entidades**. Prazo crítico: licença de ruído (**~9 out**), porque entra num domingo feriado (1 nov).

| Entidade | Tarefa | Prazo | Estado nos dados de exemplo |
|---|---|---|---|
| Câmara | Pedido de cedência do Mercado Municipal | — | ✅ Tiago Lopes · 23 set |
| Câmara | Licença especial de ruído | até 9 out | ⏳ Urgente |
| Câmara | Licença de divertimento público em recinto improvisado | até 9 out | ⚠️ Depende do enquadramento |
| Câmara | Comunicação da venda de bebidas | — | ✅ Marta Sousa · 25 set |
| Câmara | Confirmar se é exigida presença de bombeiros ou GNR | — | ✅ Marta Sousa · 25 set |
| IGAC | Registo de promotor ocasional | a confirmar | ⚠️ Só se for espetáculo artístico |
| SPA | Licença de direitos de autor (mín. 81,50 €/dia em 2026) | até 23 out | ⏳ |
| PassMúsica | Licença de direitos conexos (música gravada) | até 23 out | ⏳ |
| Seguradora | Seguro de responsabilidade civil (obrigatório) | até 16 out | ⏳ |
| Seguradora | Seguro de acidentes pessoais | — | ✅ Ana Costa · 24 set |

---

## 6. Casos de uso (para a 2.2.2)

1. **Organizar a festa no mercado municipal:** a Direção cria o evento e recebe a checklist com as várias entidades e prazos. Os Colaboradores tratam das tarefas e todos recebem os alertas.
2. **A Mesa da AG carrega uma ata e a câmara altera uma regra (colaborativo):** a IA propõe prazos (ex.: enviar a convocatória da AG de 7 nov até 30 out), um utilizador com permissão confirma e os prazos passam a aparecer a todos e a gerar alertas; um Colaborador marca uma tarefa como tratada e a Direção vê o progresso; a câmara altera uma regra e as checklists das associações do concelho mudam. Entram **terceiros** (Gemini API, email, Stripe), **base de dados própria** (as regras entram pelo ecrã da câmara ou da administração) e **dados dinâmicos**.

---

## 7. Arquitetura e tecnologia (decidido)

- **Arquitetura:** Utilizador (browser no computador ou telemóvel) → **Frontend React** + Tailwind CSS → API REST → **Backend Node.js** (lógica de negócio, permissões por perfil, regras de licenciamento, tarefa diária de alertas) → **PostgreSQL no Supabase**, com **pgvector**, armazenamento de ficheiros e autenticação. Linguagens: JavaScript e SQL.
- **Integrações:** **Gemini API** (nível gratuito, Google AI Studio) para extração estruturada de documentos e vetores; **Stripe** em modo de teste; **email** (Resend ou Brevo); **tarefas agendadas diárias**; **GitHub**.
- **Segurança:** autenticação do Supabase, permissões validadas no servidor, acesso por associação na base de dados (RLS), HTTPS, dados fictícios nos testes com a IA.
- **Alojamento do MVP:** **local** (portátil na demonstração). Website da Entrega 2 alojado à parte, de graça (GitHub Pages ou Netlify).
- **Supabase gratuito:** 500 MB de base de dados, 1 GB de ficheiros, 2 projetos ativos. ⚠️ **Pausa ao fim de 1 semana sem uso**: reativar antes da demonstração.
- **Gemini gratuito:** ⚠️ dados podem ser usados pela Google: **só dados fictícios ou anonimizados**.
- **IA para desenvolver:** Claude, em desenvolvimento agêntico (a API do Claude é paga e não entra no MVP).
- **Custo efetivo do MVP:** **0 €**.
- **Legal:** RGPD (sócios menores em stand-by); AI Act; sem faturas das quotas dos sócios; quando houver cobranças reais, a AssocIA emite faturas certificadas às associações.
- **Modelo de dados (entidades):** associação, plano, utilizador, perfil, sócio, quota, documento, proposta da IA, prazo, evento, tarefa da checklist, categoria de regra, regra de concelho, concelho, conta de câmara.
- **Próximo passo técnico:** projeto no Supabase e repositório (React + Node.js), modelo de dados, começar pelo fluxo do caso de uso 1.

### Ecrãs previstos (o que conta para o relatório: 38)
- **A · Acesso e registo (10):** página inicial, criar conta, configuração em 4 passos (associação, plano, equipa, pagamento), entrar, recuperar password, aceitar convite, pedido de conta municipal.
- **B · Associação (22):** painéis da Direção, da Mesa da AG e do Colaborador; calendário; documentos e propostas da IA (**contado como 1 ecrã** para dar 22; se forem 2, o total passa a 39); eventos; novo evento; checklist; sócios; ficha de sócio; quotas; AG e convocatórias; burocracias; utilizadores e perfis; notificações; definições; assistente (em breve); tesouraria (em breve); email de alerta; painel no telemóvel; checklist no telemóvel; passagem de testemunho.
- **C · Câmara (1):** regras do concelho por categoria.
- **D · Administrador (5):** painel, contas, concelhos, regras sem conta, base nacional.
- **Menus por perfil:** Direção (Painel, Calendário, Documentos, Eventos e licenças, Sócios e quotas, Tesouraria (em breve), Burocracias, Assistente (em breve), Utilizadores e perfis, Definições); Mesa da AG (Painel, Calendário, Documentos, Assembleia Geral, Sócios só leitura, Burocracias só leitura); Colaborador (Painel, Calendário, Eventos e licenças, Sócios só leitura).
- **Dados de exemplo (usar sempre os mesmos):** "hoje" = 28 set 2026; Estímulo, plano Premium, 84 sócios, 72 com quota em dia, quota de 10 €, mandato de 15 mar 2025 a 15 mar 2027; utilizadores Inês Martins (Presidente, administradora), Tiago Lopes (VP), Ana Costa (Tesoureira), Rui Fernandes (Presidente da Mesa), Marta Sousa (Colaboradora), Pedro Nunes (convite pendente); câmara: Paula Ribeiro; administrador: João Alves.

---

## 8. Equipa

- **Grupo de 7.** A UC pede 2+ pessoas no desenvolvimento, 2+ na documentação e 1+ na gestão do projeto.
- **Divisão oficial (só para os ficheiros de avaliação; na prática o trabalho não é dividido assim):**

| Elemento | Sigla | Papel oficial |
|---|---|---|
| João Alves | JA | Base de dados e regras |
| Guilherme | GU | Backend e IA |
| Margarida | MA | Frontend |
| Laura | LA | Design |
| Ema | EM | Marketing |
| Luísa | LU | Relatório |
| Maria João | MJ | Testes e cronograma |

- **Na prática:** o João é o único programador do MVP; responsável pela base de dados (Supabase), pela base de conhecimento (regras do Sardoal) e pelo contacto com a câmara e a associação piloto. Quer usar GitHub para um colega poder programar mais tarde (nunca fez integração com GitHub).
- **Em falta para o relatório:** números de aluno, licenciaturas, número do grupo, fotos e texto de até 500 caracteres de cada elemento (secção 1.4). O João é estudante de Informática e Gestão de Empresas no ISCTE e vogal da Associação de Jovens do Sardoal, onde organiza festas e eventos.

---

## 9. O que já foi produzido

| O quê | Onde | Estado |
|---|---|---|
| Elevator pitch | — | ✅ Apresentado |
| Logótipo | `logo_final.jpeg`, `logo_sem_fundo.png` (projeto) | ✅ Feito (Figma) |
| Mockups | PNG no projeto: A1–A9, B1–B17, C1–C5, D1–D5 (+ estados) | ⚠️ Feitos, mas por verificar: em falta, a mais, errados (seguem outro modelo, ver secção 2) |
| Exercício "Funcionalidades da Ideia Empreendedora" (EI1-3, p. 11) | Doc Claude: https://claude.ai/artifact/2kdwsd6PYToiTVZZXmCJbK | ✅ 1.ª versão |
| Exercício "Descrição Técnica da Ideia Empreendedora" (EI1-3, p. 19) | Doc Claude: https://claude.ai/artifact/JhzHY22hkCyMFQNxgYPieT (com diagrama da arquitetura; ecrãs = 38 do contexto) | ✅ 1.ª versão |
| Textos das secções 1.1 a 2.2 | Anexo A (doc de anexos) | ✅ 1.ª versão, por rever pelo grupo |
| Cronograma global e técnico | Ficheiros .eicrono e PNG enviados na conversa de 28 out (não estão no projeto); estrutura no Anexo B | ✅ Feito com a divisão oficial; "pode ser preciso voltar lá" |
| Business Model Canvas | PNG no layout do template, enviado na conversa de 28–29 out; conteúdo no Anexo C | ✅ 1.ª versão; inclui propostas por confirmar |
| Escolha do modelo de negócio (exercício EI1-6) | Anexo C | ✅ 1.ª versão |
| Análise do PDF de estratégia de marca | Secção 11 | ✅ Feita; trabalho adiado |
| Rascunho do relatório .docx (28 out) | Enviado na conversa | ⚠️ Descartar: tinha logótipo, mockups e cronograma provisórios e equipa fictícia; só os textos 1.1–2.2 se aproveitam (Anexo A) |

---

## 10. Por fazer e decisões por tomar

### Entrega 1 (até 8 nov)
- **Verificar os mockups** face às funcionalidades e ao modelo deste documento: quais faltam, quais estão a mais, quais estão errados; garantir que todas as funcionalidades ficam ilustradas. ⚠️ O João pediu para **não fazer nada com os mockups** até essa verificação.
- **Rever os textos 1.1–2.2** (Anexo A) e ajustá-los aos mockups finais.
- **Planeamento do EI1-4 ainda por fazer com a equipa real:** objetivos SMART (≥ 5), grupos de atividades e critérios de aceitação mensuráveis; **WBS** com responsáveis, duração e dependências; **riscos e mitigação**; se o MVP usar Scrum, **user stories de cada sprint**. (Houve uma versão no rascunho descartado, com equipa fictícia.)
- **Secção 1.4:** dados e fotos dos 7 elementos.
- **Anexo de IA da Entrega 1:** registo dos pontos onde a IA foi usada e das prompts.
- **Montar o relatório no template .docx original** (o João anexa o ficheiro na conversa), com tabelas e figuras, limites verificados, e submeter no Moodle.

### Entrega 2 (até 14 dez)
- **BMC:** grupo valida a 1.ª versão (Anexo C) e as propostas marcadas.
- **Estratégia de marca e secção 4** (ver secção 11): Brand Decision Sheet (perguntar se é entregável à parte e o prazo); 4.1 propósito, missão/visão/valores, posicionamento; 4.2 mercado, concorrência (tabela de 2–3), público-alvo, marketing mix (4P); 4.3 objetivos SMART e SWOT, customer journey, plano de comunicação; 4.4 ameaças e oportunidades (opcional). Limites: 500 + 700 + 500; 1.000 + 600 + 800 + 1.200; 800 + 900 + 1.000; 700 car.
- **Vídeo pitch** (guião do pitch, secção 11) e **website corporativo** (GitHub Pages ou Netlify).
- **Anexo de IA da Entrega 2.**

### Depois
- **MVP:** pronto a 11 dez (demonstrável); 100% a 31 mai 2027 (cronograma técnico).
- **Plano financeiro (secção 5):** TAM/SAM/SOM; investimento inicial; receitas e gastos a 5 anos (Normal e Premium); margens e cenários; cash-flow, VAL, TIR e payback; sensibilidade; riscos; financiamento. ⚠️ Confirmar em que entrega conta.
- **Propriedade intelectual (secção 6):** marca, patente, certificações. INPI: cerca de 127–149 € pela 1.ª classe e 32–38 € por classe adicional; classes 9 e 42 (35 opcional); ~3–4 meses; validade 10 anos. ⚠️ Verificar conflitos com "Associa" e "AssociaPro". ⚠️ Confirmar em que entrega conta.
- **Pitch deck e apresentação final** (máx. 10 min).

### Decisões em aberto
- Mockups vs. modelo do contexto: rever os mockups ou, no futuro, reconsiderar o modelo (plano único e áreas da direção).
- Público prioritário mais específico (aula de marca).
- Confirmação do nome AssocIA face a "Associa" e "AssociaPro".
- Data da apresentação final (nos cronogramas: 18 jan 2027).

---

## 11. Regras da UC, aula a aula

### EI1 - 1 · Apresentação da UC
- **Docentes:** Pedro Sebastião (coordenador), André Glória, Elisabete Ferreira.
- **Aulas:** teórico-práticas de 3 h, à 5.ª (8h–11h) e à 6.ª (18h–21h). Presença recomendada, não obrigatória. **150 h de trabalho autónomo**.

| Semana | Tema |
|---|---|
| 14–18 set | Apresentação e introdução |
| 21–25 set | Geração de ideias e elevator pitch |
| 28 set – 2 out | Descrição técnica (e apresentação inicial) |
| 5–9 out | Feriado |
| 12–16 out | Fases do plano de desenvolvimento |
| 19–23 out | Modelo de negócio e plano de negócio |
| 26–30 out | Identidade de marca |
| 2–6 nov | Vídeo pitch |
| 9–13 nov | Plano de marketing |
| 16–20 nov | Website corporativo |
| 23–27 nov | Pitch deck |
| 30 nov – 11 dez | Desenvolvimento do projeto |

- **Entregas (Moodle, por grupo):** Entrega 1 (8 nov, 20%): secções 1 e 2 e **cronograma em anexo**. Entrega 2 (14 dez, 40%): secções 3 e 4, vídeo pitch e website. Apresentação inicial (10%). Apresentação final (30%): projeto, pitch deck e demonstração do MVP, máx. 10 min.
- **Não há exame.** Revisão de nota possível com nova entrega na 2.ª fase.
- **Nota individual:** se o grupo declarar por unanimidade que alguém não participou, a nota fica limitada (A sem limite, B máx. 16, C máx. 12, D máx. 10, E reprovado).
- **Uso de IA:** permitido; revisto pelo grupo; **anexo obrigatório com os pontos onde a IA foi usada e as prompts**.
- **Tipos de empreendedorismo:** social, tecnológico, corporativo. AssocIA: **tecnológico, com impacto social**.

### EI1 - 2 · Ideação e elevator pitch
- Técnicas: brainstorming, SCAMPER, mapa de empatia, SWOT (a SWOT volta na 4.3).
- **Guião do pitch** (vídeo pitch e pitch deck): apresentação; problema quantificado; solução; fator inovador; mercado e como se ganha dinheiro; conclusão com um facto marcante. Evitar contar tudo, listar funcionalidades, tecnicismos, ser vago; incluir pelo menos um marco concreto.

### EI1 - 3 · Descrição técnica e proposta de valor
- PoC vs. protótipo vs. MVP; proposta de valor (problema, para quem, porque é melhor); funcionalidades principais e complementares; atividades-chave por tipo (desenvolvimento tecnológico, validação com utilizadores, gestão de projeto, marketing, parcerias, manutenção), com quem faz e a fase.
- **Exercícios:** "Funcionalidades da Ideia Empreendedora" (p. 11) e "Descrição Técnica da Ideia Empreendedora" (p. 19). ✅ Feitos (secção 9).
- Stack recomendada: web open-source, desenvolvimento **agêntico com IA**, ferramentas gratuitas.

### EI1 - 4 · Fases do projeto e cronograma
- Ciclo de vida: iniciação, planeamento, execução, monitorização e controlo (em paralelo), finalização.
- **Exercício "Desenhar as Fases do Projeto":** ≥ 5 objetivos SMART; atividades e grupos de atividades; critérios de aceitação. ⏳
- **Exercício "Criar um Planeamento Visual":** WBS (categorias, grupos, atividades); responsáveis, duração e dependências; **dois cronogramas** (técnico até maio de 2027 e global do semestre) ✅; riscos e mitigação ⏳.
- Se usarem Scrum no MVP, descrever **todas as user stories de cada sprint**.
- Gestão de risco: probabilidade e impacto (baixa/média/alta) e mitigação.

### EI1 - 6 · Modelos de negócio e BMC
- Modelos: venda direta, subscrição, freemium, SaaS, marketplace, publicidade, licenciamento, franchise, etc.
- **Exercício "Escolha do Modelo de Negócio Ideal":** natureza do projeto, público, como o cliente prefere pagar, concorrência → modelo. ✅ (Anexo C)
- **Exercício "Estruturação de um Modelo de Negócio com o BMC":** 9 blocos. **Ordem:** segmentos → proposta de valor → canais → relacionamento → receitas → recursos → atividades → parcerias → custos. ✅ 1.ª versão (Anexo C)
- Dicas: envolver a equipa, começar pelos clientes, ser conciso, rever o conjunto; as receitas têm de cobrir os custos.

### EI1 - Estratégia de marca (aula 1, 29 out)
- **Cinco perguntas:** Pessoas (para quem? quem sente a dor primeiro?), Problema (que tensão?), Promessa (o que melhora?), Prova (porque acreditar?), Personalidade (como nos expressamos?). Sem saltar logo para o visual.
- **Tensão do mundo → verdade do produto → promessa.** Propósito útil, sem "revolucionar o mundo"; distinguir propósito, benefício e ambição.
- **IA: gerar → questionar → validar → escolher → justificar.** Critérios: relevância, credibilidade, distinção, escolha.
- **Posicionamento:** PARA [público] SOMOS [categoria] QUE [benefício] PORQUE [prova] AO CONTRÁRIO DE [alternativa atual]. Posicionar é escolher e renunciar.
- **Personalidade:** 3 "somos" e 3 "não somos" (exemplo do PDF: claros · próximos · rigorosos / não infantis · arrogantes · burocráticos; não copiar tal e qual).
- **Nome:** critérios relevância, distinção, memória, credibilidade, viabilidade; gerar 20–30, escolher 4, pontuar 1–5, pesquisar conflitos, escolher um e explicar duas rejeições. Para nós: justificar AssocIA a posteriori.
- **Identidade visual:** vem da personalidade; uma proposta coerente basta.
- **Leitura de mercado e 4 decisões:** produto, preço, distribuição, promoção.
- **Entregável:** **Brand Decision Sheet**, até 3 páginas + anexo de critério IA: público e problema; verdade + promessa; posicionamento e alternativa de referência; 3 atributos / 3 "não somos"; nome + racional + direção visual. **Avaliação:** 30% clareza do público/problema; 25% diferenciação e credibilidade; 25% coerência; 20% justificação e uso crítico da IA.
- **Análise já feita para a AssocIA:** público a afinar ("direção voluntária de associação que organiza eventos com música"); a promessa já existe no slogan; a prova é forte (regras com fonte e data, câmara, piloto, caso de referência); faltam personalidade, frase de posicionamento, matriz de nomes e justificação do visual. **Trabalho adiado pelo João.**

### Ainda sem PDF no projeto
Faltam os slides de **plano de negócio**, **vídeo pitch**, **plano de marketing**, **website** e **pitch deck**. Quando forem carregados com o prefixo "EI1", acrescentar aqui as regras.
