import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dividirAudio, extrairAudio } from './audio.js';
import { criarCliente, lerChave, transcreverAudio } from './openai.js';

const RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const EXTENSOES = new Set([
  '.mp4', '.mov', '.m4v', '.mkv', '.webm', '.avi', '.wmv', '.flv', '.mpg', '.mpeg', '.3gp', '.ts',
]);
const SIMULTANEOS = 3;

const ehVideo = (arquivo) => EXTENSOES.has(path.extname(arquivo).toLowerCase());

function localizar(caminho) {
  const limpo = caminho.trim().replace(/^(["'])(.*)\1$/, '$2');
  for (const base of [RAIZ_PROJETO, process.cwd()]) {
    const candidato = path.resolve(base, limpo);
    const info = fs.statSync(candidato, { throwIfNoEntry: false });
    if (info) return { candidato, ehPasta: info.isDirectory() };
  }
  throw new Error(`Caminho não encontrado: ${caminho}`);
}

function listarVideos(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true })
    .filter((item) => item.isFile() && !item.name.startsWith('.') && ehVideo(item.name))
    .map((item) => path.join(pasta, item.name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

// aula.mp4 -> aula.transcricao.txt. Se também houver aula.mov na pasta, a
// extensão entra no nome para que um não sobrescreva o outro.
function destinoDe(video) {
  const { dir, name, base } = path.parse(video);
  const repetido = listarVideos(dir)
    .filter((v) => path.parse(v).name.toLowerCase() === name.toLowerCase()).length > 1;
  return path.join(dir, `${repetido ? base : name}.transcricao.txt`);
}

async function transcreverVideo({ video, destino, cliente, idioma, signal }) {
  const temporaria = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'video-transcricao-'));
  try {
    const audio = await extrairAudio(video, temporaria, signal);
    const textos = [];
    for (const parte of await dividirAudio(audio, temporaria, signal)) {
      textos.push(await transcreverAudio(cliente, parte, { idioma, signal }));
    }
    const texto = textos.filter(Boolean).join(' ');

    // Só recebe o nome final depois de completo.
    const parcial = `${destino}.part`;
    try {
      await fs.promises.writeFile(parcial, texto, 'utf8');
      await fs.promises.rename(parcial, destino);
    } catch (erro) {
      await fs.promises.rm(parcial, { force: true }).catch(() => {});
      throw erro;
    }
    return texto;
  } finally {
    await fs.promises.rm(temporaria, { recursive: true, force: true }).catch(() => {});
  }
}

export async function transcreverCaminho({
  caminho, forcar = false, idioma, signal, log = () => {}, aoAvancar = () => {},
}) {
  const { candidato, ehPasta } = localizar(caminho);
  if (!ehPasta && !ehVideo(candidato)) {
    throw new Error(`Formato não reconhecido como vídeo: ${path.basename(candidato)}`);
  }
  const videos = ehPasta ? listarVideos(candidato) : [candidato];
  if (!videos.length) throw new Error(`Nenhum vídeo encontrado em ${candidato}`);

  const cliente = criarCliente(lerChave(path.join(RAIZ_PROJETO, '.env')));
  const transcritos = [];
  const pulados = [];
  const erros = [];
  const fila = [];
  for (const video of videos) {
    const destino = destinoDe(video);
    if (!forcar && fs.existsSync(destino)) pulados.push(path.basename(video));
    else fila.push({ video, destino });
  }
  log(`${fila.length} vídeo(s) a transcrever, ${pulados.length} já transcrito(s)`);

  const total = fila.length;
  let concluidos = 0;
  let interrompido = null;

  async function trabalhar() {
    while (fila.length && !interrompido && !signal?.aborted) {
      const { video, destino } = fila.shift();
      const nome = path.basename(video);
      try {
        const texto = await transcreverVideo({ video, destino, cliente, idioma, signal });
        transcritos.push({ video: nome, arquivo: path.basename(destino), ...(texto ? {} : { aviso: 'nenhuma fala detectada' }) });
        log(`${nome}: transcrito`);
      } catch (erro) {
        erros.push({ video: nome, erro: erro.message });
        log(`${nome}: ignorado (${erro.message})`);
        // Chave inválida ou conta sem crédito: os próximos falhariam igual.
        if (erro.fatal) interrompido = erro.message;
      }
      await aoAvancar(++concluidos, total, nome);
    }
  }
  await Promise.all(Array.from({ length: Math.min(SIMULTANEOS, total) }, trabalhar));

  return {
    pasta: ehPasta ? candidato : path.dirname(candidato),
    encontrados: videos.length,
    transcritos,
    pulados,
    erros,
    ...(interrompido && { interrompido, naoProcessados: fila.map(({ video }) => path.basename(video)) }),
  };
}
