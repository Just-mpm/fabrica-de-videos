/* ============================================================
   PEÇA `feixe-luz` — Cinema de Luz & Sombra (Kit-Video v4)
   Dois modos 100% determinísticos (seek-safe via GSAP):
     - `cone`: feixe volumétrico colorido (com aberração cromática
       nas bordas) varre o escuro e revela o texto SOMENTE onde
       a luz toca (via clipPath sincronizado).
     - `horizonte`: linha luminosa acende e projeta um horizonte
       de luz crescente revelando a assinatura/título.
   ============================================================ */

import { caixa, idAttr, posicionada } from "./base.mjs";

export const contrato = {
  nome: "feixe-luz",
  funcao: "feixe volumétrico colorido que varre a cena revelando texto apenas onde a luz toca, ou horizonte de luz crescente",
  usa: "texto, sub, modo (cone|horizonte), cor1, cor2, tamanho, x, y, w, h, at, dur",
  naoFaz: "não usar sobre fundo claro (brilha no tema noir-luz ou escuro)",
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
    modo = "cone",
    cor1 = "#ff4fd8",
    cor2 = "#00d4ff",
    tamanho = 92,
    at = 0.2,
    dur = 3.2,
    formato = "16:9",
  } = p;

  if (!String(texto).trim()) {
    throw new Error('feixe-luz: falta `texto` (ex.: texto: "O detalhe oculto")');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const uid = `fl-${++seq}`;
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa(p)}`
    : `position:absolute;left:0;top:0;width:${W}px;height:${H}px`;

  if (modo === "horizonte") {
    const html = `
    <div id="${uid}"${idAttr(p)} class="fl-wrap fl-horizonte" style="${boxStyle}" data-layout-allow-overflow>
      <div class="fl-h-glow" data-layout-ignore></div>
      <div class="fl-h-bloom" data-layout-ignore></div>
      <div class="fl-h-line" data-layout-ignore></div>
      <div class="fl-h-text">
        <div class="fl-title t-display" style="font-size:${tamanho}px">${esc(texto)}</div>
        ${sub ? `<div class="fl-sub t-body">${esc(sub)}</div>` : ""}
      </div>
      <div class="fl-h-floor" data-layout-ignore></div>
    </div>`;

    const script = semAnim
      ? ""
      : `
      {
        const box = S.querySelector('#${uid}');
        if (box) {
          const line = box.querySelector('.fl-h-line');
          const glow = box.querySelector('.fl-h-glow');
          const bloom = box.querySelector('.fl-h-bloom');
          const txt = box.querySelector('.fl-h-text');
          const t0 = ${Number(at)};
          const d = ${Number(dur)};
          tl.set([line, glow, bloom, txt], { opacity: 0 }, 0);
          tl.fromTo(line, { scaleX: 0, opacity: 1 }, { scaleX: 1, opacity: 1, duration: d * 0.25, ease: 'expo.out' }, t0);
          tl.fromTo(glow, { opacity: 0, scaleY: 0.2 }, { opacity: 1, scaleY: 1, duration: d * 0.45, ease: 'power3.out' }, t0 + d * 0.14);
          tl.fromTo(bloom, { opacity: 0, scale: 0.5 }, { opacity: 0.85, scale: 1.15, duration: d * 0.55, ease: 'sine.out' }, t0 + d * 0.2);
          tl.fromTo(txt, { y: 38, opacity: 0, filter: 'blur(8px)' }, { y: 0, opacity: 1, filter: 'blur(0px)', duration: d * 0.42, ease: 'power3.out' }, t0 + d * 0.24);
        }
      }`;

    return {
      html,
      css: `
        .fl-wrap { overflow: hidden; display: flex; align-items: center; justify-content: center; }
        .fl-h-line {
          position: absolute; left: 26%; right: 26%; top: 54%; height: 3px;
          background: linear-gradient(90deg, transparent, #ffffff 30%, #ffffff 70%, transparent);
          box-shadow: 0 0 24px #ffffff, 0 0 60px ${cor2};
          transform-origin: center center;
        }
        .fl-h-glow {
          position: absolute; left: 12%; right: 12%; bottom: 46%; height: 42%;
          background: radial-gradient(60% 100% at 50% 100%, rgba(255,255,255,0.45) 0%, rgba(0,212,255,0.22) 38%, transparent 78%);
          transform-origin: center bottom;
          mix-blend-mode: screen;
          pointer-events: none;
        }
        .fl-h-bloom {
          position: absolute; left: 22%; right: 22%; top: 44%; height: 22%;
          background: radial-gradient(50% 60% at 50% 50%, rgba(255,255,255,0.34) 0%, rgba(0,212,255,0.12) 55%, transparent 80%);
          filter: blur(18px);
          mix-blend-mode: screen;
          pointer-events: none;
        }
        .fl-h-floor {
          position: absolute; left: 0; right: 0; top: 54%; bottom: 0;
          background: linear-gradient(180deg, rgba(4,6,12,0.72) 0%, rgba(4,6,12,0.98) 40%);
          pointer-events: none;
        }
        .fl-h-text {
          position: relative; z-index: 3; text-align: center; margin-bottom: 90px;
        }
        .fl-title {
          color: #f8fbff;
          text-shadow: 0 0 28px rgba(255,255,255,0.35), 0 0 64px rgba(0,212,255,0.28);
        }
        .fl-sub {
          margin-top: 18px; font-size: 32px; color: rgba(230,242,255,0.78); letter-spacing: 0.08em; text-transform: uppercase;
        }
      `,
      script,
    };
  }

  // Modo padrão: "cone" — feixe volumétrico com aberração cromática que varre do alto e revela o texto
  const html = `
  <div id="${uid}"${idAttr(p)} class="fl-wrap fl-cone" style="${boxStyle}" data-layout-allow-overflow>
    <div class="fl-beam-rig" data-layout-ignore>
      <div class="fl-beam-edge-a" style="background:conic-gradient(from 154deg at 50% 50%, transparent 0deg, ${cor1} 22deg, transparent 48deg)"></div>
      <div class="fl-beam-core" style="background:conic-gradient(from 160deg at 50% 50%, transparent 0deg, rgba(255,255,255,0.92) 16deg, ${cor2} 32deg, transparent 48deg)"></div>
      <div class="fl-beam-edge-b" style="background:conic-gradient(from 168deg at 50% 50%, transparent 0deg, ${cor2} 22deg, transparent 46deg)"></div>
      <div class="fl-emitter"></div>
    </div>
    <div class="fl-text-dim" aria-hidden="true" data-layout-ignore>
      <div class="fl-title t-display" style="font-size:${tamanho}px">${esc(texto)}</div>
      ${sub ? `<div class="fl-sub t-body">${esc(sub)}</div>` : ""}
    </div>
    <div class="fl-text-lit">
      <div class="fl-title t-display" style="font-size:${tamanho}px">${esc(texto)}</div>
      ${sub ? `<div class="fl-sub t-body">${esc(sub)}</div>` : ""}
    </div>
  </div>`;

  const t0Num = Number(at);
  const visivelNoZero = t0Num <= 0.05;
  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const rig = box.querySelector('.fl-beam-rig');
        const lit = box.querySelector('.fl-text-lit');
        const dim = box.querySelector('.fl-text-dim');
        const t0 = ${t0Num};
        const d = ${Number(dur)};
        tl.set(rig, { opacity: ${visivelNoZero ? 0.92 : 0}, x: -460, rotation: 16 }, 0);
        tl.set(dim, { opacity: ${visivelNoZero ? 0.48 : 0} }, 0);
        tl.set(lit, { clipPath: '${visivelNoZero ? "inset(0 82% 0 0)" : "inset(0 100% 0 0)"}', opacity: 1 }, 0);

        ${visivelNoZero ? "" : "tl.to(rig, { opacity: 1, duration: d * 0.14, ease: 'power2.out' }, t0);"}
        ${visivelNoZero ? "" : "tl.to(dim, { opacity: 0.42, duration: d * 0.2, ease: 'sine.out' }, t0 + d * 0.08);"}
        tl.to(rig, { x: 460, rotation: -16, duration: d * 0.68, ease: 'power2.inOut' }, t0 + d * 0.08);
        tl.fromTo(lit,
          { clipPath: '${visivelNoZero ? "inset(0 82% 0 0)" : "inset(0 100% 0 0)"}' },
          { clipPath: 'inset(0 0% 0 0)', duration: d * 0.62, ease: 'power2.inOut' },
          t0 + d * 0.12
        );
        tl.to(rig, { opacity: 0.45, duration: d * 0.24, ease: 'sine.out' }, t0 + d * 0.76);
      }
    }`;

  return {
    html,
    css: `
      .fl-wrap { overflow: hidden; display: flex; align-items: center; justify-content: center; }
      .fl-beam-rig {
        position: absolute; width: 1700px; height: 1700px;
        left: 50%; top: 18%; margin: -850px 0 0 -850px;
        pointer-events: none; mix-blend-mode: screen; z-index: 1;
      }
      .fl-beam-edge-a, .fl-beam-core, .fl-beam-edge-b {
        position: absolute; inset: 0; border-radius: 50%;
        mask-image: radial-gradient(circle at 50% 50%, #000 0%, rgba(0,0,0,0.85) 38%, transparent 66%);
        -webkit-mask-image: radial-gradient(circle at 50% 50%, #000 0%, rgba(0,0,0,0.85) 38%, transparent 66%);
      }
      .fl-beam-edge-a { filter: blur(22px); opacity: 0.78; transform: rotate(-6deg); }
      .fl-beam-core { filter: blur(12px); opacity: 0.92; }
      .fl-beam-edge-b { filter: blur(26px); opacity: 0.75; transform: rotate(8deg); }
      .fl-emitter {
        position: absolute; left: 50%; top: 50%; width: 76px; height: 8px;
        margin: -4px 0 0 -38px; border-radius: 999px;
        background: #ffffff;
        box-shadow: 0 0 24px #ffffff, 0 0 64px ${cor2}, 0 0 90px ${cor1};
      }
      .fl-text-dim, .fl-text-lit {
        position: absolute; inset: 0; display: flex; flex-direction: column;
        align-items: center; justify-content: center; text-align: center; padding: 0 120px;
      }
      .fl-text-dim .fl-title { color: rgba(255,255,255,0.45); text-shadow: none; }
      .fl-text-lit { z-index: 3; }
      .fl-text-lit .fl-title {
        color: #ffffff;
        text-shadow: 0 0 24px rgba(255,255,255,0.45), -4px 0 18px rgba(255,79,216,0.35), 4px 0 18px rgba(0,212,255,0.4);
      }
      .fl-sub {
        margin-top: 20px; font-size: 32px; color: rgba(226,240,255,0.85);
        letter-spacing: 0.14em; text-transform: uppercase;
      }
    `,
    script,
  };
}
