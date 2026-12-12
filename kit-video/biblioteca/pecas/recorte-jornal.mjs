/* ============================================================
   PEÇA `recorte-jornal` — Jornal Vintage com Marca-Texto Vivo v4
   Inspirada em 01:21–01:25 da referência: página de jornal
   envelhecido com manchete, marca-texto colorido animado por
   GSAP (`marcaTexto`) e recorte secundário opcional em ângulo.
   ============================================================ */

import { caixa, entrada, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "recorte-jornal",
  funcao: "folha de jornal editorial com manchete, destaque animado com marca-texto e nota recortada opcional",
  usa: "jornal, data, manchete, destaque, corMarca, nota, notaDestaque, x, y, w, at, marcaAt, notaAt",
  naoFaz: "colunas de texto minúsculo para leitura real (as colunas laterais são textura editorial)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar(p = {}) {
  const {
    jornal = "",
    data = "",
    manchete = "",
    destaque = "",
    corMarca = "rgba(242, 185, 65, 0.78)",
    corTextoMarca = "#1f1914",
    nota = "",
    notaDestaque = "",
    w = 960,
    rot = -1.5,
    at = 0.2,
    marcaAt = 0.9,
    notaAt = 1.6,
    anim = "focoIn",
  } = p;

  if (!String(manchete).trim()) {
    throw new Error('recorte-jornal: falta `manchete` (ex.: manchete: "IA PASSA NO EXAME")');
  }

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const notaHtml = nota
    ? `<div class="rj-nota editorial-serif" data-at="${notaAt}" data-anim="elastico" data-rot="4">
        <div class="rj-nota-txt">${esc(nota)}</div>
        ${notaDestaque ? `<div class="rj-nota-hi">${esc(notaDestaque)}</div>` : ""}
      </div>`
    : "";

  const html = `
  <div class="rj-wrap" style="${estilo.join(";")}" ${entrada(p, { at, anim, rot })}>
    <div class="rj-paper">
      <div class="rj-masthead editorial-serif">
        <span class="rj-pub">${esc(jornal)}</span>
        <span class="rj-date">${esc(data)}</span>
      </div>
      <div class="rj-rule" data-layout-ignore></div>
      <div class="rj-headline editorial-serif">${esc(manchete)}</div>
      <div class="rj-highlight-line editorial-serif">
        <span class="marca-texto" style="color:${corTextoMarca}" data-at="${marcaAt}" data-anim="marcaTexto" data-dur="0.65">
          <span class="marca-texto-bg" style="background:${corMarca}" data-layout-ignore></span>
          <span class="marca-texto-txt">${esc(destaque)}</span>
        </span>
      </div>
      <div class="rj-cols" data-layout-ignore>
        <div class="rj-col">
          <div class="rj-bar" style="width:94%"></div>
          <div class="rj-bar" style="width:88%"></div>
          <div class="rj-bar" style="width:96%"></div>
          <div class="rj-bar" style="width:76%"></div>
        </div>
        <div class="rj-col">
          <div class="rj-bar" style="width:91%"></div>
          <div class="rj-bar" style="width:84%"></div>
          <div class="rj-bar" style="width:95%"></div>
          <div class="rj-bar" style="width:68%"></div>
        </div>
        <div class="rj-col">
          <div class="rj-bar" style="width:90%"></div>
          <div class="rj-bar" style="width:95%"></div>
          <div class="rj-bar" style="width:82%"></div>
          <div class="rj-bar" style="width:74%"></div>
        </div>
      </div>
    </div>
    ${notaHtml}
  </div>`;

  return {
    html,
    css: `
      .rj-wrap { position: relative; filter: drop-shadow(0 28px 46px rgba(0, 0, 0, 0.68)); }
      .rj-paper {
        background:
          radial-gradient(120% 90% at 15% 10%, rgba(255,252,240,0.6) 0%, transparent 55%),
          linear-gradient(165deg, #efe2c4 0%, #e1cfa9 100%);
        border: 1px solid rgba(90, 70, 44, 0.35);
        padding: 36px 46px 42px;
        color: #1f1914;
      }
      .rj-masthead {
        display: flex; justify-content: space-between; align-items: baseline;
        font-size: 28px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
        color: #3f3122;
      }
      .rj-date { font-size: 28px; font-weight: 700; color: #6e5a42; }
      .rj-rule {
        height: 4px; margin: 14px 0 24px;
        border-top: 3px solid #2b2117; border-bottom: 1px solid #2b2117;
      }
      .rj-headline {
        font-size: 64px; font-weight: 900; line-height: 1.02; text-transform: uppercase;
        color: #1a140f; text-align: center;
      }
      .rj-highlight-line {
        margin-top: 22px; font-size: 40px; font-weight: 800; line-height: 1.2; text-align: center;
      }
      .rj-cols {
        display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; margin-top: 30px; opacity: 0.34;
      }
      .rj-col { display: flex; flex-direction: column; gap: 11px; }
      .rj-bar { height: 8px; background: #2c2319; border-radius: 2px; }
      .rj-nota {
        position: absolute; right: -42px; bottom: -46px; max-width: 440px;
        background: linear-gradient(160deg, #f7ecd5 0%, #e7d6b3 100%);
        border: 1px solid rgba(85, 65, 40, 0.35);
        padding: 24px 32px;
        box-shadow: 0 22px 38px rgba(0, 0, 0, 0.55);
        color: #1f1914;
      }
      .rj-nota-txt { font-size: 30px; font-weight: 700; line-height: 1.25; }
      .rj-nota-hi { margin-top: 8px; font-size: 38px; font-weight: 900; color: #b82d21; text-transform: uppercase; }
    `,
  };
}
