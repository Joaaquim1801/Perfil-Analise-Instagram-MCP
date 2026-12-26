import path from 'node:path';
import { FONTES, criarCliente, normalizarConta } from './instagram.js';
import { Lista } from './lista.js';

export async function coletar({ conta: entrada, maxPaginas, pastaVideos, cliente = criarCliente(), aoAvancar = () => {} }) {
  const conta = normalizarConta(entrada);
  const arquivo = path.join(pastaVideos, conta, 'lista.csv');
  const lista = new Lista(arquivo);
  const paginas = {};
  const avisos = [];
  let feitas = 0;

  for (const fonte of FONTES) {
    paginas[fonte.nome] = 0;
    const iterador = cliente.percorrer(conta, fonte, maxPaginas);
    for (;;) {
      let passo;
      try {
        passo = await iterador.next();
      } catch (erro) {
        // Falha de acesso: segue com o que já foi baixado.
        avisos.push(`${fonte.nome}: interrompido após ${paginas[fonte.nome]} página(s): ${erro.message}`);
        break;
      }
      if (passo.done) break;
      paginas[fonte.nome]++;
      lista.mesclar(passo.value);
      if (lista.vistos.size) lista.salvar(); // a cada página, para não perder o progresso
      await aoAvancar(++feitas, `${fonte.nome}: página ${paginas[fonte.nome]}, ${lista.vistos.size} vídeos`);
    }
  }
  return { conta, arquivo: lista.videos.size ? arquivo : null, ...lista.resumo, paginas, avisos };
}
