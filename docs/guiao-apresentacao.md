# AssocIA: guião da apresentação (10 dez 2026)

## Antes de começar

- [ ] `.env` com o Supabase remoto, `MODO_ENTREGA=true`, `URL_CLIENTE`, `RESEND_API_KEY` e `EMAIL_REMETENTE`
- [ ] Email para o convite escolhido (aceite pelo Resend e que não seja já membro)
- [ ] "Festa com 3 DJs" com as 10 tarefas marcadas como tratadas
- [ ] `npm run dev` a correr
- [ ] **Janela normal:** entrar como Inês Martins (`ines.martins@exemplo.pt`)
- [ ] **Janela privada:** vazia, para a pessoa convidada
- [ ] Caixa de email aberta num separador
- [ ] Terminal aberto na pasta do projeto

A password das contas de exemplo é a que escolheste ao carregar a seed remota. Não a escrevas neste ficheiro.

## Guião

### 1. Entrar (Inês, Direção)
**Fazer:** mostrar o painel.
**Ver:** Painel da Direção. Documentos, Tesouraria, Burocracias, Assistente e Definições com "breve".
**Dizer:** "Pequenas associações geridas por voluntários falham prazos porque a informação está espalhada. Cada pessoa vê aqui o que é do seu perfil."

### 2. Convidar (Inês)
**Fazer:** "Utilizadores e perfis", escrever o email, escolher **Mesa da AG**, "Enviar convite".
**Ver:** "Convite enviado para …"

### 3. Aceitar o convite (janela privada)
**Fazer:** abrir o link do email na janela privada, preencher o nome, escolher a password, aceitar os termos e "Criar conta e aceitar convite". O convite é aceite sozinho.
**Ver:** Painel da Mesa da AG.
**Dizer:** "Quando a direção muda, a pessoa nova entra com o seu perfil e o conhecimento fica."

### 4. Criar a festa (Inês)
**Fazer:** "Eventos e licenças", "Novo evento":

| Campo | Valor |
|---|---|
| Tipo | Festa ou baile com música |
| Local | Mercado Municipal do Sardoal |
| Concelho | Sardoal |
| Início | 30 jan 2027, 22:00 |
| Fim | 31 jan 2027, 04:00 |
| Lotação | 300 |
| Inclui | Música gravada, Venda de bebidas, Espaço municipal |

**Ver:** checklist com 10 tarefas.
**Dizer:** "A associação descreve o evento e recebe o que tem de pedir, a quem e até quando."

### 5. Tratar a checklist (Inês)
**Fazer:** abrir o evento e marcar a **licença especial de ruído** como tratada.
**Ver:** prazo "até 15 jan", "Tratada por Inês Martins (Direção)", "1 de 10 tratadas".
**Dizer:** "Cada regra tem fonte e data de verificação. Quando não há certeza, a aplicação diz a quem perguntar. Fica registado quem tratou."

### 6. Inserir um prazo (Mesa, janela privada)
**Fazer:** "Calendário", "Novo prazo": área **AG**, data **17 dez 2026**, "Criar prazo".
**Ver:** prazo no calendário, "Urgente · em 7 dias".

### 7. Painel (Mesa)
**Fazer:** abrir "Painel".
**Ver:** o prazo em "Próximos prazos da AG".

### 8. Alerta por email (terminal)

```powershell
npm run alertas
```

**Ver:** pelo menos 1 enviado e 0 falhas. Abrir o email recebido.
**Dizer:** "Todos os dias a aplicação avisa 30, 15 e 7 dias antes. Aqui corro a tarefa à mão."

### 9. Registar uma quota (Inês)
**Fazer:** "Sócios e quotas", "Quotas", "Registar pagamento" num sócio em atraso.
**Ver:** "Pagamento de … registado" e menos um em atraso. "Enviar lembrete" aparece como "breve".

### 10. Convocatória (Mesa)
**Fazer:** "Assembleia Geral": data **9 jan 2027**, **21:00**, "Sede da associação", dois pontos ("Aprovação da ata anterior" e "Outros assuntos"), "Guardar rascunho".
**Ver:** pré-visualização ao vivo, sócios com direito a voto, "enviar até 1 jan", rascunho na lista.
**Número de votantes:** 73. Se registaste um pagamento no ensaio de 9 dez, 74.
**Dizer:** "Os votantes são calculados pelas quotas em dia. O sócio que pagou há pouco já conta."

### 11. Fecho (Inês)
**Fazer:** "Sócios e quotas", "Convocatórias".
**Ver:** o rascunho criado pela Mesa da AG.
**Dizer:** "A seguir: leitura de documentos por IA, envio das convocatórias, burocracias e a página das câmaras. Na IA, a regra é que ela propõe e a pessoa decide."

## Se algo falhar

| Problema | O que fazer |
|---|---|
| O email do convite não chega ou dá erro | Na janela privada, entrar como Rui Fernandes (Mesa da AG), com a mesma password. Seguir do passo 6 |
| `npm run alertas` envia 0 | Se entraste como Rui, é o esperado: os emails de exemplo são ignorados. Explicar o alerta sem o mostrar |
| Já correste o alerta para esse prazo | Só envia uma vez. Criar outro prazo para a mesma data |
| Sem internet | `npx supabase start`, variáveis locais no `.env`, `npm run dev`. Não há emails |

## Não prometer

- A convocatória ainda **não se envia** por email.
- As regras do Sardoal vêm dos requerimentos da câmara. **Não foram validadas por ela.**
- A leitura de documentos por IA existe, mas **não se mostra** nesta apresentação.

## Ensaio de 9 dez

- Enviar o convite, confirmar que o email chega e **cancelá-lo sem aceitar**. Um membro aceite não se remove na app.
- Fazer os passos 6, 7 e 10 como Rui Fernandes e apagar no fim o prazo criado.
- O evento, o pagamento e a convocatória do ensaio ficam no remoto. A 10 dez haverá dois de cada: mostrar o criado na hora.
- Se a apresentação mudar de dia, o prazo do passo 6 tem de ficar exatamente 7 dias depois.
