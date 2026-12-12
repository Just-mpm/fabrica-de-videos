/* ============================================================
   PEÇA `prova-tela` — Janela 3D de Prova com Zoom, Cursor e Box
   Reproduz a coreografia de prova real em 3 tempos:
     1) janela estilo browser/desktop entra com inclinação 3D suave
     2) punch-in direcionado para a região exata
     3) cursor desliza até o alvo e desenha o bounding box luminoso
   ============================================================ */

import { entrada, envolver, px } from "./base.mjs";

export const contrato = {
  nome: "prova-tela",
  camada: "core",
  funcao:
    "janela 3D de captura de tela (ou vídeo) com passos declarativos de punch-in, cursor guiado e bounding box luminoso",
  usa:
    "src, tipoMidia (imagem|video), durVideo, startVideo, mediaStart, tituloJanela, credito, rotY, desfocado, ratio, w, h, passos [{at, dur, zoom, ox, oy, caixa:{x,y,w,h,cor,rotulo}, cursor, revelar}], x, y, at, anim",
  naoFaz:
    "usar backdrop-filter em contexto 3D; animar ou deformar o conteúdo fora de zoom/pan limpos",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let seqProva = 0;

export function montar(p = {}) {
  const {
    src = "",
    tipoMidia = "imagem",
    durVideo = 8,
    startVideo = 0,
    mediaStart = 0,
    tituloJanela = "Tela real",
    credito = null,
    rotY = -4,
    desfocado = false,
    ratio = 16 / 9,
    w: wRaw = null,
    h = null,
    passos = [],
    at = 0.2,
    anim = "rise",
    formato = "16:9",
  } = p;

  const w = wRaw ?? (formato === "9:16" ? 860 : 1180);

  if (!src) throw new Error("prova-tela: falta `src`");
  seqProva += 1;
  const uid = `pt-${seqProva}`;
  const alturaPalco = h ?? Math.round(w / ratio);
  const listaPassos = Array.isArray(passos) ? passos : [];

  const mediaStartAttr =
    Number.isFinite(Number(mediaStart)) && Number(mediaStart) > 0
      ? ` data-media-start="${Number(mediaStart).toFixed(2)}"`
      : "";

  const midiaHtml =
    tipoMidia === "video"
      ? `<video id="${uid}-vid" class="clip pt-media" src="${esc(src)}" muted playsinline preload="auto" data-start="${Number(startVideo).toFixed(2)}" data-duration="${Number(durVideo).toFixed(2)}"${mediaStartAttr}></video>`
      : `<img class="pt-media" src="${esc(src)}" alt="" />`;

  const caixasHtml = listaPassos
    .map((ps, i) => {
      if (!ps || !ps.caixa) return "";
      const c = ps.caixa;
      const cor = c.cor || "var(--cyan)";
      const rotulo = c.rotulo
        ? `<div class="pt-box-tag" data-layout-ignore style="border-color:${cor};color:${cor}">${esc(c.rotulo)}</div>`
        : "";
      return `<div class="pt-box" data-step="${i}" style="left:${(c.x * 100).toFixed(2)}%;top:${(c.y * 100).toFixed(2)}%;width:${(c.w * 100).toFixed(2)}%;height:${(c.h * 100).toFixed(2)}%;border-color:${cor};box-shadow:0 0 24px ${cor};opacity:0">${rotulo}</div>`;
    })
    .join("");

  const cursorSvg = `<svg class="pt-cursor" data-layout-ignore viewBox="0 0 28 28" width="34" height="34" style="position:absolute;left:0;top:0;opacity:0;pointer-events:none;z-index:8;filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))">
      <path d="M4 3 L22 14 L14 16 L10 24 Z" fill="var(--ice, #F2F8FF)" stroke="var(--bg, #0B1E4D)" stroke-width="2" stroke-linejoin="round"/>
    </svg>`;

  const badgeCredito = credito
    ? `<div class="pt-cred" data-layout-ignore>${esc(credito)}</div>`
    : "";

  const tiltStyle =
    Number.isFinite(Number(rotY)) && Number(rotY) !== 0
      ? `transform:perspective(1500px) rotateY(${Number(rotY)}deg);transform-style:preserve-3d;`
      : "";

  const passosJson = JSON.stringify(
    listaPassos.map((ps, i) => ({
      i,
      at: Number.isFinite(Number(ps.at)) ? Number(ps.at) : +(0.9 + i * 1.1).toFixed(2),
      dur: Number.isFinite(Number(ps.dur)) ? Number(ps.dur) : 0.65,
      zoom: Number.isFinite(Number(ps.zoom)) ? Number(ps.zoom) : null,
      ox: ps.ox != null ? String(ps.ox) : ps.caixa ? `${((ps.caixa.x + ps.caixa.w / 2) * 100).toFixed(1)}%` : "50%",
      oy: ps.oy != null ? String(ps.oy) : ps.caixa ? `${((ps.caixa.y + ps.caixa.h / 2) * 100).toFixed(1)}%` : "50%",
      cursor: Boolean(ps.cursor),
      cx: ps.caixa ? (ps.caixa.x + ps.caixa.w * 0.5) * 100 : 50,
      cy: ps.caixa ? (ps.caixa.y + ps.caixa.h * 0.5) * 100 : 50,
      temCaixa: Boolean(ps.caixa),
      revelar: ps.revelar === true,
    })),
  );

  const corpo = `<div class="pt-wrap" id="${uid}" style="width:${px(w)};${tiltStyle}" ${entrada({ ...p, passos: undefined }, { anim, at })}>
      <div class="pt-bar" data-layout-ignore>
        <div class="pt-dots">
          <span style="background:#ff5f56"></span>
          <span style="background:#ffbd2e"></span>
          <span style="background:#27c93f"></span>
        </div>
        <div class="pt-title">${esc(tituloJanela)}</div>
      </div>
      <div class="pt-stage" style="height:${px(alturaPalco)}">
        <div class="pt-cam" data-layout-allow-overflow>
          <div class="pt-media-box" style="${desfocado ? "filter:blur(14px)" : ""}">
            ${midiaHtml}
          </div>
          ${caixasHtml}
          ${cursorSvg}
        </div>
        ${badgeCredito}
      </div>
    </div>`;

  const script = `
    (() => {
      const root = S.querySelector('#${uid}');
      if (!root) return;
      const cam = root.querySelector('.pt-cam');
      const mediaBox = root.querySelector('.pt-media-box');
      const cur = root.querySelector('.pt-cursor');
      const stage = root.querySelector('.pt-stage');
      const pw = stage ? stage.clientWidth || ${w} : ${w};
      const ph = stage ? stage.clientHeight || ${alturaPalco} : ${alturaPalco};
      const passos = ${passosJson};

      if (cam) gsap.set(cam, { scale: 1, transformOrigin: '50% 50%' });
      if (cur) gsap.set(cur, { opacity: 0, x: pw * 0.85, y: ph * 0.88 });

      let cursorVisivel = false;
      passos.forEach((ps) => {
        if (ps.revelar && mediaBox) {
          tl.to(mediaBox, { filter: 'blur(0px)', duration: 0.45, ease: 'power2.out' }, ps.at);
        }
        if (ps.zoom != null && cam) {
          tl.to(cam, {
            scale: ps.zoom,
            transformOrigin: ps.ox + ' ' + ps.oy,
            duration: ps.dur,
            ease: 'power2.inOut',
          }, ps.at);
        }
        if (ps.cursor && cur) {
          const tCur = Math.max(0, ps.at + 0.12);
          if (!cursorVisivel) {
            tl.to(cur, { opacity: 1, duration: 0.18 }, tCur);
            cursorVisivel = true;
          }
          tl.to(cur, {
            x: (ps.cx / 100) * pw,
            y: (ps.cy / 100) * ph,
            duration: 0.42,
            ease: 'power3.out',
          }, tCur);
          tl.to(cur, { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 }, tCur + 0.36);
        }
        if (ps.temCaixa) {
          const box = root.querySelector('.pt-box[data-step="' + ps.i + '"]');
          if (box) {
            tl.fromTo(
              box,
              { opacity: 0, scale: 0.9 },
              { opacity: 1, scale: 1, duration: 0.34, ease: 'back.out(1.6)' },
              ps.at + (ps.cursor ? 0.4 : 0.18)
            );
          }
        }
      });
    })();
  `;

  return {
    css: `
      .pt-wrap {
        position: relative;
        border-radius: 18px;
        border: 2px solid rgba(var(--cyan-rgb), 0.62);
        background: var(--panel);
        box-shadow: 0 26px 68px rgba(0, 0, 0, 0.45), 0 0 26px rgba(var(--cyan-rgb), 0.24);
        overflow: hidden;
      }
      .pt-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 18px;
        background: rgba(var(--bg-rgb), 0.94);
        border-bottom: 1px solid rgba(var(--cyan-rgb), 0.26);
      }
      .pt-dots { display: flex; gap: 7px; }
      .pt-dots span { width: 11px; height: 11px; border-radius: 50%; display: inline-block; }
      .pt-title {
        font-family: var(--mono);
        font-size: 16px;
        font-weight: 700;
        color: var(--ink);
        letter-spacing: 0.03em;
      }
      .pt-stage {
        position: relative;
        width: 100%;
        overflow: hidden;
        background: var(--bg-2);
      }
      .pt-cam, .pt-media-box { position: relative; width: 100%; height: 100%; }
      .pt-media { width: 100%; height: 100%; object-fit: cover; display: block; }
      .pt-box {
        position: absolute;
        border: 3px solid var(--cyan);
        border-radius: 10px;
        pointer-events: none;
        z-index: 6;
      }
      .pt-box-tag {
        position: absolute;
        left: 0;
        bottom: calc(100% + 8px);
        padding: 4px 10px;
        border-radius: 6px;
        background: rgba(var(--bg-rgb), 0.94);
        border: 1.5px solid var(--cyan);
        font-family: var(--display);
        font-size: 14px;
        font-weight: 800;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .pt-cred {
        position: absolute;
        right: 14px;
        bottom: 12px;
        z-index: 9;
        padding: 6px 12px;
        border-radius: 999px;
        background: rgba(var(--bg-rgb), 0.88);
        border: 1px solid rgba(var(--cyan-rgb), 0.45);
        color: var(--ink);
        font-family: var(--body);
        font-size: 14px;
        font-weight: 700;
      }
    `,
    html: envolver(p, corpo),
    script,
  };
}
