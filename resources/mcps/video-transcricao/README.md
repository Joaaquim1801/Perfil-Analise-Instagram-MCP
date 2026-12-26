# video-transcricao (MCP)

Transcreve vídeos em texto com a API da OpenAI (modelo `gpt-transcribe`).

## Instalar

```
cd resources/mcps/video-transcricao
npm install
```

O `npm install` também baixa o ffmpeg do seu sistema (Windows, macOS ou Linux)
para dentro de `node_modules`. Requer Node 20.12 ou mais novo.

Coloque a chave no arquivo `.env` da raiz do projeto e não o publique:

```
OPENAI_API_KEY=sua-chave
```

## Ferramenta: `transcrever_videos`

- `caminho`: um vídeo ou uma pasta (as subpastas não entram)
- `forcar`: `true` refaz as transcrições que já existem (padrão: `false`)
- `idioma`: opcional, em duas letras (`pt`, `en`...); sem ele, é detectado

Cada transcrição fica ao lado do vídeo: `aula.mp4` gera `aula.transcricao.txt`.

O áudio é extraído em MP3 mono de 32 kbps. Acima de 20 minutos, ele é dividido
nas pausas da fala, e os textos são unidos no fim.

Um vídeo com erro é ignorado e aparece em `erros`. Se a chave for recusada ou
faltar crédito, a execução para, pois os demais falhariam pelo mesmo motivo.
