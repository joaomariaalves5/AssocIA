# AssocIA: anexos do contexto do projeto

> Complemento de `AssocIA_CVPBT_Contexto.md` (29 out 2026). Ler esse documento primeiro.

---

## Anexo A · Textos já redigidos (1.ª versão, 28 out)

> Contagens só de prosa: 1.1 = 1303 · 1.2 = 2043 · 1.3 = 1040 · 2.1 = 1749 · 2.2 = 1591 caracteres. ⚠️ As referências a tabelas e figuras vinham do rascunho descartado: renumerar quando o relatório for montado. Na 2.1, o rascunho tinha também uma tabela de funcionalidades complementares (MVP vs. fases seguintes) e uma de atividades-chave; na 2.2, tabelas de stack, ecrãs, 2 casos de uso e orçamento (custo total 0 €).

### 1.1 Introdução/Apresentação do projeto (limite 1.500)

As pequenas associações juvenis, desportivas, culturais e recreativas são geridas por voluntários, quase sempre sem formação administrativa. Para organizar uma festa com música têm de tratar com a câmara municipal, a IGAC, a SPA, a PassMúsica e a seguradora, cada uma com o seu prazo. Somam-se as obrigações anuais: confirmação do RCBE, candidaturas ao IPDJ e fim dos mandatos. Um prazo falhado pode custar um apoio (até 1.500 € no apoio pontual do IPDJ), uma coima ou o cancelamento do evento, e quando a direção muda o conhecimento perde-se.

Os utilizadores são os membros dos órgãos sociais (Direção e Mesa da Assembleia Geral) e os voluntários que organizam os eventos. As câmaras municipais também participam, como fonte das regras do seu concelho.

A AssocIA é uma plataforma web (SaaS) que junta num só sítio a burocracia, a gestão de sócios e a leitura de documentos com inteligência artificial (IA): lê o plano de atividades e as atas e propõe prazos, gera a checklist de licenças de cada evento e avisa por email antes de cada prazo.

O valor está em gastar menos tempo em papelada, não perder apoios e garantir a continuidade entre direções. É um projeto de empreendedorismo tecnológico com impacto social: usa software e IA para fortalecer o associativismo local, que vive do trabalho voluntário.

### 1.2 Estado da Arte (limite 2.500)

O associativismo tem peso em Portugal: em 2020 havia 73.851 entidades da economia social, das quais 33.063 (44,8%) na área da cultura, comunicação e recreio [1], e cerca de 695 mil pessoas faziam voluntariado [2]. Estas associações dependem de apoios públicos: 68,1% das associações juvenis têm financiamento nacional (IPDJ) e só 9,6% vivem de meios próprios [3]. No Sardoal, a câmara apoiou cerca de 20 associações em 2025 [4].

Hoje a gestão faz-se sobretudo com folhas de Excel, papel, grupos de WhatsApp e pastas partilhadas, e o conhecimento dos prazos fica na cabeça de quem está na direção.

Existem soluções de software para associações, mas focadas nos sócios (Tabela 1). Em Portugal, o SM Sócios (mais de 2.500 clientes), o Portal do Sócio, o QuotaGest e o Liga-te.org tratam de fichas de sócios, quotas, recibos e faturação [5]. O QuotaGest, por exemplo, é um programa gratuito para Windows que gere sócios, modalidades, quotas, recibos e emails [6]. Lá fora, plataformas como MemberSuite, memberplanet ou My Member Software juntam diretório de associados, eventos, pagamentos e email marketing [7], mas são pensadas para organizações maiores e não conhecem o enquadramento legal português.

Do lado público, os regulamentos e formulários estão espalhados pelos sites de cada câmara, e a comunicação prévia de espetáculos faz-se no ePortugal. Algumas câmaras criaram plataformas do associativismo, como Lagoa em 2021, mas o foco é a divulgação das associações; os pedidos de instalações e apoios ficaram como intenção futura [8]. No meio académico, o projeto MyAssoc (IPCB, 2025) propõe uma aplicação web e móvel para membros, eventos, quotas e notificações [9].

Por fim, os assistentes de IA genéricos respondem a perguntas sobre licenças, mas sem fonte nem data, sem conhecer as regras de cada concelho e com risco de inventar.

Conclusão: nenhuma das soluções analisadas trata dos prazos legais, das licenças de eventos por concelho, do RCBE, do IPDJ e dos mandatos, nem lê os documentos da própria associação. É esse o espaço da AssocIA.

### 1.3 Inovação face ao Estado da Arte (limite 1.200)

A AssocIA inova em três domínios:

1. Integração de áreas que hoje estão separadas. Junta a gestão de sócios e quotas com a burocracia (licenças de eventos, prazos legais, RCBE, IPDJ e mandatos). Nenhum concorrente identificado trata a segunda parte.

2. IA aplicada aos documentos da própria associação. A IA lê o plano de atividades e as atas, propõe prazos e mostra o trecho de onde tirou cada proposta. Nada entra no calendário sem uma pessoa confirmar: a IA propõe, as pessoas decidem.

3. Conhecimento verificável e colaborativo. As regras são mantidas por concelho, por cada câmara (com conta gratuita) ou pela equipa AssocIA, e cada regra mostra a fonte e a data de verificação. Quando o enquadramento é ambíguo, a plataforma diz a quem perguntar em vez de decidir. Se a câmara muda uma regra, as checklists das associações atualizam-se e quem tem eventos afetados recebe um alerta.

Trata-se de inovação incremental na gestão de sócios e de inovação de serviço na gestão da burocracia, assente em tecnologia (IA e plataforma colaborativa).

### 2.1 Descrição do projeto (limite 2.500)

Objetivo geral: dar às pequenas associações uma ferramenta única para cumprirem prazos, licenças e obrigações legais e gerirem os sócios, com avisos antes de cada prazo.

Proposta de valor. Principal benefício: todos os prazos, licenças e obrigações num só sítio, com alertas por email 30, 15 e 7 dias antes, enviados a quem é responsável. Problema que resolve: prazos falhados por falta de informação ou de passagem de testemunho, que custam apoios, coimas ou eventos cancelados. O que a torna única: junta sócios e burocracia; a IA lê os documentos da própria associação; cada regra tem fonte e data de verificação e, quando não há certeza, indica a quem perguntar.

Cada pessoa tem uma conta pessoal e um ou mais perfis: Direção, Mesa da Assembleia Geral (AG) ou Colaborador. O que uma entidade introduz altera o que as outras consultam: a Mesa carrega uma ata e os prazos aparecem a todos; um Colaborador trata uma tarefa e a Direção vê o progresso; a câmara muda uma regra e as checklists do concelho atualizam-se.

Funcionalidades principais (sem elas a solução perde o propósito):

1. Calendário de obrigações com IA: a IA lê o plano de atividades e as atas, propõe prazos e eventos com o trecho de origem, e um utilizador com permissão confirma, edita ou rejeita.

2. Checklist de licenças por evento: a partir do tipo de evento, local, datas, horário, lotação e do que inclui (música, bebidas, palco, via pública), indica o que tratar, com quem e até quando, por entidade. Segue regras fixas por concelho; a IA não decide licenças.

3. Gestão de sócios: fichas, quotas, lembretes, convocatórias da AG e lista de sócios com direito a voto.

As funcionalidades complementares estão na Tabela 2, separadas entre as que entram no MVP e as de fases seguintes.

### 2.2.1 Descrição Técnica (limite 2.500 para toda a 2.2)

A AssocIA é uma aplicação web responsiva (computador e telemóvel) com arquitetura em três camadas (Figura 1 e Tabela 4). O frontend em React comunica por API REST com um backend em Node.js, onde estão a lógica de negócio, as permissões por perfil e o motor de regras de licenciamento. Os dados ficam em PostgreSQL no Supabase, que fornece também a autenticação, o armazenamento de ficheiros e o pgvector para pesquisa semântica nos regulamentos. O backend integra a Gemini API (extração estruturada de documentos), o Stripe em modo de teste (anuidades) e um serviço de email; uma tarefa agendada diária gera os alertas.

Segurança: autenticação do Supabase, permissões validadas no servidor, regras de acesso por associação na base de dados (row-level security), HTTPS e dados fictícios ou anonimizados nos testes com a IA. Há quatro interfaces: associação (com menus por perfil), câmara municipal, administração AssocIA e a API REST interna. O produto tem 38 ecrãs (Tabela 5).

### 2.2.2 Descrição Funcional

O utilizador regista a associação, escolhe o plano, convida a equipa e entra no painel do seu perfil. A partir daí há dois ciclos (Figura 2): carregar documentos, que a IA transforma em propostas de prazos para confirmar, e criar eventos, que geram a checklist de licenças. Tudo o que é confirmado entra no calendário e gera alertas. As Tabelas 6 e 7 descrevem dois casos de uso.

### 2.2.3 Proposta de Implementação

As Figuras 3 a 8 mostram os mockups dos ecrãs principais com os dados de exemplo da associação piloto. O MVP usa apenas serviços com plano gratuito e corre num portátil do grupo na demonstração, pelo que o custo efetivo é 0 € (Tabela 9).

### Referências usadas na 1.2
[1] INE/CASES, Conta Satélite da Economia Social 2019-2020, p. 20. [2] INE, Inquérito ao Trabalho Voluntário 2018. [3] FNAJ, estudo 2021-22. [4] Câmara Municipal do Sardoal, apoios 2025 (informação do grupo). [5] Pesquisa do grupo aos sites do SM Sócios, Portal do Sócio, QuotaGest e Liga-te.org. [6] Pplware, QuotaGest. [7] Capterra Portugal, MemberSuite, memberplanet, My Member Software. [8] Barlavento, Plataforma do Associativismo de Lagoa (2021). [9] IPCB, MyAssoc (2025). Links na secção 3.

---

## Anexo B · Cronogramas (estrutura dos ficheiros .eicrono)

> Feitos na ferramenta da UC com a divisão oficial. "Hoje" = 28 out 2026. Siglas na secção 8. Ninguém passa de 100% de carga semanal. Estado: ✅ terminado · ◐ a decorrer · — pendente.

> Valores de equipa em % de dedicação. As dependências entre atividades estão nos ficheiros .eicrono.

### B.1 Global (14 set 2026 → 22 jan 2027)

| Atividade | Período | Equipa | Est. |
|---|---|---|---|
| **Ideação e apresentação inicial** | | | |
| Escolha da ideia: problema, utilizador e solução | 14 set–22 set | JA 30, GU 30, MA 30, LA 30, EM 30, LU 30, MJ 30 | ✅ |
| Elevator pitch de 1 minuto | 23 set–2 out | EM 40, LU 30, JA 30 | ✅ |
| **Entrega 1 · Relatório intercalar** | | | |
| Proposta de valor, funcionalidades e atividades-chave | 5 out–16 out | LU 40, JA 30 | ✅ |
| Logótipo e mockups em Figma | 12 out–28 out | LA 60 | ✅ |
| Descrição técnica e funcional | 19 out–30 out | LU 30, GU 30, JA 20 | ◐ |
| Introdução, estado da arte, inovação e promotores | 19 out–4 nov | LU 50, EM 20 | ◐ |
| Cronogramas global e técnico | 26 out–4 nov | MJ 50 | ◐ |
| Revisão, anexo de IA e submissão no Moodle | 5 nov–6 nov | LU 60, MJ 20 | — |
| **Desenvolvimento do MVP** | | | |
| Modelo de dados e projeto Supabase | 2 nov–6 nov | JA 60, GU 20 | — |
| Regras do Sardoal e regras nacionais | 9 nov–27 nov | JA 40 | — |
| Registo, convites, permissões dos 3 perfis e acesso por associação | 9 nov–20 nov | GU 55, MA 50 | — |
| Calendário com propostas da IA a partir de atas e planos | 16 nov–4 dez | GU 40, MA 30 | — |
| Checklist de licenças por evento | 30 nov–9 dez | GU 40, MA 40 | — |
| Sócios, quotas e alertas por email | 30 nov–9 dez | GU 20, MA 20, JA 20 | — |
| Correções para a apresentação final | 4 jan–8 jan | GU 40, MA 40 | — |
| **Design e testes** | | | |
| Revisão dos mockups e ecrãs em falta | 29 out–20 nov | LA 50 | ◐ |
| Testes das permissões e do caso de uso 1 | 23 nov–10 dez | MJ 30 | — |
| Testes com a associação piloto (Estímulo) | 14 dez–18 dez | MJ 50, JA 20 | — |
| **Entrega 2 · Modelo de negócio e marketing** | | | |
| Business Model Canvas (secção 3) | 9 nov–20 nov | LU 40, EM 30 | — |
| Plano de marketing (secção 4) | 23 nov–4 dez | EM 50, LU 30 | — |
| Website corporativo | 23 nov–9 dez | EM 20, LA 40 | — |
| Vídeo pitch | 30 nov–10 dez | EM 30, LA 30 | — |
| Revisão, anexo de IA e submissão no Moodle | 11 dez–14 dez | LU 60, MJ 20 | — |
| **Apresentação final** | | | |
| Pitch deck (máx. 10 min) | 15 dez–8 jan | LA 40, EM 30, LU 30 | — |
| Ensaios e guião da demonstração | 11 jan–15 jan | JA 30, GU 30, MA 30, LA 30, EM 30, LU 30, MJ 30 | — |
| **Gestão do projeto** | | | |
| Acompanhamento semanal do cronograma | 28 set–15 jan | MJ 10 | ◐ |

Marcos: 2 out Apresentação inicial · 8 nov Entrega 1 · 11 dez MVP pronto · 14 dez Entrega 2 · 18 jan Apresentação final (a confirmar)

### B.2 Técnico (26 out 2026 → 31 mai 2027; datas de jan a mai são de 2027)

| Atividade | Período | Equipa | Est. |
|---|---|---|---|
| **Design de interface** | | | |
| Logótipo e mockups em Figma | 26 out–28 out | LA 60 | ✅ |
| Revisão dos mockups face às funcionalidades | 29 out–6 nov | LA 50, MJ 20 | ◐ |
| Mockups dos ecrãs em falta | 9 nov–20 nov | LA 60 | — |
| Guia de componentes para o frontend | 9 nov–13 nov | LA 40, MA 20 | — |
| **Base de dados e regras** | | | |
| Modelo de dados e projeto Supabase | 2 nov–6 nov | JA 60, GU 20 | — |
| Autenticação e acesso por associação (RLS) | 9 nov–13 nov | JA 50 | — |
| Regras municipais do Sardoal: 8 categorias | 9 nov–20 nov | JA 40 | — |
| Regras nacionais: IGAC, SPA, PassMúsica, seguro, RCBE, IPDJ, RNAJ | 16 nov–27 nov | JA 40 | — |
| Validação das regras com a Câmara do Sardoal | 30 nov–4 dez | JA 30 | — |
| Regras de burocracias: prazos do RCBE, PAJ e mandato | 15 fev–26 fev | JA 40 | — |
| Regulamentos indexados com pgvector | 19 abr–30 abr | JA 50, GU 20 | — |
| **Backend e IA** | | | |
| Registo da associação e convites por email | 9 nov–13 nov | GU 60 | — |
| Permissões dos perfis Direção, Mesa da AG e Colaborador | 16 nov–20 nov | GU 50 | — |
| Leitura de atas e planos com a Gemini API | 16 nov–27 nov | GU 40 | — |
| Motor da checklist: tipo de evento × concelho → tarefas e prazos | 23 nov–4 dez | GU 50 | — |
| Fichas de sócios, quotas e lista de votantes | 30 nov–4 dez | GU 30, JA 20 | — |
| Alertas por email 30, 15 e 7 dias antes | 7 dez–9 dez | GU 50 | — |
| Anualidades Normal e Premium no Stripe (modo de teste) | 1 fev–12 fev | GU 50 | — |
| Convocatórias da AG com destinatários calculados | 15 fev–26 fev | GU 40 | — |
| Publicação de regras pela câmara e atualização das checklists | 1 mar–12 mar | GU 50 | — |
| Área de administração: contas, concelhos e base nacional | 15 mar–26 mar | GU 50 | — |
| Notificações na aplicação e exportação de dados (RGPD) | 5 abr–16 abr | GU 40 | — |
| **Frontend** | | | |
| Estrutura da aplicação React e menus por perfil | 9 nov–13 nov | MA 50 | — |
| Ecrãs de registo e configuração em 4 passos | 16 nov–20 nov | MA 50 | — |
| Painéis por perfil e calendário com cores de urgência | 23 nov–27 nov | MA 50 | — |
| Ecrã das propostas da IA: confirmar, editar, rejeitar | 30 nov–4 dez | MA 50 | — |
| Novo evento e checklist de licenças por entidade | 7 dez–9 dez | MA 40 | — |
| Ecrãs de sócios, ficha e quotas | 7 dez–9 dez | MA 30 | — |
| Ecrãs de subscrição, definições e convocatórias | 15 fev–26 fev | MA 40 | — |
| Ecrã de burocracias: RCBE, IPDJ e mandato | 1 mar–5 mar | MA 40 | — |
| Página da câmara: regras por categoria e impacto | 15 mar–26 mar | MA 40 | — |
| Ecrãs de administração AssocIA | 29 mar–9 abr | MA 40 | — |
| Versão para telemóvel do painel e da checklist | 12 abr–23 abr | MA 50 | — |
| **Testes e validação** | | | |
| Plano de testes e critérios de aceitação por funcionalidade | 9 nov–13 nov | MJ 40 | — |
| Testes da matriz de permissões | 23 nov–27 nov | MJ 40 | — |
| Teste do caso de uso 1: festa no Mercado Municipal | 10 dez–11 dez | MJ 50 | — |
| Testes com a associação piloto (Estímulo) | 14 dez–18 dez | MJ 50, JA 20 | — |
| Correções para a apresentação final | 4 jan–8 jan | GU 40, MA 40, MJ 20 | — |
| Utilização real pela associação piloto | 1 fev–31 mar | MJ 20 | — |
| Avaliação da IA com 10 documentos fictícios | 3 mai–7 mai | MJ 40, GU 30 | — |
| Testes de segurança e desempenho | 10 mai–14 mai | MJ 50, GU 30 | — |
| Testes de aceitação finais e versão 1.0 | 17 mai–28 mai | MJ 50, JA 20, GU 20, MA 20 | — |
| Manual do utilizador | 17 mai–28 mai | LU 40 | — |

Marcos: 11 dez MVP demonstrável · 18 jan Apresentação final · 31 mar Piloto validado · 31 mai MVP 1.0

---

## Anexo C · Modelo de negócio e BMC (1.ª versão, 28 out)

### Escolha do modelo de negócio (exercício EI1-6)
| Critério | AssocIA |
|---|---|
| Natureza | Serviço digital (software web), uso contínuo, atualizações constantes (as regras mudam), entregue à distância |
| Público | Organizações sem fins lucrativos (associações), que pagam; instituições (câmaras), que usam de graça |
| Como prefere pagar | Valor fixo por ano, que encaixa no orçamento anual da associação (proposta) |
| Concorrência | Os concorrentes tratam só de sócios e quotas; o QuotaGest é gratuito mas só Windows; na burocracia não há alternativa |
| Modelo escolhido | SaaS por subscrição anual, 1.º mês grátis; não freemium |

### BMC (texto dos post-its, pela ordem da aula)
- **Customer Segments:** pequenas associações geridas por voluntários; juvenis, desportivas, culturais e recreativas; Direção, Mesa da AG e Colaboradores; começo no Sardoal, depois outros concelhos; 33.063 entidades de cultura e recreio (INE 2020); câmaras municipais (conta gratuita).
- **Value Proposition:** prazos, licenças e obrigações num só sítio; alertas 30, 15 e 7 dias antes; checklist de licenças por evento; a IA lê atas e planos e propõe prazos; cada regra com fonte e data; gestão de sócios e quotas; nenhum apoio perdido; o conhecimento passa entre direções; câmaras: uma regra chega a todas as associações (proposta).
- **Channels:** website com registo e 1.º mês grátis; divulgação pelas câmaras (proposta); associação piloto como caso de sucesso; passa-palavra entre associações; redes sociais e email; app web (computador e telemóvel).
- **Customer Relationships:** self-service (registo sem ajuda); ajuda no arranque durante o 1.º mês grátis (proposta); alertas e notificações automáticas; apoio por email (proposta); relação próxima com as câmaras.
- **Revenue Streams:** Normal 200 €/ano (Direção, até 3 contas); Premium 300 €/ano (3 perfis, contas ilimitadas); 1.º mês grátis nos dois planos; conta municipal gratuita.
- **Key Resources:** plataforma e base de dados; base de regras com fonte e data; equipa (programação e associativismo); serviços Supabase, Gemini, Stripe, email; relação com câmaras e associação piloto; marca AssocIA.
- **Key Activities:** desenvolver e manter a plataforma; verificar e atualizar as regras de cada concelho; trazer novas câmaras e concelhos; angariar associações; apoio no arranque das associações; validar com utilizadores reais.
- **Key Partners:** câmaras municipais (Sardoal primeiro); Estímulo (piloto); Supabase; Google Gemini API; Stripe; Resend ou Brevo; GitHub; federações de associações (proposta).
- **Cost Structure:** equipa (desenvolvimento e regras); cloud e IA (grátis no MVP); comissões do Stripe e envio de emails; marketing e angariação; registo da marca no INPI; faturação certificada.

> "(proposta)" = sugestão do Claude ainda por confirmar pelo grupo. A imagem foi feita no layout do template (`Captura de ecrã 2026-10-28 223247.png`), com post-its 2 por linha e ícones refeitos.
