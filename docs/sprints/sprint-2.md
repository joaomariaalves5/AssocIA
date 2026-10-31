# Sprint 2: eventos, checklist de licenças e alertas

**Datas:** 12 a 25 nov 2026 (2 semanas)
**Objetivo:** a Direção cria um evento e recebe a checklist de licenças, agrupada por entidade, com prazos, fonte e data de verificação. Os Colaboradores tratam as tarefas e fica registado quem tratou cada uma. Todos recebem alertas por email 30, 15 e 7 dias antes de cada prazo. É o fluxo 1 (`docs/produto/fluxos.md`) de ponta a ponta.
**Ligação às funcionalidades:** AS-7 a AS-10 são da funcionalidade 2 (checklist de licenças por evento). AS-11 (alertas por email) e AS-12 (painéis) são de suporte.

## Decisões do planeamento (30 out 2026)
- **Antecedências calculadas:** cada regra guarda a antecedência (dias úteis ou corridos). O prazo calcula-se a partir do início do evento, sem contar os feriados nacionais. As antecedências da seed são hipóteses marcadas "a verificar" enquanto não forem confirmadas com o Sardoal. Os testes usam as datas que o cálculo der, não as da tabela de `licenciamento.md`: com 15 dias úteis antes de 31 out, a licença de ruído fica a 12 out e não a 9 out.
- **Tipos de evento:** só "Festa ou baile com música" tem regras completas no MVP. Os outros tipos (concerto, feira, atividade desportiva, outro) geram só as regras comuns e "Enquadramento a confirmar".
- **AS-12 fica no sprint 2**, como última história, para o fluxo 1 se poder demonstrar de ponta a ponta.
- **Demonstração de 11 dez:** a festa da seed (31 out) vai aparecer com tarefas atrasadas, porque a aplicação usa a data real. Fica por decidir na AS-8 se a seed também leva um evento em dezembro ou janeiro.

## Histórias

### AS-7 · Base de regras de licenciamento com fonte e data
Como Direção, quero que cada regra tenha fonte e data de verificação, para confiar no que a checklist me pede.

**Critérios de aceitação**
- Há migrations para categoria de regra, regra e feriados. A regra guarda a entidade, a tarefa, a antecedência (dias úteis ou corridos), a fonte, a data de verificação, a condição de aplicação (tipo de evento e o que o evento inclui) e "quem perguntar".
- A seed carrega as regras nacionais (IGAC, SPA, PassMúsica, seguradora), as do Sardoal e os feriados nacionais de 2026 e 2027. As associações só leem as regras e um teste RLS confirma que não as podem alterar.
- O motor de regras no servidor é uma função pura, com testes. No caso de referência (festa com 3 DJs no Mercado Municipal do Sardoal, 31 out a 1 nov, 22h–4h, lotação 300) gera 10 tarefas de 5 entidades. Uma regra sem fonte ou com enquadramento ambíguo sai como "Enquadramento a confirmar", com "Quem perguntar" preenchido.

**Dependências:** AS-2.
**Fica fora:** a edição de regras pela câmara (C1) e a área de administração (D4, D5).

### AS-8 · Criar e consultar eventos (B6, B7)
Como Direção, quero criar um evento com tipo, local, datas, horário, lotação e o que inclui, para saber o que tenho de tratar.

**Critérios de aceitação**
- B7 valida os campos no ecrã e no servidor (por exemplo, o fim depois do início e a lotação positiva). Ao gravar, gera a checklist. Um Colaborador ou a Mesa da AG recebem 403 ao criar.
- B6 lista os eventos da associação, com o progresso da checklist (por exemplo, "4 de 10 tratadas"). Um teste confirma que uma associação não vê os eventos de outra (RLS).
- A Direção e os Colaboradores podem editar o evento. Ao editar, a checklist ajusta-se às regras que passam a aplicar-se e as tarefas já tratadas mantêm o rasto.

**Dependências:** AS-7.
**Fica fora:** apagar eventos, anexar documentos ao evento e eventos repetidos.

### AS-9 · Checklist de licenças do evento (B8)
Como Direção, quero ver o que tratar, com quem e até quando, para não falhar nenhum prazo.

**Critérios de aceitação**
- As tarefas aparecem agrupadas por entidade. Cada uma mostra o prazo ("até 12 out"), a fonte e a data de verificação ("Fonte: regra do concelho · verificada a 12 set 2026").
- Os casos ambíguos mostram "Enquadramento a confirmar" e "Quem perguntar: …".
- A urgência aparece por cor, calculada com a data real: urgente (menos de 15 dias), próximo ou distante. Um prazo passado de uma tarefa por tratar aparece como "atrasado" e não desaparece.

**Dependências:** AS-7 e AS-8.
**Fica fora:** a checklist no telemóvel (B21).

### AS-10 · Tratar tarefas com rasto de quem fez
Como Colaboradora, quero marcar uma tarefa como tratada, para a equipa saber o que já está feito.

**Critérios de aceitação**
- Marcar como tratada guarda quem a tratou, com que perfil e quando. B8 mostra "Tratada por Marta Sousa (Colaboradora) · 25 set". Também se pode desmarcar.
- A Direção e os Colaboradores podem tratar tarefas. A Mesa da AG recebe 403 e um teste no servidor confirma-o.

**Dependências:** AS-9.
**Fica fora:** atribuir tarefas a uma pessoa e comentários nas tarefas.

### AS-11 · Alertas por email 30, 15 e 7 dias antes (B19)
Como membro da Direção ou Colaborador, quero receber um email antes de cada prazo de evento, para agir a tempo.

**Critérios de aceitação**
- Uma tarefa diária envia um alerta por cada tarefa por tratar que esteja a 30, 15 ou 7 dias do prazo, para a Direção e os Colaboradores da associação. O email segue B19 e liga para o evento em B8.
- A tarefa diária é idempotente: correr duas vezes no mesmo dia não repete emails. Uma tarefa tratada não gera alertas. Um teste com a data simulada confirma as duas coisas.

**Dependências:** AS-6 (envio de email) e AS-9.
**Fica fora:** os alertas de prazos legais, quotas, AG e documentos, que entram com as funcionalidades respetivas, e as notificações na app (B15).

### AS-12 · Painéis com o estado dos eventos (B1, B3)
Como Direção, quero ver no painel os próximos prazos e os urgentes, para acompanhar sem abrir cada evento.

**Critérios de aceitação**
- B1 (Direção) e B3 (Colaborador) mostram os próximos eventos, o progresso de cada um e as tarefas urgentes ou atrasadas, tudo vindo da API.
- O painel da Mesa da AG (B2) não mostra eventos.

**Dependências:** AS-9 e AS-10.
**Fica fora:** o calendário (B4, no sprint 3) e os blocos de sócios e documentos.

## Visão do próximo sprint (indicativa)
- **Sprint 3 (26 nov a 9 dez):** documentos com IA e calendário (fluxo 2), sócios e quotas (fluxo 4). Folga a 10 e 11 dez.
