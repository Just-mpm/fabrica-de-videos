/* ============================================================
   PEÇA `carimbo-impacto` — Selo Inclinado com Slam + Micro-Shake
   Selo posicionável sobre qualquer prova, número ou tela
   ("CONFIRMADO", "ATENÇÃO", "VERIFICAR", "ERRO").
   ============================================================ */

import { envolver, px } from "./base.mjs";

export const contrato = {
  nome: "carimbo-impacto",
  funcao:
    "carimbo inclinado posicionável sobre provas ou textos com entrada slam elástica e micro-shake de impacto",
  usa: "texto, sub, tom (alerta|ok|ciano|neutro), cor, tamanho, rot, impacto, x, y, at",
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
  ok: "var(--lime)",
  ciano: "var(--cyan)",
  neutro: "var(--ink)",
};

let seqCarimbo = 0;

export function montar(p = {}) {
  const {
    texto = "ATENÇÃO",
    sub = null,
    tom = "alerta",
    cor = null,
    tamanho = 52,
    rot = -7,
    impacto = true,
    at = 0.4,
  } = p;

  seqCarimbo += 1;
  const uid = `ci-${seqCarimbo}`;
  const c = cor || CORES_TOM[tom] || CORES_TOM.alerta;
  const atNum = Number.isFinite(Number(at)) ? Number(at) : 0.4;
  const ang = Number.isFinite(Number(rot)) ? Number(rot) : -7;

  const corpo = `<div class="ci-stamp" id="${uid}" style="border-color:${c};color:${c};box-shadow:0 0 32px color-mix(in srgb, ${c} 36%, transparent), inset 0 0 18px color-mix(in srgb, ${c} 14%, transparent)">
      <div class="ci-txt" style="font-size:${px(tamanho)}">${esc(texto)}</div>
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

  const script = `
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
    html: envolver(p, corpo),
    script,
  };
}
