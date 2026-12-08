/* ============================================================
   PEÇA `polaroid` — Foto / Retrato Físico com Sombra 3D v4
   Inspirada em 01:09 da referência: moldura de papel grosso com
   fita adesiva, legenda editorial e sombra projetada realista.
   ============================================================ */

import { caixa, entrada, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "polaroid",
  funcao: "foto ou retrato em moldura física de papel com fita adesiva, legenda e sombra profunda",
  usa: "src, legenda, fita, rot, x, y, w, h, at, anim",
  naoFaz: "não esticar fotos fora de proporção (usa object-fit: cover)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar(p = {}) {
  const {
    src = "",
    legenda = "",
    fita = true,
    rot = -4,
    w = 380,
    hFoto = 340,
    at = 0.3,
    anim = "elastico",
  } = p;

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const midia = src
    ? `<img src="${src}" alt="${esc(legenda)}" style="width:100%;height:${px(hFoto)};object-fit:cover;display:block"/>`
    : `<div class="pol-placeholder" style="height:${px(hFoto)}"></div>`;

  const html = `
  <div class="pol-card" style="${estilo.join(";")}" ${entrada(p, { at, anim, rot })}>
    ${fita ? '<div class="pol-tape" data-layout-ignore></div>' : ""}
    <div class="pol-frame">${midia}</div>
    ${legenda ? `<div class="pol-cap editorial-serif">${esc(legenda)}</div>` : ""}
  </div>`;

  return {
    html,
    css: `
      .pol-card {
        background: linear-gradient(170deg, #faf3e4 0%, #ede0c5 100%);
        padding: 18px 18px 34px;
        border-radius: 4px;
        box-shadow: 0 26px 48px rgba(0, 0, 0, 0.65), 0 4px 12px rgba(0, 0, 0, 0.35);
      }
      .pol-tape {
        position: absolute; left: 50%; top: -18px; width: 120px; height: 34px;
        margin-left: -60px; transform: rotate(-3deg);
        background: rgba(235, 222, 185, 0.65);
        border-left: 2px dashed rgba(120, 100, 70, 0.25);
        border-right: 2px dashed rgba(120, 100, 70, 0.25);
        box-shadow: 0 4px 10px rgba(0,0,0,0.22);
        pointer-events: none;
      }
      .pol-frame {
        overflow: hidden; background: #1d1712;
        border: 1px solid rgba(50, 38, 26, 0.28);
      }
      .pol-placeholder {
        background: radial-gradient(circle at 50% 40%, #4b3a29, #1d1610);
      }
      .pol-cap {
        margin-top: 18px; text-align: center; font-size: 28px; font-weight: 700;
        color: #2b221a; letter-spacing: 0.02em;
      }
    `,
  };
}
