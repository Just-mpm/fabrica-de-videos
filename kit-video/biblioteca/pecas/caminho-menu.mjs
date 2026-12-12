/* ============================================================
   PEÇA `caminho-menu` — Breadcrumb de Configurações Sincronizado
   Exibe o caminho exato de menu (ex.: Configurações → Geral →
   Detalhes) com acendimento sequencial e conectores animados.
   ============================================================ */

import { envolver, idAttr, px } from "./base.mjs";

export const contrato = {
  nome: "caminho-menu",
  camada: "core",
  funcao:
    "breadcrumb de caminho de configurações ou menu com acendimento sequencial em pílulas conectadas",
  usa: "passos [], titulo, orientacao (vertical|horizontal), cor, at, passo, w, x, y",
  naoFaz: "mais de 5 níveis de menu (mantenha nomes curtos de interface)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

let seqMenu = 0;

export function montar(p = {}) {
  const {
    passos = [],
    titulo = "",
    orientacao = "vertical",
    cor = "var(--cyan)",
    at = 0.25,
    passo = 0.45,
    w = null,
  } = p;

  const lista = Array.isArray(passos) ? passos : [];
  if (lista.length === 0) {
    throw new Error('caminho-menu: falta `passos` (ex.: ["Configurações", "Geral", "Utilização"])');
  }

  seqMenu += 1;
  const uid = `cm-${seqMenu}`;
  const semAnim = at === null;
  const atNum = Number.isFinite(Number(at)) ? Number(at) : 0.25;
  const horiz = orientacao === "horizontal";

  const itensHtml = lista
    .map((item, i) => {
      const ultimo = i === lista.length - 1;
      const texto = typeof item === "string" ? item : item?.texto || "";
      const seta = !ultimo
        ? `<div class="cm-seta ${horiz ? "cm-seta-h" : "cm-seta-v"}" data-idx="${i}" data-layout-ignore>${horiz ? "→" : "↓"}</div>`
        : "";
      return `<div class="cm-item ${ultimo ? "cm-final" : ""}" data-idx="${i}" style="${ultimo ? `border-color:${cor};box-shadow:0 0 24px color-mix(in srgb, ${cor} 35%, transparent)` : ""}">
          <span class="cm-num" data-layout-ignore style="${ultimo ? `background:${cor};color:var(--on-accent, var(--bg))` : ""}">${i + 1}</span>
          <span class="cm-txt">${esc(texto)}</span>
        </div>${seta}`;
    })
    .join("");

  const larguraStyle = w != null ? `width:${px(w)};` : "";
  const corpo = `<div class="cm-wrap" id="${uid}"${idAttr(p)} style="${larguraStyle}">
      ${titulo ? `<div class="cm-hdr" data-layout-ignore style="color:${cor}">${esc(titulo)}</div>` : ""}
      <div class="cm-lista ${horiz ? "cm-horiz" : "cm-vert"}">
        ${itensHtml}
      </div>
    </div>`;

  const script = semAnim
    ? ""
    : `
    (() => {
      const root = S.querySelector('#${uid}');
      if (!root) return;
      const hdr = root.querySelector('.cm-hdr');
      const items = Array.from(root.querySelectorAll('.cm-item'));
      const setas = Array.from(root.querySelectorAll('.cm-seta'));
      if (hdr) {
        tl.set(hdr, { opacity: 0, y: 10 }, 0);
        tl.to(hdr, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, ${atNum.toFixed(2)});
      }
      tl.set(items, { opacity: 0, y: ${horiz ? 0 : 18}, x: ${horiz ? -16 : 0}, scale: 0.94 }, 0);
      tl.set(setas, { opacity: 0, scale: 0.6 }, 0);
      items.forEach((el, i) => {
        const t = ${(atNum + 0.1).toFixed(2)} + i * ${Number(passo).toFixed(2)};
        tl.to(el, { opacity: 1, y: 0, x: 0, scale: 1, duration: 0.38, ease: 'back.out(1.4)' }, t);
        if (setas[i]) {
          tl.to(setas[i], { opacity: 1, scale: 1, duration: 0.24, ease: 'power2.out' }, t + 0.18);
        }
      });
    })();
  `;

  return {
    css: `
      .cm-wrap { display: flex; flex-direction: column; gap: 14px; }
      .cm-hdr {
        font-family: var(--mono);
        font-size: 16px;
        font-weight: 700;
        letter-spacing: 0.16em;
        text-transform: uppercase;
      }
      .cm-lista { display: flex; align-items: center; gap: 10px; }
      .cm-vert { flex-direction: column; align-items: stretch; }
      .cm-horiz { flex-direction: row; flex-wrap: wrap; }
      .cm-item {
        display: inline-flex;
        align-items: center;
        gap: 14px;
        padding: 14px 22px;
        border-radius: 14px;
        background: var(--panel);
        border: 2px solid var(--line-2);
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.24);
      }
      .cm-num {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-family: var(--display);
        font-weight: 800;
        font-size: 16px;
        background: rgba(var(--cyan-rgb), 0.18);
        color: var(--cyan);
        flex-shrink: 0;
      }
      .cm-txt {
        font-family: var(--display);
        font-weight: 800;
        font-size: 28px;
        color: var(--ink);
        white-space: nowrap;
      }
      .cm-seta {
        font-family: var(--display);
        font-weight: 800;
        font-size: 24px;
        color: var(--cyan);
        text-align: center;
        line-height: 1;
      }
    `,
    html: envolver(p, corpo),
    script,
  };
}
