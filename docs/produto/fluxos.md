# Fluxos de utilização

Cada fluxo indica os ecrãs pela numeração de `ecras.md` (por exemplo, B7 é "Novo evento"). Os nomes de pessoas são os dados de exemplo de `arquitetura-e-dados.md`.

## Fluxo 1: organizar a festa no mercado municipal (caso de uso principal)

**Quem:** Direção (Inês Martins, Presidente; Tiago Lopes, VP), Colaboradora (Marta Sousa).

1. A Direção entra (A7) e abre o Painel da Direção (B1).
2. Cria o evento (B7): tipo de evento, local (Mercado Municipal do Sardoal), datas de 31 out a 1 nov 2026, horário das 22h às 4h, lotação de 300 e o que inclui (música ao vivo, DJ, venda de bebidas).
3. O sistema gera a checklist de licenças (B8) a partir das regras fixas de `licenciamento.md`, por tipo de evento × concelho. Cada tarefa mostra entidade, prazo, fonte e data de verificação.
4. Os casos ambíguos aparecem como "Enquadramento a confirmar", com "Quem perguntar" preenchido. A IA não decide nada aqui.
5. Os alertas chegam 30, 15 e 7 dias antes do prazo (email de alerta, B19), à Direção e aos Colaboradores.
6. A Colaboradora abre o Painel do Colaborador (B3), trata as tarefas em B8 e a ação fica registada com o nome e o perfil dela ("Tratada por Marta Sousa (Colaboradora) · 25 set").
7. A Direção acompanha o progresso no Painel (B1).

**Resultado:** a checklist fica completa, cada tarefa tem responsável e data, e as tarefas urgentes (menos de 15 dias) aparecem a vermelho.

**Erros a tratar:** regra sem fonte (fica "Enquadramento a confirmar"); prazo já passado (aparece como atrasado, não desaparece).

## Fluxo 2: ata da AG e prazos propostos pela IA (colaborativo)

**Quem:** Mesa da AG (Rui Fernandes, Presidente da Mesa), depois a Direção.

1. A Mesa da AG carrega a ata nos documentos (B5).
2. A IA lê a ata e propõe um prazo, por exemplo "enviar a convocatória da AG de 7 nov até 30 out". Cada proposta mostra o trecho do documento de origem.
3. Quem tem permissão (a Mesa da AG, para as atas da AG) confirma, edita ou rejeita a proposta. Só pode confirmar as propostas dos documentos que carregou.
4. Depois de confirmada, a data entra no calendário (B4) e gera alertas.
5. Se a data foi inferida ("até ao final de janeiro"), aparece com o aviso "verifique" até alguém a confirmar.
6. Mais tarde, a câmara altera uma regra (C2, publicada). As checklists das associações do concelho mudam, e o ecrã de impacto mostra quantas associações e eventos foram afetados.

**Resultado:** o prazo fica visível a todos os perfis responsáveis, com quem o confirmou.

## Fluxo 3: convidar um novo utilizador

**Quem:** Direção (administradora da conta), depois o convidado (Pedro Nunes, convite pendente nos dados de exemplo).

1. A Direção abre Utilizadores e perfis (B14) e convida a pessoa por email, com um ou mais perfis (Direção, Mesa da AG ou Colaborador).
2. O convidado recebe o email e abre o convite (A9).
3. Se ainda não tem conta, cria a sua conta pessoal (A2). Se já tem, entra (A7).
4. Fica com os perfis atribuídos e vê apenas os ecrãs desse perfil (ver `perfis-permissoes.md`).

## Fluxo 4: registar uma quota paga

**Quem:** Direção (com acesso a finanças, por defeito Presidente, VP e Tesoureiro).

1. Abre Quotas (B11) e escolhe o sócio.
2. Regista o pagamento. A quota fica em dia e o sócio passa a aparecer como "com direito a voto" na lista de sócios (B9).
3. Se a quota está em atraso, o sistema pode enviar um lembrete (quem tem permissão decide quando).

**Nota:** as quotas dos sócios não geram faturas.

## Fluxo 5: registar uma associação nova (onboarding)

**Quem:** quem regista a associação, que fica como administrador da conta.

1. Página inicial (A1), depois Criar conta (A2).
2. Configuração em 3 passos: associação (A3), plano (A4) e equipa (A5). O passo de pagamento (A6, Stripe em modo de teste) só entra em fev–mai 2027: até lá o registo termina no passo equipa.
3. No fim do passo equipa a associação é criada com o estado "experimental" até à data de registo + 1 mês, e quem registou fica administrador da conta com o perfil Direção. O passo equipa só permite "convidar mais tarde"; os convites por email estão em Utilizadores e perfis (B14, AS-6).
4. Entra no Painel da Direção (B1).

**Nota:** os mockups foram refeitos para este fluxo (3 passos, dois planos). O mockup do pagamento (A6) mostra o 4.º passo futuro. A ligação ecrã a ficheiro está em `ecras.md`.

## Fluxo 6: pedido de conta municipal

**Quem:** Câmara (Paula Ribeiro) e a associação.

1. A associação pede a conta municipal (A10).
2. A equipa AssocIA valida o pedido na administração (D2).
3. Depois de validada, a câmara carrega os modelos dos pedidos em branco (C1). A IA propõe a ficha de cada modelo (antecedência, documentos a juntar, quando se aplica) e a câmara confirma, edita ou rejeita.
4. Ao publicar, todas as associações do concelho veem os modelos e a checklist dos eventos passa a usá-los.
5. Se a câmara não aderir, a equipa AssocIA carrega os modelos e mantém as regras, marcadas como "verificadas pela equipa AssocIA" (D4).
