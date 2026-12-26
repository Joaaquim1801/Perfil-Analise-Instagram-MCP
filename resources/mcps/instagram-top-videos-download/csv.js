// Leitura do lista.csv e ordenação por curtidas.

// O MCP instagram-videos grava as colunas em português; os dois nomes valem.
const COLUNAS = {
  shortcode: ['shortcode', 'codigo'],
  likes: ['likes', 'curtidas'],
};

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
  return linhas;
}

// Devolve [{ ordem, shortcode, likes }], do mais curtido para o menos curtido.
export function ordenarPorLikes(texto) {
  const [cabecalho = [], ...linhas] = lerCsv(texto);
  const nomes = cabecalho.map((c) => c.trim().toLowerCase());
  const indice = (coluna) => {
    const i = nomes.findIndex((n) => COLUNAS[coluna].includes(n));
    if (i < 0) throw new Error(`O CSV não tem a coluna "${COLUNAS[coluna].join('" ou "')}"`);
    return i;
  };
  const iShortcode = indice('shortcode');
  const iLikes = indice('likes');

  const unicos = new Map();
  for (const linha of linhas) {
    const shortcode = (linha[iShortcode] ?? '').trim();
    // O shortcode vira nome de arquivo: só o alfabeto usado pelo Instagram.
    if (!/^[A-Za-z0-9_-]+$/.test(shortcode) || unicos.has(shortcode)) continue;
    const valor = (linha[iLikes] ?? '').trim();
    const likes = valor === '' || Number.isNaN(Number(valor)) ? null : Number(valor);
    unicos.set(shortcode, { shortcode, likes });
  }
  // Curtidas desconhecidas vão para o fim, depois de quem tem 0.
  return [...unicos.values()]
    .sort((a, b) => (b.likes ?? -1) - (a.likes ?? -1))
    .map((v, i) => ({ ordem: i + 1, ...v }));
}
