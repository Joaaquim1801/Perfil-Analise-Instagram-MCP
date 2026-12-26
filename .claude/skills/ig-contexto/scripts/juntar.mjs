#!/usr/bin/env node
// Junta as transcrições de uma pasta num texto só e conta expressões.
//   node juntar.mjs <pasta>                       junta e mostra o resumo
//   node juntar.mjs <pasta> --contar "a" "b c"    ocorrências de cada expressão
//   node juntar.mjs <pasta> --frequentes          expressões repetidas entre vídeos
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [pasta, modo, ...termos] = process.argv.slice(2);
const sair = (mensagem) => { console.error(mensagem); process.exit(1); };

if (!pasta) sair('Uso: node juntar.mjs <pasta> [--contar "expressão" ... | --frequentes]');
if (modo && !['--contar', '--frequentes'].includes(modo)) sair(`Opção desconhecida: ${modo}`);
if (modo === '--contar' && !termos.length) sair('Informe ao menos uma expressão depois de --contar');
if (!fs.statSync(pasta, { throwIfNoEntry: false })?.isDirectory()) sair(`Pasta não encontrada: ${pasta}`);

// Se houver arquivos .transcricao.txt, só eles valem; senão, todo .txt.
const textos = fs.readdirSync(pasta).filter((n) => /\.txt$/i.test(n) && !n.startsWith('.'));
const proprios = textos.filter((n) => /\.transcricao\.txt$/i.test(n));
const videos = (proprios.length ? proprios : textos)
  .sort((a, b) => a.localeCompare(b, 'pt', { numeric: true }))
  .map((nome) => ({ nome, texto: fs.readFileSync(path.join(pasta, nome), 'utf8').replace(/^\uFEFF/, '').trim() }));
if (!videos.length) sair(`Nenhuma transcrição (.txt) em ${pasta}`);

const vazios = videos.filter((v) => !v.texto).map((v) => v.nome);
const validos = videos.filter((v) => v.texto);
if (!validos.length) sair('Todas as transcrições estão vazias');

// Palavras em minúsculas, sem pontuação e com acentos.
const palavras = (texto) => texto.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+(?:[-'’][\p{L}\p{N}]+)*/gu) ?? [];
for (const v of validos) v.palavras = palavras(v.texto);

if (modo === '--contar') {
  console.log(`expressão | ocorrências | vídeos (de ${validos.length})`);
  for (const termo of termos) {
    const alvo = palavras(termo);
    let total = 0;
    let em = 0;
    for (const { palavras: p } of validos) {
      let n = 0;
      for (let i = 0; alvo.length && i + alvo.length <= p.length; i++) {
        if (alvo.every((palavra, j) => p[i + j] === palavra)) n++;
      }
      total += n;
      if (n) em++;
    }
    console.log(`${termo} | ${total} | ${em}`);
  }
} else if (modo === '--frequentes') {
  const minimo = Math.min(2, validos.length);
  for (const tamanho of [1, 2, 3, 4, 5]) {
    const contagem = new Map();
    for (const [indice, { palavras: p }] of validos.entries()) {
      for (let i = 0; i + tamanho <= p.length; i++) {
        const chave = p.slice(i, i + tamanho).join(' ');
        const item = contagem.get(chave) ?? { total: 0, em: new Set() };
        item.total++;
        item.em.add(indice);
        contagem.set(chave, item);
      }
    }
    const lista = [...contagem]
      .filter(([chave, item]) => item.total > 1 && item.em.size >= minimo && (tamanho > 1 || chave.length > 2))
      .sort(([, a], [, b]) => b.em.size - a.em.size || b.total - a.total)
      .slice(0, tamanho === 1 ? 60 : 30);
    console.log(`\n## ${tamanho} palavra(s): ocorrências/vídeos`);
    console.log(lista.map(([chave, item]) => `${chave} ${item.total}/${item.em.size}`).join('; ') || '(nenhuma)');
  }
} else {
  const destino = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ig-transcricoes-')), 'juntas.txt');
  fs.writeFileSync(destino, validos.map((v) => `=== ${v.nome} ===\n${v.texto}\n`).join('\n'), 'utf8');
  console.log(`Arquivo: ${destino}`);
  console.log(`Vídeos: ${validos.length} | Palavras: ${validos.reduce((n, v) => n + v.palavras.length, 0)}`);
  for (const v of validos) console.log(`- ${v.nome}: ${v.palavras.length} palavras`);
}
if (vazios.length) console.log(`\nVazias, ignoradas: ${vazios.join(', ')}`);
