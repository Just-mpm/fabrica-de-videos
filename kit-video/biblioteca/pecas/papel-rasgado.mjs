/* ============================================================
   PEÇA `papel-rasgado` — Faixa / Bloco Editorial Rasgado v4
   Inspirada em 01:14 da referência: tira de papel envelhecido
   com bordas rasgadas orgânicas em SVG, sombra realista e
   tipografia serifada/editorial de alto impacto.
   ============================================================ */

import { caixa, entrada, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "papel-rasgado",
  funcao: "faixa ou bloco com textura de papel envelhecido e bordas rasgadas orgânicas entrando sobre a cena",
  usa: "texto, sub, destaque, corDestaque, tamanho, rot, x, y, w, h, at, anim",
  naoFaz: "textos de vários parágrafos; pensado para frases curtas de virada editorial",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function destacarPalavras(texto, destaque, cor) {
  let out = esc(texto);
  const lista = Array.isArray(destaque) ? destaque : destaque ? [destaque] : [];
  for (const termo of lista) {
    const t = esc(termo);
    if (!t) continue;
    out = out.split(t).join(`<span style="color:${cor}">${t}</span>`);
  }
  return out;
}

export function montar(p = {}) {
  const {
    texto = "",
    sub = "",
    destaque = [],
    corDestaque = "#b82d21",
    tamanho = 62,
    rot = -1.2,
    w = 1180,
    at = 0.25,
    anim = "fitaIn",
  } = p;

  if (!String(texto).trim()) {
    throw new Error('papel-rasgado: falta `texto` (ex.: texto: "O detalhe que ninguém viu")');
  }

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const corpoTexto = destacarPalavras(texto, destaque, corDestaque);

  const html = `
  <div class="pr-wrap" style="${estilo.join(";")}" ${entrada(p, { at, anim, rot })}>
    <svg class="pr-edge pr-edge-top" viewBox="0 0 1000 22" preserveAspectRatio="none" data-layout-ignore>
      <path d="M0 22 L0 10 L36 14 L78 6 L124 15 L168 8 L215 16 L262 5 L312 13 L360 7 L414 15 L466 6 L518 14 L574 7 L628 16 L682 8 L734 15 L792 6 L844 13 L902 7 L954 15 L1000 9 L1000 22 Z" fill="#efe3c8"/>
    </svg>
    <div class="pr-sheet">
      ${sub ? `<div class="pr-sub editorial-serif">${esc(sub)}</div>` : ""}
      <div class="pr-title editorial-serif" style="font-size:${tamanho}px">${corpoTexto}</div>
    </div>
    <svg class="pr-edge pr-edge-bot" viewBox="0 0 1000 22" preserveAspectRatio="none" data-layout-ignore>
      <path d="M0 0 L1000 0 L1000 11 L948 16 L892 8 L836 15 L784 7 L730 16 L674 9 L618 17 L564 8 L510 15 L452 7 L396 16 L342 9 L288 16 L232 8 L178 15 L122 7 L68 15 L22 9 L0 14 Z" fill="#efe3c8"/>
    </svg>
  </div>`;

  return {
    html,
    css: `
      .pr-wrap {
        filter: drop-shadow(0 26px 40px rgba(0, 0, 0, 0.62));
      }
      .pr-edge {
        display: block; width: 100%; height: 22px; pointer-events: none;
      }
      .pr-edge-top { margin-bottom: -1px; }
      .pr-edge-bot { margin-top: -1px; }
      .pr-sheet {
        background:
          radial-gradient(120% 90% at 18% 15%, rgba(255,250,235,0.55) 0%, transparent 55%),
          radial-gradient(100% 90% at 88% 85%, rgba(168,136,84,0.28) 0%, transparent 60%),
          linear-gradient(180deg, #f3e8cf 0%, #eadbbf 100%);
        padding: 34px 58px;
        text-align: center;
      }
      .pr-sub {
        font-size: 28px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase;
        color: #6b5740; margin-bottom: 10px;
      }
      .pr-title {
        font-weight: 900; line-height: 1.06; color: #1f1914; text-transform: uppercase;
      }
    `,
  };
}
