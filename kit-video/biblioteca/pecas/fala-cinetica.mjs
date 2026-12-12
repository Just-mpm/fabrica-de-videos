/* ============================================================
   PEÇA `fala-cinetica` — Tipografia Cinética Editorial Mista
   Mistura 3 níveis na mesma frase:
     - texto normal  → fonte de corpo leve/regular
     - **âncora**    → fonte display bold caixa alta com glow
     - *ênfase*      → itálico editorial com cor de destaque
     - ~~mito~~      → palavra com tachado luminoso animado
   Entrada palavra-a-palavra com blur-slide determinístico.
   ============================================================ */

import { envolver, idAttr, px } from "./base.mjs";

export const contrato = {
  nome: "fala-cinetica",
  camada: "core",
  funcao:
    "tipografia cinética editorial mista no palco principal (leve + bold glow + itálico acento + tachado) com entrada palavra a palavra",
  usa:
    "texto, linhas, tamanho, passo, at, alinhar (center|left|right), cor, corAncora, corEnfase, corTachado, w, x, y",
  naoFaz:
    "parágrafo longo (máx. 12–16 palavras por quadro para manter leitura rápida)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function tokenizarLinha(linha) {
  const tokens = [];
  const regex = /(\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\S+)/g;
  let m;
  while ((m = regex.exec(String(linha || ""))) !== null) {
    const raw = m[0];
    if (raw.startsWith("**") && raw.endsWith("**") && raw.length > 4) {
      raw
        .slice(2, -2)
        .split(/\s+/)
        .filter(Boolean)
        .forEach((w) => tokens.push({ tipo: "ancora", texto: w }));
    } else if (raw.startsWith("~~") && raw.endsWith("~~") && raw.length > 4) {
      raw
        .slice(2, -2)
        .split(/\s+/)
        .filter(Boolean)
        .forEach((w) => tokens.push({ tipo: "tachado", texto: w }));
    } else if (raw.startsWith("*") && raw.endsWith("*") && raw.length > 2) {
      raw
        .slice(1, -1)
        .split(/\s+/)
        .filter(Boolean)
        .forEach((w) => tokens.push({ tipo: "enfase", texto: w }));
    } else {
      tokens.push({ tipo: "normal", texto: raw });
    }
  }
  return tokens;
}

let seqFk = 0;

export function montar(p = {}) {
  const {
    texto = "",
    linhas = null,
    tamanho = null,
    passo = 0.09,
    at = 0.15,
    alinhar = "center",
    cor = "var(--ink)",
    corAncora = "var(--cyan)",
    corEnfase = "var(--lime)",
    corTachado = "var(--red, #ff4d6d)",
    w = null,
    formato = "16:9",
  } = p;

  seqFk += 1;
  const uid = `fk-${seqFk}`;
  const semAnim = at === null;
  const vertical = formato === "9:16";
  const fontSize = tamanho ?? (vertical ? 48 : 66);
  const listaLinhas = Array.isArray(linhas) && linhas.length ? linhas : String(texto || "").split("\n");
  if (!listaLinhas.some((l) => String(l).trim())) {
    throw new Error('fala-cinetica: falta `texto` ou `linhas`');
  }
  const atNum = Number.isFinite(Number(at)) ? Number(at) : 0.15;

  const linhasHtml = listaLinhas
    .map((ln) => {
      const toks = tokenizarLinha(ln);
      const spans = toks
        .map((tk) => {
          if (tk.tipo === "ancora") {
            return `<span class="fk-w fk-ancora" style="color:${corAncora}">${esc(tk.texto)}</span>`;
          }
          if (tk.tipo === "enfase") {
            return `<span class="fk-w fk-enfase" style="color:${corEnfase}">${esc(tk.texto)}</span>`;
          }
          if (tk.tipo === "tachado") {
            return `<span class="fk-w fk-tachado" data-tachado="1">${esc(tk.texto)}<span class="fk-risco" style="background:${corTachado};box-shadow:0 0 14px ${corTachado}"></span></span>`;
          }
          return `<span class="fk-w fk-normal">${esc(tk.texto)}</span>`;
        })
        .join(" ");
      return `<div class="fk-linha">${spans}</div>`;
    })
    .join("");

  const larguraStyle = w != null ? `width:${px(w)};` : "";
  const corpo = `<div class="fk-wrap" id="${uid}"${idAttr(p)} style="${larguraStyle}font-size:${px(fontSize)};text-align:${alinhar};color:${cor}">
      ${linhasHtml}
    </div>`;

  const script = semAnim
    ? ""
    : `
    (() => {
      const root = S.querySelector('#${uid}');
      if (!root) return;
      const words = Array.from(root.querySelectorAll('.fk-w'));
      if (!words.length) return;
      tl.set(words, { opacity: 0, y: 22, filter: 'blur(8px)' }, 0);
      words.forEach((el, i) => {
        const t = ${atNum.toFixed(2)} + i * ${Number(passo).toFixed(3)};
        tl.to(el, {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 0.36,
          ease: 'power3.out',
        }, t);
        const risco = el.querySelector('.fk-risco');
        if (risco) {
          tl.set(risco, { scaleX: 0, transformOrigin: 'left center' }, 0);
          tl.to(risco, { scaleX: 1, duration: 0.32, ease: 'power3.out' }, t + 0.24);
          tl.to(el, { opacity: 0.65, duration: 0.25 }, t + 0.32);
        }
      });
    })();
  `;

  return {
    css: `
      .fk-wrap {
        display: flex;
        flex-direction: column;
        gap: 0.22em;
        line-height: 1.24;
        font-family: var(--body);
      }
      .fk-linha { display: block; }
      .fk-w {
        display: inline-block;
        margin-right: 0.14em;
        will-change: transform, opacity, filter;
      }
      .fk-normal { font-weight: 400; }
      .fk-ancora {
        font-family: var(--display);
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.01em;
        text-shadow: 0 0 24px rgba(var(--cyan-rgb), 0.38);
      }
      .fk-enfase {
        font-family: Georgia, "Times New Roman", serif;
        font-style: italic;
        font-weight: 700;
        letter-spacing: -0.01em;
      }
      .fk-tachado { position: relative; font-weight: 700; }
      .fk-risco {
        position: absolute;
        left: -3%;
        right: -3%;
        top: 53%;
        height: 0.09em;
        min-height: 4px;
        border-radius: 999px;
        transform: rotate(-1.5deg);
        pointer-events: none;
      }
    `,
    html: envolver(p, corpo),
    script,
  };
}
