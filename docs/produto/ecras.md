# Ecrãs previstos (38 para o relatório)

A numeração é a da especificação. A tabela no fim liga cada ecrã ao mockup correspondente, em `docs/mockups/`. Os mockups foram refeitos a 29 out 2026 para seguirem esta especificação (dois planos, três perfis, registo em 3 passos até haver pagamento, sem sócios menores). Onde um mockup divergir, vale esta especificação. A ligação ecrã a mockup está na tabela no fim.

## A · Acesso e registo (10)
1. Página inicial
2. Criar conta
3. Configuração em 4 passos: associação
4. Configuração em 4 passos: plano
5. Configuração em 4 passos: equipa
6. Configuração em 4 passos: pagamento (o 4.º passo só entra em fev–mai 2027; até lá o registo tem 3 passos)
7. Entrar
8. Recuperar password
9. Aceitar convite
10. Pedido de conta municipal

## B · Associação (22)
1. Painel da Direção
2. Painel da Mesa da AG
3. Painel do Colaborador
4. Calendário
5. Documentos e propostas da IA (contado como 1 ecrã)
6. Eventos
7. Novo evento
8. Evento e checklist de licenças
9. Sócios
10. Ficha de sócio
11. Quotas
12. AG e convocatórias
13. Burocracias
14. Utilizadores e perfis
15. Notificações
16. Definições e subscrição
17. Assistente (em breve, fora do MVP)
18. Tesouraria (em breve, fora do MVP)
19. Email de alerta
20. Painel no telemóvel
21. Checklist no telemóvel
22. Passagem de testemunho (fora do MVP)

## C · Câmara (1)
1. Modelos e regras do concelho

## D · Administrador AssocIA (5)
1. Painel de administração
2. Contas
3. Concelhos
4. Regras de concelhos sem conta
5. Base verificada nacional

## Menus por perfil
- **Direção:** Painel, Calendário, Documentos, Eventos e licenças, Sócios e quotas, Tesouraria (em breve), Burocracias, Assistente (em breve), Utilizadores e perfis, Definições.
- **Mesa da AG:** Painel, Calendário, Documentos, Assembleia Geral, Sócios (só leitura), Burocracias (só leitura).
- **Colaborador:** Painel, Calendário, Eventos e licenças, Sócios (só leitura).

Regras dos menus (AS-5):
- O menu vem da API e é calculado no servidor a partir dos perfis de quem pede. Quem tem vários perfis vê a união dos menus; se o mesmo item aparece com níveis diferentes, vale o nível mais alto (por exemplo, "Sócios e quotas" da Direção vence "Sócios (só leitura)").
- "Só leitura" quer dizer que o item abre, mas sem ações de edição.
- "Em breve" quer dizer que o item aparece com a etiqueta "breve" e não abre.
- O Colaborador vê "Sócios (só leitura)" enquanto a opção "Colaboradores podem ver os sócios" estiver ligada (é o valor por omissão; a opção ainda não existe na aplicação).
- Em modo de entrega (apresentação de 10 dez, ver `visao-e-ambito.md`), o servidor marca como "em breve" Documentos, Tesouraria, Burocracias, Assistente e Definições, e as rotas desses ecrãs não respondem.
- Há um painel por perfil (B1, B2, B3). Quem tem vários perfis vê o painel do perfil mais alto (Direção, depois Mesa da AG, depois Colaborador).

Permissões de cada ecrã: `perfis-permissoes.md`. Fluxos entre ecrãs: `fluxos.md`.

## Ligação aos mockups

Os PNG estão em `docs/mockups/`, com o prefixo do ecrã da especificação (A1 a D5). **A especificação prevalece sobre os mockups.** Os mockups foram desenhados com o logótipo oficial, o tipo de letra Plus Jakarta Sans e a paleta da AssocIA, e todos têm o mesmo estilo.

O código-fonte dos mockups (HTML e um script que os exporta para PNG) está em `docs/mockups/_fonte-html/`. Para alterar um ecrã, edita o ficheiro `p_*.py` e corre `python build.py <prefixo>` nessa pasta.

| Ecrã (spec) | Mockup em `docs/mockups/` | Nota |
|---|---|---|
| A1 Página inicial | A1-pagina-inicial.png |  |
| A2 Criar conta | A2-criar-conta.png | Variante: A2-criar-conta-estado-camara.png |
| A3 Configuração: associação | A3-configuracao-associacao.png | Nome, NIF, concelho (lista da base de dados), início, duração e fim do mandato |
| A4 Configuração: plano | A4-configuracao-plano.png | Cartões só com dados da base de dados (preço, perfis e contas) |
| A5 Configuração: equipa | A5-configuracao-equipa.png | Só "Convidar mais tarde e concluir" (convites por email em Utilizadores e perfis, B14) |
| A6 Configuração: pagamento | A6-configuracao-pagamento.png | Variante: A6-configuracao-pagamento-sucesso.png. Fica para fev–mai 2027 |
| A7 Entrar | A7-entrar.png |  |
| A8 Recuperar password | A8-recuperar-password.png | Variantes: A8-recuperar-password-enviado.png e A8-definir-nova-password.png (ecrã aberto pelo link do email) |
| A9 Aceitar convite | A9-aceitar-convite.png |  |
| A10 Pedido de conta municipal | A10-pedido-conta-municipal.png | Variante: A10-pedido-conta-municipal-enviado.png |
| B1 Painel da Direção | B1-painel-direcao.png |  |
| B2 Painel da Mesa da AG | B2-painel-mesa-ag.png |  |
| B3 Painel do Colaborador | B3-painel-colaborador.png |  |
| B4 Calendário | B4-calendario.png | Filtro por perfil |
| B5 Documentos e propostas da IA | B5-documentos-propostas-ia.png |  |
| B6 Eventos | B6-eventos.png |  |
| B7 Novo evento | B7-novo-evento.png |  |
| B8 Evento e checklist de licenças | B8-evento-checklist.png |  |
| B9 Sócios | B9-socios.png | Sem sócios menores |
| B10 Ficha de sócio | B10-ficha-socio.png | Sem sócios menores |
| B11 Quotas | B11-quotas.png |  |
| B12 AG e convocatórias | B12-ag-convocatorias.png | Até fev–mai 2027 sem "Enviar por email": só rascunho e pré-visualização |
| B13 Burocracias | B13-burocracias.png |  |
| B14 Utilizadores e perfis | B14-utilizadores-perfis.png |  |
| B15 Notificações | B15-notificacoes.png |  |
| B16 Definições e subscrição | B16-definicoes-subscricao.png |  |
| B17 Assistente | B17-assistente.png | Fora do MVP |
| B18 Tesouraria | B18-tesouraria.png | Em breve, fora do MVP |
| B19 Email de alerta | B19-email-alerta.png |  |
| B20 Painel no telemóvel | B20-painel-telemovel.png | Fica para fev–mai 2027 |
| B21 Checklist no telemóvel | B21-checklist-telemovel.png | Fica para fev–mai 2027 |
| B22 Passagem de testemunho | B22-passagem-testemunho.png | Fora do MVP |
| C1 Modelos e regras do concelho | C1-regras-concelho.png | Variante: C1-regras-concelho-publicada.png. A câmara carrega os modelos dos pedidos e confirma a ficha de cada um, proposta pela IA. O mockup mostra 8 categorias e está desatualizado neste ponto (decisão de 26 nov 2026) |
| D1 Painel de administração | D1-painel-admin.png |  |
| D2 Contas | D2-contas.png |  |
| D3 Concelhos | D3-concelhos.png |  |
| D4 Regras de concelhos sem conta | D4-regras-sem-conta.png | A equipa AssocIA carrega os modelos do concelho e confirma as fichas |
| D5 Base verificada nacional | D5-base-nacional.png |  |

Resumo: os 38 ecrãs têm mockup. Mais 6 variantes de estado. Os menus mostram "Tesouraria" e "Assistente" com a etiqueta "breve", e a Mesa da AG e o Colaborador têm menus reduzidos (ver "Menus por perfil").
