# Estado do desenvolvimento

Atualizado: 2026-11-12

## Sprint atual
Sprint 3 (12 a 25 nov 2026): documentos com IA, calendário, sócios e quotas. Detalhe em `docs/sprints/sprint-3.md`.
Sprints 1 (base da plataforma, `docs/sprints/sprint-1.md`) e 2 (eventos, checklist e alertas, `docs/sprints/sprint-2.md`) concluídos.
Próximo passo: `/desenvolver AS-15`.

Decidido no planeamento: sprints de 2 semanas. Até 11 dez entram as 3 funcionalidades principais e os alertas. Stripe, convocatórias, burocracias, câmara, administração e telemóvel ficam para fev–mai 2027. De 26 nov a 11 dez fica uma reserva para acabamentos e para ensaiar a demonstração. A quota cobra-se por mandato (ver `sprint-3.md`).

## Histórias
| ID | História | Sprint | Estado |
|---|---|---|---|
| AS-1 | Estrutura do projeto | 1 | Feito |
| AS-2 | Modelo de dados base e isolamento por associação | 1 | Feito |
| AS-3 | Criar conta, entrar e recuperar password | 1 | Feito |
| AS-4 | Registar a associação (sem pagamento) | 1 | Feito |
| AS-5 | Permissões por perfil e navegação | 1 | Feito |
| AS-6 | Convidar utilizadores com perfis (opcional) | 1 | Feito |
| AS-7 | Base de regras de licenciamento com fonte e data | 2 | Feito |
| AS-8 | Criar e consultar eventos (B6, B7) | 2 | Feito |
| AS-9 | Checklist de licenças do evento (B8) | 2 | Feito |
| AS-10 | Tratar tarefas com rasto de quem fez | 2 | Feito |
| AS-11 | Alertas por email 30, 15 e 7 dias antes (B19) | 2 | Feito |
| AS-12 | Painéis com o estado dos eventos (B1, B3) | 2 | Feito |
| AS-13 | Carregar documentos (B5) | 3 | Feito |
| AS-14 | A IA lê o documento e propõe prazos | 3 | Feito |
| AS-15 | Confirmar, editar ou rejeitar propostas (B5) | 3 | Por fazer |
| AS-16 | Calendário (B4) | 3 | Por fazer |
| AS-17 | Alertas dos prazos confirmados | 3 | Por fazer |
| AS-18 | Sócios: lista e ficha (B9, B10) | 3 | Por fazer |
| AS-19 | Registar quotas por mandato (B11) | 3 | Por fazer |
| AS-20 | Lembrete de quota em atraso (opcional) | 3 | Por fazer |

AS-13: critério "PDF com texto" parcial; a recusa de PDF digitalizado ficou resolvida na AS-14 (ver abaixo).

AS-14: a IA recebe o texto do documento tal como está; só há o aviso no ecrã para usar documentos fictícios. Anonimização antes do envio fica para depois do MVP (decisão do João, 12 nov 2026). Por testar com a Gemini real (precisa de GEMINI_API_KEY, só ata fictícia).

Atualizado pelo `escriba` em cada `/concluir`.
