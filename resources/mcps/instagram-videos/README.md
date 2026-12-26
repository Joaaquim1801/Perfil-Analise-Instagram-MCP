# instagram-videos (MCP)

Lista os vídeos públicos de uma conta do Instagram, sem login, e salva em
`resources/videos/<conta>/lista.csv`, do mais novo para o mais antigo.

## Instalar

```
cd resources/mcps/instagram-videos
npm install
```

O servidor já está registrado no `.mcp.json` da raiz do projeto.

## Ferramenta: `listar_videos`

- `conta`: nome (com ou sem @) ou link do perfil
- `max_paginas` (opcional): limite de páginas por aba; sem ele, percorre todas

Colunas: `codigo`, `url`, `data_publicacao` (UTC), `legenda`, `visualizacoes`,
`curtidas`, `comentarios`, `atualizado_em`.

Ao repetir, os vídeos novos entram no início, os números dos que já estavam são
atualizados e nenhum vídeo é removido.

## Limites

- Só contas públicas. Usa as páginas do site, não uma API oficial: se o
  Instagram mudar o formato, `instagram.js` precisará de ajuste.
- Se o Instagram bloquear o acesso, a coleta para ali, salva o que baixou e
  informa em `avisos`. Vale repetir mais tarde.
- `data_publicacao` é calculada pelo ID do vídeo (momento da criação no
  Instagram) e pode diferir um pouco da hora exibida no site.
- Células vazias são dados que o Instagram não enviou, não zero.
