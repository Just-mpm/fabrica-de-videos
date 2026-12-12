/* ============================================================
   PEÇA `spotlight-foto` — Holofote Investigativo em Foto v5
   Pega qualquer foto, escurece o entorno com máscara radial e
   acende um holofote circular em `(focoX, focoY)` (%) com anel
   luminoso e rótulo editorial destacando o detalhe.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "spotlight-foto",
  camada: "core",
  funcao: "destaca um detalhe específico de uma foto com holofote circular, zoom suave e rótulo editorial",
  usa: "src, focoX, focoY, raio, rotulo, sub, cor, x, y, w, h, at, dur",
  naoFaz: "não usar sem imagem `src`",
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
    src = "",
    focoX = 50,
    focoY = 46,
    raio = 165,
    rotulo = "",
    sub = "",
    cor = "var(--cyan)",
    at = 0.2,
    dur = 3.2,
    formato = "16:9",
  } = p;

  if (!String(src).trim()) {
    throw new Error('spotlight-foto: falta `src` (caminho da foto)');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `sf-${++seq}`;
  const fxRaw = Number(focoX);
  const fyRaw = Number(focoY);
  const fxNorm = Number.isFinite(fxRaw) ? (fxRaw > 0 && fxRaw <= 1 ? fxRaw * 100 : fxRaw) : 50;
  const fyNorm = Number.isFinite(fyRaw) ? (fyRaw > 0 && fyRaw <= 1 ? fyRaw * 100 : fyRaw) : 46;
  const fx = Math.max(15, Math.min(85, fxNorm));
  const fy = Math.max(18, Math.min(82, fyNorm));
  const r = Math.max(90, Math.min(280, Number(raio) || 165));
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const cardDir = fx > 58 ? "left" : "right";
  const cardPos =
    cardDir === "right"
      ? `left:calc(${fx}% + ${r + 36}px);top:calc(${fy}% - 44px);`
      : `right:calc(${100 - fx}% + ${r + 36}px);top:calc(${fy}% - 44px);text-align:right;`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="sf-wrap" style="${boxStyle}" data-layout-allow-overflow>
    <div class="sf-photo" data-layout-ignore>
      <img src="${src}" alt="" class="sf-img"/>
    </div>
    <div class="sf-shade" style="background:radial-gradient(circle ${r}px at ${fx}% ${fy}%, transparent 0%, transparent 78%, rgba(4,6,12,0.82) 100%)" data-layout-ignore></div>
    <div class="sf-ring" style="left:${fx}%;top:${fy}%;width:${r * 2}px;height:${r * 2}px;margin:-${r}px 0 0 -${r}px;border-color:${cor}" data-layout-ignore></div>
    ${
      rotulo
        ? `<div class="sf-label" style="${cardPos}border-color:${cor}">
             <div class="sf-title t-display" style="color:${cor}">${esc(rotulo)}</div>
             ${sub ? `<div class="sf-sub t-body">${esc(sub)}</div>` : ""}
           </div>`
        : ""
    }
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const photo = box.querySelector('.sf-photo');
        const shade = box.querySelector('.sf-shade');
        const ring = box.querySelector('.sf-ring');
        const lbl = box.querySelector('.sf-label');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};

        tl.set([shade, ring, lbl].filter(Boolean), { opacity: 0 }, 0);
        if (photo) tl.fromTo(photo, { scale: 1.0 }, { scale: 1.08, duration: d, ease: 'sine.out' }, t0);
        if (shade) tl.to(shade, { opacity: 1, duration: 0.65, ease: 'power2.out' }, t0 + 0.15);
        if (ring) tl.fromTo(ring, { scale: 1.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }, t0 + 0.25);
        if (lbl) tl.fromTo(lbl, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }, t0 + 0.55);
      }
    }`;

  return {
    html,
    css: `
      .sf-wrap { overflow: hidden; }
      .sf-photo { position: absolute; inset: -24px; pointer-events: none; }
      .sf-img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .sf-empty { width: 100%; height: 100%; background: #141920; }
      .sf-shade { position: absolute; inset: 0; pointer-events: none; }
      .sf-ring {
        position: absolute; border-radius: 50%; border: 3px solid;
        box-shadow: 0 0 32px rgba(var(--cyan-rgb), 0.5), inset 0 0 24px rgba(var(--cyan-rgb), 0.2);
        pointer-events: none;
      }
      .sf-label {
        position: absolute; z-index: 4; max-width: 460px; padding: 20px 28px; border-radius: 16px;
        background: rgba(var(--bg-2-rgb), 0.92); border: 2px solid;
        box-shadow: 0 22px 44px rgba(0, 0, 0, 0.65);
      }
      .sf-title { font-size: 34px; line-height: 1.1; }
      .sf-sub { margin-top: 8px; font-size: 28px; color: var(--ink-soft); line-height: 1.3; }
    `,
    script,
  };
}
