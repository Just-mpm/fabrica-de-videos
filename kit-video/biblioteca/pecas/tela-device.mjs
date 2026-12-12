/* ============================================================
   PEÇA `tela-device` — Mockup 3D Cinematográfico com Reflexo v4.2
   Estilo Apple Keynote / Comercial Tech: celular ou janela de app
   com inclinação 3D suave, reflexo especular animado cruzando o
   vidro e sombra realista — ideal para tutoriais, apps e IA.
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "tela-device",
  camada: "core",
  funcao: "mockup 3D cinematográfico de celular ou janela com captura de tela, inclinação suave e reflexo de luz no vidro",
  usa: "modo (janela|celular), titulo, src, legenda, rotY, cor, x, y, w, h, at, dur",
  naoFaz: "não usar backdrop-filter (mantém compatibilidade 3D limpa no Chromium)",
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
    modo = "janela",
    titulo = "app.preview",
    src = "",
    legenda = "",
    rotY = -8,
    cor = "var(--cyan)",
    w = null,
    h = null,
    at = 0.25,
    dur = 1.6,
    formato = "16:9",
  } = p;

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const uid = `td-${++seq}`;
  const ehCelular = modo === "celular";
  const larg = w ?? (ehCelular ? 390 : vertical ? 880 : 1120);
  const alt = h ?? (ehCelular ? 760 : vertical ? 540 : 640);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa({ ...p, w: larg, h: alt })}`
    : `position:absolute;left:${Math.round((W - larg) / 2)}px;top:${vertical ? 380 : 190}px;width:${px(larg)};height:${px(alt)}`;

  const topBar = ehCelular
    ? `<div class="td-notch" data-layout-ignore></div>`
    : `<div class="td-bar">
         <div class="td-dots" data-layout-ignore><span></span><span></span><span></span></div>
         <div class="td-url t-mono" data-layout-ignore>${esc(titulo)}</div>
       </div>`;

  const conteudo = src
    ? `<img src="${src}" alt="${esc(legenda || titulo)}" class="td-img"/>`
    : `<div class="td-empty">
         <div class="td-empty-title t-display">${esc(titulo)}</div>
         ${legenda ? `<div class="td-empty-sub t-body">${esc(legenda)}</div>` : ""}
       </div>`;

  const devRotInline = semAnim ? `;transform:rotateY(${Number(rotY)}deg) rotateX(2deg)` : "";
  const html = `
  <div id="${uid}"${idAttr(p)} class="td-scene" style="${boxStyle}">
    <div class="td-device ${ehCelular ? "td-phone" : "td-window"}" style="border-color:${cor}${devRotInline}">
      ${topBar}
      <div class="td-screen">
        ${conteudo}
        ${semAnim ? "" : '<div class="td-sheen" data-layout-ignore></div>'}
      </div>
    </div>
    ${legenda && src ? `<div class="td-cap t-body">${esc(legenda)}</div>` : ""}
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const dev = box.querySelector('.td-device');
        const sheen = box.querySelector('.td-sheen');
        const cap = box.querySelector('.td-cap');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const ry = ${Number(rotY)};

        tl.set(dev, { opacity: 0, y: 65, rotationY: ry * 2.2, rotationX: 10, scale: 0.9 }, 0);
        tl.to(dev, { opacity: 1, y: 0, rotationY: ry, rotationX: 2, scale: 1, duration: d * 0.72, ease: 'power3.out' }, t0);
        tl.to(dev, { rotationY: ry * 0.4, y: -8, duration: Math.max(2.2, dur - t0 - d * 0.72), ease: 'sine.inOut' }, t0 + d * 0.72);
        if (sheen) {
          tl.fromTo(sheen, { x: '-130%' }, { x: '150%', duration: 1.15, ease: 'power2.inOut' }, t0 + d * 0.45);
        }
        if (cap) {
          tl.fromTo(cap, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, t0 + d * 0.55);
        }
      }
    }`;

  return {
    html,
    css: `
      .td-scene { perspective: 1350px; display: flex; flex-direction: column; align-items: center; }
      .td-device {
        width: 100%; height: 100%; display: flex; flex-direction: column; overflow: hidden;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.96), rgba(var(--bg-2-rgb), 0.98));
        border: 2px solid;
        box-shadow: 0 36px 72px rgba(0, 0, 0, 0.65), 0 0 42px rgba(var(--cyan-rgb), 0.22);
        transform-style: preserve-3d;
      }
      .td-window { border-radius: 24px; }
      .td-phone { border-radius: 48px; padding: 14px; }
      .td-notch {
        width: 120px; height: 24px; border-radius: 999px; background: #05070d;
        margin: 6px auto 12px; flex: 0 0 auto;
      }
      .td-bar {
        height: 46px; padding: 0 22px; display: flex; align-items: center; gap: 16px;
        background: rgba(var(--bg-2-rgb), 0.85); border-bottom: 1px solid var(--line); flex: 0 0 auto;
      }
      .td-dots { display: flex; gap: 8px; }
      .td-dots span { width: 12px; height: 12px; border-radius: 50%; background: var(--line-2); display: block; }
      .td-url { font-size: 18px; color: var(--ink-dim); }
      .td-screen { position: relative; flex: 1 1 auto; overflow: hidden; border-radius: 0; background: #070b14; }
      .td-phone .td-screen { border-radius: 34px; }
      .td-img { width: 100%; height: 100%; object-fit: cover; display: block; transform: scale(1.04); }
      .td-empty {
        position: absolute; inset: 0; display: flex; flex-direction: column;
        align-items: center; justify-content: center; text-align: center; padding: 40px;
      }
      .td-empty-title { font-size: 48px; color: var(--ink); }
      .td-empty-sub { margin-top: 14px; font-size: 28px; color: var(--ink-soft); }
      .td-sheen {
        position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(112deg, transparent 34%, rgba(255,255,255,0.22) 48%, rgba(255,255,255,0.04) 56%, transparent 66%);
      }
      .td-cap {
        margin-top: 22px; font-size: 28px; font-weight: 700; color: var(--ink-soft); text-align: center;
      }
    `,
    script,
  };
}
