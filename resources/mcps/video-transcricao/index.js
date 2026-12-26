#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { transcreverCaminho } from './transcrever.js';

// stdout é exclusivo do protocolo MCP.
const log = (mensagem) => console.error(`[video-transcricao] ${mensagem}`);

const server = new McpServer({ name: 'video-transcricao', version: '1.0.0' });

server.registerTool(
  'transcrever_videos',
  {
    title: 'Transcrever vídeos',
    description:
      'Transcreve um vídeo ou todos os vídeos de uma pasta (sem subpastas) com a API da OpenAI. Salva só o texto ' +
      'falado em <vídeo>.transcricao.txt, ao lado de cada vídeo. Vídeos já transcritos são pulados, a menos que ' +
      'forcar seja true. Vídeos com erro são ignorados e listados no resumo. Requer OPENAI_API_KEY no .env da ' +
      'raiz do projeto.',
    inputSchema: {
      caminho: z.string().trim().min(1)
        .describe('Caminho de um vídeo ou de uma pasta, absoluto ou relativo à raiz do projeto'),
      forcar: z.boolean().default(false).describe('Refaz a transcrição mesmo que ela já exista'),
      idioma: z.string().trim().regex(/^[a-z]{2}$/).optional()
        .describe('Idioma falado, em duas letras (pt, en, es...). Sem ele, a detecção é automática'),
    },
  },
  async ({ caminho, forcar, idioma }, extra) => {
    const progressToken = extra._meta?.progressToken;
    try {
      const resumo = await transcreverCaminho({
        caminho,
        forcar,
        idioma,
        log,
        signal: extra.signal,
        aoAvancar: async (progress, total, message) => {
          if (progressToken === undefined) return;
          await extra.sendNotification({
            method: 'notifications/progress',
            params: { progressToken, progress, total, message },
          }).catch(() => {});
        },
      });
      return { content: [{ type: 'text', text: JSON.stringify(resumo, null, 2) }] };
    } catch (erro) {
      log(erro.stack);
      return { isError: true, content: [{ type: 'text', text: `Falha: ${erro.message}` }] };
    }
  },
);

await server.connect(new StdioServerTransport());
log('pronto');
