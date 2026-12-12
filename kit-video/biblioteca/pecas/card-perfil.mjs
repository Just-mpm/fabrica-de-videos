/* ============================================================
   PEÇA `card-perfil` — Ficha Cinematográfica de Pessoa/Marca v5
   Retrato circular (ou iniciais), nome em destaque, subtítulo/
   datas e 2 a 3 fatos-chave entrando em sequência.
   ============================================================ */

import { caixa, idAttr, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "card-perfil",
  camada: "core",
  funcao: "ficha cinematográfica de pessoa, empresa ou conceito com retrato, nome, subtítulo e fatos-chave",
  usa: "nome, sub, src, fatos [], cor, x, y, w, at, dur",
  naoFaz: "não usar mais de 4 fatos na mesma ficha",
};

let seq = 0;

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function iniciais(nome) {
  return String(nome || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase();
}

export function montar(p = {}) {
  const {
    nome = "",
    sub = "",
    src = "",
    fatos = [],
    cor = "var(--cyan)",
    w = 820,
    at = 0.25,
    dur = 1.6,
  } = p;

  if (!String(nome).trim()) {
    throw new Error('card-perfil: falta `nome` (ex.: nome: "Gemini 2.5")');
  }

  const semAnim = at === null;
  const uid = `cpf-${++seq}`;
  const lista = (Array.isArray(fatos) ? fatos : []).slice(0, 4);
  const avatarHtml = src
    ? `<img src="${src}" alt="${esc(nome)}" class="cpf-img"/>`
    : `<div class="cpf-init t-display" style="color:${cor}">${esc(iniciais(nome))}</div>`;

  const fatosHtml = lista
    .map(
      (f) => `
      <div class="cpf-fact">
        <span class="cpf-dot" style="background:${cor}" data-layout-ignore></span>
        <span class="cpf-ftxt t-body">${esc(f)}</span>
      </div>`,
    )
    .join("");

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const html = `
  <div id="${uid}"${idAttr(p)} class="cpf-card" style="${estilo.join(";")}">
    <div class="cpf-top">
      <div class="cpf-avatar" style="border-color:${cor}">${avatarHtml}</div>
      <div class="cpf-id">
        <div class="cpf-name t-display">${esc(nome)}</div>
        ${sub ? `<div class="cpf-sub t-body" style="color:${cor}">${esc(sub)}</div>` : ""}
      </div>
    </div>
    ${fatosHtml ? `<div class="cpf-facts">${fatosHtml}</div>` : ""}
  </div>`;

  const script = semAnim
    ? ""
    : `
    {
      const box = S.querySelector('#${uid}');
      if (box) {
        const av = box.querySelector('.cpf-avatar');
        const facts = box.querySelectorAll('.cpf-fact');
        const t0 = ${Number(at)};
        tl.fromTo(box, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out' }, t0);
        if (av) tl.fromTo(av, { scale: 0.72, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.8)' }, t0 + 0.08);
        if (facts.length) tl.fromTo(facts, { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.45, stagger: 0.16, ease: 'power3.out' }, t0 + 0.28);
      }
    }`;

  return {
    html,
    css: `
      .cpf-card {
        padding: 36px 40px; border-radius: 26px;
        background: linear-gradient(160deg, rgba(var(--panel-2-rgb), 0.94), rgba(var(--panel-rgb), 0.98));
        border: 2px solid var(--line-2);
        box-shadow: 0 28px 56px rgba(0, 0, 0, 0.52);
      }
      .cpf-top { display: flex; align-items: center; gap: 28px; }
      .cpf-avatar {
        width: 124px; height: 124px; border-radius: 50%; overflow: hidden; flex: 0 0 auto;
        border: 3px solid; background: rgba(var(--bg-2-rgb), 0.85);
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 0 28px rgba(var(--cyan-rgb), 0.28);
      }
      .cpf-img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .cpf-init { font-size: 46px; }
      .cpf-name { font-size: 48px; line-height: 1.05; color: var(--ink); }
      .cpf-sub { margin-top: 8px; font-size: 28px; font-weight: 700; letter-spacing: 0.04em; }
      .cpf-facts {
        margin-top: 28px; padding-top: 24px; border-top: 1.5px solid var(--line);
        display: flex; flex-direction: column; gap: 16px;
      }
      .cpf-fact { display: flex; align-items: center; gap: 16px; }
      .cpf-dot { width: 12px; height: 12px; border-radius: 50%; flex: 0 0 auto; }
      .cpf-ftxt { font-size: 29px; line-height: 1.3; color: var(--ink-soft); }
    `,
    script,
  };
}
