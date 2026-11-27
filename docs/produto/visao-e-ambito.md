# Visão e âmbito

## O produto
- **Nome:** AssocIA. **Slogan:** "Menos papelada, mais associação!"
- **O que é:** plataforma web (SaaS) para associações juvenis, desportivas, culturais e recreativas, geridas por voluntários. Junta num só sítio a burocracia (prazos, licenças de eventos, RCBE, IPDJ, mandatos), a gestão de sócios e a leitura de documentos com IA.
- **Problema:** voluntários sem formação administrativa. Um evento com música obriga a tratar com câmara, IGAC, SPA, Audiogest e seguradora, cada uma com o seu prazo. Um prazo falhado custa um apoio (até 1.500 € no apoio pontual do IPDJ), uma coima ou o cancelamento do evento. Quando a direção muda, o conhecimento perde-se.
- **Diferenciação:** junta sócios e burocracia; a IA lê os documentos da própria associação; cada regra tem fonte e data; quando não há certeza, diz a quem perguntar; as câmaras partilham os modelos dos seus pedidos e as regras do concelho saem desses modelos.
- **Piloto:** concelho do Sardoal. Associação: Estímulo – Associação de Jovens do Sardoal.

## Planos e negócio
| Plano | Preço | Perfis | Contas pessoais |
|---|---|---|---|
| Normal | 200 €/ano | Direção | até 3 |
| Premium | 300 €/ano | Direção, Mesa da AG e Colaborador | ilimitadas |

- SaaS por subscrição anual, com 1.º mês grátis nos dois planos. Não é freemium.
- Conta municipal gratuita. As quotas dos sócios não têm faturas.
- Pagamentos reais ficam fora do MVP. Stripe fica em modo de teste.

## MVP demonstrável (11 dez 2026)
**Dentro:** registo com escolha de plano e pagamento Stripe em modo de teste; os 3 perfis com permissões; documentos lidos pela IA que geram o calendário; checklist de licenças por evento; sócios, quotas e convocatórias; RCBE, IPDJ e mandato; alertas por email; modelos e regras da câmara, partilhados com as associações do concelho; área de administrador AssocIA.

**Fora:** pagamentos reais; concelhos além do Sardoal; tesouraria (aparece como "em breve"); assistente de perguntas (aparece como "em breve"); sócios menores (stand-by); passagem de testemunho; pagamento de quotas por MB Way e Multibanco.

**Decidido (29 out 2026, no `/planear-sprint 1`):** até 11 dez entram a base (registo com mês grátis, os 3 perfis com permissões), as 3 funcionalidades principais (calendário com IA, checklist de licenças, sócios e quotas) e os alertas por email. Ficam para fev–mai 2027: pagamento Stripe em modo de teste, convocatórias, RCBE/IPDJ e mandato, página da câmara, área de administração e versão para telemóvel. Não mexer no âmbito sem perguntar.

**Alterado (27 nov 2026): apresentação de 10 dez.** A apresentação mostra só as funcionalidades prometidas no cronograma: contas e convites, painel de próximos prazos, sócios, quotas, votantes e convocatórias (só pré-visualização, sem envio por email), calendário com prazos inseridos à mão e alertas, e checklist de licenças por evento. Entram assim as convocatórias (antes em fev–mai 2027) e os prazos inseridos à mão. O resto do que já existe (documentos e leitura com IA, lembrete de quota) aparece com a etiqueta "breve" e não abre, por um modo de entrega ligado por configuração, sem ser apagado. O envio das convocatórias por email continua em fev–mai 2027. Detalhe em `docs/sprints/sprint-4.md`.

## Modelo de produto
Este modelo prevalece sobre os mockups. Os mockups originais mostravam um plano único de 300 €/ano e uma equipa com áreas da direção. O João decidiu manter este modelo e os mockups foram refeitos para o seguir (ver `ecras.md` e `docs/entregas/verificacao-mockups.md`).

## Prazos
| Data | Marco |
|---|---|
| 8 nov 2026 | Entrega 1 (20%): secções 1 e 2 e cronograma |
| 10 dez 2026 | Apresentação do MVP (modo de entrega) |
| 11 dez 2026 | MVP demonstrável |
| 14 dez 2026 | Entrega 2 (40%): secções 3 e 4, vídeo pitch, website |
| jan 2027 | Apresentação final (30%), 1.ª fase de exames. Data a confirmar (18 jan nos cronogramas) |
| fev–mai 2027 | Stripe, envio das convocatórias por email, burocracias, câmara, administração, telemóvel e testes finais |
| 31 mai 2027 | MVP 1.0 completo |

## Histórico de decisões
- 2026-10-29: mantido o modelo de dois planos e três perfis; mockups por rever.
- 2026-10-29: mockups verificados contra a especificação (9 a manter, 23 a refazer, 6 a criar, 4 a mais). A especificação prevalece sobre os mockups.
- 2026-10-29: os 38 ecrãs foram refeitos em HTML com o logótipo oficial, o mesmo tipo de letra e a mesma paleta, e exportados para PNG (`docs/mockups/`, fonte em `docs/mockups/_fonte-html/`). Dois planos, três perfis, registo em 4 passos e sem sócios menores. Os PNG antigos que sobram devem ser apagados.
- 2026-10-30: o registo da associação tem 3 passos (associação, plano, equipa) até haver pagamento com Stripe (fev–mai 2027). O passo equipa só permite "convidar mais tarde"; os convites por email estão em Utilizadores e perfis (B14, AS-6). Uma associação por utilizador no MVP.
- 2026-10-29: âmbito até 11 dez fechado no planeamento do sprint 1 (ver "MVP demonstrável"). Sprints de 2 semanas. Detalhe em `docs/sprints/sprint-1.md`.
- 2026-11-26: as regras do concelho passam a ser os modelos dos pedidos da câmara. A câmara carrega-os em branco, a IA propõe a ficha de cada um (antecedência, documentos a juntar, quando se aplica) e a câmara confirma; todas as associações do concelho os veem. Quando um modelo da câmara contradiz outra fonte, vale o modelo: no Sardoal, ruído e recinto com 15 dias corridos (não úteis) e Audiogest em vez de PassMúsica, e os anexos têm o prazo do requerimento. Motivo: os modelos são o que a associação precisa de facto, são mais fáceis de manter pela câmara e reduzem o risco de interpretarmos mal a lei. Implementação em fev–mai 2027, com a página da câmara. Pré-preenchimento dos modelos e modelos internos da associação ficam para fases seguintes.
- 2026-11-27: a apresentação de 10 dez mostra só as funcionalidades do cronograma entregue. Entram as convocatórias (só pré-visualização) e os prazos inseridos à mão; documentos com IA e lembrete de quota aparecem como "breve" por um modo de entrega, sem apagar código. Motivo: mostrar exatamente o prometido e reduzir o que pode falhar ao vivo (a Gemini já respondeu 503). Ver "MVP demonstrável" e `docs/sprints/sprint-4.md`.
