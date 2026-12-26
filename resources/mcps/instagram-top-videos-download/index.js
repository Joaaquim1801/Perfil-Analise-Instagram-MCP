#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { baixarMaisCurtidos } from './baixar.js';

// stdout é exclusivo do protocolo MCP.
const log = (mensagem) => console.error(`[instagram-top-videos-download] ${mensagem}`);

const server = new McpServer({ name: 'instagram-top-videos-download', version: '1.0.0' });

server.registerTool(
  'download_top_videos',
  {
    title: 'Baixar vídeos mais curtidos',
    description:
      'Lê o lista.csv de uma conta do Instagram, ordena os vídeos por curtidas e baixa os mais curtidos, ' +
      'sem login, na mesma pasta do CSV, com o nome <ordem>_<shortcode>.mp4. A conta é o nome dessa pasta. ' +
      'Vídeos com erro são ignorados e listados no resumo.',
    inputSchema: {
      csvPath: z.string().trim().min(1)
        .describe('Caminho do lista.csv, absoluto ou relativo, ou da pasta que o contém'),
      count: z.number().int().positive().describe('Quantidade de vídeos a baixar, a partir do mais curtido'),
    },
  },
  async ({ csvPath, count }, extra) => {
    const progressToken = extra._meta?.progressToken;
    try {
      const resumo = await baixarMaisCurtidos({
        csvPath,
        count,
        log,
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
