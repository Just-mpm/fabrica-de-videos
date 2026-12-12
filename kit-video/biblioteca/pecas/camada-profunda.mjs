/* ============================================================
   PEÇA `camada-profunda` — Sanduíche Cinematográfico 3 Planos v4
   Inspirada em 01:05–01:08 da referência:
     Plano 1 (fundo): cenário com leve blur + iluminação quente/fria
     Plano 2 (textoAtras): título/faixa passando POR TRÁS do sujeito
     Plano 3 (sujeito): PNG recortado com sombra realista
     Plano 4 (textoFrente): faixa editorial passando NA FRENTE
   Com paralaxe suave sincronizada na timeline GSAP.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "camada-profunda",
  funcao: "composição em 3 planos com paralaxe: fundo desfocado, texto atrás, sujeito recortado no meio e faixa na frente",
  usa: "fundo, sujeito, textoAtras, textoFrente, tagEsq, tagDir, brilho, at, dur",
  naoFaz: "não usar sujeito sem fundo transparente quando textoAtras estiver preenchido",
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
    fundo = "",
    sujeito = "",
    textoAtras = "",
    textoFrente = "",
    tagEsq = "",
    tagDir = "",
    brilho = "rgba(242, 179, 84, 0.28)",
    at = 0.15,
    dur = 4.2,
    formato = "16:9",
  } = p;

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `cp-${++seq}`;
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const backTop = vertical ? "15%" : "13%";
  const backSize = vertical ? 108 : 132;
  const ribBot = vertical ? "24%" : "13%";
  const ribSize = vertical ? 38 : 46;

  const html = `
  <div id="${uid}"${idAttr(p)} class="cp-stage" style="${boxStyle}" data-layout-allow-overflow>
    <div class="cp-bg" data-layout-ignore>
      ${fundo ? `<img src="${fundo}" alt="" class="cp-bg-img"/>` : '<div class="cp-bg-fallback"></div>'}
      <div class="cp-bg-glow" style="background:radial-gradient(55% 65% at 50% 46%, ${brilho} 0%, transparent 72%)"></div>
      <div class="cp-bg-shade"></div>
    </div>

    ${textoAtras ? `<div class="cp-back-text editorial-serif" style="top:${backTop};font-size:${backSize}px">${esc(textoAtras)}</div>` : ""}

    ${tagEsq ? `<div class="cp-tag cp-tag-l editorial-serif">${esc(tagEsq)}</div>` : ""}
    ${tagDir ? `<div class="cp-tag cp-tag-r editorial-serif">${esc(tagDir)}</div>` : ""}

    ${sujeito ? `<div class="cp-subject"><img src="${sujeito}" alt="" class="cp-subject-img"/></div>` : ""}

    ${textoFrente ? `<div class="cp-ribbon editorial-serif" style="bottom:${ribBot};font-size:${ribSize}px"><span>${esc(textoFrente)}</span></div>` : ""}
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const bg = box.querySelector('.cp-bg');
        const back = box.querySelector('.cp-back-text');
        const sub = box.querySelector('.cp-subject');
        const rib = box.querySelector('.cp-ribbon');
        const tags = box.querySelectorAll('.cp-tag');

        if (bg) tl.fromTo(bg, { scale: 1.09 }, { scale: 1.02, duration: d, ease: 'sine.out' }, t0);
        if (back) tl.fromTo(back, { y: 42, opacity: 0, scale: 0.94 }, { y: -8, opacity: 0.92, scale: 1, duration: d * 0.45, ease: 'power3.out' }, t0 + 0.15);
        if (sub) tl.fromTo(sub, { y: 50, scale: 0.94, opacity: 0 }, { y: 0, scale: 1.03, opacity: 1, duration: d * 0.48, ease: 'power3.out' }, t0 + 0.08);
        if (tags.length) tl.fromTo(tags, { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, stagger: 0.14, ease: 'back.out(1.7)' }, t0 + 0.45);
        if (rib) tl.fromTo(rib, { clipPath: 'inset(0 100% 0 0)', opacity: 0.2 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.72, ease: 'expo.inOut' }, t0 + 0.75);
      }
    }`;

  return {
    html,
    css: `
      .cp-stage { overflow: hidden; display: flex; align-items: center; justify-content: center; }
      .cp-bg { position: absolute; inset: -40px; pointer-events: none; }
      .cp-bg-img { width: 100%; height: 100%; object-fit: cover; filter: blur(3px) brightness(0.68) contrast(1.08); }
      .cp-bg-fallback { width: 100%; height: 100%; background: radial-gradient(circle at 50% 45%, #3b2a19 0%, #120d09 75%); }
      .cp-bg-glow { position: absolute; inset: 0; mix-blend-mode: screen; }
      .cp-bg-shade {
        position: absolute; inset: 0;
        background: radial-gradient(85% 80% at 50% 48%, transparent 32%, rgba(8, 5, 3, 0.82) 100%);
      }
      .cp-back-text {
        position: absolute; top: 13%; left: 6%; right: 6%; z-index: 2;
        text-align: center; font-size: 132px; font-weight: 900; line-height: 0.96;
        color: rgba(244, 232, 204, 0.92); text-transform: uppercase;
        text-shadow: 0 12px 36px rgba(0, 0, 0, 0.75);
      }
      .cp-subject {
        position: relative; z-index: 4; height: 84%; display: flex; align-items: flex-end; justify-content: center;
        pointer-events: none;
      }
      .cp-subject-img {
        max-height: 100%; max-width: 78%; width: auto; height: auto;
        filter: drop-shadow(0 28px 46px rgba(0, 0, 0, 0.75));
      }
      .cp-tag {
        position: absolute; z-index: 5; top: 34%;
        background: linear-gradient(160deg, #f5e9cf 0%, #e4d2ad 100%);
        color: #1f1914; font-size: 36px; font-weight: 800; padding: 14px 28px;
        border: 1px solid rgba(72, 54, 34, 0.4);
        box-shadow: 0 18px 34px rgba(0, 0, 0, 0.55);
      }
      .cp-tag-l { left: 10%; transform: rotate(-2deg); }
      .cp-tag-r { right: 10%; transform: rotate(2deg); }
      .cp-ribbon {
        position: absolute; z-index: 6; bottom: 13%; left: 14%; right: 14%;
        background: linear-gradient(175deg, #f3e6ca 0%, #e1cea5 100%);
        color: #1f1914; text-align: center; padding: 22px 44px;
        font-size: 46px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.04em;
        box-shadow: 0 24px 44px rgba(0, 0, 0, 0.68);
        transform: rotate(-1.1deg);
      }
    `,
    script,
  };
}
