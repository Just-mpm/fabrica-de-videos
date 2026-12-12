/* ============================================================
   PEÇA `comparador-cinema` — Tela Dividida Cinematográfica v4.2
   Antes vs. Depois / Mito vs. Realidade / A vs. B com feixe
   divisório luminoso animado, contraste alto e destaque no lado
   vencedor. Adapta-se a 16:9 (lado a lado) e 9:16 (topo/base).
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "comparador-cinema",
  camada: "core",
  funcao: "comparação cinematográfica em tela dividida com feixe divisório luminoso e destaque no vencedor",
  usa: "esq {tag, titulo, texto, valor}, dir {tag, titulo, texto, valor}, vencedor (esq|dir|nenhum), corEsq, corDir, x, y, w, h, at, dur",
  naoFaz: "não usar mais de 2 colunas/lados (para 3+ itens use `lista-cinema`)",
};

let seq = 0;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar(p = {}) {
  const {
    esq = null,
    dir = null,
    vencedor = "dir",
    corEsq = "var(--red)",
    corDir = "var(--cyan)",
    at = 0.2,
    dur = 1.6,
    formato = "16:9",
  } = p;

  if (!esq || typeof esq !== "object" || !dir || typeof dir !== "object") {
    throw new Error(
      'comparador-cinema: informe `esq` e `dir` (ou aliases `esquerda` e `direita`), ex.: esq: { tag: "ANTES", titulo: "..." }, dir: { tag: "DEPOIS", titulo: "..." }',
    );
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `cmp-${++seq}`;
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : vertical
      ? `position:absolute;left:80px;top:320px;width:${W - 160}px;height:940px`
      : `position:absolute;left:120px;top:170px;width:${W - 240}px;height:740px`;

  const ladoHtml = (cfg, cls, cor, ehVencedor) => `
    <div class="cmp-side ${cls}${ehVencedor ? " cmp-win" : ""}" style="--side-c:${cor}">
      ${cfg.tag ? `<div class="cmp-tag t-body">${esc(cfg.tag)}</div>` : ""}
      <div class="cmp-title t-display">${esc(cfg.titulo || "")}</div>
      ${cfg.valor ? `<div class="cmp-val t-display">${esc(cfg.valor)}</div>` : ""}
      ${cfg.texto ? `<div class="cmp-desc t-body">${esc(cfg.texto)}</div>` : ""}
    </div>`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="cmp-wrap${vertical ? " cmp-vert" : ""}" style="${boxStyle}">
    ${ladoHtml(esq, "cmp-esq", corEsq, vencedor === "esq")}
    <div class="cmp-divider" data-layout-ignore>
      <div class="cmp-beam"></div>
      <div class="cmp-vs t-display">VS</div>
    </div>
    ${ladoHtml(dir, "cmp-dir", corDir, vencedor === "dir")}
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const sEsq = box.querySelector('.cmp-esq');
        const sDir = box.querySelector('.cmp-dir');
        const beam = box.querySelector('.cmp-beam');
        const vs = box.querySelector('.cmp-vs');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const vert = ${vertical};

        tl.set([sEsq, sDir, vs], { opacity: 0 }, 0);
        tl.fromTo(beam,
          vert ? { scaleX: 0, opacity: 0.4 } : { scaleY: 0, opacity: 0.4 },
          vert ? { scaleX: 1, opacity: 1, duration: d * 0.45, ease: 'expo.out' } : { scaleY: 1, opacity: 1, duration: d * 0.45, ease: 'expo.out' },
          t0
        );
        tl.fromTo(vs, { scale: 0.3, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2)' }, t0 + 0.14);
        tl.fromTo(sEsq,
          vert ? { y: -40, opacity: 0 } : { x: -60, opacity: 0 },
          { x: 0, y: 0, opacity: 1, duration: d * 0.52, ease: 'power3.out' },
          t0 + 0.18
        );
        tl.fromTo(sDir,
          vert ? { y: 40, opacity: 0 } : { x: 60, opacity: 0 },
          { x: 0, y: 0, opacity: 1, duration: d * 0.52, ease: 'power3.out' },
          t0 + 0.34
        );
      }
    }`;

  return {
    html,
    css: `
      .cmp-wrap {
        display: grid; grid-template-columns: 1fr 80px 1fr; align-items: stretch; gap: 0;
      }
      .cmp-wrap.cmp-vert {
        grid-template-columns: 1fr; grid-template-rows: 1fr 76px 1fr;
      }
      .cmp-side {
        position: relative; display: flex; flex-direction: column; justify-content: center;
        padding: 48px 52px; border-radius: 26px;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.88), rgba(var(--panel-rgb), 0.96));
        border: 2px solid var(--line);
        box-shadow: 0 24px 52px rgba(0, 0, 0, 0.48);
      }
      .cmp-side.cmp-win {
        border-color: var(--side-c);
        box-shadow: 0 0 48px rgba(var(--cyan-rgb), 0.2), 0 28px 56px rgba(0, 0, 0, 0.55);
      }
      .cmp-tag {
        font-size: 28px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase;
        color: var(--side-c); margin-bottom: 16px;
      }
      .cmp-title { font-size: 50px; line-height: 1.04; color: var(--ink); }
      .cmp-val {
        margin-top: 24px; font-size: 74px; line-height: 1; color: var(--side-c);
        text-shadow: 0 0 28px rgba(var(--cyan-rgb), 0.32);
      }
      .cmp-desc { margin-top: 20px; font-size: 30px; line-height: 1.38; color: var(--ink-soft); }
      .cmp-divider {
        position: relative; display: flex; align-items: center; justify-content: center;
      }
      .cmp-beam {
        position: absolute; width: 4px; top: 8%; bottom: 8%; border-radius: 999px;
        background: linear-gradient(180deg, transparent, var(--cyan), transparent);
        box-shadow: 0 0 20px var(--cyan);
        transform-origin: center center;
      }
      .cmp-vert .cmp-beam {
        width: auto; height: 4px; left: 8%; right: 8%; top: 50%; bottom: auto; margin-top: -2px;
        background: linear-gradient(90deg, transparent, var(--cyan), transparent);
      }
      .cmp-vs {
        position: relative; z-index: 2; width: 68px; height: 68px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 28px; color: var(--on-accent); background: var(--cyan);
        box-shadow: 0 0 26px rgba(var(--cyan-rgb), 0.65);
      }
    `,
    script,
  };
}
