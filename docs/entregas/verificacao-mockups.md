# Verificação dos mockups

Data: 29 out 2026. Compara `docs/mockups/` com `docs/produto/ecras.md` (38 ecrãs), `perfis-permissoes.md`, `funcionalidades.md` e `visao-e-ambito.md`. Nenhum mockup nem doc de produto foi alterado. Não se propõem desenhos novos.

**Estado (29 out 2026):** os problemas deste relatório foram resolvidos refazendo os 38 ecrãs. Os PNG novos estão em `docs/mockups/` e a tabela atual está em `docs/produto/ecras.md`. Este relatório fica como registo do que estava errado.

Nota: este relatório foi escrito antes de os PNG serem renomeados. Os nomes entre aspas e com espaços (por exemplo, `A1-Página inicial.png`) são os antigos. Os nomes atuais estão em `docs/produto/ecras.md`, que passou a ter o estado de cada mockup.

## Resumo
- **Ecrãs da especificação:** 38. Têm mockup 32. Faltam 6 ecrãs, mais os menus por perfil (secção 1).
- **Mockups a mais:** 4 (todos da câmara).
- **Mockups que contradizem a especificação:** 5 causas, que afetam vários ficheiros (secção 3).
- Os 38 ecrãs são: A (10) + B (22) + C (1) + D (5).
- Há 41 PNG em `docs/mockups/`. Abri 38. Não abri as variantes de estado A7 "enviado", A9 "enviado" e C2 "publicada".
- **Nomes dos ficheiros:** estão com os nomes de origem (com espaços e acentos), não com os nomes da coluna "Destino" de `ecras.md`. A numeração dos mockups também difere da da especificação (por exemplo, o mockup A4 é o ecrã A5 da especificação). O ficheiro B16 chama-se `B16-assagem de testemunho (fase seguinte).png` (falta o "P").

## 1. Em falta

| Ecrã | Razão | Referência |
|---|---|---|
| A4 Configuração: plano | Não há mockup do passo "plano" (Normal ou Premium, com preços e limites). O registo mostra só 3 passos. | `ecras.md` A4; `fluxos.md:62`; `sprint-1.md` AS-4 |
| B2 Painel da Mesa da AG | Só há um painel (o da Direção). | `ecras.md` B2 |
| B3 Painel do Colaborador | Só há um painel (o da Direção). | `ecras.md` B3 |
| B18 Tesouraria | Fora do MVP, aparece como "em breve". Falta também a entrada "Tesouraria" no menu do mockup. | `ecras.md` B18 e menus por perfil |
| B20 Painel no telemóvel | Não há versões para telemóvel. | `ecras.md` B20 |
| B21 Checklist no telemóvel | Não há versões para telemóvel. | `ecras.md` B21 |
| Menus da Mesa da AG e do Colaborador | Todos os mockups mostram o menu da Direção. Faltam o item "Assembleia Geral" e os menus reduzidos. | `ecras.md` "Menus por perfil" |

Nota: `ecras.md` diz "faltam 7 ecrãs" e lista A4, B2, B3, B18, B20, B21 e "a parte de tesouraria". A tesouraria é o B18, por isso são 6 ecrãs e não 7.

## 2. A mais

Estes 4 mockups da câmara não constam da lista de 38. A câmara é "uma única página com 8 categorias" (`funcionalidades.md`, secção "Câmara municipal").

| Mockup | Razão |
|---|---|
| `C1-Painel da câmara.png` | Painel com métricas e gráfico. A especificação não prevê painel para a câmara. |
| `C3-Nova regra.png` | Formulário de nova regra em página própria. A especificação tem uma só página (a lista com edição ao lado, em C2). |
| `C4-Histórico de alterações.png` | Ecrã de histórico. Não consta da lista. |
| `C5-Equipa e contactos.png` | Gestão de utilizadores e contacto da câmara. Não consta da lista. |

Os mockups de variante de estado (A2 "estado câmara", A5 "sucesso", A7 "enviado", A9 "enviado", C2 "publicada") não são a mais: são estados dos ecrãs A2, A6, A8, A10 e C1.

## 3. Errados

### 3.1 Plano único de 300 €/ano em vez de Normal (200 €) e Premium (300 €)
Referência: `visao-e-ambito.md:13-14` e `:28` (o modelo de dois planos prevalece sobre os mockups).
- `A1-Página inicial.png`: um só cartão "Plano anual, 300 €".
- `A2-Criar conta.png` e `A2-Criar conta · estado câmara.png`: "Associação, 300 €/ano · 1.º mês grátis".
- `A5-Pagamento da anualidade.png`: "Plano anual 300,00 €".
- `B14-Definições e subscrição.png`: "Plano anual, 300 €/ano", sem forma de ver ou mudar de plano.
- `D1-Painel de administração.png`: receita "14 x 300 €", sem separar os dois planos.

### 3.2 Equipa com áreas da direção em vez de perfis (Direção, Mesa da AG, Colaborador)
Referência: `perfis-permissoes.md` (perfis e matriz); `visao-e-ambito.md:28`.
Os mockups atribuem tarefas e alertas por "área" (Atas, Eventos e licenças, Tesouraria e quotas, Sócios, Apoios, RCBE e mandato). A especificação atribui por perfil.
- `A4-Configuração_ direção e áreas.png`: passo "Quem trata de quê na direção?", com áreas em vez de perfis. Mostra 4 pessoas na equipa, e o plano Normal só admite 3 contas (`visao-e-ambito.md:13`).
- `A8-Aceitar convite para a direção.png`: convite com "As suas áreas". Uma das áreas, "Seguros", nem existe no mockup A4.
- `B12-Direção e áreas.png` (ecrã B14, Utilizadores e perfis):
  - Matriz de áreas por membro.
  - Não mostra perfis, administrador da conta nem a opção "acesso a finanças".
  - Não mostra a opção "Colaboradores podem ver os sócios" (`perfis-permissoes.md`, notas 1 a 3).
  - A Marta Sousa (Colaboradora na especificação) aparece como membro da direção com a área Sócios.
- `B2-Calendário.png`: filtro "Toda a direção / Só as minhas áreas". A especificação filtra por perfil.
- `B3-Documentos e propostas da IA.png`, `B13-Notificações.png` e `B17-Email de alerta.png`: alertas "para" uma pessoa por área. A especificação envia ao perfil a que o prazo diz respeito (`funcionalidades.md`, alertas por email).
- `B1-Painel.png`, `B6-Evento e checklist de licenças.png` e `B11-Burocracias.png`:
  - O Rui Fernandes (Presidente da Mesa, perfil Mesa da AG) é responsável pela candidatura ao IPDJ no painel e nas burocracias.
  - No B6, o Rui trata tarefas da checklist.
  - A matriz dá-lhe só leitura nas burocracias e nenhum acesso às tarefas da checklist (`perfis-permissoes.md`, matriz).

### 3.3 Registo em 3 passos em vez de 4
Referência: `ecras.md` A3 a A6; `fluxos.md:62`.
O cabeçalho mostra "Associação, Direção, Pagamento". Faltam o passo "plano" e a separação "equipa". Ficheiros: `A3-Configuração_ associação.png`, `A4-Configuração_ direção e áreas.png`, `A5-Pagamento da anualidade.png`. O A2 também diz "A seguir: dados da associação, convite à direção e pagamento".
Nota: o pagamento (A6) fica para fev–mai 2027 (`sprint-1.md`, decisões do planeamento).

### 3.4 Sócios menores (fora do MVP)
Referência: `visao-e-ambito.md:23` (sócios menores em stand-by) e `funcionalidades.md` (fases seguintes).
- `B7-Sócios.png`: filtro "Menores", etiqueta "Menor" e coluna "Consentimento RGPD".
- `B8-Ficha de sócio.png`: sócia menor com encarregado de educação, consentimento e PDF.
- `B7-Sócios.png` e `B10-Convocatórias.png`: definem o direito a voto como "maiores de 18 com quota em dia". A especificação diz só "quota em dia" (`funcionalidades.md`, ponto 3).

### 3.5 Entradas e conteúdo que não batem com a especificação
- `B5-Novo evento.png`: "O evento inclui" não tem "via pública", que a especificação pede (`funcionalidades.md`, ponto 2, "Entradas").
- `C2-Regras do concelho.png`:
  - Lista 5 regras. A especificação tem 8 categorias: música gravada (DJ), música ao vivo, licença especial de ruído, divertimento público, cedência de espaços, venda de bebidas e comida, ocupação da via pública, comunicação prévia de espetáculos.
  - Faltam "música gravada (DJ)", "música ao vivo" e "ocupação da via pública". "Venda de bebidas e comida" aparece só como bebidas.
  - O painel de edição não tem documentos, taxa nem PDF (os documentos e a taxa só existem em C3).
- `B16-assagem de testemunho (fase seguinte).png` e `D4-Regras de concelhos sem conta.png`: o título aparece cortado e sobreposto pelos botões. É um defeito de layout, não de especificação.

## Incoerências dentro dos mockups
- `B14-Definições e subscrição.png` mostra um pagamento "Pago" a 1 mar 2026. O A5 diz que a primeira cobrança é a 28 out 2026, com o mês grátis ainda a decorrer (hoje é 28 set 2026 nos mockups).
- O menu lateral dos mockups tem 9 ícones e não tem "Tesouraria". A Direção devia ter 10 entradas (`ecras.md`, menus por perfil). Como o menu só mostra ícones, também não se vê o rótulo "em breve" para Tesouraria e Assistente.

## Mockups sem problema encontrado
Pelo nome do ficheiro do mockup (não pela numeração da especificação), não encontrei problema em: A3 (Configuração: associação), A6 (Entrar), A7 (Recuperar password), A9 (Pedido de conta municipal), B4 (Eventos), B9 (Quotas, com 720 € = 72 × 10 €), D2 (Contas), D3 (Concelhos) e D5 (Base verificada nacional). Os outros só têm os pontos já indicados na secção 3. Os mockups de fora do MVP (Assistente e Passagem de testemunho) têm o aviso "Fase seguinte · não incluído no MVP".
