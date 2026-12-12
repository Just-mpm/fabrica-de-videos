/* ============================================================
   PEÇA `lista-cinema` — Lista Sequencial com Foco Ativo v4.2
   Itens numerados com barra luminosa: cada item entra com
   presença cinematográfica enquanto o anterior recua suavemente
   de opacidade (mata a cara de bullet list de PowerPoint).
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "lista-cinema",
  camada: "core",
  funcao: "lista cinematográfica de 2 a 5 itens onde o item ativo ganha brilho e barra luminosa enquanto os anteriores recuam",
  usa: "titulo, itens [{titulo, sub, at}], cor, intervalo, x, y, w, at",
  naoFaz: "não usar mais de 5 itens na mesma tela (quebre em duas cenas)",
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
    itens = [],
    cor = "var(--cyan)",
    intervalo = 0.9,
    at = 0.25,
    w = null,
    formato = "16:9",
  } = p;

  if (!Array.isArray(itens) || itens.length === 0) {
    throw new Error('lista-cinema: falta `itens` (array com 2 a 5 objetos `{ titulo, sub }`)');
  }

  const semAnim = at === null;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const uid = `lc-${++seq}`;
  const larg = w ?? (vertical ? 860 : 1060);
  const boxStyle = posicionada(p)
    ? `position:absolute;${caixa({ ...p, w: larg })}`
    : `position:absolute;left:${Math.round((W - larg) / 2)}px;top:${vertical ? 340 : 170}px;width:${px(larg)}`;

  const normItens = itens.map((it, idx) => {
    const obj = typeof it === "string" ? { titulo: it } : it || {};
    const tItem = Number.isFinite(Number(obj.at)) ? Number(obj.at) : +(Number(at ?? 0) + idx * Number(intervalo)).toFixed(2);
    return {
      num: String(idx + 1).padStart(2, "0"),
      titulo: obj.titulo || "",
      sub: obj.sub || "",
      at: tItem,
    };
  });

  const rowsHtml = normItens
    .map(
      (it, idx) => `
      <div class="lc-row" data-lc-idx="${idx}">
        <div class="lc-bar" style="background:${cor}" data-layout-ignore></div>
        <div class="lc-num t-display" style="color:${cor}">${it.num}</div>
        <div class="lc-body">
          <div class="lc-item-title t-display">${esc(it.titulo)}</div>
          ${it.sub ? `<div class="lc-item-sub t-body">${esc(it.sub)}</div>` : ""}
        </div>
      </div>`,
    )
    .join("\n");

  const html = `
  <div id="${uid}"${idAttr(p)} class="lc-wrap" style="${boxStyle}">
    ${titulo ? `<div class="lc-head t-body" style="color:${cor}">${esc(titulo)}</div>` : ""}
    <div class="lc-list">${rowsHtml}</div>
  </div>`;

  const temposJson = JSON.stringify(normItens.map((it) => it.at));
  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const rows = Array.from(box.querySelectorAll('.lc-row'));
        const head = box.querySelector('.lc-head');
        const tempos = ${temposJson};
        if (head) tl.fromTo(head, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, ${Math.max(0, Number(at) - 0.1).toFixed(2)});
        rows.forEach((row, idx) => {
          const bar = row.querySelector('.lc-bar');
          const tItem = tempos[idx] ?? 0;
          tl.set(row, { opacity: 0, x: -34 }, 0);
          tl.set(bar, { scaleY: 0 }, 0);
          tl.to(row, { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' }, tItem);
          tl.to(bar, { scaleY: 1, duration: 0.45, ease: 'expo.out' }, tItem + 0.05);
          if (idx > 0) {
            tl.to(rows[idx - 1], { opacity: 0.48, duration: 0.4, ease: 'power2.out' }, tItem);
          }
        });
      }
    }`;

  return {
    html,
    css: `
      .lc-wrap { display: flex; flex-direction: column; gap: 22px; }
      .lc-head {
        font-size: 28px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase;
      }
      .lc-list { display: flex; flex-direction: column; gap: 20px; }
      .lc-row {
        position: relative; display: flex; align-items: center; gap: 30px;
        padding: 28px 36px; border-radius: 20px;
        background: linear-gradient(155deg, rgba(var(--panel-2-rgb), 0.86), rgba(var(--panel-rgb), 0.94));
        border: 1.5px solid var(--line);
        box-shadow: 0 20px 42px rgba(0, 0, 0, 0.42);
      }
      .lc-bar {
        position: absolute; left: 0; top: 18%; bottom: 18%; width: 6px; border-radius: 999px;
        transform-origin: center top;
        box-shadow: 0 0 18px rgba(var(--cyan-rgb), 0.65);
      }
      .lc-num { font-size: 56px; line-height: 1; min-width: 82px; }
      .lc-body { display: flex; flex-direction: column; gap: 6px; }
      .lc-item-title { font-size: 38px; line-height: 1.1; color: var(--ink); }
      .lc-item-sub { font-size: 28px; line-height: 1.32; color: var(--ink-soft); }
    `,
    script,
  };
}
