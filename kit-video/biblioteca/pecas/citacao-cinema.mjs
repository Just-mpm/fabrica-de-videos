/* ============================================================
   PEÇA `citacao-cinema` — Frase de Impacto / Citação Cinema v4.2
   Aspas tipográficas sutis, filete de luz crescendo, frase
   principal em destaque e crédito do autor — responsivo 16:9 e 9:16.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "citacao-cinema",
  camada: "core",
  funcao: "citação ou frase de impacto cinematográfica com aspas sutis, filete de luz crescendo e autor",
  usa: "frase, autor, cor, tamanho, serif, x, y, w, h, at, dur",
  naoFaz: "não usar textos longos de parágrafo inteiro (máx ~22 palavras para manter impacto)",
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
    frase = "",
    autor = "",
    cor = "var(--cyan)",
    tamanho = null,
    serif = true,
    at = 0.2,
    dur = 1.6,
    formato = "16:9",
  } = p;

  if (!String(frase).trim()) {
    throw new Error('citacao-cinema: falta `frase` (ou `texto`)');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `cc-${++seq}`;
  const fontSize = tamanho ?? (vertical ? 54 : 66);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="cc-wrap" style="${boxStyle}">
    <div class="cc-card" style="max-width:${vertical ? 860 : 1340}px">
      <div class="cc-mark editorial-serif" style="color:${cor}${semAnim ? ";opacity:0.42" : ""}" data-layout-ignore>“</div>
      <div class="cc-line" style="background:linear-gradient(90deg, transparent, ${cor}, transparent)" data-layout-ignore></div>
      <div class="cc-quote ${serif ? "editorial-serif" : "t-display"}" style="font-size:${fontSize}px">${esc(frase)}</div>
      ${autor ? `<div class="cc-author t-body" style="color:${cor}">— ${esc(autor)}</div>` : ""}
    </div>
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const mark = box.querySelector('.cc-mark');
        const line = box.querySelector('.cc-line');
        const quote = box.querySelector('.cc-quote');
        const auth = box.querySelector('.cc-author');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        tl.set([mark, line, quote, auth].filter(Boolean), { opacity: 0 }, 0);
        tl.fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 1, duration: d * 0.45, ease: 'expo.out' }, t0);
        tl.fromTo(mark, { y: 24, opacity: 0 }, { y: 0, opacity: 0.42, duration: d * 0.5, ease: 'power3.out' }, t0 + 0.08);
        tl.fromTo(quote, { y: 30, opacity: 0, filter: 'blur(10px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d * 0.65, ease: 'power3.out' }, t0 + 0.16);
        if (auth) {
          tl.fromTo(auth, { y: 18, opacity: 0 }, { y: 0, opacity: 0.92, duration: d * 0.45, ease: 'power2.out' }, t0 + d * 0.48);
        }
      }
    }`;

  return {
    html,
    css: `
      .cc-wrap { display: flex; align-items: center; justify-content: center; padding: 0 80px; }
      .cc-card { position: relative; text-align: center; display: flex; flex-direction: column; align-items: center; }
      .cc-mark {
        font-size: 210px; line-height: 0.6; font-weight: 900; pointer-events: none;
        user-select: none; margin-bottom: -18px;
      }
      .cc-line {
        width: 260px; height: 3px; border-radius: 999px; margin-bottom: 34px;
        transform-origin: center center;
        box-shadow: 0 0 22px rgba(var(--cyan-rgb), 0.55);
      }
      .cc-quote {
        color: var(--ink); font-weight: 700; line-height: 1.22;
        text-shadow: 0 8px 32px rgba(0, 0, 0, 0.55);
      }
      .cc-author {
        margin-top: 28px; font-size: 30px; font-weight: 800;
        letter-spacing: 0.14em; text-transform: uppercase;
      }
    `,
    script,
  };
}
