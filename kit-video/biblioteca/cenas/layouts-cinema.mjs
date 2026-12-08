/* ============================================================
   LAYOUTS AUTOMÁTICOS DE CINEMA — KIT-VIDEO v5
   Elimina o cálculo manual de `x`/`y`/`w` para qualquer IA:
     - `palco` : 1 protagonista centralizado no quadro seguro
     - `split` : 2 colunas (16:9) ou Topo/Base (9:16)
     - `mural` : grade 2×2 (16:9) ou cascata vertical (9:16)
     - `trio`  : 3 colunas (16:9) ou 3 faixas (9:16)

   - Preserva peças de fundo (full-bleed) e overrides manuais (`x`/`y`).
   - Escalona `at` automaticamente quando omitido (`0.2, 0.55, 0.9...`).
   ============================================================ */

export const LAYOUTS_CINEMA = new Set(["palco", "split", "mural", "trio"]);

const PECAS_FUNDO = new Set(["fundo", "camada-profunda"]);
const PECAS_FULLBLEED_PALCO = new Set([
  "feixe-luz",
  "aurora-liquida",
  "forma-viva",
  "citacao-cinema",
  "numero-impacto",
  "comparador-cinema",
  "mapa-rota",
  "capitulo",
  "spotlight-foto",
  "linha-historia",
  "fim",
]);

function temPosicaoExplicita(p) {
  return p.centralizar === true || ["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null);
}

function slotsPara(layout, formato, qtd) {
  const vertical = formato === "9:16";

  if (layout === "split") {
    return vertical
      ? [
          { x: 95, y: 280, w: 890 },
          { x: 95, y: 810, w: 890 },
        ]
      : [
          { x: 110, y: 265, w: 800 },
          { x: 1010, y: 265, w: 800 },
        ];
  }

  if (layout === "trio") {
    return vertical
      ? [
          { x: 95, y: 290, w: 890 },
          { x: 95, y: 615, w: 890 },
          { x: 95, y: 940, w: 890 },
        ]
      : [
          { x: 100, y: 355, w: 540 },
          { x: 690, y: 355, w: 540 },
          { x: 1280, y: 355, w: 540 },
        ];
  }

  if (layout === "mural") {
    if (vertical) {
      const n = Math.max(1, Math.min(4, qtd));
      const passo = Math.floor(960 / n);
      return Array.from({ length: n }, (_, i) => ({
        x: 95,
        y: 280 + i * passo,
        w: 890,
      }));
    }
    if (qtd === 3) {
      return [
        { x: 110, y: 145, w: 810 },
        { x: 1000, y: 145, w: 810 },
        { x: 460, y: 565, w: 1000 },
      ];
    }
    return [
      { x: 110, y: 145, w: 810 },
      { x: 1000, y: 145, w: 810 },
      { x: 110, y: 560, w: 810 },
      { x: 1000, y: 560, w: 810 },
    ];
  }

  // palco
  return vertical
    ? [{ x: "centro", y: 420, w: 880 }]
    : [{ x: "centro", y: 205, w: 1240 }];
}

/**
 * Aplica layout automático sobre a lista de peças da cena `livre`.
 * Retorna nova lista imutável de peças com posições e tempos escalonados.
 */
export function aplicarLayoutCinema(layout, pecas = [], { formato = "16:9", intervalo = 0.35 } = {}) {
  if (!LAYOUTS_CINEMA.has(layout) || !Array.isArray(pecas)) return pecas;

  const candidatas = pecas.filter((p) => p && !PECAS_FUNDO.has(p.tipo) && !temPosicaoExplicita(p));
  const slots = slotsPara(layout, formato, candidatas.length);

  let idxSlot = 0;
  return pecas.map((p) => {
    if (!p || PECAS_FUNDO.has(p.tipo) || temPosicaoExplicita(p)) return p;

    if (layout === "palco" && PECAS_FULLBLEED_PALCO.has(p.tipo)) {
      const atAuto = p.at === undefined ? 0.15 : p.at;
      return { ...p, at: atAuto };
    }

    const slot = slots[Math.min(idxSlot, slots.length - 1)];
    const atAuto = p.at === undefined ? +(0.2 + idxSlot * intervalo).toFixed(2) : p.at;
    idxSlot += 1;

    return {
      ...p,
      x: slot.x,
      y: slot.y,
      w: p.w ?? slot.w,
      at: atAuto,
    };
  });
}
