/* Gera a lista de capítulos do YouTube a partir do index.html compilado.
   Cada capítulo é uma cena escolhida; o tempo vem do data-start dela.

   Edite CHAPTERS com as cenas deste vídeo: o id da cena (s01, s02…) e o
   título que aparece no YouTube. A primeira linha não precisa ser 0:00 —
   o YouTube usa o primeiro capítulo como início.

   uso: node ferramentas\capitulos.mjs */
import fs from "node:fs";

const CHAPTERS = [
  ["s01", "Abertura"],
  ["s02", "A ideia"],
  ["s03", "Como funciona"],
  ["s04", "O exemplo"],
  ["s05", "O fechamento"],
];

function lerClipes(html) {
  const clipes = new Map();
  for (const tag of html.matchAll(/<div\b[^>]*\bclass="clip"[^>]*>/g)) {
    const texto = tag[0];
    const id = /\bid="([^"]+)"/.exec(texto)?.[1];
    const inicio = /\bdata-start="([\d.]+)"/.exec(texto)?.[1];
    const dur = /\bdata-duration="([\d.]+)"/.exec(texto)?.[1];
    if (!id || inicio == null || dur == null) continue;
    clipes.set(id, { inicio: Number(inicio), dur: Number(dur) });
  }
  return clipes;
}

if (!fs.existsSync("index.html")) {
  console.error("ERRO: index.html não encontrado na raiz do kit — rode o build antes (`node motor/build.mjs montagem/<slug>.mjs`).");
  process.exit(1);
}

const html = fs.readFileSync("index.html", "utf8");
const cenas = lerClipes(html);

if (cenas.size === 0) {
  console.error("ERRO: nenhuma cena encontrada em index.html. Rode o build antes (`node motor/build.mjs montagem/<slug>.mjs`).");
  process.exit(1);
}

const hhmmss = (t) => {
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60);
  return `${mm}:${String(ss).padStart(2, "0")}`;
};

const linhas = [];
let anterior = -1;
let encontrados = 0;
for (const [id, titulo] of CHAPTERS) {
  const c = cenas.get(id);
  if (!c) {
    console.log(`! cena ${id} não existe no build (capítulo "${titulo}" ignorado)`);
    continue;
  }
  encontrados += 1;
  const inicio = Math.floor(c.inicio);
  /* o primeiro capítulo é sempre 0:00 — não tem anterior para comparar */
  if (anterior >= 0 && inicio - anterior < 10)
    console.log(`! capítulo "${titulo}" tem menos de 10 s`);
  if (inicio <= anterior) console.log(`! capítulo "${titulo}" fora de ordem`);
  anterior = inicio;
  linhas.push(`${hhmmss(inicio)} ${titulo}`);
}

if (encontrados === 0) {
  console.error(
    `ERRO: nenhum capítulo da lista CHAPTERS existe no build. Confira os ids no index.html (${[...cenas.keys()].join(", ")}).`,
  );
  process.exit(1);
}

const fim = Math.max(...[...cenas.values()].map((c) => c.inicio + c.dur), 0);
console.log(linhas.join("\n"));
console.log(`\nfilme: ${hhmmss(fim)} · ${encontrados} capítulos`);
