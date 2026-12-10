# Teste passo a passo de todas as funcionalidades do MVP

Para fazer a 9 dez 2026 (ensaio) e antes de 10 dez. Marca cada passo com [x] e anota o que falhar.

Contas de exemplo (todas com a password que escolheste ao carregar a seed remota):
- Inês Martins, Direção e administradora: `ines.martins@exemplo.pt`
- Rui Fernandes, Mesa da AG: `rui.fernandes@exemplo.pt`
- Marta Sousa, Colaboradora: `marta.sousa@exemplo.pt`

Os emails `@exemplo.pt` nunca recebem emails reais. Para testar o email a sério precisas de um endereço teu (aceite pelo Resend, ver passo 0.3).

**Atenção ao remoto:** tudo o que criares no Supabase remoto fica lá. Apaga no fim o que for de teste (prazo, evento). Um convite aceite não se remove na app: no remoto, cancela o convite em vez de o aceitar, e faz o teste completo do convite no Supabase local.

---

## 0. Preparação

- [ ] 0.1 `.env` com o Supabase (remoto ou local), `MODO_ENTREGA=true`, `URL_CLIENTE`, `RESEND_API_KEY` e `EMAIL_REMETENTE`.
- [ ] 0.2 Terminal na pasta do projeto:
  ```powershell
  npm run dev
  ```
  Abre o endereço do cliente que o terminal indicar. Sem erros no terminal.
- [ ] 0.3 Escolhe o email para testes reais: um endereço teu que o Resend aceite (sem domínio verificado, só o email da própria conta Resend) e que ainda não seja membro da associação.
- [ ] 0.4 Janela normal para a Inês, janela privada para a pessoa convidada. Caixa do email teu aberta.
- [ ] 0.5 Antes de testar tarefas: na "Festa com 3 DJs" da seed, marca as 10 tarefas como tratadas (para o painel não abrir com atrasadas).

---

## 1. Acesso e conta

| # | Passo | O que deve acontecer |
|---|---|---|
| 1.1 | Abre a página inicial (sem sessão) | Página inicial com acesso a "Entrar" e "Criar conta" |
| 1.2 | Entrar com password errada | Mensagem de erro em português, sem entrar |
| 1.3 | Entrar como Inês | Painel da Direção |
| 1.4 | Sair e "Recuperar password" com o email da Inês | Mensagem de email enviado (o email `@exemplo.pt` não chega a ninguém: só se testa o ecrã) |
| 1.5 | Aceder a um endereço interno (por exemplo o calendário) sem sessão | Redireciona para "Entrar" |

## 2. Registo de uma associação nova (melhor no Supabase local)

| # | Passo | O que deve acontecer |
|---|---|---|
| 2.1 | "Criar conta" com um email teu novo | Conta criada; segue para a configuração |
| 2.2 | Passo 1, associação: nome, NIF, concelho, início e duração do mandato | NIF inválido é recusado; datas coerentes |
| 2.3 | Passo 2, plano: Normal (200 €/ano) e Premium (300 €/ano) | Preços e perfis vêm da base de dados; mês grátis |
| 2.4 | Passo 3, equipa: "Convidar mais tarde e concluir" | Associação criada como "experimental" durante 1 mês; entras no Painel da Direção. **Não há passo de pagamento** (é de fev–mai 2027) |

## 3. Menus e modo de entrega

| # | Passo | O que deve acontecer |
|---|---|---|
| 3.1 | Como Inês, ver o menu | Painel, Calendário, Eventos e licenças, Sócios e quotas, Utilizadores e perfis abrem. Documentos, Tesouraria, Burocracias, Assistente e Definições com a etiqueta "breve" e não abrem |
| 3.2 | Escrever à mão o endereço de Documentos | "Este ecrã ainda não está disponível" |
| 3.3 | Como Rui (Mesa da AG) | Menu reduzido: Painel, Calendário, Assembleia Geral, Sócios (só leitura) |
| 3.4 | Como Marta (Colaboradora) | Menu: Painel, Calendário, Eventos e licenças, Sócios (só leitura) |

## 4. Convites e perfis (Utilizadores e perfis)

| # | Passo | O que deve acontecer |
|---|---|---|
| 4.1 | Inês, Utilizadores e perfis: ver a lista | Os 6 utilizadores da seed, cada um com os seus perfis |
| 4.2 | Convidar o email teu como **Mesa da AG** | "Convite enviado para …" |
| 4.3 | Convidar o mesmo email outra vez | Aviso de que já há convite pendente |
| 4.4 | Convidar `ines.martins@exemplo.pt` | Recusado: já é membro |
| 4.5 | Abrir o email do convite na janela privada | Link com o nome da associação e o perfil |
| 4.6 | No ecrã do convite, preencher nome, password e termos e "Criar conta e aceitar convite" (**só no local**; no remoto cancela o convite) | O email vem fixo; a conta é criada e o convite aceito sozinho; Painel da Mesa da AG |
| 4.7 | Como Marta ou Rui, abrir Utilizadores e perfis (endereço à mão) | Sem acesso (403 ou ecrã bloqueado) |

## 5. Eventos e checklist de licenças

| # | Passo | O que deve acontecer |
|---|---|---|
| 5.1 | Inês, Eventos e licenças: ver a lista | Eventos da seed com o estado das tarefas |
| 5.2 | "Novo evento": festa ou baile com música, Mercado Municipal do Sardoal, concelho Sardoal, 30 jan 2027 22:00 a 31 jan 2027 04:00, lotação 300, música gravada, venda de bebidas, espaço municipal | Checklist com 10 tarefas e prazo crítico a 15 jan |
| 5.3 | Ver as tarefas por entidade | Câmara, IGAC, SPA, Audiogest e Seguradora; cada regra com fonte e data de verificação |
| 5.4 | Procurar um caso ambíguo (licença de recinto) | "Enquadramento a confirmar" e "Quem perguntar" |
| 5.5 | Marcar a licença especial de ruído como tratada | "Tratada por Inês Martins (Direção)" e "1 de 10 tratadas" |
| 5.6 | Como Marta (Colaboradora), abrir o mesmo evento e tratar outra tarefa | Fica "Tratada por Marta Sousa (Colaboradora)" |
| 5.7 | Como Marta, tentar criar um evento | Sem botão "Novo evento" (só a Direção cria) |
| 5.8 | Como Rui (Mesa da AG), abrir Eventos (endereço à mão) | Sem acesso |
| 5.9 | Criar eventos dos outros tipos: concerto, feira, atividade desportiva, outro | Checklist coerente com o tipo; sem erros. (Só se mostrar na apresentação o que testares aqui) |
| 5.10 | Editar o evento (mudar a data) | Tarefas e prazos recalculados |
| 5.11 | Evento com data já passada | Tarefas em atraso aparecem como atrasadas, não desaparecem |

## 6. Calendário e prazos à mão

| # | Passo | O que deve acontecer |
|---|---|---|
| 6.1 | Inês, Calendário | Tarefas dos eventos; cores por urgência (urgente < 15 dias, próximo, distante) |
| 6.2 | "Novo prazo": área **Legal**, uma data a 30 dias, descrição | Aparece no dia certo; ao abrir mostra quem criou e com que perfil |
| 6.3 | Editar o prazo; depois apagar (com confirmação) | Alterações refletidas; apagar pede confirmação |
| 6.4 | Como Rui: "Novo prazo" | Só a área **AG** está disponível |
| 6.5 | Como Rui: abrir um prazo legal criado pela Inês | Sem botões de editar nem apagar |
| 6.6 | Como Marta: Calendário | Só os prazos dos eventos; sem "Novo prazo" |
| 6.7 | Como Rui, criar um prazo AG a 7 dias a partir do dia da apresentação (17 dez 2026 para 10 dez) | "Urgente · em 7 dias" |
| 6.8 | Em modo de entrega, o calendário não mostra prazos de documentos | Nada de "Documento: …" |

## 7. Painéis

| # | Passo | O que deve acontecer |
|---|---|---|
| 7.1 | Painel da Direção | Máximo de 5 próximos prazos (tarefas e prazos à mão), com dias e urgência; contadores a 30 dias |
| 7.2 | Clicar numa linha | Abre o evento ou o prazo |
| 7.3 | Painel da Mesa da AG | O prazo do passo 6.7 em "Próximos prazos da AG" |
| 7.4 | Painel do Colaborador | As tarefas dos eventos |

## 8. Sócios e quotas

| # | Passo | O que deve acontecer |
|---|---|---|
| 8.1 | Inês, Sócios e quotas: lista | 84 sócios; pesquisa por nome e número; filtro "com direito a voto" |
| 8.2 | Abrir uma ficha | Dados do sócio e estado da quota do mandato atual |
| 8.3 | Criar um sócio novo (`data_entrada` obrigatória) | Aparece na lista; email só com domínios fictícios |
| 8.4 | Editar um sócio e torná-lo inativo | Fica inativo, não se apaga |
| 8.5 | Quotas: registar o pagamento de um sócio em atraso | "Pagamento de … registado"; menos um em atraso; votantes sobem em 1 (73 na seed do guião) |
| 8.6 | Quotas: o valor do pagamento | Vem do servidor (10,00 €), não editável no pagamento |
| 8.7 | Tentar alterar o mandato com pagamentos | Só aceita data de início >= fim do mandato atual (abre novo mandato) |
| 8.8 | "Enviar lembrete" | Desativado com "breve" |
| 8.9 | Como Rui e como Marta: Sócios | Leitura. Sem criar/editar, sem Quotas (403) |

## 9. Convocatórias da AG

| # | Passo | O que deve acontecer |
|---|---|---|
| 9.1 | Como Rui, "Assembleia Geral" | Formulário e lista de convocatórias |
| 9.2 | Data 9 jan 2027, 21:00, "Sede da associação", dois pontos na ordem de trabalhos | Pré-visualização ao vivo com o nome da associação |
| 9.3 | Ver votantes e "enviar até" | Nº de sócios com direito a voto e "enviar até 1 jan" (8 dias de antecedência na seed) |
| 9.4 | Mudar a antecedência para 10 e para 0 ou 61 | 10 aceite e a data muda; 0 e 61 recusados |
| 9.5 | "Guardar rascunho" | Aparece na lista; **não há botão "Enviar por email"** |
| 9.6 | Abrir o rascunho guardado e editar | Edição guardada |
| 9.7 | Como Inês: Sócios e quotas, "Convocatórias" | Vê o mesmo rascunho |
| 9.8 | Como Marta, abrir convocatórias (endereço à mão) | Sem acesso |
| 9.9 | Versão de telemóvel (largura 375 px): retirar um ponto da ordem de trabalhos | O botão "Retirar" fica dentro do cartão |

## 10. Alertas por email

Os alertas enviam 30, 15 e 7 dias antes do prazo. Só uma vez por prazo e por pessoa. Os da AG vão para a Mesa da AG, os legais para a Direção, os dos eventos para a Direção e os Colaboradores.

| # | Passo | O que deve acontecer |
|---|---|---|
| 10.1 | Garante um prazo que **hoje** esteja a 30, 15 ou 7 dias, atribuído a uma pessoa com o **teu email real** (Mesa da AG para prazos AG) | Só assim há algo para enviar |
| 10.2 | No terminal: `npm run alertas` | Linha final `Alertas: N enviados, … 0 falhas, 0 reservas por limpar`, com N pelo menos 1 |
| 10.3 | Abrir o email na tua caixa | Assunto e corpo em português, com o prazo, os dias que faltam e link para a aplicação |
| 10.4 | Correr `npm run alertas` outra vez | 0 enviados (não repete) |
| 10.5 | Só com emails da seed (`@exemplo.pt`) | 0 enviados, N ignorados, 0 falhas (é o esperado) |
| 10.6 | GitHub, Actions, "Alertas por email": "Run workflow" | Execução verde. No registo, a linha `Alertas: …` |
| 10.7 | Confirmar as execuções diárias | Verdes (a de 8 dez passou, com 0 enviados porque nada vencia nesse dia) |

Estado conhecido: a tarefa corre no GitHub todos os dias sem falhas, mas **um envio real de alerta para uma caixa de email ainda não foi provado**. O passo 10.2 e 10.3 é o teste que falta.

## 11. Permissões (resumo a confirmar)

| Ação | Inês (Direção) | Rui (Mesa da AG) | Marta (Colaboradora) |
|---|---|---|---|
| Criar evento | Sim | Não | Não |
| Tratar tarefas de eventos | Sim | Não | Sim |
| Criar prazo legal | Sim | Não | Não |
| Criar prazo AG | Sim | Sim | Não |
| Criar/editar sócios | Sim | Não | Não |
| Registar quotas | Sim | Não | Não |
| Convocatórias | Sim | Sim | Não |
| Utilizadores e perfis | Sim | Não | Não |

Teste cada "Não" também diretamente pelo endereço, não só pelo botão: o servidor tem de recusar.

## 12. Isolamento entre associações (melhor no local)

- [ ] 12.1 Com a associação criada no passo 2, confirmar que **não** vês os eventos, sócios nem prazos da Estímulo.
- [ ] 12.2 Nos testes automáticos: `npm test` (precisa de Docker para os testes de RLS).

## 13. Estado do projeto (testes automáticos)

```powershell
npm test
```
```powershell
npm run lint
```
```powershell
npm run build
```

- [ ] Esperado: cerca de 1243 testes a passar; lint e build sem erros (o aviso de chunk acima de 500 kB é conhecido).

## 14. Não mostrar na apresentação

- Envio da convocatória por email (não existe).
- Documentos e leitura com IA e o lembrete de quota (escondidos: "breve").
- Pagamento Stripe, burocracias, página da câmara, administração, versão de telemóvel dedicada.
- As regras do Sardoal vêm dos requerimentos da câmara e **não foram validadas por ela**.

## 15. No fim

- [ ] Apagar os prazos e os eventos de teste do remoto.
- [ ] Cancelar convites pendentes de teste.
- [ ] Voltar a marcar as tarefas da "Festa com 3 DJs" como tratadas, se as mexeste.
- [ ] Confirmar `MODO_ENTREGA=true` no `.env` antes de apresentar.
