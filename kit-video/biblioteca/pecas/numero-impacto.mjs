/* ============================================================
   PEÇA `numero-impacto` — Big Stat Cinematográfico v4.2
   Número gigante com contagem animada, anel/halo luminoso de
   fundo, rótulo editorial e subtítulo — responsivo 16:9 e 9:16.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "numero-impacto",
  camada: "core",
  funcao: "grande número estatístico animado com halo luminoso, prefixo/sufixo, rótulo e subtítulo",
  usa: "de, valor, prefixo, sufixo, rotulo, sub, cor, tamanho, x, y, w, h, at, dur",
  naoFaz: "não usar para textos longos; pensado para 1 dado central de alto impacto",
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
    de = 0,
    valor = null,
    prefixo = "",
    sufixo = "",
    rotulo = "",
    sub = "",
    cor = "var(--cyan)",
    tamanho = null,
    at = 0.2,
    dur = 1.6,
    formato = "16:9",
  } = p;

  if (valor == null || !Number.isFinite(Number(valor))) {
    throw new Error("numero-impacto: falta `valor` numérico (ex.: valor: 95)");
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `ni-${++seq}`;
  const fontSize = tamanho ?? (vertical ? 116 : 152);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const valorSpan = semAnim
    ? `<span class="ni-val">${Number(valor).toLocaleString("pt-BR")}</span>`
    : `<span class="ni-val" data-at="${at}" data-anim="count" data-from="${Number(de)}" data-to="${Number(valor)}" data-dur="${Number(dur)}">${Number(de)}</span>`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="ni-wrap" style="${boxStyle}">
    <div class="ni-halo" style="background:radial-gradient(circle, ${cor} 0%, transparent 68%)${semAnim ? ";opacity:0.26" : ""}" data-layout-ignore></div>
    <div class="ni-ring" style="border-color:${cor}${semAnim ? ";opacity:0.35" : ""}" data-layout-ignore></div>
    <div class="ni-content">
      ${rotulo ? `<div class="ni-label t-body" style="color:${cor}">${esc(rotulo)}</div>` : ""}
      <div class="ni-number t-display" style="font-size:${fontSize}px">
        ${prefixo ? `<span class="ni-affix">${esc(prefixo)}</span>` : ""}${valorSpan}${sufixo ? `<span class="ni-affix">${esc(sufixo)}</span>` : ""}
      </div>
      ${sub ? `<div class="ni-sub t-body">${esc(sub)}</div>` : ""}
    </div>
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const halo = box.querySelector('.ni-halo');
        const ring = box.querySelector('.ni-ring');
        const lbl = box.querySelector('.ni-label');
        const sub = box.querySelector('.ni-sub');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        tl.set([halo, ring, lbl, sub].filter(Boolean), { opacity: 0 }, 0);
        tl.fromTo(halo, { scale: 0.4, opacity: 0 }, { scale: 1.15, opacity: 0.26, duration: d * 0.75, ease: 'power3.out' }, t0);
        tl.fromTo(ring, { scale: 0.55, opacity: 0 }, { scale: 1, opacity: 0.35, duration: d * 0.65, ease: 'expo.out' }, t0 + 0.08);
        if (lbl) tl.fromTo(lbl, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, t0);
        if (sub) tl.fromTo(sub, { y: 20, opacity: 0 }, { y: 0, opacity: 0.9, duration: 0.5, ease: 'power2.out' }, t0 + d * 0.55);
      }
    }`;

  return {
    html,
    css: `
      .ni-wrap { display: flex; align-items: center; justify-content: center; overflow: hidden; }
      .ni-halo {
        position: absolute; width: 640px; height: 640px; border-radius: 50%;
        filter: blur(52px); mix-blend-mode: screen; pointer-events: none;
      }
      .ni-ring {
        position: absolute; width: 460px; height: 460px; border-radius: 50%;
        border: 2px solid; opacity: 0.3; pointer-events: none;
      }
      .ni-content { position: relative; z-index: 3; text-align: center; padding: 0 60px; }
      .ni-label {
        font-size: 30px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase;
        margin-bottom: 16px;
      }
      .ni-number {
        color: var(--ink); line-height: 1;
        text-shadow: 0 8px 34px rgba(0, 0, 0, 0.58), 0 0 36px rgba(var(--cyan-rgb), 0.35);
      }
      .ni-affix { opacity: 0.85; }
      .ni-sub {
        margin-top: 22px; font-size: 32px; color: var(--ink-soft); font-weight: 600;
      }
    `,
    script,
  };
}
