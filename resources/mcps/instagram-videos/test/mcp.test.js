import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { coletar } from '../coletar.js';
import { criarCliente, dataDoId, extrairVideo, normalizarConta } from '../instagram.js';
import { Lista, lerCsv, paraCsv } from '../lista.js';

const pk = (dia) => String((BigInt(Date.UTC(2026, 0, dia)) - 1314220021721n) << 23n);
const no = (code, dia, extra = {}) => ({
  __typename: 'XIGPolarisVideoMedia', code, pk: pk(dia), play_count: 100, like_count: 10, comment_count: 1, ...extra,
});
const conexao = (nos, cursor) => ({
  edges: nos.map((node) => ({ node })), page_info: { has_next_page: !!cursor, end_cursor: cursor ?? null },
});
const html = (chave, aba, c) => `
<script type="application/json" data-x>{"queryID":"42","variables":{"first":12,"username":"x"},"queryName":"PolarisLoggedOutDesktopWWWProfile${aba}TabContentQuery"}</script>
<script type="application/json">${JSON.stringify({ a: [{ [chave]: c }] })}</script>
"csrf_token":"c" ["LSD",[],{"token":"l"}`;

// paginas: cursor -> conexão da página seguinte, ou número (status HTTP de erro)
function fetchFalso({ reels, posts = conexao([]), paginas = {} }) {
  return async (url, { body } = {}) => {
    if (url.endsWith('/api/graphql')) {
      assert.equal(body.get('doc_id'), '42');
      const p = paginas[JSON.parse(body.get('variables')).after];
      return typeof p === 'number' ? new Response('', { status: p })
        : new Response(JSON.stringify({ data: { polaris_clips_connection: p } }));
    }
    return new Response(url.endsWith('/reels/')
      ? html('polaris_clips_connection', 'Reels', reels)
      : html('polaris_ordered_timeline_connection', 'Posts', posts));
  };
}
const rodar = (pastaVideos, cfg, extra) => coletar({
  conta: '@Fulano', pastaVideos,
  cliente: criarCliente({ fetch: fetchFalso(cfg), pausaMs: 0, esperaErroMs: 0 }), ...extra,
});
const ler = (pasta) => lerCsv(fs.readFileSync(path.join(pasta, 'fulano', 'lista.csv'), 'utf8'));
const temp = (t) => {
  const p = fs.mkdtempSync(path.join(os.tmpdir(), 'ig-'));
  t.after(() => fs.rmSync(p, { recursive: true }));
  return p;
};

test('normaliza a conta e recusa caminhos', () => {
  for (const c of ['@NASA', 'https://www.instagram.com/nasa/reels/', 'nasa']) assert.equal(normalizarConta(c), 'nasa');
  for (const c of ['..', '../x', '', 'a b']) assert.throws(() => normalizarConta(c));
});

test('data vem do ID (post real da NASA de 07/12/2026)', () => {
  assert.match(dataDoId('4047129633062088525'), /^2026-12-0[78]T/);
});

test('ignora fotos e deixa métrica oculta em branco', () => {
  assert.equal(extrairVideo({ __typename: 'XIGPolarisCarouselMedia', media_type: 8, code: 'a', pk: '1' }), null);
  assert.equal(extrairVideo(no('a', 1, { like_count: null })).curtidas, '');
  assert.equal(extrairVideo(no('a', 1, { like_count: 0 })).curtidas, 0);
});

test('CSV preserva vírgulas, aspas e acentos', () => {
  const v = { codigo: 'a', data_publicacao: 'd', legenda: 'olá, "mundo"\nfim' };
  assert.equal(lerCsv(paraCsv([v]))[0].legenda, v.legenda);
});

test('percorre páginas, junta legendas e ordena do mais novo ao mais antigo', async (t) => {
  const p = temp(t);
  const r = await rodar(p, {
    reels: conexao([no('fixado', 1), no('novo', 9)], 'c1'),
    paginas: { c1: conexao([no('meio', 5)]) },
    posts: conexao([no('novo', 9, { caption: { text: 'oi' }, play_count: undefined, like_count: undefined })]),
  });
  const l = ler(p);
  assert.deepEqual(l.map((v) => v.codigo), ['novo', 'meio', 'fixado']);
  assert.deepEqual([l[0].legenda, l[0].visualizacoes], ['oi', '100']);
  assert.deepEqual([r.novos, r.paginas.reels, r.avisos.length], [3, 2, 0]);
});

test('erro no meio mantém o que já baixou', async (t) => {
  const p = temp(t);
  const r = await rodar(p, { reels: conexao([no('a', 2)], 'c1'), paginas: { c1: 401 } });
  assert.equal(ler(p).length, 1);
  assert.match(r.avisos[0], /HTTP 401/);
});

test('nova execução insere no início, atualiza números e mantém os antigos', async (t) => {
  const p = temp(t);
  await rodar(p, { reels: conexao([no('b', 2), no('a', 1)]) });
  const r = await rodar(p, { reels: conexao([no('c', 3), no('b', 2, { play_count: 999 })]) });
  const l = ler(p);
  assert.deepEqual(l.map((v) => v.codigo), ['c', 'b', 'a']);
  assert.equal(l[1].visualizacoes, '999');
  assert.deepEqual([r.novos, r.atualizados, r.total], [1, 1, 3]);
});

test('respeita max_paginas e não cria arquivo sem vídeos', async (t) => {
  const p = temp(t);
  const r = await rodar(p, { reels: conexao([no('a', 2)], 'c1'), paginas: {} }, { maxPaginas: 1 });
  assert.deepEqual([r.paginas.reels, r.avisos], [1, []]);
  const vazio = temp(t);
  assert.equal((await rodar(vazio, { reels: conexao([]) })).arquivo, null);
  assert.deepEqual(fs.readdirSync(vazio), []);
});

test('não sobrescreve CSV de formato desconhecido', (t) => {
  const arq = path.join(temp(t), 'lista.csv');
  fs.writeFileSync(arq, 'x,y\n1,2\n');
  assert.throws(() => new Lista(arq), /formato desconhecido/);
});
