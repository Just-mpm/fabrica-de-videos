/* ============================================================
   PEÇA `carimbo-impacto` — Selo Inclinado com Slam + Micro-Shake
   Selo posicionável sobre qualquer prova, número ou tela
   ("CONFIRMADO", "ATENÇÃO", "VERIFICAR", "ERRO").
   ============================================================ */

import { envolver, idAttr, posicionada, px } from "./base.mjs";
import { registrarCaixa, larguraDe } from "../medidas.mjs";

export const contrato = {
  nome: "carimbo-impacto",
  camada: "core",
  funcao:
    "carimbo inclinado posicionável sobre provas ou textos com entrada slam elástica e micro-shake de impacto",
  usa: "texto, sub, tom (alerta|red|ok|lime|ciano|cyan|amber|neutro|ink), cor, tamanho, rot, impacto, canto (tr|br|tl|bl|centro), margem, x, y, at",
  naoFaz: "frases longas (use 1 a 3 palavras de impacto no texto principal)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const CORES_TOM = {
  alerta: "var(--red, #ff4d6d)",
  red: "var(--red, #ff4d6d)",
  ok: "var(--lime)",
  lime: "var(--lime)",
  ciano: "var(--cyan)",
  cyan: "var(--cyan)",
  amber: "var(--amber, #f5b942)",
  neutro: "var(--ink)",
  ink: "var(--ink)",
};

const SAFE = {
  "16:9": { w: 1920, h: 1080, left: 80, right: 80, top: 80, bottom: 80 },
  "9:16": { w: 1080, h: 1920, left: 72, right: 150, top: 240, bottom: 380 },
};

let seqCarimbo = 0;

export function montar(p = {}) {
  const {
    texto = "",
    sub = null,
    tom = "alerta",
    cor = null,
    tamanho = 52,
    rot = -7,
    impacto = true,
    canto = null,
    margem = null,
    at = 0.4,
    formato = "16:9",
  } = p;

  if (!String(texto).trim()) {
    throw new Error('carimbo-impacto: falta `texto` (ex.: "ERROU A DATA", "CONFERIR TUDO")');
  }

  seqCarimbo += 1;
  const uid = `ci-${seqCarimbo}`;
  const c = cor || CORES_TOM[String(tom).toLowerCase()] || CORES_TOM.alerta;
  const semAnim = at === null;
  const atNum = Number.isFinite(Number(at)) ? Number(at) : 0.4;
  const ang = Number.isFinite(Number(rot)) ? Number(rot) : -7;

  // Estima dimensões reais do selo para clamp na safe zone e registro de colisão
  const tamNum = Number(tamanho) || 52;
  const largTxt = larguraDe(String(texto).toUpperCase(), "display", tamNum, 0.08);
  const largSub = sub ? larguraDe(String(sub).toUpperCase(), "mono", 16, 0.06) : 0;
  const estW = Math.ceil(Math.max(largTxt, largSub) + 70);
  const estH = Math.ceil(tamNum * 1.1 + (sub ? 30 : 0) + 38);

  const z = SAFE[formato] ?? SAFE["16:9"];
  const mL = margem != null ? Number(margem) : z.left;
  const mR = margem != null ? Number(margem) : z.right;
  const mT = margem != null ? Number(margem) : z.top;
  const mB = margem != null ? Number(margem) : z.bottom;
  const minX = mL;
  const maxX = Math.max(minX, z.w - mR - estW);
  const minY = mT;
  const maxY = Math.max(minY, z.h - mB - estH);

  let posResolvida = { ...p };
  let caixaX = null;
  let caixaY = null;

  if (canto && !posicionada(p)) {
    if (canto === "tl") {
      caixaX = minX;
      caixaY = minY;
    } else if (canto === "tr") {
      caixaX = maxX;
      caixaY = minY;
    } else if (canto === "bl") {
      caixaX = minX;
      caixaY = maxY;
    } else if (canto === "br") {
      caixaX = maxX;
      caixaY = maxY;
    } else if (canto === "centro") {
      caixaX = Math.round((z.w - estW) / 2);
      caixaY = Math.round((z.h - estH) / 2);
    }
    if (caixaX != null && caixaY != null) {
      posResolvida = { ...p, x: caixaX, y: caixaY };
    }
  } else if (p.x != null || p.left != null || p.y != null || p.top != null) {
    const rawX = p.left ?? p.x;
    const rawY = p.top ?? p.y;
    if (Number.isFinite(Number(rawX))) {
      caixaX = Math.max(minX, Math.min(maxX, Number(rawX)));
      posResolvida = { ...posResolvida, x: caixaX, left: undefined };
    }
    if (Number.isFinite(Number(rawY))) {
      caixaY = Math.max(minY, Math.min(maxY, Number(rawY)));
      posResolvida = { ...posResolvida, y: caixaY, top: undefined };
    }
  }

  if (caixaX != null && caixaY != null) {
    registrarCaixa({
      peca: "carimbo-impacto",
      tipo: "carimbo-impacto",
      rotulo: String(texto).slice(0, 40),
      x: caixaX,
      y: caixaY,
      w: estW,
      h: estH,
      at: semAnim ? 0 : atNum,
    });
  }

  const rotInline = semAnim ? `;transform:rotate(${ang.toFixed(2)}deg)` : "";
  const corpo = `<div class="ci-stamp" id="${uid}"${idAttr(p)} style="border-color:${c};color:${c};box-shadow:0 0 32px color-mix(in srgb, ${c} 36%, transparent), inset 0 0 18px color-mix(in srgb, ${c} 14%, transparent)${rotInline}">
      <div class="ci-txt" style="font-size:${px(tamNum)}">${esc(texto)}</div>
      ${sub ? `<div class="ci-sub" data-layout-ignore>${esc(sub)}</div>` : ""}
    </div>`;

  const shakeScript = impacto
    ? `
      tl.to(el, { x: -4, y: 3, duration: 0.04, ease: 'none' }, ${(atNum + 0.22).toFixed(2)});
      tl.to(el, { x: 4, y: -2, duration: 0.04, ease: 'none' }, ${(atNum + 0.26).toFixed(2)});
      tl.to(el, { x: -2, y: 1, duration: 0.04, ease: 'none' }, ${(atNum + 0.30).toFixed(2)});
      tl.to(el, { x: 0, y: 0, duration: 0.05, ease: 'power1.out' }, ${(atNum + 0.34).toFixed(2)});
    `
    : "";

  const script = semAnim
    ? ""
    : `
    (() => {
      const el = S.querySelector('#${uid}');
      if (!el) return;
      tl.set(el, { opacity: 0, scale: 2.35, rotation: ${(ang * 2.4).toFixed(2)} }, 0);
      tl.to(el, {
        opacity: 1,
        scale: 1,
        rotation: ${ang.toFixed(2)},
        duration: 0.24,
        ease: 'power4.out',
      }, ${atNum.toFixed(2)});
      ${shakeScript}
    })();
  `;

  return {
    css: `
      .ci-stamp {
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 14px 30px;
        border: 5px solid var(--red, #ff4d6d);
        border-radius: 14px;
        background: rgba(var(--bg-rgb), 0.88);
        text-align: center;
        will-change: transform, opacity;
      }
      .ci-txt {
        font-family: var(--display);
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        line-height: 1.05;
        white-space: nowrap;
      }
      .ci-sub {
        margin-top: 6px;
        font-family: var(--mono);
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        opacity: 0.88;
      }
    `,
    html: envolver(posResolvida, corpo),
    script,
  };
}
