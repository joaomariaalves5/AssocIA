# Ensaio e guião da apresentação (AS-27)

Apresentação a 10 dez 2026, no portátil, com `npm run dev`, `MODO_ENTREGA=true` e o Supabase remoto.

## Preparação (9 dez)

1. Ter em `master` a versão com as correções da AS-27. A tarefa do GitHub corre o código de `master`.
2. No `.env`: variáveis do Supabase remoto, `MODO_ENTREGA=true`, `URL_CLIENTE`, `RESEND_API_KEY` e `EMAIL_REMETENTE`.
3. Escolher o email que vai receber o convite e o alerta. Tem de ser um endereço verdadeiro que o Resend aceite (sem domínio verificado, só o da própria conta Resend) e que ainda não seja membro da associação. Os emails da seed (`exemplo.pt`, `example.org`) não recebem alertas: a tarefa conta-os como ignorados.
4. `npm run dev` e entrar como Inês Martins (`ines.martins@exemplo.pt`, com a password escolhida ao carregar a seed remota).
5. Na "Festa com 3 DJs" (31 out, já passada), marcar as 10 tarefas como tratadas, para o painel não abrir com tarefas atrasadas.
6. O convite pendente da seed expira a 4 dez. Aparece como expirado e não impede nada.
7. Em GitHub, Actions, "Alertas por email": confirmar que a última execução passou.

## Guião

| # | Quem | Passo | O que se deve ver |
|---|---|---|---|
| 1 | Inês (Direção) | Entrar | Painel da Direção; Documentos, Tesouraria, Burocracias, Assistente e Definições com "breve" |
| 2 | Inês | Utilizadores e perfis: convidar o email escolhido como Mesa da AG | "Convite enviado para …" |
| 3 | Pessoa convidada (janela privada) | Abrir o link do email, preencher nome, password e termos, "Criar conta e aceitar convite" | Painel da Mesa da AG |
| 4 | Inês | Eventos e licenças, "Novo evento": festa ou baile com música, Mercado Municipal do Sardoal, Sardoal, 30 jan 2027 22:00 a 31 jan 2027 04:00, 300 pessoas, música gravada, venda de bebidas e espaço municipal | Checklist com 10 tarefas e prazo a 15 jan |
| 5 | Inês | Abrir a checklist e marcar a licença especial de ruído como tratada | "Tratada por Inês Martins (Direção)" e "1 de 10 tratadas" |
| 6 | Pessoa convidada (Mesa) | Calendário, "Novo prazo": área AG, 17 dez 2026 (7 dias depois de 10 dez) | Prazo no calendário, "Urgente · em 7 dias" |
| 7 | Pessoa convidada | Painel | O prazo em "Próximos prazos da AG" |
| 8 | Terminal | `npm run alertas` | Pelo menos 1 enviado, 0 falhas; email na caixa da pessoa convidada |
| 9 | Inês | Sócios e quotas, "Quotas": registar o pagamento de um sócio em atraso | "Pagamento de … registado"; menos um em atraso; "Enviar lembrete" desativado com "breve" |
| 10 | Pessoa convidada | Assembleia Geral: data 9 jan 2027, 21:00, sede da associação, dois pontos, "Guardar rascunho" | Pré-visualização ao vivo, 73 sócios com direito a voto (com a quota do passo 9), "enviar até 1 jan", rascunho na lista |
| 11 | Inês | Sócios e quotas, "Convocatórias" | O mesmo rascunho, criado pela Mesa da AG |

Se a apresentação mudar de dia, o prazo do passo 6 tem de ficar exatamente 30, 15 ou 7 dias depois desse dia.

O passo 8 só envia uma vez por prazo e pessoa. Para repetir, criar outro prazo.

### Ensaio de 9 dez no remoto

- **Não aceitar o convite.** Um membro aceite não se remove na app, e o passo 2 passaria a dar "já é membro" a 10 dez. Enviar o convite, confirmar que o email chega e cancelá-lo.
- Os passos 3 e 8 ficam sem ensaio no remoto. Nos passos 6, 7 e 10, entrar como Rui Fernandes (Mesa da AG) e apagar no fim o prazo criado.
- O evento, o pagamento e a convocatória do ensaio ficam no remoto. A 10 dez, os sócios com direito a voto passam a 74.

## Plano B (sem internet)

Supabase local (`npx supabase start`), com as variáveis locais no `.env`. Não há envio de email: o convite e o alerta mostram-se por explicação. A base local tem dados de testes antigos; `npx supabase db reset` limpa-os (apaga tudo o que lá está), seguido de `npm run seed:checklists`.

## Resultado do ensaio de 28 nov 2026

Feito no browser, em modo de entrega, contra o Supabase local, com envio de email simulado.

| Passo | Resultado |
|---|---|
| Entrar, menu "breve", `/documentos` aberto pelo endereço | OK |
| Convidar, criar conta e aceitar | OK (email simulado) |
| Criar a festa, 10 tarefas, tratar uma | OK |
| Prazo à mão: criar (Mesa), editar e apagar (Direção) | OK |
| Painéis da Direção, Mesa da AG e Colaborador; calendário | OK |
| Registar quota; lembrete desativado | OK (72 para 73 votantes) |
| Convocatória: guardar, lista, Direção e Mesa; Colaborador sem acesso | OK |
| B12, calendário e painel da Mesa a 375 px | OK depois da correção em B12 |
| `npm run alertas` | OK depois da correção: 0 enviados, 2 ignorados, 0 falhas |

Corrigido na AS-27:
- Os alertas tentavam enviar para os emails fictícios da seed, o que fazia a tarefa falhar. Agora são ignorados.
- Em B12, no telemóvel, o botão "Retirar" saía do cartão.

Por fazer, não bloqueante:
- (Resolvido a 9 dez) O convite tem agora o seu próprio formulário de conta no ecrã A9, com o email fixo e sem os passos do registo de associação.

Por experimentar: envio real de email (convite e alerta) e o guião contra o Supabase remoto.
