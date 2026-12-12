/* ============================================================
   PEÇA `mapa-rota` — Mapa Cartográfico Editorial com Rota v4.2
   Estilo Vox / Johnny Harris: grade cartográfica com coordenadas,
   rota pontilhada desenhada ao vivo (`draw`), pinos pulsantes e
   badge de distância/info — 100% determinístico e responsivo.
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "mapa-rota",
  funcao: "mapa cartográfico estilizado com rota curva animada entre dois pontos, pinos pulsantes e coordenadas",
  usa: "origem, destino, coordOrigem, coordDestino, distancia, cor, fundo, x, y, w, h, at, dur",
  naoFaz: "não renderiza tiles externos de internet (100% offline e determinístico)",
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
    origem = "",
    destino = "",
    coordOrigem = "",
    coordDestino = "",
    distancia = "",
    cor = "var(--cyan)",
    w = null,
    h = null,
    at = 0.25,
    dur = 2.2,
    formato = "16:9",
  } = p;

  if (!String(origem).trim() || !String(destino).trim()) {
    throw new Error('mapa-rota: informe `origem` e `destino` (ex.: origem: "São Paulo", destino: "Tóquio")');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const uid = `mr-${++seq}`;
  const larg = w ?? (vertical ? 880 : 1380);
  const alt = h ?? (vertical ? 640 : 620);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa({ ...p, w: larg, h: alt })}`
    : `position:absolute;left:${Math.round((W - larg) / 2)}px;top:${vertical ? 460 : 210}px;width:${px(larg)};height:${px(alt)}`;

  const dashOffset = semAnim ? "0" : "1.1";
  const pinOp = semAnim ? "1" : "0";
  const html = `
  <div id="${uid}"${idAttr(p)} class="mr-wrap" style="${boxStyle}">
    <div class="mr-grid" data-layout-ignore></div>
    <svg class="mr-svg" viewBox="0 0 1200 540" preserveAspectRatio="xMidYMid meet" data-layout-ignore>
      <!-- Contornos topográficos estilizados -->
      <path d="M-40 420 Q 220 340 460 390 T 980 310 T 1260 360" fill="none" stroke="rgba(var(--line-rgb),0.2)" stroke-width="2"/>
      <path d="M-40 260 Q 300 180 610 240 T 1260 170" fill="none" stroke="rgba(var(--line-rgb),0.15)" stroke-width="2"/>
      <path d="M-40 120 Q 260 170 580 110 T 1260 150" fill="none" stroke="rgba(var(--line-rgb),0.12)" stroke-width="1.5"/>

      <!-- Rota curva luminosa -->
      <path class="mr-route-glow" d="M 220 360 Q 600 90 980 210" fill="none" stroke="${cor}" stroke-width="10" opacity="0.28" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="${dashOffset}"/>
      <path class="mr-route" d="M 220 360 Q 600 90 980 210" fill="none" stroke="${cor}" stroke-width="4" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="${dashOffset}"/>

      <!-- Pinos -->
      <circle class="mr-ring-a" cx="220" cy="360" r="24" fill="none" stroke="${cor}" stroke-width="2.5" opacity="0"/>
      <circle class="mr-pin-a" cx="220" cy="360" r="10" fill="${cor}" opacity="${pinOp}"/>
      <circle class="mr-ring-b" cx="980" cy="210" r="26" fill="none" stroke="${cor}" stroke-width="2.5" opacity="0"/>
      <circle class="mr-pin-b" cx="980" cy="210" r="11" fill="${cor}" opacity="${pinOp}"/>
    </svg>

    <div class="mr-tag mr-tag-a">
      <div class="mr-city t-display">${esc(origem)}</div>
      ${coordOrigem ? `<div class="mr-coord t-mono" data-layout-ignore>${esc(coordOrigem)}</div>` : ""}
    </div>

    ${distancia ? `<div class="mr-dist t-display" style="border-color:${cor};color:${cor}">${esc(distancia)}</div>` : ""}

    <div class="mr-tag mr-tag-b">
      <div class="mr-city t-display">${esc(destino)}</div>
      ${coordDestino ? `<div class="mr-coord t-mono" data-layout-ignore>${esc(coordDestino)}</div>` : ""}
    </div>
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const pinA = box.querySelector('.mr-pin-a');
        const ringA = box.querySelector('.mr-ring-a');
        const pinB = box.querySelector('.mr-pin-b');
        const ringB = box.querySelector('.mr-ring-b');
        const tagA = box.querySelector('.mr-tag-a');
        const tagB = box.querySelector('.mr-tag-b');
        const dist = box.querySelector('.mr-dist');
        const routes = box.querySelectorAll('.mr-route, .mr-route-glow');

        tl.set([tagA, tagB, dist].filter(Boolean), { opacity: 0 }, 0);
        tl.fromTo(pinA, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' }, t0);
        tl.fromTo(ringA, { scale: 0.5, opacity: 0.9, transformOrigin: 'center center' }, { scale: 1.5, opacity: 0, duration: 0.9, ease: 'power2.out' }, t0 + 0.1);
        tl.fromTo(tagA, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, t0 + 0.12);

        tl.fromTo(routes, { strokeDashoffset: 1.1 }, { strokeDashoffset: 0, duration: d * 0.62, ease: 'power2.inOut' }, t0 + 0.25);

        if (dist) {
          tl.fromTo(dist, { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' }, t0 + d * 0.5);
        }

        const tB = t0 + d * 0.78;
        tl.fromTo(pinB, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2.2)' }, tB);
        tl.fromTo(ringB, { scale: 0.5, opacity: 0.9, transformOrigin: 'center center' }, { scale: 1.6, opacity: 0, duration: 0.95, ease: 'power2.out' }, tB + 0.08);
        tl.fromTo(tagB, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }, tB + 0.1);
      }
    }`;

  return {
    html,
    css: `
      .mr-wrap {
        position: relative; border-radius: 26px; overflow: hidden;
        background: linear-gradient(160deg, rgba(var(--panel-rgb), 0.92), rgba(var(--bg-2-rgb), 0.96));
        border: 2px solid var(--line-2);
        box-shadow: 0 28px 58px rgba(0, 0, 0, 0.58);
      }
      .mr-grid {
        position: absolute; inset: 0; pointer-events: none;
        background-image:
          linear-gradient(rgba(var(--line-rgb), 0.1) 1px, transparent 1px),
          linear-gradient(90deg, rgba(var(--line-rgb), 0.1) 1px, transparent 1px);
        background-size: 56px 56px;
      }
      .mr-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
      .mr-tag {
        position: absolute; z-index: 3; padding: 14px 24px; border-radius: 14px;
        background: rgba(var(--bg-2-rgb), 0.9); border: 1.5px solid var(--line-2);
        box-shadow: 0 14px 30px rgba(0, 0, 0, 0.45);
      }
      .mr-tag-a { left: 7%; bottom: 12%; }
      .mr-tag-b { right: 7%; top: 12%; text-align: right; }
      .mr-city { font-size: 32px; color: var(--ink); line-height: 1.1; }
      .mr-coord { margin-top: 6px; font-size: 18px; color: var(--ink-dim); letter-spacing: 0.06em; }
      .mr-dist {
        position: absolute; left: 50%; top: 34%; margin-left: -130px; width: 260px;
        text-align: center; padding: 12px 20px; border-radius: 999px;
        background: rgba(var(--bg-2-rgb), 0.92); border: 2px solid;
        font-size: 32px; z-index: 4;
        box-shadow: 0 14px 30px rgba(0, 0, 0, 0.5);
      }
    `,
    script,
  };
}
