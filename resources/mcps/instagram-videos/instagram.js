// Acesso às páginas públicas do Instagram, sem login.
//
// A página do perfil já traz a primeira leva de vídeos e o ID da consulta
// GraphQL usada para as páginas seguintes. O ID é lido da página, e não fixado
// aqui, porque o Instagram o troca de tempos em tempos.

const BASE = 'https://www.instagram.com';
const APP_ID = '936619743392459'; // ID público do site instagram.com
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const EPOCA_INSTAGRAM_MS = 1314220021721n;

// "reels" traz as métricas; "posts" completa com legendas e vídeos fora da aba Reels.
export const FONTES = [
  { nome: 'reels', caminho: 'reels/', conexao: 'polaris_clips_connection' },
  { nome: 'posts', caminho: '', conexao: 'polaris_ordered_timeline_connection' },
];

export function normalizarConta(entrada) {
  const conta = String(entrada)
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '')
    .toLowerCase();
  // Também impede que o nome vire um caminho como ".." ao criar a pasta.
  if (!/^[a-z0-9._]{1,30}$/.test(conta) || !/[a-z0-9_]/.test(conta)) {
    throw new Error(`Nome de conta inválido: "${entrada}"`);
  }
  return conta;
}

// Os bits altos do ID da mídia guardam o momento de criação em milissegundos.
export function dataDoId(pk) {
  return new Date(Number((BigInt(pk) >> 23n) + EPOCA_INSTAGRAM_MS)).toISOString();
}

export function extrairVideo(no) {
  const ehVideo =
    no?.__typename === 'XIGPolarisVideoMedia' || no?.media_type === 2 || no?.product_type === 'clips';
  if (!ehVideo || !no.code || !no.pk) return null;
  return {
    codigo: no.code,
    url: `${BASE}/reel/${no.code}/`,
    data_publicacao: dataDoId(no.pk),
    legenda: (no.caption?.text ?? '').replace(/\s+/g, ' ').trim(),
    visualizacoes: no.play_count ?? no.view_count ?? '',
    curtidas: no.like_count ?? '',
    comentarios: no.comment_count ?? '',
  };
}

function buscarChave(obj, chave) {
  if (!obj || typeof obj !== 'object') return undefined;
  if (Object.hasOwn(obj, chave)) return obj[chave];
  for (const valor of Object.values(obj)) {
    const achado = buscarChave(valor, chave);
    if (achado !== undefined) return achado;
  }
  return undefined;
}

export function lerPagina(html, conexao) {
  let dados;
  for (const [, json] of html.matchAll(/<script type="application\/json"[^>]*>([\s\S]*?)<\/script>/g)) {
    if (!json.includes(`"${conexao}"`)) continue;
    try {
      dados = buscarChave(JSON.parse(json), conexao);
    } catch {
      continue;
    }
    if (dados?.edges) break;
  }
  if (!dados?.edges) return null;

  const aba = conexao === 'polaris_clips_connection' ? 'Reels' : 'Posts';
  const consulta = html.match(
    new RegExp(`"queryID":"(\\d+)","variables":(\\{[^{}]*\\}),"queryName":"(\\w*Profile${aba}TabContentQuery)"`),
  );
  return {
    dados,
    consulta: consulta && { id: consulta[1], variaveis: JSON.parse(consulta[2]), nome: consulta[3] },
    csrf: html.match(/"csrf_token":"([^"]+)"/)?.[1] ?? '',
    lsd: html.match(/"LSD",\[\],\{"token":"([^"]+)"/)?.[1] ?? '',
  };
}

export function criarCliente({ fetch = globalThis.fetch, pausaMs = 1200, esperaErroMs = 4000, tentativas = 3 } = {}) {
  const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

  // ler() deve lançar erro se a resposta não servir.
  async function requisitar(url, opcoes, ler) {
    let ultimoErro;
    for (let i = 0; i < tentativas; i++) {
      if (i) await dormir(esperaErroMs * i);
      try {
        const resposta = await fetch(url, { ...opcoes, signal: AbortSignal.timeout(20000) });
        if (resposta.status === 404) return null;
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        return await ler(resposta);
      } catch (erro) {
        ultimoErro = erro;
      }
    }
    throw ultimoErro;
  }

  // Entrega os vídeos página a página. Lança erro se o acesso falhar no meio;
  // o que já foi entregue continua valendo.
  async function* percorrer(conta, fonte, maxPaginas = Infinity) {
    const referer = `${BASE}/${conta}/${fonte.caminho}`;
    let cookie = '';
    const pagina = await requisitar(
      referer,
      {
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/html,application/xhtml+xml',
          'accept-language': 'en-US,en;q=0.9',
          'sec-fetch-mode': 'navigate',
          'sec-fetch-dest': 'document',
          'sec-fetch-site': 'none',
        },
      },
      async (r) => {
        cookie = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
        const lida = lerPagina(await r.text(), fonte.conexao);
        if (!lida) throw new Error('página sem dados públicos (conta inexistente, privada ou acesso bloqueado)');
        return lida;
      },
    );
    if (!pagina) throw new Error('página não encontrada');

    let { dados } = pagina;
    const cursores = new Set();
    for (let n = 1; ; n++) {
      yield dados.edges.map((e) => extrairVideo(e.node)).filter(Boolean);

      const { has_next_page: temMais, end_cursor: cursor } = dados.page_info ?? {};
      if (!temMais || !cursor || n >= maxPaginas) return;
      if (cursores.has(cursor)) throw new Error('o Instagram repetiu o cursor de paginação');
      cursores.add(cursor);
      if (!pagina.consulta) throw new Error('consulta de paginação não encontrada na página');

      await dormir(pausaMs);
      const { id, nome, variaveis } = pagina.consulta;
      dados = await requisitar(
        `${BASE}/api/graphql`,
        {
          method: 'POST',
          headers: {
            'user-agent': USER_AGENT,
            cookie,
            origin: BASE,
            referer,
            'x-csrftoken': pagina.csrf,
            'x-fb-lsd': pagina.lsd,
            'x-fb-friendly-name': nome,
            'x-ig-app-id': APP_ID,
            'sec-fetch-site': 'same-origin',
            'sec-fetch-mode': 'cors',
          },
          body: new URLSearchParams({
            av: '0',
            __user: '0',
            __a: '1',
            lsd: pagina.lsd,
            fb_api_caller_class: 'RelayModern',
            fb_api_req_friendly_name: nome,
            server_timestamps: 'true',
            variables: JSON.stringify({ ...variaveis, after: cursor }),
            doc_id: id,
          }),
        },
        async (r) => {
          const conexao = buscarChave(JSON.parse(await r.text()), fonte.conexao);
          if (!conexao?.edges) throw new Error('resposta sem lista de vídeos');
          return conexao;
        },
      );
      if (!dados) throw new Error('HTTP 404 na paginação');
    }
  }

  return { percorrer };
}
