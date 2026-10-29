# Mockups

Os PNG desta pasta têm o prefixo do ecrã da especificação (A1 a D5). A ligação ecrã a ficheiro está na tabela "Ligação aos mockups" de `docs/produto/ecras.md`. A especificação prevalece sobre os mockups.

Para pedir um ecrã ao Claude Code, referencia o ficheiro com `@`, por exemplo `@docs/mockups/B1-painel-direcao.png`.

Os mockups usam o logótipo oficial (`_fonte-html/assets/`), o tipo de letra Plus Jakarta Sans e a paleta da AssocIA. Para alterar um ecrã, edita o `p_*.py` correspondente em `_fonte-html/` e corre `python build.py <prefixo>` (por exemplo `python build.py B9`). Precisa do Edge ou do Chrome instalado e de ligação à internet.
