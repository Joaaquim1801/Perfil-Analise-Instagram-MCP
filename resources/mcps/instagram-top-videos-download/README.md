# instagram-top-videos-download (MCP)

Baixa, sem login, os vídeos mais curtidos de uma conta do Instagram a partir do
`lista.csv` gerado pelo MCP `instagram-videos`.

## Instalar

```
cd resources/mcps/instagram-top-videos-download
npm install
```

## Ferramenta: `download_top_videos`

- `csvPath`: caminho do `lista.csv` (absoluto, ou relativo à pasta atual ou à
  raiz do projeto) ou da pasta que o contém. O nome da pasta identifica a conta.
- `count`: quantidade de vídeos, a partir do mais curtido

Colunas usadas: `shortcode` (ou `codigo`) e `likes` (ou `curtidas`).

Os vídeos ficam na pasta do CSV como `<ordem>_<shortcode>.mp4`. Um vídeo com erro
é ignorado e aparece em `erros`; seu número fica vago e nenhum outro entra no lugar.

A URL do vídeo é procurada, nesta ordem, na página pública do reel, na página de
incorporação e no GraphQL. Se os três recusarem o acesso, a execução para e o
resumo traz `interrompido: true`; espere algumas horas antes de tentar de novo.

Um arquivo com o mesmo nome não é baixado de novo. Se a ordem de curtidas mudar
entre execuções, os arquivos com a numeração antiga continuam na pasta.
