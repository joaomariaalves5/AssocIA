# Ficheiros de exemplo

`ata-ag-ficticia.pdf`: ata fictícia da AG da Estímulo (sem dados reais), referida pela linha de `documento` na `seed.sql`.

A seed só cria a linha na tabela; o ficheiro tem de ser carregado para o bucket privado `documentos`, com este caminho exato:

`22222222-2222-4222-8222-222222222201/ata-ag-ficticia.pdf`

Painel do Supabase: Storage, bucket `documentos`, criar a pasta `22222222-2222-4222-8222-222222222201` e carregar o PDF lá dentro.
