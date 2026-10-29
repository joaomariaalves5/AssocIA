# Funcionalidades

## Proposta de valor
- Todos os prazos, licenças e obrigações legais num só sítio, com avisos antes de cada prazo.
- Menos tempo em papelada e nenhum apoio perdido. O conhecimento passa entre direções.

## As 3 funcionalidades principais

### 1. Calendário de obrigações com IA
A IA lê o plano de atividades e as atas e propõe prazos e eventos, com o trecho do documento de onde tirou cada proposta. Um utilizador com permissão confirma, edita ou rejeita. Só depois entra no calendário. Datas inferidas (por exemplo "até ao final de janeiro") aparecem com o aviso "verifique".

### 2. Checklist de licenças por evento
- **Entradas:** tipo de evento, local, datas, horário, lotação e o que inclui (música ao vivo, DJ, venda de bebidas ou comida, palco, via pública).
- **Saída:** o que tratar, com quem e até quando, agrupado por entidade.
- Cada regra mostra fonte e data de verificação.
- Casos ambíguos aparecem como "Enquadramento a confirmar", com a indicação "Quem perguntar".
- Segue regras fixas (tipo de evento × concelho). **A IA não decide licenças.**
- Cada tarefa tratada regista quem a tratou e com que perfil.

### 3. Gestão de sócios
Fichas, quotas (registar pagamentos, lembretes), convocatórias da AG e lista de sócios com direito a voto (quota em dia). A tesouraria aparece nos menus como "em breve".

## Funcionalidades de suporte (entram no MVP)
- Perfis e contas pessoais com convite por email; administração da conta passável.
- Alertas por email 30, 15 e 7 dias antes do prazo. Prazos legais e quotas vão para a Direção; AG e documentos para a Mesa da AG; eventos para a Direção e os Colaboradores.
- Repositório de documentos, com quem carregou cada um.
- Burocracias: RCBE, IPDJ/RNAJ e PAJ, mandato com linha temporal, relatório do apoio municipal.
- Convocatórias da AG: destinatários calculados, antecedência dos estatutos, pré-visualização.
- Regras por concelho, com conta gratuita da câmara. Se a câmara não aderir, a equipa AssocIA mantém a base, marcada "verificadas pela equipa AssocIA".
- Notificações na app: IA, câmara, prazos, atividade e sistema.
- Definições e subscrição: plano, renovação, pagamento, recibos de teste, exportação de dados (RGPD) e eliminação da conta.

## Fases seguintes (fora do MVP)
Assistente de perguntas (RAG, cita sempre a fonte, responde "não sei, pergunte à câmara" quando não tem resposta); passagem de testemunho; modelos de documentos; tesouraria; MB Way e Multibanco; sócios menores; mais concelhos.

## Câmara municipal (no MVP)
- Uma única página com 8 categorias: música gravada (DJ); música ao vivo; licença especial de ruído; divertimento público em recinto improvisado; cedência de espaços municipais; venda de bebidas e comida; ocupação da via pública; comunicação prévia de espetáculos.
- Cada categoria tem antecedência, onde se pede, documentos, taxa, fonte, nota para as associações e, opcionalmente, um PDF.
- Ao publicar, mostra o impacto (por exemplo, "3 associações com 4 eventos afetados").
- As regras nacionais (IGAC, SPA, PassMúsica, seguro RC, RCBE, IPDJ, RNAJ) são mantidas pela equipa AssocIA e só têm leitura para a câmara.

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
