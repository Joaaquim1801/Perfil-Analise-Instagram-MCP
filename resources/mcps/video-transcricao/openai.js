// Chave e chamadas à API de transcrição da OpenAI.
import fs from 'node:fs';
import { parseEnv } from 'node:util';
import OpenAI from 'openai';

const MODELO = 'gpt-transcribe';

// Lida a cada execução: mudar o .env não exige reiniciar o MCP.
export function lerChave(arquivoEnv) {
  const doArquivo = fs.existsSync(arquivoEnv) ? parseEnv(fs.readFileSync(arquivoEnv, 'utf8')) : {};
  const chave = (doArquivo.OPENAI_API_KEY || process.env.OPENAI_API_KEY || '').trim();
  if (!chave) {
    throw new Error(`OPENAI_API_KEY não configurada. Adicione a linha OPENAI_API_KEY=sua-chave em ${arquivoEnv}`);
  }
  return chave;
}

export function criarCliente(apiKey) {
  return new OpenAI({ apiKey, maxRetries: 3 });
}

export async function transcreverAudio(cliente, audio, { idioma, signal } = {}) {
  try {
    const { text } = await cliente.audio.transcriptions.create(
      {
        file: fs.createReadStream(audio),
        model: MODELO,
        response_format: 'json',
        ...(idioma && { languages: [idioma] }),
      },
      { signal },
    );
    return text.trim();
  } catch (erro) {
    if (erro.status === 401) {
      throw Object.assign(new Error('a OpenAI recusou a chave: confira OPENAI_API_KEY no .env'), { fatal: true });
    }
    if (erro.code === 'insufficient_quota') {
      throw Object.assign(new Error('a conta da OpenAI está sem crédito'), { fatal: true });
    }
    throw erro;
  }
}
