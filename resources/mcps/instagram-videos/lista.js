// Leitura, mesclagem e gravação do lista.csv.
import fs from 'node:fs';
import path from 'node:path';

export const COLUNAS = [
  'codigo', 'url', 'data_publicacao', 'legenda',
  'visualizacoes', 'curtidas', 'comentarios', 'atualizado_em',
];
const BOM = '\uFEFF'; // faz o Excel reconhecer os acentos

export function paraCsv(videos) {
  const campo = (v) => {
    const s = String(v ?? '');
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const linhas = videos.map((v) => COLUNAS.map((c) => campo(v[c])).join(','));
  return BOM + [COLUNAS.join(','), ...linhas].join('\r\n') + '\r\n';
}

export function lerCsv(texto) {
  const linhas = [];
  let linha = [], campo = '', aspas = false;
  const t = texto.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (aspas) {
      if (c !== '"') campo += c;
      else if (t[i + 1] === '"') { campo += '"'; i++; }
      else aspas = false;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; }
    else if (c === '\n') { linha.push(campo); linhas.push(linha); linha = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }

  const [cabecalho, ...resto] = linhas;
  if (!cabecalho) return [];
  // Não regravar por cima de um arquivo que não entendemos.
  if (!cabecalho.includes('codigo') || !cabecalho.includes('data_publicacao')) {
    throw new Error('lista.csv existente tem formato desconhecido; nada foi alterado');
  }
  return resto
    .map((l) => Object.fromEntries(cabecalho.map((c, i) => [c, l[i] ?? ''])))
    .filter((v) => v.codigo);
}

export class Lista {
  constructor(arquivo) {
    this.arquivo = arquivo;
    const antigos = fs.existsSync(arquivo) ? lerCsv(fs.readFileSync(arquivo, 'utf8')) : [];
    this.videos = new Map(antigos.map((v) => [v.codigo, v]));
    this.anteriores = new Set(this.videos.keys());
    this.vistos = new Set();
  }

  // Insere vídeos novos e atualiza os conhecidos, sem apagar um valor já salvo
  // quando a resposta vem sem ele.
  mesclar(videos, agora = new Date().toISOString()) {
    for (const video of videos) {
      const preenchidos = Object.fromEntries(Object.entries(video).filter(([, v]) => v !== ''));
      const atual = { ...this.videos.get(video.codigo), ...preenchidos };
      if (video.visualizacoes !== '' || video.curtidas !== '' || !atual.atualizado_em) {
        atual.atualizado_em = agora;
      }
      this.videos.set(video.codigo, atual);
      this.vistos.add(video.codigo);
    }
  }

  ordenados() {
    return [...this.videos.values()].sort((a, b) =>
      a.data_publicacao < b.data_publicacao ? 1 : a.data_publicacao > b.data_publicacao ? -1 : 0);
  }

  salvar() {
    fs.mkdirSync(path.dirname(this.arquivo), { recursive: true });
    // Grava à parte e renomeia, para uma interrupção não corromper a lista.
    const tmp = `${this.arquivo}.tmp`;
    fs.writeFileSync(tmp, paraCsv(this.ordenados()));
    fs.renameSync(tmp, this.arquivo);
  }

  get resumo() {
    const novos = [...this.vistos].filter((c) => !this.anteriores.has(c)).length;
    return { total: this.videos.size, novos, atualizados: this.vistos.size - novos };
  }
}
