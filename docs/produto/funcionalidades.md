# Funcionalidades

## Proposta de valor
- Todos os prazos, licenças e obrigações legais num só sítio, com avisos antes de cada prazo.
- Menos tempo em papelada e nenhum apoio perdido. O conhecimento passa entre direções.

## As 3 funcionalidades principais

### 1. Calendário de obrigações com IA
A IA lê o plano de atividades e as atas e propõe prazos e eventos, com o trecho do documento de onde tirou cada proposta. Um utilizador com permissão confirma, edita ou rejeita. Só depois entra no calendário. Datas inferidas (por exemplo "até ao final de janeiro") aparecem com o aviso "verifique". Também se podem inserir prazos à mão no calendário, com quem os criou; geram alertas como os outros.

### 2. Checklist de licenças por evento
- **Entradas:** tipo de evento, local, datas, horário, lotação e o que inclui (música ao vivo, DJ, venda de bebidas ou comida, palco, via pública).
- **Saída:** o que tratar, com quem e até quando, agrupado por entidade.
- Cada regra mostra fonte e data de verificação.
- Casos ambíguos aparecem como "Enquadramento a confirmar", com a indicação "Quem perguntar".
- Segue regras fixas (tipo de evento × concelho). **A IA não decide licenças.**
- Nas tarefas da câmara, mostra o modelo do pedido para descarregar e para onde o enviar. A associação preenche o modelo fora da app, envia-o do seu email e marca a tarefa como tratada.
- Os documentos que o modelo da câmara manda juntar (seguro, SPA, Audiogest, comunicação à IGAC…) aparecem como tarefas das respetivas entidades, com o prazo do requerimento a que se juntam.
- Cada tarefa tratada regista quem a tratou e com que perfil.

### 3. Gestão de sócios
Fichas, quotas (registar pagamentos, lembretes), convocatórias da AG e lista de sócios com direito a voto (quota em dia). A tesouraria aparece nos menus como "em breve".

## Funcionalidades de suporte (entram no MVP)
- Perfis e contas pessoais com convite por email; administração da conta passável.
- Alertas por email 30, 15 e 7 dias antes do prazo. Prazos legais e quotas vão para a Direção; AG e documentos para a Mesa da AG; eventos para a Direção e os Colaboradores.
- Repositório de documentos, com quem carregou cada um.
- Burocracias: RCBE, IPDJ/RNAJ e PAJ, mandato com linha temporal, relatório do apoio municipal.
- Convocatórias da AG: destinatários calculados, antecedência dos estatutos, pré-visualização.
- Modelos e regras por concelho, com conta gratuita da câmara (ver "Câmara municipal"). Se a câmara não aderir, a equipa AssocIA carrega os modelos e mantém as regras, marcadas "verificadas pela equipa AssocIA".
- Notificações na app: IA, câmara, prazos, atividade e sistema.
- Definições e subscrição: plano, renovação, pagamento, recibos de teste, exportação de dados (RGPD) e eliminação da conta.

## Fases seguintes (fora do MVP)
Assistente de perguntas (RAG, cita sempre a fonte, responde "não sei, pergunte à câmara" quando não tem resposta); passagem de testemunho; modelos de documentos internos da associação (ata, convocatória, plano de atividades, relatório de contas, parecer do conselho fiscal); preencher os modelos da câmara com os dados da associação e do evento; tesouraria; MB Way e Multibanco; sócios menores; mais concelhos.

## Câmara municipal (no MVP)
- **As regras do concelho são os modelos da câmara.** A câmara carrega na sua conta, em branco (Word ou PDF), os modelos dos pedidos que as associações lhe fazem: requerimentos (recinto, ruído, provas desportivas…), formulários de apoio ao associativismo e minutas de cartas (cedência de espaço, cedência de material, isenção de taxas).
- Todas as associações do concelho veem e descarregam os modelos publicados pela sua câmara.
- Cada modelo tem uma ficha: para que serve (etiqueta: música gravada, música ao vivo, ruído, recinto ou divertimento público, cedência de espaço, cedência de material, isenção de taxas, venda de bebidas e comida, via pública, provas desportivas, apoio ao associativismo), quando se aplica (características do evento), antecedência (tal como o modelo a escreve, em dias corridos ou úteis), para onde enviar (email ou balcão), documentos a juntar, taxa, fonte e data de verificação.
- A IA lê o modelo carregado e propõe a ficha, com o trecho de origem de cada campo. A câmara confirma, edita ou rejeita. Os modelos vão em branco, por isso não levam dados pessoais à IA.
- A câmara mantém também os contactos por assunto (para onde enviar cada pedido).
- Ao substituir um modelo, as associações passam a ver a versão nova, com a data. A anterior fica no histórico.
- Ao publicar, mostra o impacto (por exemplo, "3 associações com 4 eventos afetados").
- As regras nacionais (IGAC, SPA, Audiogest, seguro RC, RCBE, IPDJ, RNAJ) são mantidas pela equipa AssocIA e só têm leitura para a câmara.

## Administração AssocIA (uso interno)
Painel (associações ativas, experimentais, câmaras, receita anual recorrente); contas (filtros, validar ou recusar pedidos de conta municipal); concelhos (estado das regras, lista de espera); regras de concelhos sem conta municipal; base verificada nacional.

## Princípios que o produto mostra
1. **A IA propõe, as pessoas decidem:** etiqueta própria, trecho de origem, Confirmar, Editar, Rejeitar.
2. **Cada regra tem fonte e data.** Exemplo: "Fonte: regra do concelho · verificada a 12 set 2026".
3. **Ambiguidade assinalada:** "Enquadramento a confirmar" e "Quem perguntar: …".
4. **Urgência por cor:** urgente (menos de 15 dias), próximo, distante.
5. **Rasto de quem fez o quê:** nome e perfil em cada ação.
6. **Transparência sobre a IA** (AI Act).
7. **Conhecimento em camadas:** base verificada; pesquisa de IA limitada a sites oficiais e marcada "não verificado"; quando nada responde, "não sei, pergunte à câmara ou à junta".
