/* ============================================================
   PEÇA `quiz-comentarios` — Enquete Visual A / B / C de Retenção
   Pausa interativa antes de uma revelação para estimular
   comentários e retenção ("COMENTA A LETRA").
   ============================================================ */

import { envolver, idAttr, px } from "./base.mjs";

export const contrato = {
  nome: "quiz-comentarios",
  camada: "core",
  funcao:
    "enquete visual interativa com opções A/B/C em cascata e pílula CTA para comentários antes de uma revelação",
  usa: "pergunta, opcoes [{letra, texto}], cta, cor, at, passo, w, x, y",
  naoFaz: "mais de 4 opções na mesma tela; textos longos dentro das alternativas",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

let seqQuiz = 0;

export function montar(p = {}) {
  const {
    pergunta = "",
    opcoes = [],
    cta = "",
    cor = "var(--cyan)",
    at = 0.2,
    passo = 0.28,
    w = 1280,
    formato = "16:9",
  } = p;

  const lista = Array.isArray(opcoes) ? opcoes.slice(0, 4) : [];
  if (lista.length === 0) {
    throw new Error('quiz-comentarios: falta `opcoes` (array de `{ letra, texto }` ou strings)');
  }

  seqQuiz += 1;
  const uid = `qz-${seqQuiz}`;
  const semAnim = at === null;
  const vertical = formato === "9:16";
  const atNum = Number.isFinite(Number(at)) ? Number(at) : 0.2;

  const cardsHtml = lista
    .map((op, i) => {
      const letra = op?.letra || String.fromCharCode(65 + i);
      const texto = typeof op === "string" ? op : op?.texto || "";
      return `<div class="qz-card">
          <div class="qz-letra" style="background:${cor}">${esc(letra)}</div>
          <div class="qz-op-txt">${esc(texto)}</div>
        </div>`;
    })
    .join("");

  const corpo = `<div class="qz-wrap" id="${uid}"${idAttr(p)} style="width:${px(vertical ? Math.min(w, 840) : w)}">
      ${pergunta ? `<div class="qz-perg">${esc(pergunta)}</div>` : ""}
      <div class="qz-grid ${vertical ? "qz-grid-v" : ""}">
        ${cardsHtml}
      </div>
      ${cta ? `<div class="qz-cta-wrap"><div class="qz-cta">${esc(cta)}</div></div>` : ""}
    </div>`;

  const tCta = atNum + 0.35 + lista.length * Number(passo);

  const script = semAnim
    ? ""
    : `
    (() => {
      const root = S.querySelector('#${uid}');
      if (!root) return;
      const perg = root.querySelector('.qz-perg');
      const cards = Array.from(root.querySelectorAll('.qz-card'));
      const cta = root.querySelector('.qz-cta');
      if (perg) {
        tl.set(perg, { opacity: 0, y: 20 }, 0);
        tl.to(perg, { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }, ${atNum.toFixed(2)});
      }
      tl.set(cards, { opacity: 0, y: 28, scale: 0.94 }, 0);
      cards.forEach((c, i) => {
        tl.to(c, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          ease: 'back.out(1.4)',
        }, ${(atNum + 0.22).toFixed(2)} + i * ${Number(passo).toFixed(2)});
      });
      if (cta) {
        tl.set(cta, { opacity: 0, scale: 0.8 }, 0);
        tl.to(cta, { opacity: 1, scale: 1, duration: 0.36, ease: 'back.out(1.7)' }, ${tCta.toFixed(2)});
      }
    })();
  `;

  return {
    css: `
      .qz-wrap {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 28px;
      }
      .qz-perg {
        font-family: var(--display);
        font-weight: 800;
        font-size: ${vertical ? "40px" : "50px"};
        text-align: center;
        color: var(--ink);
        line-height: 1.15;
      }
      .qz-grid {
        display: grid;
        grid-template-columns: repeat(${Math.max(1, lista.length)}, minmax(0, 1fr));
        gap: 22px;
        width: 100%;
      }
      .qz-grid.qz-grid-v {
        grid-template-columns: 1fr;
        gap: 16px;
      }
      .qz-card {
        display: flex;
        flex-direction: ${vertical ? "row" : "column"};
        align-items: center;
        justify-content: ${vertical ? "flex-start" : "center"};
        gap: 18px;
        padding: ${vertical ? "18px 22px" : "28px 24px"};
        border-radius: 18px;
        background: var(--panel);
        border: 2px solid var(--line-2);
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.25);
        text-align: ${vertical ? "left" : "center"};
      }
      .qz-letra {
        width: 64px;
        height: 64px;
        border-radius: 16px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-family: var(--display);
        font-weight: 800;
        font-size: 34px;
        color: var(--on-accent, var(--bg));
        flex-shrink: 0;
        box-shadow: 0 0 22px rgba(var(--cyan-rgb), 0.42);
      }
      .qz-op-txt {
        font-family: var(--body);
        font-weight: 700;
        font-size: ${vertical ? "26px" : "28px"};
        line-height: 1.25;
        color: var(--ink);
      }
      .qz-cta-wrap { display: flex; justify-content: center; }
      .qz-cta {
        padding: 12px 28px;
        border-radius: 999px;
        background: var(--lime);
        color: var(--on-accent, var(--bg));
        font-family: var(--display);
        font-weight: 800;
        font-size: 22px;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        box-shadow: 0 0 26px rgba(var(--lime-rgb), 0.45);
      }
    `,
    html: envolver(p, corpo),
    script,
  };
}
