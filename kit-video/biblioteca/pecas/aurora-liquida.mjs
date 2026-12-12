/* ============================================================
   PEÇA `aurora-liquida` — Orbes Orgânicos com Bloom Aditivo v4
   Inspirada em 00:25–00:29 da referência: orbes luminosos que
   orbitam, se fundem no centro com `mix-blend-mode: screen` e
   revelam texto/conceito com profundidade atmosférica.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "aurora-liquida",
  funcao: "orbes de luz orgânica que orbitam, convergem no centro e revelam título/subtítulo com bloom aditivo",
  usa: "texto, sub, cores, tamanho, x, y, w, h, at, dur",
  naoFaz: "usar sobre fundo branco (depende de blend screen em fundo escuro)",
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
    texto = "",
    sub = "",
    cores = ["#3b82f6", "#ec4899", "#00d4ff"],
    tamanho = 76,
    at = 0.2,
    dur = 3.8,
    formato = "16:9",
  } = p;

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `al-${++seq}`;
  const c1 = cores[0] || "#3b82f6";
  const c2 = cores[1] || "#ec4899";
  const c3 = cores[2] || "#00d4ff";

  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  const html = `
  <div id="${uid}"${idAttr(p)} class="al-wrap" style="${boxStyle}" data-layout-allow-overflow>
    <div class="al-stage" data-layout-ignore>
      <div class="al-orb al-orb-1" style="background:radial-gradient(circle, ${c1} 0%, transparent 70%)"></div>
      <div class="al-orb al-orb-2" style="background:radial-gradient(circle, ${c2} 0%, transparent 70%)"></div>
      <div class="al-orb al-orb-3" style="background:radial-gradient(circle, ${c3} 0%, transparent 70%)"></div>
    </div>
    ${
      texto || sub
        ? `<div class="al-copy">
      ${texto ? `<div class="al-title t-display" style="font-size:${tamanho}px">${esc(texto)}</div>` : ""}
      ${sub ? `<div class="al-sub t-body">${esc(sub)}</div>` : ""}
    </div>`
        : ""
    }
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const o1 = box.querySelector('.al-orb-1');
        const o2 = box.querySelector('.al-orb-2');
        const o3 = box.querySelector('.al-orb-3');
        const copy = box.querySelector('.al-copy');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};

        tl.set([o1, o2, o3, copy].filter(Boolean), { opacity: 0 }, 0);
        tl.fromTo(o1, { x: -240, y: -90, scale: 0.45, opacity: 0 }, { x: -45, y: -15, scale: 1.15, opacity: 0.9, duration: d * 0.42, ease: 'power3.out' }, t0);
        tl.fromTo(o2, { x: 250, y: 110, scale: 0.4, opacity: 0 }, { x: 55, y: 20, scale: 1.05, opacity: 0.88, duration: d * 0.46, ease: 'power3.out' }, t0 + 0.08);
        tl.fromTo(o3, { x: 20, y: 200, scale: 0.35, opacity: 0 }, { x: 0, y: -35, scale: 1.2, opacity: 0.82, duration: d * 0.5, ease: 'power3.out' }, t0 + 0.14);

        // Deriva orgânica contínua dos orbes
        tl.to(o1, { x: 70, y: 35, scale: 1.25, duration: d * 0.52, ease: 'sine.inOut' }, t0 + d * 0.44);
        tl.to(o2, { x: -65, y: -30, scale: 1.18, duration: d * 0.52, ease: 'sine.inOut' }, t0 + d * 0.44);
        tl.to(o3, { x: 35, y: 45, scale: 0.95, duration: d * 0.52, ease: 'sine.inOut' }, t0 + d * 0.44);

        if (copy) tl.fromTo(copy, { opacity: 0, scale: 0.94, filter: 'blur(12px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: d * 0.36, ease: 'power3.out' }, t0 + d * 0.24);
      }
    }`;

  return {
    html,
    css: `
      .al-wrap { overflow: hidden; display: flex; align-items: center; justify-content: center; }
      .al-stage { position: absolute; inset: 0; pointer-events: none; }
      .al-orb {
        position: absolute; left: 50%; top: 50%;
        width: 440px; height: 440px; margin: -220px 0 0 -220px;
        border-radius: 50%; filter: blur(42px); mix-blend-mode: screen;
      }
      .al-copy { position: relative; z-index: 3; text-align: center; padding: 0 100px; }
      .al-title { color: #ffffff; text-shadow: 0 4px 26px rgba(0,0,0,0.85), 0 0 28px rgba(255,255,255,0.32); }
      .al-sub { margin-top: 18px; font-size: 32px; font-weight: 700; color: #ffffff; text-shadow: 0 3px 18px rgba(0,0,0,0.92); }
    `,
    script,
  };
}
