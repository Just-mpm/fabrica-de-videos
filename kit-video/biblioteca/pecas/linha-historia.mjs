/* ============================================================
   PEÇA `linha-historia` — Linha do Tempo Cinematográfica v5
   Trilha luminosa desenhada ao vivo (`draw`) com 3 a 5 marcos
   datados acendendo em sequência — horizontal (16:9) ou vertical (9:16).
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "linha-historia",
  camada: "core",
  funcao: "linha do tempo cinematográfica com trilha luminosa desenhada ao vivo e marcos datados",
  usa: "titulo, marcos [{ano, titulo, destaque}], cor, x, y, w, h, at, dur",
  naoFaz: "não usar mais de 5 marcos na mesma tela",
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
    titulo = "",
    marcos = [],
    cor = "var(--cyan)",
    at = 0.2,
    dur = 2.4,
    w = null,
    formato = "16:9",
  } = p;

  if (!Array.isArray(marcos) || marcos.length === 0) {
    throw new Error('linha-historia: falta `marcos` (array de `{ ano, titulo, destaque? }`)');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const uid = `lh-${++seq}`;
  const larg = w ?? (vertical ? 860 : 1540);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa({ ...p, w: larg })}`
    : `position:absolute;left:${Math.round((W - larg) / 2)}px;top:${vertical ? 340 : 275}px;width:${px(larg)}`;

  const lista = marcos.slice(0, 5);
  const itemsHtml = lista
    .map(
      (m, idx) => `
      <div class="lh-node${m.destaque ? " lh-hi" : ""}" data-lh-idx="${idx}">
        <div class="lh-dot" style="background:${cor};box-shadow:0 0 22px ${cor}" data-layout-ignore></div>
        <div class="lh-card" style="${m.destaque ? `border-color:${cor}` : ""}">
          <div class="lh-year t-display" style="color:${cor}">${esc(m.ano || "")}</div>
          <div class="lh-txt t-body">${esc(m.titulo || "")}</div>
        </div>
      </div>`,
    )
    .join("\n");

  const html = `
  <div id="${uid}"${idAttr(p)} class="lh-wrap${vertical ? " lh-vert" : ""}" style="${boxStyle}">
    ${titulo ? `<div class="lh-head t-body" style="color:${cor}">${esc(titulo)}</div>` : ""}
    <div class="lh-stage">
      <div class="lh-rail-bg" data-layout-ignore></div>
      <div class="lh-rail-fill" style="background:${cor};box-shadow:0 0 20px ${cor}" data-layout-ignore></div>
      <div class="lh-nodes">${itemsHtml}</div>
    </div>
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const fill = box.querySelector('.lh-rail-fill');
        const nodes = Array.from(box.querySelectorAll('.lh-node'));
        const t0 = ${Number(at)};
        const d = ${Number(dur)};
        const vert = ${vertical};

        if (fill) {
          tl.fromTo(fill,
            vert ? { scaleY: 0 } : { scaleX: 0 },
            vert ? { scaleY: 1, duration: d * 0.82, ease: 'power2.inOut' } : { scaleX: 1, duration: d * 0.82, ease: 'power2.inOut' },
            t0
          );
        }
        const passo = nodes.length > 1 ? (d * 0.72) / (nodes.length - 1) : 0.3;
        nodes.forEach((n, i) => {
          tl.fromTo(n, { y: 26, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.48, ease: 'back.out(1.6)' }, t0 + i * passo);
        });
      }
    }`;

  return {
    html,
    css: `
      .lh-wrap { display: flex; flex-direction: column; gap: 34px; }
      .lh-head {
        font-size: 28px; font-weight: 800; letter-spacing: 0.18em; text-transform: uppercase;
        text-align: center;
      }
      .lh-stage { position: relative; padding-top: 22px; }
      .lh-rail-bg, .lh-rail-fill {
        position: absolute; left: 4%; right: 4%; top: 34px; height: 4px; border-radius: 999px;
      }
      .lh-rail-bg { background: var(--line); }
      .lh-rail-fill { transform-origin: left center; }
      .lh-nodes {
        position: relative; z-index: 2; display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 28px;
      }
      .lh-node { display: flex; flex-direction: column; align-items: center; gap: 22px; }
      .lh-dot { width: 24px; height: 24px; border-radius: 50%; flex: 0 0 auto; }
      .lh-card {
        width: 100%; padding: 26px 24px; border-radius: 20px; text-align: center;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.9), rgba(var(--panel-rgb), 0.96));
        border: 2px solid var(--line);
        box-shadow: 0 20px 42px rgba(0, 0, 0, 0.45);
      }
      .lh-hi .lh-card {
        box-shadow: 0 0 38px rgba(var(--cyan-rgb), 0.25), 0 22px 46px rgba(0, 0, 0, 0.55);
      }
      .lh-year { font-size: 46px; line-height: 1; }
      .lh-txt { margin-top: 12px; font-size: 28px; line-height: 1.3; color: var(--ink); }

      /* Vertical (9:16) */
      .lh-vert .lh-stage { padding-top: 0; padding-left: 56px; }
      .lh-vert .lh-rail-bg, .lh-vert .lh-rail-fill {
        left: 16px; right: auto; top: 12px; bottom: 12px; width: 4px; height: auto;
        transform-origin: center top;
      }
      .lh-vert .lh-nodes { grid-template-columns: 1fr; gap: 24px; }
      .lh-vert .lh-node { flex-direction: row; align-items: center; gap: 22px; }
      .lh-vert .lh-dot { margin-left: -50px; }
      .lh-vert .lh-card { text-align: left; }
    `,
    script,
  };
}
