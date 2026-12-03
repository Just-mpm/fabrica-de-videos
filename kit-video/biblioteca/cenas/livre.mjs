/* A cena do kit.
   Não existe cena pronta: toda cena é uma lista de peças posicionadas.
   O desenho mora em biblioteca/pecas/; aqui só se decide o que aparece,
   onde e em que segundo. */

import { htmlDePecas } from "../pecas/index.mjs";

export const contrato = {
  nome: "livre",
  funcao: "a cena: peças soltas sobre o fundo escuro, na posição que o autor escolher",
  duracao: "2,4–15 s",
  obrigatorios: ["pecas"],
  opcionais: ["moldura", "layout", "pilha"],
  naoFaz: "HTML solto, peça que não existe, peça de texto sem x/y",
  observacao:
    "cada peça: { tipo, ...props }. O contrato de cada tipo está no CATALOGO.md. Sem x/y, o cartão/grupo/linha organiza; peça de texto solta precisa de x/y. `at` aceita número (segundos) ou palavra da fala.",
};

/* peças que se posicionam sozinhas a partir da margem quando não recebem x/y */
const PADRAO = { titulo: 140, texto: 140, tag: 140, nota: 140, numero: 140, regua: 140, figura: null };

/* margem segura por formato: 16:9 tem 1920 de largura, 9:16 tem 1080 */
const MARGEM = { "16:9": 140, "9:16": 108 };
const QUADRO = {
  "16:9": { w: 1920, h: 1080, top: 120, bottom: 100, right: 140 },
  "9:16": { w: 1080, h: 1920, top: 292, bottom: 420, right: 180 },
};

const SEMPRE_ABSOLUTO = new Set(["fundo", "figura", "marcador", "fim"]);

function temPosicaoExplicita(p) {
  return ["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null);
}

export function montar({ id, valores, formato = "16:9" }) {
  const { pecas = [], moldura = false, layout = null, pilha = null } = valores;
  const margem = MARGEM[formato] ?? 140;
  const q = QUADRO[formato] ?? QUADRO["16:9"];
  const { w: W, h: H } = q;
  const larguraUtil = W - margem - q.right;

  if (!Array.isArray(pecas) || pecas.length === 0) {
    throw new Error(`livre "${id}": peças vazia — informe ao menos uma peça`);
  }

  const usarPilha = layout === "pilha" || pilha === true || (pilha && typeof pilha === "object");

  if (usarPilha) {
    const cfg = pilha && typeof pilha === "object" ? pilha : {};
    const sx = cfg.x ?? margem;
    const sy = cfg.y ?? q.top;
    const sw = cfg.w ?? (W - sx - q.right);
    const gap = cfg.gap ?? (formato === "9:16" ? 32 : 24);
    const alinhar = cfg.alinhar ?? "flex-start";
    const justificar = cfg.justificar ?? "flex-start";

    const absolutas = [];
    const fluxo = [];
    for (const p of pecas) {
      if (SEMPRE_ABSOLUTO.has(p.tipo) || temPosicaoExplicita(p)) {
        absolutas.push(p);
      } else {
        fluxo.push(p);
      }
    }

    const htmlAbs = htmlDePecas(absolutas, { formato, larguraUtil });
    const htmlFluxo = fluxo.length
      ? `<div class="lv-pilha" style="position:absolute;left:${sx}px;top:${sy}px;width:${sw}px;display:flex;flex-direction:column;gap:${gap}px;align-items:${alinhar};justify-content:${justificar}">\n${htmlDePecas(fluxo, { formato, larguraUtil: sw })}\n</div>`
      : "";

    return {
      body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    ${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}
${htmlAbs}
${htmlFluxo}
  </div>`,
    };
  }

  const comMargem = pecas.map((p) => {
    const mod = PADRAO[p.tipo];
    if (mod != null && p.x == null && p.left == null && p.right == null) {
      return { ...p, x: margem };
    }
    return p;
  });

  for (const p of comMargem) {
    if (p.x != null && (p.x < -200 || p.x > W)) {
      console.log(`[livre] ${id}: peça "${p.tipo}" com x=${p.x} fora do quadro`);
    }
    if (p.y != null && (p.y < -200 || p.y > H)) {
      console.log(`[livre] ${id}: peça "${p.tipo}" com y=${p.y} fora do quadro`);
    }
  }

  return {
    body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    ${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}
${htmlDePecas(comMargem, { formato, larguraUtil })}
  </div>`,
  };
}
