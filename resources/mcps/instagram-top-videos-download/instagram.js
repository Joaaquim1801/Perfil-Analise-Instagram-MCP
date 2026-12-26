// Resolução e download de vídeos por chamadas HTTP públicas, sem login nem cookies.
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const BASE = 'https://www.instagram.com';
const DOC_ID = '10015901848480474';
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
};

const HEADERS_PAGINA = {
  ...HEADERS,
  Accept: 'text/html,application/xhtml+xml',
  'sec-fetch-mode': 'navigate',
  'sec-fetch-dest': 'document',
  'sec-fetch-site': 'none',
};

// "bloqueio" indica recusa de acesso, e não um problema daquele vídeo.
function erroDeAcesso(mensagem, bloqueio) {
  return Object.assign(new Error(mensagem), { bloqueio });
}

async function buscarTexto(url, headers) {
  const resposta = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
  const texto = await resposta.text();
  if (!resposta.ok) {
    throw erroDeAcesso(`HTTP ${resposta.status}`, [401, 403, 429].includes(resposta.status));
  }
  if (new URL(resposta.url).pathname.startsWith('/accounts/login')) {
    throw erroDeAcesso('redirecionado para o login', true);
  }
  return texto;
}

function buscarMidia(obj, shortcode) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (obj.code === shortcode && obj.video_versions?.[0]?.url) return obj;
  for (const valor of Object.values(obj)) {
    const achado = buscarMidia(valor, shortcode);
    if (achado) return achado;
  }
  return undefined;
}

// A página também traz outros vídeos: só vale a mídia com o shortcode pedido.
export function lerPaginaReel(html, shortcode) {
  for (const [, json] of html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!json.includes('"video_versions"')) continue;
    try {
      const midia = buscarMidia(JSON.parse(json), shortcode);
      if (midia) return midia.video_versions[0].url;
    } catch {
      // Bloco ilegível: tenta o próximo.
    }
  }
  throw new Error('página sem a URL do vídeo');
}

// Aqui o JSON vem dentro de uma string JSON, por isso a decodificação dupla.
export function lerIncorporacao(html) {
  const valor = html.match(/\\"video_url\\":\\"(.+?)\\"/)?.[1];
  if (!valor) throw new Error('página sem a URL do vídeo');
  return JSON.parse(`"${JSON.parse(`"${valor}"`)}"`);
}

async function viaGraphql(shortcode) {
  const url = new URL(`${BASE}/graphql/query`);
  url.searchParams.set('doc_id', DOC_ID);
  url.searchParams.set('variables', JSON.stringify({ shortcode }));
  const texto = await buscarTexto(url, {
    ...HEADERS,
    Accept: 'application/json',
    Referer: `${BASE}/reel/${shortcode}/`,
    'x-ig-app-id': '936619743392459',
  });
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    throw erroDeAcesso('resposta não é JSON (provável página de login)', true);
  }
  const videoUrl = json?.data?.xdt_shortcode_media?.video_url;
  if (!videoUrl) throw new Error('resposta sem video_url');
  return videoUrl;
}

const CAMINHOS = [
  ['página do reel', async (s) => lerPaginaReel(await buscarTexto(`${BASE}/reel/${s}/`, HEADERS_PAGINA), s)],
  ['incorporação', async (s) => lerIncorporacao(await buscarTexto(`${BASE}/reel/${s}/embed/captioned/`, HEADERS_PAGINA))],
  ['GraphQL', viaGraphql],
];

// Tenta cada caminho até um funcionar. Se todos forem recusados, o erro sai com
// bloqueio = true, para que os próximos vídeos não insistam.
export async function resolverVideoUrl(shortcode) {
  const falhas = [];
  let bloqueio = true;
  for (const [nome, resolver] of CAMINHOS) {
    try {
      return await resolver(shortcode);
    } catch (erro) {
      falhas.push(`${nome}: ${erro.cause?.message ?? erro.message}`);
      if (!erro.bloqueio) bloqueio = false;
    }
  }
  throw erroDeAcesso(falhas.join('; '), bloqueio);
}

export async function baixarArquivo(url, destino) {
  const resposta = await fetch(url, {
    headers: { ...HEADERS, Referer: 'https://www.instagram.com/' },
    signal: AbortSignal.timeout(5 * 60_000),
  });
  if (!resposta.ok || !resposta.body) throw new Error(`HTTP ${resposta.status} ao baixar o arquivo`);

  // Só recebe o nome final depois de completo.
  const parcial = `${destino}.part`;
  try {
    await pipeline(Readable.fromWeb(resposta.body), fs.createWriteStream(parcial));
    await fs.promises.rename(parcial, destino);
  } catch (erro) {
    await fs.promises.rm(parcial, { force: true }).catch(() => {});
    throw erro;
  }
}
