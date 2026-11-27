# Sprint 4: entrega de 10 dez

**Datas:** 27 nov a 10 dez 2026 (apresentação a 10 dez). Feriados: 1 e 8 dez.
**Objetivo:** pôr a funcionar exatamente o que o cronograma entregue promete, e só isso: contas e convites, painel de próximos prazos, sócios, quotas, votantes e convocatórias, calendário com prazos inseridos à mão, alertas e checklist de licenças.
**Ligação às funcionalidades:** AS-22 e AS-23 são da funcionalidade 1 (calendário). AS-25 e AS-26 são da funcionalidade 3 (gestão de sócios). AS-21, AS-24 e AS-27 são de suporte.

## Decisões do planeamento (27 nov 2026)
- **Modo de entrega, não um ramo à parte:** o código é um só. Uma variável de ambiente liga o modo de entrega. O que não está no cronograma aparece com a etiqueta "breve" e não abre. Nada se apaga.
- **Convocatórias só com pré-visualização:** sem envio por email, que continua em fev–mai 2027.
- **Prazos à mão:** a Direção cria prazos da AG e prazos legais; a Mesa da AG só da AG; o Colaborador não cria (o calendário dele só tem os prazos dos eventos).
- **Antecedência dos estatutos:** fica na associação (8 dias na seed) e edita-se no ecrã da convocatória.
- **Onde corre:** no portátil do João (`npm run dev`), em modo de entrega, contra o Supabase remoto, que é o mesmo que a tarefa diária de alertas do GitHub lê. Plano B sem internet: Supabase local com a mesma seed. Na apresentação, o alerta mostra-se ao correr `npm run alertas` no portátil.
- **Checklist:** mantêm-se os 5 tipos de evento. O ensaio usa a festa (caso de referência); os outros tipos só se mostram se forem testados no ensaio.

## Ordem
As histórias fazem-se seguidas, o quanto antes, sem datas por história: AS-21, AS-22, AS-23, AS-24, AS-25, AS-26 e, por fim, AS-27. O ensaio final fica marcado para 9 dez, mesmo que tudo esteja pronto antes.

Se faltar tempo, corta-se primeiro a lista de convocatórias anteriores (AS-26) e a edição dos prazos à mão (ficam criar e apagar).

## Histórias

### AS-21 · Modo de entrega
Como João, quero esconder o que não está no cronograma entregue, para a apresentação mostrar exatamente o prometido.

**Critérios de aceitação**
- Com a variável de ambiente ligada, o menu vindo do servidor mostra Documentos, Tesouraria, Burocracias, Assistente e Definições com a etiqueta "breve", sem abrir (regra "em breve" de `ecras.md`). As rotas da API desses ecrãs respondem 404, e abrir o endereço diretamente no browser mostra "Este ecrã ainda não está disponível". Há testes no servidor com o modo ligado e desligado.
- Em modo de entrega, o calendário e os painéis não mostram os prazos que vêm dos documentos, e a tarefa diária não envia os alertas deles. Em B11, o botão do lembrete de quota aparece desativado com a etiqueta "breve" (a rota responde 404).
- Com o modo desligado, a app fica como está e os testes atuais passam sem alterações. A variável está em `.env.example`.

**Dependências:** nenhuma.
**Fica fora:** ligar ou desligar o modo a partir de um ecrã.

### AS-22 · Prazos inseridos à mão (servidor)
Como Direção, quero inserir um prazo à mão, para ter no calendário obrigações que não vêm de um evento.

**Critérios de aceitação**
- Cada prazo tem descrição, data, área (AG ou legal), quem o criou e com que perfil. A Direção cria, edita e apaga prazos das duas áreas; a Mesa da AG só os da AG; o Colaborador recebe 403. Há um teste para cada caso, e um teste RLS confirma o isolamento por associação.
- `GET /api/calendario` devolve os prazos à mão com o filtro por perfil de `perfis-permissoes.md`: a Direção vê tudo, a Mesa da AG vê os da AG, o Colaborador não os vê.
- A tarefa diária envia alertas 30, 15 e 7 dias antes: os da AG para a Mesa da AG, os legais para a Direção. Correr duas vezes no mesmo dia não repete emails (teste com a data simulada).

**Dependências:** AS-11 e AS-16.
**Fica fora:** prazos repetidos (todos os anos) e anexos.

### AS-23 · Calendário: criar, editar e apagar prazos (B4)
Como Mesa da AG, quero criar um prazo no calendário, para ser avisada antes dele.

**Critérios de aceitação**
- B4 tem "Novo prazo" para quem pode criar. O formulário pede descrição, data e área (a Mesa da AG só vê a área AG). O prazo aparece no dia certo, com a cor da urgência.
- Ao abrir um prazo à mão, B4 mostra quem o criou e com que perfil, e deixa editar ou apagar (com confirmação) a quem tem permissão. Para quem não tem, não aparecem os botões.
- Erros do servidor aparecem no formulário. Há testes do cliente para criar, editar, apagar e para o Colaborador sem botão.

**Dependências:** AS-22.
**Fica fora:** arrastar prazos entre dias.

### AS-24 · Painel de próximos prazos (B1, B2, B3)
Como Direção, quero ver no painel os próximos prazos, sejam dos eventos ou inseridos à mão, para saber o que tratar primeiro.

**Critérios de aceitação**
- "Próximos prazos" em B1 e B3 junta as tarefas dos eventos e os prazos à mão que o perfil pode ver, ordenados por data, com a etiqueta de dias e de urgência. Cada linha abre o evento ou o prazo no calendário.
- B2 (Mesa da AG) passa a ter os próximos prazos da AG e os contadores de prazos nos próximos 30 dias.
- Os dados vêm de um único pedido ao servidor por painel, com testes no servidor e no cliente.

**Dependências:** AS-22.
**Fica fora:** blocos de sócios e documentos nos painéis e as notificações na app (B15).

### AS-25 · Convocatórias da AG (servidor)
Como Mesa da AG, quero preparar a convocatória da AG, para saber a quem a enviar e até quando.

**Critérios de aceitação**
- Uma convocatória tem órgão (Assembleia Geral), data, hora, local e ordem de trabalhos (lista de pontos), e guarda-se como rascunho com quem a criou. A Direção e a Mesa da AG criam, editam e consultam; o Colaborador recebe 403. Teste RLS de isolamento por associação.
- A resposta traz o número de sócios com direito a voto, calculado com a regra de quota já existente (`socio_com_voto`), e a data "enviar até" = data da AG menos a antecedência dos estatutos.
- A antecedência fica na associação (8 dias na seed) e pode ser alterada pela Direção e pela Mesa da AG, com validação (número inteiro de 1 a 60 dias).

**Dependências:** AS-18 e AS-19.
**Fica fora:** envio por email, gerar PDF e outros órgãos além da AG.

### AS-26 · Convocatórias (B12)
Como Mesa da AG, quero escrever a convocatória e ver como fica, para a enviar sem erros.

**Critérios de aceitação**
- B12 segue o mockup: formulário, pré-visualização ao vivo com o nome da associação, o número de sócios com direito a voto e "Os estatutos exigem N dias de antecedência · enviar até …". Não há botão "Enviar por email".
- A Direção abre B12 no separador "Convocatórias" de Sócios e quotas; a Mesa da AG abre-o em "Assembleia Geral". O Colaborador não tem acesso.
- B12 lista as convocatórias guardadas e deixa abrir cada uma. Há testes do cliente para guardar, pré-visualizar e para os erros do servidor.

**Dependências:** AS-25.
**Fica fora:** envio por email e impressão em PDF.

### AS-27 · Integração e ensaio
Como João, quero ensaiar a apresentação de ponta a ponta, para nada falhar a 10 dez.

**Critérios de aceitação**
- Todos os testes passam com base de dados (Docker), além de lint e build.
- O Supabase remoto tem as migrations e os dados de exemplo verificados, e a tarefa de alertas corre no GitHub sem falhar.
- Ensaio no browser, em modo de entrega, com o guião da apresentação: entrar, convidar, criar a festa e tratar a checklist, inserir um prazo, ver o painel e o calendário, registar uma quota e preparar a convocatória.

**Dependências:** AS-21 a AS-26.

## Fica fora do sprint
Envio de convocatórias por email, notificações na app (B15), Stripe, burocracias, câmara, administração e telemóvel.
