/* ============================================================
   PEÇA `capitulo` — Vinheta Cinematográfica de Capítulo v5
   Número gigante translúcido ao fundo, feixe horizontal de luz,
   título em destaque e subtítulo — essencial para vídeos longos.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "capitulo",
  camada: "core",
  funcao: "vinheta de abertura de capítulo com número gigante translúcido, feixe de luz e título",
  usa: "numero, rotulo, titulo, sub, cor, x, y, w, h, at, dur",
  naoFaz: "não usar para parágrafos longos; pensado para 2–3,5s de transição entre atos",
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
    numero = "",
    rotulo = "CAPÍTULO",
    titulo = "",
    sub = "",
    cor = "var(--cyan)",
    at = 0.1,
    dur = 2.2,
    formato = "16:9",
  } = p;

  if (!String(titulo).trim()) {
    throw new Error('capitulo: falta `titulo` (ex.: numero: "01", titulo: "O TESTE")');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `cap-${++seq}`;
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="cap-wrap" style="${boxStyle}" data-layout-allow-overflow>
    ${numero ? `<div class="cap-ghost t-display" style="font-size:${vertical ? 340 : 420}px" data-layout-ignore>${esc(numero)}</div>` : ""}
    <div class="cap-inner">
      <div class="cap-kicker t-body" style="color:${cor}">${esc(rotulo)}${numero ? ` ${esc(numero)}` : ""}</div>
      <div class="cap-line" style="background:linear-gradient(90deg, transparent, ${cor}, transparent)" data-layout-ignore></div>
      <div class="cap-title t-display" style="font-size:${vertical ? 78 : 112}px">${esc(titulo)}</div>
      ${sub ? `<div class="cap-sub t-body">${esc(sub)}</div>` : ""}
    </div>
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const ghost = box.querySelector('.cap-ghost');
        const kicker = box.querySelector('.cap-kicker');
        const line = box.querySelector('.cap-line');
        const title = box.querySelector('.cap-title');
        const sub = box.querySelector('.cap-sub');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const visZero = t0 <= 0.05;

        if (!visZero) tl.set([ghost, kicker, line, title, sub].filter(Boolean), { opacity: 0 }, 0);
        if (ghost) tl.fromTo(ghost, { scale: 1.18, opacity: visZero ? 0.05 : 0 }, { scale: 1, opacity: 0.06, duration: d * 0.7, ease: 'power3.out' }, t0);
        tl.fromTo(kicker, { y: 18, opacity: visZero ? 0.8 : 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, t0);
        tl.fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 1, duration: 0.65, ease: 'expo.out' }, t0 + 0.08);
        tl.fromTo(title, { y: 28, opacity: visZero ? 0.5 : 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: 0.65, ease: 'power3.out' }, t0 + 0.14);
        if (sub) tl.fromTo(sub, { y: 18, opacity: 0 }, { y: 0, opacity: 0.9, duration: 0.5, ease: 'power2.out' }, t0 + 0.38);
      }
    }`;

  return {
    html,
    css: `
      .cap-wrap { display: flex; align-items: center; justify-content: center; overflow: hidden; }
      .cap-ghost {
        position: absolute; z-index: 1; color: var(--ink); opacity: 0.08;
        pointer-events: none; user-select: none; line-height: 0.85;
      }
      .cap-inner {
        position: relative; z-index: 3; text-align: center; padding: 0 90px;
        display: flex; flex-direction: column; align-items: center;
      }
      .cap-kicker { font-size: 30px; font-weight: 800; letter-spacing: 0.22em; text-transform: uppercase; }
      .cap-line {
        width: 340px; height: 3px; border-radius: 999px; margin: 22px 0 28px;
        transform-origin: center center;
        box-shadow: 0 0 22px rgba(var(--cyan-rgb), 0.55);
      }
      .cap-title {
        color: var(--ink); line-height: 1.02;
        text-shadow: 0 10px 36px rgba(0, 0, 0, 0.55);
      }
      .cap-sub { margin-top: 22px; font-size: 32px; color: var(--ink-soft); }
    `,
    script,
  };
}
