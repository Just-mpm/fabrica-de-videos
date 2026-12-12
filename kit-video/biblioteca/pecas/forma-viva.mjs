/* ============================================================
   PEÇA `forma-viva` — Morphing Geométrico & Pílula Elástica v4
   Inspirada em 00:00–00:24 da referência:
     1. Pontos de luz ascendem deixando rastros luminosos
     2. Conectam-se formando anel/losango vibrante com vértices
     3. Transformam-se numa pílula luminosa com fios Bézier
        tensionados e texto central nítido.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "forma-viva",
  funcao: "coreografia contínua de morphing luminoso: pontos de luz → anel/losango conectado → pílula elástica com fios Bézier",
  usa: "etapa1, etapa2, etapa3, cor1, cor2, x, y, w, h, at, dur",
  naoFaz: "não usar textos longos dentro da pílula (máx 3–4 palavras por etapa)",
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
    etapa1 = "",
    etapa2 = "",
    etapa3 = "",
    cor1 = "#00d4ff",
    cor2 = "#4f6bff",
    at = 0.15,
    dur = 5.4,
    formato = "16:9",
  } = p;

  if (!String(etapa1).trim() && !String(etapa2).trim() && !String(etapa3).trim()) {
    throw new Error('forma-viva: informe ao menos `etapa1` (ex.: etapa1: "Início", etapa2: "Sistema", etapa3: "Ritmo")');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `fv-${++seq}`;
  const gradId = `fv-g-${uid}`;
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="fv-wrap" style="${boxStyle}" data-layout-allow-overflow>
    <svg class="fv-svg" viewBox="0 0 1200 720" width="1200" height="720" data-layout-ignore>
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${cor1}"/>
          <stop offset="55%" stop-color="${cor2}"/>
          <stop offset="100%" stop-color="#a8f05a"/>
        </linearGradient>
        <filter id="${gradId}-blur" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="12"/>
        </filter>
      </defs>

      <!-- Etapa 1: discos de luz + fios de subida -->
      <g class="fv-s1">
        <ellipse class="fv-disc fv-d1" cx="600" cy="460" rx="140" ry="26" fill="${cor1}" opacity="0.55" filter="url(#${gradId}-blur)"/>
        <ellipse class="fv-disc fv-d2" cx="600" cy="360" rx="88" ry="16" fill="${cor2}" opacity="0.65" filter="url(#${gradId}-blur)"/>
        <path class="fv-wire-a" d="M560 660 C520 520 680 420 590 230" fill="none" stroke="rgba(255,255,255,0.62)" stroke-width="2" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.1"/>
        <path class="fv-wire-b" d="M640 660 C680 510 520 430 612 230" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.1"/>
        <circle class="fv-dot-a" cx="590" cy="230" r="8" fill="#ffffff"/>
        <circle class="fv-dot-b" cx="612" cy="230" r="8" fill="#ffffff"/>
      </g>

      <!-- Etapa 2: anel luminoso -> losango com 4 vértices -->
      <g class="fv-s2">
        <circle class="fv-ring-glow" cx="600" cy="360" r="258" fill="none" stroke="url(#${gradId})" stroke-width="14" filter="url(#${gradId}-blur)" opacity="0.7"/>
        <circle class="fv-ring" cx="600" cy="360" r="258" fill="none" stroke="url(#${gradId})" stroke-width="4" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.1"/>
        <path class="fv-diamond" d="M600 102 Q650 310 858 360 Q650 410 600 618 Q550 410 342 360 Q550 310 600 102 Z" fill="none" stroke="url(#${gradId})" stroke-width="4" opacity="0"/>
        <circle class="fv-v fv-v1" cx="600" cy="102" r="7" fill="#ffffff"/>
        <circle class="fv-v fv-v2" cx="858" cy="360" r="7" fill="#ffffff"/>
        <circle class="fv-v fv-v3" cx="600" cy="618" r="7" fill="#ffffff"/>
        <circle class="fv-v fv-v4" cx="342" cy="360" r="7" fill="#ffffff"/>
      </g>

      <!-- Etapa 3: fio tensionado puxando a pílula -->
      <g class="fv-s3">
        <path class="fv-tether-top" d="M460 320 C420 140 660 80 740 120" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="2" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.1"/>
        <path class="fv-tether-bot" d="M740 400 C780 570 540 620 460 590" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="2" pathLength="1" stroke-dasharray="1 1.1" stroke-dashoffset="1.1"/>
        <circle class="fv-t-dot1" cx="740" cy="120" r="6" fill="#ffffff"/>
        <circle class="fv-t-dot2" cx="460" cy="590" r="6" fill="#ffffff"/>
      </g>
    </svg>

    <div class="fv-label fv-l1 t-body">${esc(etapa1)}</div>
    <div class="fv-label fv-l2 t-display">${esc(etapa2)}</div>
    <div class="fv-pill">
      <span class="fv-pill-spark" data-layout-ignore>✦</span>
      <span class="fv-pill-text t-display">${esc(etapa3)}</span>
    </div>
  </div>`;

  const script = semAnim
    ? `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        tl.set([box.querySelector('.fv-s1'), box.querySelector('.fv-s2'), box.querySelector('.fv-l1'), box.querySelector('.fv-l2')].filter(Boolean), { opacity: 0 }, 0);
        tl.set(box.querySelectorAll('.fv-tether-top, .fv-tether-bot'), { strokeDashoffset: 0 }, 0);
      }
    }`
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const t2 = t0 + d * 0.34;
        const t3 = t0 + d * 0.68;

        const s1 = box.querySelector('.fv-s1');
        const s2 = box.querySelector('.fv-s2');
        const s3 = box.querySelector('.fv-s3');
        const l1 = box.querySelector('.fv-l1');
        const l2 = box.querySelector('.fv-l2');
        const pill = box.querySelector('.fv-pill');

        tl.set([s1, s2, s3, l1, l2, pill], { opacity: 0 }, 0);

        // Ato 1: fios sobem e discos acendem
        tl.to(s1, { opacity: 1, duration: 0.15 }, t0);
        tl.fromTo(box.querySelectorAll('.fv-wire-a, .fv-wire-b'), { strokeDashoffset: 1.1 }, { strokeDashoffset: 0, duration: d * 0.22, stagger: 0.06, ease: 'power3.out' }, t0);
        tl.fromTo(box.querySelectorAll('.fv-d1, .fv-d2'), { scaleX: 0.2, opacity: 0, transformOrigin: 'center center' }, { scaleX: 1, opacity: 0.72, duration: d * 0.2, stagger: 0.08, ease: 'expo.out' }, t0 + 0.12);
        tl.fromTo(l1, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }, t0 + 0.22);
        tl.to([s1, l1], { opacity: 0, scale: 0.85, duration: 0.35, ease: 'power3.in' }, t2 - 0.18);

        // Ato 2: anel luminoso -> losango com vértices
        tl.set(s2, { opacity: 1 }, t2);
        tl.fromTo(box.querySelector('.fv-ring'), { strokeDashoffset: 1.1 }, { strokeDashoffset: 0, duration: d * 0.16, ease: 'expo.inOut' }, t2);
        tl.fromTo(box.querySelector('.fv-ring-glow'), { opacity: 0, scale: 0.85, transformOrigin: 'center center' }, { opacity: 0.75, scale: 1, duration: d * 0.16, ease: 'power2.out' }, t2);
        tl.fromTo(box.querySelectorAll('.fv-v'), { scale: 0, transformOrigin: 'center center' }, { scale: 1, duration: 0.34, stagger: 0.05, ease: 'back.out(2.2)' }, t2 + 0.15);
        tl.fromTo(l2, { scale: 0.88, opacity: 0, filter: 'blur(8px)' }, { scale: 1, opacity: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power3.out' }, t2 + 0.18);
        tl.to(box.querySelector('.fv-ring'), { opacity: 0, duration: 0.32, ease: 'power2.inOut' }, t2 + d * 0.18);
        tl.fromTo(box.querySelector('.fv-diamond'), { opacity: 0, scale: 0.9, transformOrigin: 'center center' }, { opacity: 1, scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.55)' }, t2 + d * 0.18);
        tl.to([s2, l2], { opacity: 0, scale: 0.5, duration: 0.34, ease: 'power3.in' }, t3 - 0.16);

        // Ato 3: pílula luminosa com fios tensionados
        tl.set(s3, { opacity: 1 }, t3);
        tl.fromTo(box.querySelectorAll('.fv-tether-top, .fv-tether-bot'), { strokeDashoffset: 1.1 }, { strokeDashoffset: 0, duration: 0.55, stagger: 0.08, ease: 'expo.out' }, t3);
        tl.fromTo(pill,
          { scaleX: 0.35, scaleY: 1.4, opacity: 0 },
          { scaleX: 1, scaleY: 1, opacity: 1, duration: 0.72, ease: 'elastic.out(1, 0.52)' },
          t3 + 0.06
        );
      }
    }`;

  return {
    html,
    css: `
      .fv-wrap { overflow: hidden; display: flex; align-items: center; justify-content: center; }
      .fv-svg { position: relative; z-index: 1; max-width: 92%; max-height: 92%; pointer-events: none; }
      .fv-label { position: absolute; z-index: 3; text-align: center; color: #f4f9ff; }
      .fv-l1 { top: 24%; font-size: 46px; font-weight: 700; letter-spacing: 0.02em; }
      .fv-l2 { font-size: 46px; text-shadow: 0 0 28px rgba(0,212,255,0.45); }
      .fv-pill {
        position: absolute; z-index: 4; display: inline-flex; align-items: center; gap: 22px;
        padding: 26px 54px; border-radius: 999px;
        background: linear-gradient(135deg, rgba(16, 26, 56, 0.96) 0%, rgba(10, 14, 30, 0.98) 100%);
        border: 2px solid rgba(0, 212, 255, 0.72);
        box-shadow: 0 0 42px rgba(0, 212, 255, 0.35), 0 0 90px rgba(79, 107, 255, 0.25), inset 0 1px 0 rgba(255,255,255,0.35);
      }
      .fv-pill-spark { font-size: 42px; color: ${cor1}; text-shadow: 0 0 20px ${cor1}; }
      .fv-pill-text { font-size: 46px; color: #ffffff; letter-spacing: 0.01em; }
    `,
    script,
  };
}
