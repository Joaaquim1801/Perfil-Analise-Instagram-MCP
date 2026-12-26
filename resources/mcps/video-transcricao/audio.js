// Extração e divisão do áudio com o ffmpeg que vem no pacote ffmpeg-static.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

// Mono, 16 kHz e 32 kbps: cerca de 0,24 MB por minuto, com a fala ainda clara.
const BITRATE = 32_000;
// Uma parte de 20 min tem cerca de 5 MB, bem abaixo dos 25 MB aceitos pela
// OpenAI. O teto de duração também evita respostas cortadas em áudios longos.
const PARTE_MAX_S = 20 * 60;

function rodar(args, signal) {
  if (!ffmpeg || !fs.existsSync(ffmpeg)) {
    throw new Error('ffmpeg não encontrado: rode "npm install" em resources/mcps/video-transcricao');
  }
  return new Promise((ok, falhar) => {
    const processo = spawn(ffmpeg, ['-hide_banner', '-nostdin', '-nostats', '-y', ...args], {
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true,
      signal,
    });
    let saida = '';
    processo.stderr.setEncoding('utf8').on('data', (trecho) => { saida += trecho; });
    processo.on('error', falhar);
    processo.on('close', (codigo) => {
      if (codigo === 0) ok(saida);
      else if (/matches no streams/i.test(saida)) falhar(new Error('o vídeo não tem áudio'));
      else falhar(new Error(`ffmpeg falhou: ${saida.trim().split('\n').slice(-2).join(' ').slice(0, 300)}`));
    });
  });
}

export async function extrairAudio(video, pasta, signal) {
  const audio = path.join(pasta, 'audio.mp3');
  await rodar([
    '-loglevel', 'error', '-i', video, '-map', '0:a:0', '-vn', '-map_metadata', '-1',
    '-ac', '1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', String(BITRATE), audio,
  ], signal);
  return audio;
}

// Corta na última pausa da segunda metade de cada parte, para não partir uma
// frase. Sem pausa ali, corta no limite.
export function planejarCortes(duracao, pausas, maximo = PARTE_MAX_S) {
  const cortes = [0];
  while (duracao - cortes.at(-1) > maximo) {
    const inicio = cortes.at(-1);
    cortes.push(pausas.findLast((p) => p > inicio + maximo / 2 && p <= inicio + maximo) ?? inicio + maximo);
  }
  return cortes;
}

export async function dividirAudio(audio, pasta, signal) {
  // O bitrate é constante, então o tamanho dá a duração.
  const duracao = ((await fs.promises.stat(audio)).size * 8) / BITRATE;
  if (duracao <= PARTE_MAX_S) return [audio];

  const saida = await rodar(['-i', audio, '-af', 'silencedetect=noise=-35dB:d=0.4', '-f', 'null', '-'], signal);
  const pausas = [...saida.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)]
    .map(([, fim, tamanho]) => Number(fim) - Number(tamanho) / 2);

  const cortes = planejarCortes(duracao, pausas);
  const partes = [];
  for (const [i, inicio] of cortes.entries()) {
    const parte = path.join(pasta, `parte-${i + 1}.mp3`);
    const limite = i + 1 < cortes.length ? ['-t', String(cortes[i + 1] - inicio)] : [];
    await rodar(['-loglevel', 'error', '-ss', String(inicio), '-i', audio, ...limite, '-c', 'copy', parte], signal);
    partes.push(parte);
  }
  return partes;
}
