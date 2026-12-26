import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as dormir } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { ordenarPorLikes } from './csv.js';
import { baixarArquivo, resolverVideoUrl } from './instagram.js';

const PAUSA_MS = 2500;
const RAIZ_PROJETO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// Aceita caminho absoluto ou relativo (à pasta atual ou à raiz do projeto).
// Se for uma pasta, usa o lista.csv dentro dela.
function localizarCsv(csvPath) {
  const limpo = csvPath.trim().replace(/^(["'])(.*)\1$/, '$2');
  for (const base of [process.cwd(), RAIZ_PROJETO]) {
    let candidato = path.resolve(base, limpo);
    if (fs.statSync(candidato, { throwIfNoEntry: false })?.isDirectory()) {
      candidato = path.join(candidato, 'lista.csv');
    }
    if (fs.statSync(candidato, { throwIfNoEntry: false })?.isFile()) return candidato;
  }
  throw new Error(`CSV não encontrado: ${csvPath}`);
}

export async function baixarMaisCurtidos({ csvPath, count, log = () => {}, aoAvancar = () => {} }) {
  const csv = localizarCsv(csvPath);
  const pasta = path.dirname(csv);
  const conta = path.basename(pasta);
  const selecionados = ordenarPorLikes(await fs.promises.readFile(csv, 'utf8')).slice(0, count);
  await fs.promises.mkdir(pasta, { recursive: true });

  const arquivos = [];
  const jaExistiam = [];
  const erros = [];
  log(`@${conta}: ${selecionados.length} vídeo(s) selecionado(s)`);

  let acessou = false;
  let interrompido = false;
  for (const [i, { ordem, shortcode, likes }] of selecionados.entries()) {
    const nome = `${ordem}_${shortcode}.mp4`;
    const destino = path.join(pasta, nome);
    if (fs.existsSync(destino)) {
      jaExistiam.push(nome);
      log(`${nome}: já existe`);
    } else {
      if (acessou) await dormir(PAUSA_MS);
      acessou = true;
      try {
        await baixarArquivo(await resolverVideoUrl(shortcode), destino);
        arquivos.push({ arquivo: nome, likes });
        log(`${nome}: baixado`);
      } catch (erro) {
        const motivo = erro.cause?.message ? `${erro.message}: ${erro.cause.message}` : erro.message;
        erros.push({ ordem, shortcode, erro: motivo });
        log(`${nome}: ignorado (${motivo})`);
        if (erro.bloqueio) {
          interrompido = true;
          log('acesso recusado em todos os caminhos: execução interrompida');
          break;
        }
      }
    }
    await aoAvancar(i + 1, selecionados.length, nome);
  }

  return { conta, pasta, solicitados: count, baixados: arquivos.length, arquivos, jaExistiam, erros, interrompido };
}
