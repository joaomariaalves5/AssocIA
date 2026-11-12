# Sprint 3: documentos com IA, calendário, sócios e quotas

**Datas:** 12 a 25 nov 2026 (2 semanas)
**Objetivo:** fechar as duas funcionalidades principais que faltam ao MVP de 11 dez. A Mesa da AG ou a Direção carregam um documento, a IA propõe prazos com o trecho de origem, a pessoa confirma e o prazo entra no calendário e nos alertas (fluxo 2). A Direção gere as fichas de sócios e regista as quotas, e a lista mostra quem tem direito a voto (fluxo 4).
**Ligação às funcionalidades:** AS-13 a AS-16 são da funcionalidade 1 (calendário de obrigações com IA). AS-18 e AS-19 são da funcionalidade 3 (gestão de sócios). AS-17 (alertas dos prazos confirmados) e AS-20 (lembrete de quota) são de suporte.

## Decisões do planeamento (12 nov 2026)
- **Datas:** o Sprint 2 acabou antes do previsto, por isso o Sprint 3 começa já, a 12 nov. De 26 nov a 11 dez fica uma reserva para acabamentos, para ensaiar a demonstração e para a Entrega 2.
- **Formatos:** a IA lê PDF com texto e DOCX. Os PDF digitalizados (sem texto, precisam de OCR) ficam de fora.
- **Quota por mandato:** cada sócio paga uma quota por mandato da associação. O valor é definido pela associação (10,00 € na seed). Está "em dia", e tem direito a voto, quem pagou a quota do mandato atual. Quando o mandato muda, todos voltam a dever. O mandato usa `associacao.inicio_mandato` e `fim_mandato`, que já existem. Se faltarem as datas, B11 pede para as preencher.
- **Onde se edita o mandato:** no Sprint 3, as datas do mandato e o valor da quota editam-se num bloco simples em B11, reservado à Direção com acesso a finanças. Em fev–mai 2027, B13 (Burocracias) passa a ser o sítio principal para editar o mandato.
- **Sem pgvector neste sprint:** os vetores só fazem falta ao assistente de perguntas, que é de uma fase seguinte.
- **AS-20 é opcional:** entra se sobrar tempo. Se não sobrar, passa para fev–mai 2027.

## Histórias

### AS-13 · Carregar documentos (B5)
Como Mesa da AG, quero carregar a ata da AG, para a IA ler os prazos e a associação guardar o documento.

**Critérios de aceitação**
- Os tipos são ata da AG, ata da Direção, plano de atividades e relatório de contas. Os formatos aceites são PDF com texto e DOCX; outros formatos são recusados com mensagem. O ficheiro fica no armazenamento do Supabase, isolado por associação, e um teste RLS confirma que uma associação não vê os documentos de outra.
- B5 lista os documentos com o tipo e quem carregou, por exemplo "Carregado por Rui Fernandes (Mesa da AG) · 12 nov".
- O servidor valida a matriz de permissões. A Mesa da AG só pode carregar atas da AG, a Direção só atas da Direção, e os dois podem carregar o plano de atividades e o relatório de contas. O Colaborador recebe 403. Há um teste para cada caso.

**Dependências:** AS-2 e AS-5.
**Fica fora:** ligar documentos a eventos (por isso o Colaborador ainda não vê documentos), versões de documentos e apagar documentos.

### AS-14 · A IA lê o documento e propõe prazos
Como Mesa da AG, quero que a IA leia a ata e proponha os prazos, com o trecho de onde tirou cada um, para não ter de os procurar à mão.

**Critérios de aceitação**
- O servidor extrai o texto do documento e pede à Gemini uma extração estruturada. Cada proposta guarda a descrição, a data, o trecho de origem, a marca "inferida" e o estado "pendente". Nenhuma proposta entra no calendário.
- B5 mostra as propostas do documento com a etiqueta "Proposta da IA" e o trecho de origem. As datas inferidas (por exemplo, "até ao final de janeiro") aparecem com o aviso "verifique".
- Os testes usam uma resposta simulada da Gemini e uma ata fictícia da seed. Se a Gemini falhar, B5 mostra "não foi possível ler o documento" e não fica gravada nenhuma proposta parcial. Dados reais de pessoas não vão para a Gemini.

**Dependências:** AS-13.
**Fica fora:** OCR de documentos digitalizados, vetores com pgvector e o assistente de perguntas.

### AS-15 · Confirmar, editar ou rejeitar propostas (B5)
Como Mesa da AG, quero confirmar, editar ou rejeitar cada proposta, para só entrarem no calendário prazos que verifiquei.

**Critérios de aceitação**
- Confirmar cria um prazo e guarda quem o confirmou, com que perfil e quando. Editar permite mudar a data ou a descrição antes de confirmar. Rejeitar tira a proposta da lista de pendentes e guarda quem a rejeitou.
- A Direção pode confirmar qualquer proposta. A Mesa da AG só pode confirmar as dos documentos que carregou: nas outras recebe 403. O Colaborador recebe 403. Os testes no servidor confirmam os três casos.
- A data de uma proposta inferida mostra "verifique" até alguém a confirmar ou editar.

**Dependências:** AS-14.
**Fica fora:** confirmar várias propostas de uma vez e voltar a pôr como pendente uma proposta rejeitada.

### AS-16 · Calendário (B4)
Como membro da associação, quero ver num calendário os prazos que me dizem respeito, para planear o mês.

**Critérios de aceitação**
- B4 junta os prazos confirmados dos documentos e os prazos das tarefas dos eventos, com a urgência por cor (urgente, próximo, distante, atrasado), tudo vindo da API.
- O filtro por perfil é feito no servidor: a Direção vê tudo, a Mesa da AG vê os prazos da AG e dos documentos, e o Colaborador vê os prazos dos eventos. Quem tem vários perfis vê a união. Um teste confirma o filtro.
- Clicar num prazo de evento abre B8. Clicar num prazo de documento mostra o trecho de origem e quem o confirmou.

**Dependências:** AS-9 e AS-15.
**Fica fora:** exportar para Google Calendar ou iCal, e criar prazos à mão.

### AS-17 · Alertas dos prazos confirmados
Como Mesa da AG, quero receber um email 30, 15 e 7 dias antes dos prazos da AG e dos documentos, para não falhar uma convocatória.

**Critérios de aceitação**
- A tarefa diária da AS-11 passa a incluir os prazos confirmados. Os prazos da AG e dos documentos vão para a Mesa da AG e os prazos legais vão para a Direção. O email segue B19 e liga para B4.
- A tarefa continua idempotente: correr duas vezes no mesmo dia não repete emails. Um teste com a data simulada confirma-o.

**Dependências:** AS-11 e AS-15.
**Fica fora:** os alertas das quotas e as notificações na app (B15).

### AS-18 · Sócios: lista e ficha (B9, B10)
Como Direção, quero criar e editar as fichas dos sócios, para ter a lista sempre atualizada.

**Critérios de aceitação**
- A Direção cria e edita fichas com número de sócio, nome, contactos, data de entrada e estado (ativo ou inativo). A Mesa da AG e o Colaborador só leem, e um teste confirma o 403 quando tentam editar. Os dados ficam isolados por associação (teste RLS).
- B9 mostra a lista com pesquisa e o filtro "com direito a voto". B10 mostra a ficha e o estado da quota do mandato atual.
- A seed tem 84 sócios fictícios, 72 deles com a quota do mandato atual paga.

**Dependências:** AS-2 e AS-5.
**Fica fora:** sócios menores, importar de Excel e a opção "Colaboradores podem ver os sócios", que fica ligada.

### AS-19 · Registar quotas por mandato (B11)
Como Tesoureira, quero registar o pagamento da quota de um sócio, para ele ficar em dia e com direito a voto.

**Critérios de aceitação**
- Só a Direção com acesso a finanças regista pagamentos e edita, num bloco de B11, as datas do mandato e o valor da quota. Alguém da Direção sem esse acesso, a Mesa da AG ou o Colaborador recebem 403, e há testes no servidor para cada caso. Fica guardado quem registou o pagamento e quando.
- Cada sócio tem no máximo um pagamento por mandato. Depois de registado, o sócio aparece "com direito a voto" em B9: é o teste de ponta a ponta do fluxo 4. Quando o mandato muda, os sócios voltam a aparecer com a quota em atraso.
- B11 mostra o valor no formato "10,00 €", os sócios com a quota em atraso e o mandato atual ("15 mar 2025 a 15 mar 2027"). Se a associação ainda não tiver as datas do mandato, B11 pede para as preencher antes de registar pagamentos.

**Dependências:** AS-18.
**Fica fora:** faturas, pagamentos em prestações, MB Way e Multibanco, e tesouraria.

### AS-20 · Lembrete de quota em atraso (opcional)
Como Tesoureira, quero enviar um lembrete por email a um sócio com a quota em atraso, para ele regularizar.

**Critérios de aceitação**
- O lembrete só é enviado quando alguém com acesso a finanças carrega no botão. Não há envio automático. Fica guardado quem enviou e quando, e B11 mostra a data do último lembrete.
- Os testes usam o envio de email simulado. Nunca se enviam emails a endereços da seed.

**Dependências:** AS-19.
**Fica fora:** lembretes automáticos e o envio em massa.

## Fica fora do sprint
Convocatórias (B12), os blocos de sócios e documentos nos painéis (B1, B2), as notificações na app (B15) e tudo o que é de fev–mai 2027 ou das fases seguintes.

## A seguir
- **Reserva (26 nov a 11 dez):** acabamentos, ensaio da demonstração (reativar o Supabase antes do dia) e a AS-20 se não couber no sprint.
- **fev–mai 2027:** Stripe em modo de teste, convocatórias, burocracias (com o mandato em B13), câmara, administração e versão para telemóvel.
