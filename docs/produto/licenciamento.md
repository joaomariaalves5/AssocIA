# Licenciamento de eventos (domínio)

## Quem trata de quê
| Entidade | O que lhe cabe |
|---|---|
| **Câmara municipal** | Cedência de espaços municipais; licença de divertimento público ou recinto improvisado; licença especial de ruído (no Sardoal, pedida no mesmo requerimento da licença de recinto, com 15 dias de antecedência; o horário pode ser cortado); provas desportivas (30 dias; 60 se abranger mais de um concelho; fora do prazo, o pedido é indeferido); cedência de material; isenção de taxas; comunicação da venda de bebidas; pode exigir bombeiros ou GNR. Recebe a comunicação prévia de espetáculos artísticos no ePortugal (DL 90/2019). |
| **IGAC** | Registo de promotor de espetáculos (promotor ocasional: até 3 por ano), classificação etária, fiscalização nacional, incluindo direitos de autor. |
| **SPA** | Direitos de autor, através de representantes locais. Mínimo de 2026 para festa ou baile ao ar livre até 1.000 pessoas: 81,50 €/dia. |
| **Audiogest** | Direitos conexos da música gravada (por exemplo, DJs). É a licença que a câmara do Sardoal pede no requerimento. |
| **Seguradora** | Seguro de responsabilidade civil (obrigatório) e de acidentes pessoais. |

## Regras de interpretação
- **Vale o modelo da câmara.** Quando o modelo de pedido da câmara e outra fonte dizem coisas diferentes (antecedência, entidade, documentos), vale o modelo da câmara. A antecedência conta-se como o modelo a escreve: "15 dias" são dias corridos.
- Os documentos que o requerimento manda juntar têm de estar prontos quando o requerimento dá entrada. O prazo desses documentos é o do requerimento.
- No Sardoal há dois requerimentos para festas: "recinto de diversão provisória" e "licença acidental de recinto" (divertimentos ao ar livre). A escolha depende do espaço: aparece "Enquadramento a confirmar" e quem perguntar (câmara).
- Uma festa com DJs para dançar é "divertimento público" (licença da câmara), não "espetáculo de natureza artística" (só comunicação prévia). Confirmar com a câmara.
- As regras são fixas e indexadas a tipo de evento × concelho. A IA não decide licenças.
- Cada regra tem fonte e data de verificação. Quando não há certeza, aparece "Enquadramento a confirmar" e quem perguntar.
- Fonte das regras do Sardoal: requerimentos da Câmara Municipal de Sardoal (Requerimento Festas, Requerimento Divertimentos Ar Livre, Requerimento Provas Desportivas), verificados a 26 nov 2026.

## Caso de referência
Festa com 3 DJs (22h–4h) no Mercado Municipal do Sardoal, lotação 300, de 31 out para 1 nov 2026 ("Festa de Halloween com 3 DJs" nos mockups). Gera 10 tarefas com 5 entidades. O prazo crítico é 16 out: o requerimento de recinto e ruído tem de entrar na câmara 15 dias antes, já com o seguro, a SPA e a Audiogest em anexo.

| Entidade | Tarefa | Prazo | Estado nos dados de exemplo |
|---|---|---|---|
| Câmara | Pedido de cedência do Mercado Municipal | — | ✅ Tiago Lopes · 23 set |
| Câmara | Licença especial de ruído | até 16 out | ⏳ |
| Câmara | Licença de recinto (diversão provisória ou acidental) | até 16 out | ⚠️ Depende do enquadramento |
| Câmara | Comunicação da venda de bebidas | — | ✅ Marta Sousa · 25 set |
| Câmara | Confirmar se é exigida presença de bombeiros ou GNR | — | ✅ Marta Sousa · 25 set |
| IGAC | Registo de promotor ocasional | a confirmar | ⚠️ Só se for espetáculo artístico |
| SPA | Licença de direitos de autor (mínimo 81,50 €/dia em 2026) | até 16 out (anexo do requerimento) | ⏳ |
| Audiogest | Licença de direitos conexos (música gravada) | até 16 out (anexo do requerimento) | ⏳ |
| Seguradora | Seguro de responsabilidade civil (obrigatório) | até 16 out (anexo do requerimento) | ⏳ |
| Seguradora | Seguro de acidentes pessoais | — | ✅ Ana Costa · 24 set |

Nota: no Sardoal, a SPA é representada localmente por Rui Serras Contabilidade, Lda. (provável, por confirmar).

## Caso de uso 1 (primeiro fluxo a implementar)
A Direção cria o evento e recebe a checklist com as várias entidades e prazos. Os Colaboradores tratam das tarefas e todos recebem os alertas.
