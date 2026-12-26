#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { coletar } from './coletar.js';

// resources/mcps/instagram-videos -> resources/videos
const pastaVideos = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../videos');
const server = new McpServer({ name: 'instagram-videos', version: '1.0.0' });

server.registerTool(
  'listar_videos',
  {
    title: 'Listar vídeos do Instagram',
    description:
      'Baixa, sem login, a lista de vídeos públicos de uma conta do Instagram (link, data, legenda, ' +
      'visualizações, curtidas, comentários) e salva em resources/videos/<conta>/lista.csv, do mais novo ' +
      'para o mais antigo. Se a lista já existir, inclui os vídeos novos e atualiza os números. ' +
      'Contas grandes podem levar vários minutos.',
    inputSchema: {
      conta: z.string().describe('Nome da conta (com ou sem @) ou link do perfil'),
      max_paginas: z.number().int().positive().optional()
        .describe('Limite de páginas (12 itens cada) por aba. Padrão: todas'),
    },
  },
  async ({ conta, max_paginas: maxPaginas }, extra) => {
    const progressToken = extra._meta?.progressToken;
    try {
      const resultado = await coletar({
        conta,
        maxPaginas,
        pastaVideos,
        aoAvancar: async (progress, message) => {
          if (progressToken === undefined) return;
          await extra.sendNotification({
            method: 'notifications/progress',
            params: { progressToken, progress, message },
          }).catch(() => {});
        },
      });
      return { content: [{ type: 'text', text: JSON.stringify(resultado, null, 2) }] };
    } catch (erro) {
      return { isError: true, content: [{ type: 'text', text: `Falha: ${erro.message}` }] };
    }
  },
);

await server.connect(new StdioServerTransport());
