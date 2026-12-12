/* ============================================================
   PEÇA `medidor-cinema` — Velocímetro / Medidor de Tensão v5
   Arco semicircular graduado com preenchimento animado e agulha
   física girando de `de` até `para` (0–100) + valor e rótulo.
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "medidor-cinema",
  camada: "core",
  funcao: "medidor semicircular cinematográfico com arco luminoso e agulha física animada de 0 a 100",
  usa: "de, para, valorTexto, rotulo, sub, cor, x, y, w, at, dur",
  naoFaz: "não aceita valores fora da escala 0–100 para o ângulo do arco",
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
    para = null,
    valorTexto = null,
    rotulo = "",
    sub = "",
    cor = "var(--cyan)",
    w = 640,
    at = 0.25,
    dur = 1.6,
  } = p;

  if (para == null || !Number.isFinite(Number(para))) {
    throw new Error("medidor-cinema: falta `para` numérico de 0 a 100 (ex.: para: 92)");
  }

  const semAnim = at === null;
  const uid = `mc-${++seq}`;
  const v0 = Math.max(0, Math.min(100, Number(de) || 0));
  const v1 = Math.max(0, Math.min(100, Number(para) || 0));
  const ang0 = -90 + (v0 / 100) * 180;
  const ang1 = -90 + (v1 / 100) * 180;
  const off0 = +(1 - v0 / 100).toFixed(3);
  const off1 = +(1 - v1 / 100).toFixed(3);
  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const html = `
  <div id="${uid}"${idAttr(p)} class="mc-card" style="${estilo.join(";")}">
    ${rotulo ? `<div class="mc-label t-body" style="color:${cor}">${esc(rotulo)}</div>` : ""}
    <div class="mc-gauge">
      <svg class="mc-svg" viewBox="0 0 420 240" data-layout-ignore>
        <path d="M 40 210 A 170 170 0 0 1 380 210" fill="none" stroke="rgba(var(--line-rgb),0.22)" stroke-width="22" stroke-linecap="round"/>
        <path class="mc-arc" d="M 40 210 A 170 170 0 0 1 380 210" fill="none" stroke="${cor}" stroke-width="22" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="${semAnim ? off1 : off0}"/>
        <g class="mc-needle"${semAnim ? ` transform="rotate(${ang1} 210 210)"` : ""}>
          <line x1="210" y1="210" x2="210" y2="66" stroke="var(--ink)" stroke-width="6" stroke-linecap="round"/>
          <circle cx="210" cy="210" r="14" fill="${cor}"/>
        </g>
      </svg>
    </div>
    <div class="mc-val t-display">${esc(valorTexto ?? `${Math.round(v1)}%`)}</div>
    ${sub ? `<div class="mc-sub t-body">${esc(sub)}</div>` : ""}
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const arc = box.querySelector('.mc-arc');
        const needle = box.querySelector('.mc-needle');
        const val = box.querySelector('.mc-val');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        tl.fromTo(box, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, t0);
        if (arc) tl.fromTo(arc, { strokeDashoffset: ${off0} }, { strokeDashoffset: ${off1}, duration: d, ease: 'power3.out' }, t0 + 0.12);
        if (needle) tl.fromTo(needle, { rotation: ${ang0}, svgOrigin: '210 210' }, { rotation: ${ang1}, svgOrigin: '210 210', duration: d, ease: 'elastic.out(1, 0.65)' }, t0 + 0.12);
        if (val) tl.fromTo(val, { scale: 0.85, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'power2.out' }, t0 + 0.25);
      }
    }`;

  return {
    html,
    css: `
      .mc-card {
        display: flex; flex-direction: column; align-items: center; text-align: center;
        padding: 32px 36px; border-radius: 26px;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.92), rgba(var(--panel-rgb), 0.97));
        border: 2px solid var(--line-2);
        box-shadow: 0 26px 54px rgba(0, 0, 0, 0.48);
      }
      .mc-label { font-size: 28px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; }
      .mc-gauge { width: 100%; max-width: 420px; margin-top: 12px; }
      .mc-svg { width: 100%; height: auto; display: block; overflow: visible; }
      .mc-val { margin-top: -12px; font-size: 64px; line-height: 1; color: var(--ink); }
      .mc-sub { margin-top: 12px; font-size: 28px; color: var(--ink-soft); }
    `,
    script,
  };
}
