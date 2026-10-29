# Licenciamento de eventos (domínio)

## Quem trata de quê
| Entidade | O que lhe cabe |
|---|---|
| **Câmara municipal** | Cedência de espaços municipais; licença de divertimento público ou recinto improvisado; licença especial de ruído (regra comum: 15 dias úteis de antecedência; o horário pode ser cortado); comunicação da venda de bebidas; pode exigir bombeiros ou GNR. Recebe a comunicação prévia de espetáculos artísticos no ePortugal (DL 90/2019). |
| **IGAC** | Registo de promotor de espetáculos (promotor ocasional: até 3 por ano), classificação etária, fiscalização nacional, incluindo direitos de autor. |
| **SPA** | Direitos de autor, através de representantes locais. Mínimo de 2026 para festa ou baile ao ar livre até 1.000 pessoas: 81,50 €/dia. |
| **PassMúsica** | Direitos conexos da música gravada (por exemplo, DJs). |
| **Seguradora** | Seguro de responsabilidade civil (obrigatório) e de acidentes pessoais. |

## Regras de interpretação
- Uma festa com DJs para dançar é "divertimento público" (licença da câmara), não "espetáculo de natureza artística" (só comunicação prévia). Confirmar com a câmara.
- As regras são fixas e indexadas a tipo de evento × concelho. A IA não decide licenças.
- Cada regra tem fonte e data de verificação. Quando não há certeza, aparece "Enquadramento a confirmar" e quem perguntar.

## Caso de referência
Festa com 3 DJs (22h–4h) no Mercado Municipal do Sardoal, lotação 300, de 31 out para 1 nov 2026 ("Festa de Halloween com 3 DJs" nos mockups). Gera 10 tarefas com 5 entidades. O prazo crítico é a licença de ruído (cerca de 9 out), porque o evento acaba num domingo feriado (1 nov).

| Entidade | Tarefa | Prazo | Estado nos dados de exemplo |
|---|---|---|---|
| Câmara | Pedido de cedência do Mercado Municipal | — | ✅ Tiago Lopes · 23 set |
| Câmara | Licença especial de ruído | até 9 out | ⏳ Urgente |
| Câmara | Licença de divertimento público em recinto improvisado | até 9 out | ⚠️ Depende do enquadramento |
| Câmara | Comunicação da venda de bebidas | — | ✅ Marta Sousa · 25 set |
| Câmara | Confirmar se é exigida presença de bombeiros ou GNR | — | ✅ Marta Sousa · 25 set |
| IGAC | Registo de promotor ocasional | a confirmar | ⚠️ Só se for espetáculo artístico |
| SPA | Licença de direitos de autor (mínimo 81,50 €/dia em 2026) | até 23 out | ⏳ |
| PassMúsica | Licença de direitos conexos (música gravada) | até 23 out | ⏳ |
| Seguradora | Seguro de responsabilidade civil (obrigatório) | até 16 out | ⏳ |
| Seguradora | Seguro de acidentes pessoais | — | ✅ Ana Costa · 24 set |

Nota: no Sardoal, a SPA é representada localmente por Rui Serras Contabilidade, Lda. (provável, por confirmar).

## Caso de uso 1 (primeiro fluxo a implementar)
A Direção cria o evento e recebe a checklist com as várias entidades e prazos. Os Colaboradores tratam das tarefas e todos recebem os alertas.
