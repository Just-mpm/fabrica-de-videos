/* ============================================================
   PEÇA `grafico-linha` — Curva de Tendência Cinematográfica v5
   Curva SVG desenhada ao vivo (`draw`) com área gradiente,
   ponto final pulsante e badge de variação (`+340%`, `-42%`).
   Herda automaticamente todos os 8 mundos visuais.
   ============================================================ */

import { caixa, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "grafico-linha",
  funcao: "gráfico de linha cinematográfico com curva desenhada ao vivo, área luminosa e selo de variação",
  usa: "titulo, variacao, pontos [{rotulo, valor}], cor, x, y, w, at, dur",
  naoFaz: "não usar menos de 2 pontos ou mais de 8 pontos",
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
    titulo = "CRESCIMENTO",
    variacao = "+340%",
    pontos = [
      { rotulo: "2021", valor: 18 },
      { rotulo: "2022", valor: 32 },
      { rotulo: "2023", valor: 48 },
      { rotulo: "2024", valor: 76 },
      { rotulo: "2025", valor: 96 },
    ],
    cor = "var(--cyan)",
    w = null,
    at = 0.25,
    dur = 1.8,
    formato = "16:9",
  } = p;

  const vertical = formato === "9:16";
  const uid = `gl-${++seq}`;
  const gradId = `gl-g-${uid}`;
  const larg = w ?? (vertical ? 860 : 1080);

  const lista = (Array.isArray(pontos) && pontos.length >= 2 ? pontos : [{ rotulo: "A", valor: 20 }, { rotulo: "B", valor: 80 }]).slice(0, 8);
  const vals = lista.map((pt) => Number(pt.valor) || 0);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(1, maxV - minV);

  const vx0 = 56;
  const vx1 = 844;
  const vy0 = 42;
  const vy1 = 310;
  const coords = lista.map((pt, i) => {
    const x = vx0 + (i / (lista.length - 1)) * (vx1 - vx0);
    const norm = (vals[i] - minV) / span;
    const y = vy1 - norm * (vy1 - vy0);
    return { x: +x.toFixed(1), y: +y.toFixed(1), rotulo: pt.rotulo || "" };
  });

  // Curva suave via segmentos quadráticos encadeados
  let dLine = `M ${coords[0].x} ${coords[0].y}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const cx = +((prev.x + curr.x) / 2).toFixed(1);
    dLine += ` Q ${cx} ${prev.y}, ${cx} ${+((prev.y + curr.y) / 2).toFixed(1)} T ${curr.x} ${curr.y}`;
  }
  const last = coords[coords.length - 1];
  const dArea = `${dLine} L ${last.x} ${vy1 + 26} L ${coords[0].x} ${vy1 + 26} Z`;

  const labelsHtml = coords
    .map((c) => `<span class="gl-xlbl t-mono" data-layout-ignore>${esc(c.rotulo)}</span>`)
    .join("");

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w: larg }));
  else estilo.push(`width:${px(larg)}`);

  const html = `
  <div id="${uid}" class="gl-card" style="${estilo.join(";")}">
    <div class="gl-head">
      <div class="gl-title t-body" style="color:${cor}">${esc(titulo)}</div>
      ${variacao ? `<div class="gl-badge t-display" style="color:${cor};border-color:${cor}">${esc(variacao)}</div>` : ""}
    </div>
    <svg class="gl-svg" viewBox="0 0 900 356" data-layout-ignore>
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${cor}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="${cor}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line x1="40" y1="336" x2="860" y2="336" stroke="rgba(var(--line-rgb),0.26)" stroke-width="2"/>
      <line x1="40" y1="188" x2="860" y2="188" stroke="rgba(var(--line-rgb),0.12)" stroke-width="1.5" stroke-dasharray="6 8"/>
      <line x1="40" y1="42" x2="860" y2="42" stroke="rgba(var(--line-rgb),0.12)" stroke-width="1.5" stroke-dasharray="6 8"/>
      <path class="gl-area" d="${dArea}" fill="url(#${gradId})" opacity="0"/>
      <path class="gl-curve" d="${dLine}" fill="none" stroke="${cor}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1.1"/>
      <circle class="gl-pulse" cx="${last.x}" cy="${last.y}" r="22" fill="none" stroke="${cor}" stroke-width="3" opacity="0"/>
      <circle class="gl-dot" cx="${last.x}" cy="${last.y}" r="10" fill="${cor}" opacity="0"/>
    </svg>
    <div class="gl-xaxis">${labelsHtml}</div>
  </div>`;

  const script = `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const curve = box.querySelector('.gl-curve');
        const area = box.querySelector('.gl-area');
        const dot = box.querySelector('.gl-dot');
        const pulse = box.querySelector('.gl-pulse');
        const badge = box.querySelector('.gl-badge');
        const t0 = ${Number(at)};
        const d = ${Number(dur)};

        tl.fromTo(box, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out' }, t0);
        if (curve) tl.fromTo(curve, { strokeDashoffset: 1.1 }, { strokeDashoffset: 0, duration: d * 0.78, ease: 'power2.inOut' }, t0 + 0.14);
        if (area) tl.fromTo(area, { opacity: 0 }, { opacity: 1, duration: d * 0.55, ease: 'sine.out' }, t0 + d * 0.35);
        if (dot) tl.fromTo(dot, { scale: 0, opacity: 0, svgOrigin: '${last.x} ${last.y}' }, { scale: 1, opacity: 1, duration: 0.35, ease: 'back.out(2)' }, t0 + d * 0.82);
        if (pulse) tl.fromTo(pulse, { scale: 0.5, opacity: 0.9, svgOrigin: '${last.x} ${last.y}' }, { scale: 1.8, opacity: 0, duration: 0.9, ease: 'power2.out' }, t0 + d * 0.85);
        if (badge) tl.fromTo(badge, { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(1.8)' }, t0 + d * 0.72);
      }
    }`;

  return {
    html,
    css: `
      .gl-card {
        padding: 32px 38px 28px; border-radius: 26px;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.92), rgba(var(--panel-rgb), 0.97));
        border: 2px solid var(--line-2);
        box-shadow: 0 26px 54px rgba(0, 0, 0, 0.5);
      }
      .gl-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
      .gl-title { font-size: 28px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; }
      .gl-badge {
        padding: 8px 22px; border-radius: 999px; border: 2px solid; font-size: 32px;
        background: rgba(var(--bg-2-rgb), 0.78);
      }
      .gl-svg { width: 100%; height: auto; display: block; overflow: visible; }
      .gl-xaxis {
        display: flex; justify-content: space-between; padding: 8px 34px 0;
      }
      .gl-xlbl { font-size: 20px; color: var(--ink-dim); }
    `,
    script,
  };
}
