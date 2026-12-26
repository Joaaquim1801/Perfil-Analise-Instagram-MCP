# Análise de comunicação de criadores do Instagram

Servidores MCP e skills que coletam os Reels públicos de uma conta, transcrevem
os mais curtidos, analisam como o criador se comunica e geram um **perfil de
comunicação**: um arquivo Markdown que você entrega a uma IA, junto de uma copy,
para reescrevê-la naquela voz.

Feito para o [Claude Code](https://claude.com/claude-code), mas
[adaptável a outras ferramentas](#outras-ferramentas).

## Como funciona

```
conta do Instagram
  → lista.csv com todos os vídeos encontrados     (instagram-videos)
  → download dos vídeos mais curtidos             (instagram-top-videos-download)
  → transcrição em texto                          (video-transcricao)
  → análises em Markdown                          (skills ig-analise-*)
  → perfil de comunicação                         (skill ig-perfil-comunicacao)
```

## Requisitos

- [Node.js](https://nodejs.org) 20.12 ou mais novo
- [Claude Code](https://claude.com/claude-code) ou outra ferramenta compatível
- Chave da [API da OpenAI](https://platform.openai.com/api-keys), usada só na
  transcrição e cobrada pela OpenAI conforme o uso

Não é preciso ter conta no Instagram nem instalar o ffmpeg: ele é baixado pelo
`npm install`.

## Instalação

1. Clone o repositório e, na raiz dele, instale as dependências:

   ```
   npm install --prefix resources/mcps/instagram-videos
   npm install --prefix resources/mcps/instagram-top-videos-download
   npm install --prefix resources/mcps/video-transcricao
   ```

2. Crie um arquivo `.env` na raiz com a sua chave. Ele já está no `.gitignore`:

   ```
   OPENAI_API_KEY=sua-chave
   ```

3. Abra o Claude Code na raiz do projeto e aprove os servidores do `.mcp.json`.
   Use `/mcp` para conferir se estão conectados.

## Uso

Faça os pedidos em linguagem natural, trocando `conta` pelo perfil desejado:

```
Liste os vídeos da conta @conta
Baixe os 10 vídeos mais curtidos de resources/videos/conta
Transcreva os vídeos de resources/videos/conta
Analise os ganchos das transcrições em resources/videos/conta
Crie o perfil de comunicação com o material de resources/videos/conta
```

O último pedido produz as análises que faltarem e salva
`perfil-comunicacao-<conta>.md` na pasta atual. Para usar o perfil, abra uma
conversa em qualquer IA, anexe o arquivo e peça:

```
Reescreva esta copy seguindo o perfil em anexo: <sua copy>
```

O modelo [spec/template/spec.md](spec/template/spec.md) reúne todas as etapas em
uma lista de tarefas.

## Servidores MCP

| Servidor | Ferramenta | O que faz |
|---|---|---|
| [instagram-videos](resources/mcps/instagram-videos/README.md) | `listar_videos` | Salva a lista de vídeos e suas métricas em CSV |
| [instagram-top-videos-download](resources/mcps/instagram-top-videos-download/README.md) | `download_top_videos` | Baixa os vídeos mais curtidos da lista |
| [video-transcricao](resources/mcps/video-transcricao/README.md) | `transcrever_videos` | Transcreve um vídeo ou uma pasta |

## Skills

| Skill | O que faz |
|---|---|
| `ig-contexto` | Base comum: como o Reels funciona e o protocolo das análises |
| `ig-analise-ganchos` | Os primeiros segundos de cada vídeo |
| `ig-analise-retencao` | O que segura a pessoa até o fim |
| `ig-analise-storytelling` | Estrutura, personagens, conflito e emoção |
| `ig-analise-vocabulario` | Bordões, gírias, tom e construção das frases |
| `ig-perfil-comunicacao` | Junta as quatro análises num perfil pronto para uso |

As análises de uma pasta ficam em `resources/videos/<conta>/analises/`.

## Outras ferramentas

Os servidores usam o padrão aberto [MCP](https://modelcontextprotocol.io) e as
skills seguem o formato [Agent Skills](https://agentskills.io). O código não muda;
muda só onde cada ferramenta procura os arquivos:

| Ferramenta | Skills | Servidores MCP |
|---|---|---|
| Claude Code | `.claude/skills/` | `.mcp.json` |
| GitHub Copilot | Lê `.claude/skills/` | Lê `.mcp.json`; no formato próprio do VS Code, use `.vscode/mcp.json` com a chave `servers` |
| Cursor | Lê `.claude/skills/` | Copie `.mcp.json` para `.cursor/mcp.json` |
| Codex | Copie para `.agents/skills/` | `.codex/config.toml`, como abaixo |
| Antigravity | Copie para `.agents/skills/` | Copie `.mcp.json` para `.agents/mcp_config.json` |

Ao copiar as skills, mantenha também a pasta `.claude/skills/`: elas se referem
umas às outras por esse caminho. Abra a ferramenta sempre na raiz do projeto,
pois os caminhos dos servidores são relativos a ela.

No Codex, marque o projeto como confiável e crie `.codex/config.toml`:

```toml
[mcp_servers.instagram-videos]
command = "node"
args = ["resources/mcps/instagram-videos/index.js"]

[mcp_servers.instagram-top-videos-download]
command = "node"
args = ["resources/mcps/instagram-top-videos-download/index.js"]

[mcp_servers.video-transcricao]
command = "node"
args = ["resources/mcps/video-transcricao/index.js"]
```

Essas configurações seguem a documentação de cada ferramenta, mas ainda não foram
testadas fora do Claude Code. Se algo não carregar, confira a documentação atual.

## Testes

```
npm test --prefix resources/mcps/instagram-videos
```

Os testes não acessam a internet. Os outros dois servidores ainda não têm testes.

## Limites e uso responsável

- O acesso ao Instagram usa páginas públicas, não uma API oficial. Pode parar de
  funcionar se o site mudar ou bloquear o acesso temporariamente.
- A coleta automatizada pode contrariar os termos de uso do Instagram. Verifique
  as regras aplicáveis antes de usar.
- Vídeos, legendas e transcrições pertencem aos seus autores. Por isso,
  `resources/videos/` não é versionada; não republique esse material sem permissão.
- O perfil serve para adaptar estilo. Não o use para se passar pelo criador nem
  para sugerir que ele escreveu ou endossou um texto.
- O áudio dos vídeos é enviado à OpenAI para transcrição.

Projeto independente, sem vínculo com Instagram, Meta ou OpenAI.

## Licença

Distribuído sob a licença [MIT](LICENSE).
