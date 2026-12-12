/* ============================================================
   PEÇA `clipe-citacao` — Vídeo/Prova de Referência com Crédito
   Moldura 3D opcional, badge elegante de fonte/crédito,
   punch-in determinístico (zooms) e destaques luminosos + cursor.
   ============================================================ */

import { entrada, envolver, px } from "./base.mjs";

export const contrato = {
  nome: "clipe-citacao",
  camada: "core",
  funcao:
    "reproduz clipe de vídeo de referência com badge de crédito/fonte, inclinação 3D opcional, punch-in (zooms) e destaques com cursor",
  usa:
    "src, durVideo, startVideo, mediaStart, credito, timestamp, titulo, etapa, modo (palco|janela|full), rotY, ratio, w, h, zooms [{at,dur,scale,ox,oy}], destaques [{x,y,w,h,at,ate,cor,rotulo,cursor}], legenda, x, y, at, anim",
  naoFaz:
    "reproduzir áudio interno do clipe (sempre mudo; áudio entra na trilha da montagem); usar backdrop-filter em 3D",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

let seqClipe = 0;

export function montar(p = {}) {
  const {
    src = "",
    durVideo = 8,
    startVideo = 0,
    mediaStart = 0,
    credito = "Fonte: vídeo de referência",
    timestamp = null,
    titulo = null,
    etapa = null,
    modo = "janela",
    rotY = 0,
    ratio = 16 / 9,
    w: wRaw = null,
    h = null,
    zooms = [],
    destaques = [],
    legenda = null,
    at = 0.15,
    anim = "rise",
    formato = "16:9",
  } = p;

  const w = wRaw ?? (formato === "9:16" ? 860 : 1320);

  if (!src) throw new Error("clipe-citacao: falta `src`");
  seqClipe += 1;
  const uid = `cc-${seqClipe}`;
  const alturaPalco = h ?? Math.round(w / ratio);
  const full = modo === "full";
  const mostrarBarra = !full && (modo === "janela" || Boolean(titulo));

  const barraHtml = mostrarBarra
    ? `<div class="cc-barra" data-layout-ignore>
        <div class="cc-dots">
          <span style="background:#ff5f56"></span>
          <span style="background:#ffbd2e"></span>
          <span style="background:#27c93f"></span>
        </div>
        <div class="cc-titulo">${esc(titulo || "Prova em vídeo")}</div>
        ${etapa ? `<div class="cc-etapa">${esc(etapa)}</div>` : ""}
      </div>`
    : "";

  const badgeCredito = credito
    ? `<div class="cc-credito" data-layout-ignore>
        <span class="cc-cred-dot"></span>
        <span>${esc(credito)}</span>
        ${timestamp ? `<span class="cc-cred-ts">${esc(timestamp)}</span>` : ""}
      </div>`
    : "";

  const alfa = (cor, pct) => `color-mix(in srgb, ${cor} ${pct}%, transparent)`;
  const temCursor = Array.isArray(destaques) && destaques.some((d) => d && d.cursor);

  const marcasHtml = (Array.isArray(destaques) ? destaques : [])
    .map((d, i) => {
      const quando = Number.isFinite(Number(d.at)) ? Number(d.at) : +(0.8 + i * 0.5).toFixed(2);
      const cor = d.cor ?? "var(--lime)";
      const rotulo = d.rotulo
        ? `<div class="cc-rotulo" data-layout-ignore style="color:${cor};border-color:${alfa(cor, 65)}">${esc(d.rotulo)}</div>`
        : "";
      const sai = Number.isFinite(Number(d.ate))
        ? ` data-at2="${Number(d.ate).toFixed(2)}" data-anim2="fadeOut" data-dur2="0.32"`
        : "";
      return `<div class="cc-marca" style="left:${(d.x * 100).toFixed(2)}%;top:${(d.y * 100).toFixed(2)}%;width:${(d.w * 100).toFixed(2)}%;height:${(d.h * 100).toFixed(2)}%;border-color:${cor};box-shadow:0 0 26px ${alfa(cor, 45)}, inset 0 0 14px ${alfa(cor, 18)}" data-at="${quando.toFixed(2)}" data-anim="pop" data-dur="0.34"${sai}>${rotulo}</div>`;
    })
    .join("");

  const cursorSvg = temCursor
    ? `<svg class="cc-cursor" data-layout-ignore viewBox="0 0 28 28" width="32" height="32" style="position:absolute;left:0;top:0;opacity:0;pointer-events:none;z-index:8;filter:drop-shadow(0 4px 10px rgba(0,0,0,.55))">
        <path d="M4 3 L22 14 L14 16 L10 24 Z" fill="var(--ice, #F2F8FF)" stroke="var(--bg, #0B1E4D)" stroke-width="2" stroke-linejoin="round"/>
      </svg>`
    : "";

  const mediaStartAttr =
    Number.isFinite(Number(mediaStart)) && Number(mediaStart) > 0
      ? ` data-media-start="${Number(mediaStart).toFixed(2)}"`
      : "";

  const slugVid = (p.videoId || src.split("/").pop().replace(/\.[^.]+$/, ""))
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .toLowerCase();
  const vidId = `${uid}-vid-${slugVid || "clip"}`;

  const tiltStyle =
    Number.isFinite(Number(rotY)) && Number(rotY) !== 0
      ? `transform:perspective(1400px) rotateY(${Number(rotY)}deg);transform-style:preserve-3d;`
      : "";

  const zoomsJson = JSON.stringify(
    (Array.isArray(zooms) ? zooms : []).map((z) => ({
      at: Number.isFinite(Number(z.at)) ? Number(z.at) : 0.8,
      dur: Number.isFinite(Number(z.dur)) ? Number(z.dur) : 0.7,
      scale: Number.isFinite(Number(z.scale)) ? Number(z.scale) : 1.45,
      ox: z.ox != null ? String(z.ox) : "50%",
      oy: z.oy != null ? String(z.oy) : "50%",
    })),
  );

  const cursorPassosJson = JSON.stringify(
    (Array.isArray(destaques) ? destaques : [])
      .filter((d) => d && d.cursor)
      .map((d) => ({
        at: Math.max(0, (Number.isFinite(Number(d.at)) ? Number(d.at) : 0.8) - 0.35),
        xPct: ((Number(d.x) || 0) + (Number(d.w) || 0) * 0.5) * 100,
        yPct: ((Number(d.y) || 0) + (Number(d.h) || 0) * 0.5) * 100,
      })),
  );

  const corpo = `<div class="cc-wrap ${full ? "cc-full" : ""}" id="${uid}" style="width:${px(w)};${tiltStyle}" ${entrada(p, { anim, at })}>
      ${barraHtml}
      <div class="cc-palco" style="height:${px(alturaPalco)}">
        <div class="cc-cam" data-layout-allow-overflow>
          <video id="${vidId}" class="clip cc-vid" src="${esc(src)}" muted playsinline preload="auto" data-start="${Number(startVideo).toFixed(2)}" data-duration="${Number(durVideo).toFixed(2)}"${mediaStartAttr}></video>
          ${marcasHtml}
          ${cursorSvg}
        </div>
        ${badgeCredito}
      </div>
      ${legenda ? `<div class="cc-legenda" data-layout-ignore>${esc(legenda)}</div>` : ""}
    </div>`;

  const script = `
    (() => {
      const root = S.querySelector('#${uid}');
      if (!root) return;
      const cam = root.querySelector('.cc-cam');
      const zooms = ${zoomsJson};
      if (cam && zooms.length) {
        gsap.set(cam, { scale: 1, transformOrigin: '50% 50%' });
        zooms.forEach((z) => {
          tl.to(cam, {
            scale: z.scale,
            transformOrigin: z.ox + ' ' + z.oy,
            duration: z.dur,
            ease: 'power2.inOut',
          }, z.at);
        });
      }
      const cur = root.querySelector('.cc-cursor');
      const cPassos = ${cursorPassosJson};
      if (cur && cPassos.length) {
        const palco = root.querySelector('.cc-palco');
        const pw = palco ? palco.clientWidth || ${w} : ${w};
        const ph = palco ? palco.clientHeight || ${alturaPalco} : ${alturaPalco};
        gsap.set(cur, { opacity: 0, x: pw * 0.85, y: ph * 0.85 });
        cPassos.forEach((cp, idx) => {
          const tx = (cp.xPct / 100) * pw;
          const ty = (cp.yPct / 100) * ph;
          if (idx === 0) tl.to(cur, { opacity: 1, duration: 0.2 }, cp.at);
          tl.to(cur, { x: tx, y: ty, duration: 0.42, ease: 'power3.out' }, cp.at);
          tl.to(cur, { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 }, cp.at + 0.36);
        });
      }
    })();
  `;

  return {
    css: `
      .cc-wrap {
        position: relative;
        border-radius: 18px;
        border: 2px solid rgba(var(--cyan-rgb), 0.55);
        background: var(--panel);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.46), 0 0 28px rgba(var(--cyan-rgb), 0.22);
        overflow: hidden;
      }
      .cc-wrap.cc-full {
        border-radius: 14px;
        border: 1.5px solid rgba(var(--cyan-rgb), 0.38);
      }
      .cc-barra {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 18px;
        background: rgba(var(--bg-rgb), 0.94);
        border-bottom: 1px solid rgba(var(--cyan-rgb), 0.26);
      }
      .cc-dots { display: flex; gap: 7px; }
      .cc-dots span { width: 11px; height: 11px; border-radius: 50%; display: inline-block; }
      .cc-titulo {
        font-family: var(--mono);
        font-size: 16px;
        font-weight: 700;
        color: var(--ink);
        letter-spacing: 0.04em;
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cc-etapa {
        font-family: var(--display);
        font-size: 13px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(var(--cyan-rgb), 0.18);
        color: var(--cyan);
        border: 1px solid rgba(var(--cyan-rgb), 0.45);
      }
      .cc-palco {
        position: relative;
        width: 100%;
        overflow: hidden;
        background: var(--bg-2);
      }
      .cc-cam { position: relative; width: 100%; height: 100%; }
      .cc-vid { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cc-credito {
        position: absolute;
        right: 16px;
        bottom: 14px;
        z-index: 9;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 999px;
        background: rgba(var(--bg-rgb), 0.88);
        border: 1.5px solid rgba(var(--cyan-rgb), 0.52);
        color: var(--ink);
        font-family: var(--body);
        font-size: 15px;
        font-weight: 700;
        letter-spacing: 0.02em;
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35);
      }
      .cc-cred-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: var(--lime);
        box-shadow: 0 0 8px rgba(var(--lime-rgb), 0.8);
      }
      .cc-cred-ts {
        font-family: var(--mono);
        font-size: 13px;
        color: var(--cyan);
        padding-left: 6px;
        border-left: 1px solid rgba(var(--line-rgb), 0.3);
      }
      .cc-marca {
        position: absolute;
        border: 3px solid var(--lime);
        border-radius: 10px;
        pointer-events: none;
        z-index: 6;
      }
      .cc-rotulo {
        position: absolute;
        left: 0;
        bottom: calc(100% + 8px);
        padding: 4px 10px;
        border-radius: 6px;
        background: rgba(var(--bg-rgb), 0.92);
        border: 1.5px solid var(--lime);
        font-family: var(--display);
        font-size: 14px;
        font-weight: 800;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .cc-legenda {
        padding: 12px 18px;
        font-family: var(--body);
        font-size: 20px;
        font-weight: 700;
        color: var(--ink-soft);
        background: var(--panel);
        border-top: 1px solid var(--line);
      }
    `,
    html: envolver(p, corpo),
    script,
  };
}
