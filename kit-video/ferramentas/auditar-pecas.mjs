/* audita peças soltas das cenas `livre` e das estações de `canvas`:
   toda peça posicionada fora de `layout: "pilha"` precisa de x (ou left/right)
   e y (ou top/bottom); sem x ela cai no fluxo e cola na borda esquerda.

   Exceções que não são defeito:
   - cenas/estações com `layout: "pilha"` ou `pilha: true` (fluxo vertical);
   - tipos que a cena `livre` já posiciona na margem (PADRAO em cenas/livre.mjs);
   - `figura`, que se posiciona por `lado` (left/right);
   - `marcador`, que se posiciona por `caixa`;
   - `fundo`, que cobre o quadro inteiro de propósito;
   - `fim`, que ocupa o quadro 1920x1080/1080x1920 inteiro. */

import { PECAS } from "../biblioteca/pecas/index.mjs";

const entrada = process.argv[2] || "demo-livre";
const caminho = entrada.endsWith(".mjs") ? `../montagem/${entrada}` : `../montagem/${entrada}.mjs`;
const mod = await import(caminho);
const film = mod.default;

const POSICIONAVEIS = new Set(Object.keys(PECAS));

// tipos que a cena `livre` cola na margem sozinha quando não recebem x
const NA_MARGEM = new Set(["titulo", "texto", "tag", "nota", "numero", "regua"]);

// peças que se posicionam por outra chave ou cobrem o quadro todo
const POR_OUTRA_CHAVE = {
  figura: ["lado"],
  marcador: ["caixa"],
  fundo: ["qual"],
};
const SEM_POSICAO_OBRIGATORIA = new Set(["fim"]);

function temPilha(cfg) {
  return cfg?.layout === "pilha" || cfg?.pilha === true || (cfg?.pilha && typeof cfg.pilha === "object");
}

let n = 0;

function verificarLista(pecas, prefixo, { usarNaMargem = true } = {}) {
  (pecas || []).forEach((p, j) => {
    if (!p || !POSICIONAVEIS.has(p.tipo)) return;
    if (SEM_POSICAO_OBRIGATORIA.has(p.tipo)) return;
    const alternativas = POR_OUTRA_CHAVE[p.tipo] || [];
    if (alternativas.some((k) => p[k] != null)) return;
    const temX = p.x != null || p.left != null || p.right != null || (usarNaMargem && NA_MARGEM.has(p.tipo));
    const temY = p.y != null || p.top != null || p.bottom != null;
    if (!temX || !temY) {
      n += 1;
      const rot = p.texto || p.src || p.forma || "";
      console.log(
        `${prefixo}/${String(j + 1).padStart(2)} ${p.tipo.padEnd(10)} ${!temX ? "sem x " : ""}${!temY ? "sem y " : ""} ${String(rot).slice(0, 46)}`,
      );
    }
  });
}

film.cenas.forEach((c, i) => {
  const numCena = String(i + 1).padStart(2);
  if (c.bloco === "livre") {
    if (temPilha(c.valores)) return;
    verificarLista(c.valores?.pecas, numCena, { usarNaMargem: true });
    return;
  }
  if (c.bloco === "canvas") {
    const estacoes = c.valores?.estacoes || [];
    estacoes.forEach((est) => {
      if (est.custom || est.html || est.src || est.tipo === "custom") return;
      if (temPilha(est)) return;
      verificarLista(est.pecas, `${numCena}:${est.id}`, { usarNaMargem: false });
    });
  }
});

console.log(`\n${n} peça(s) fora de posição`);
