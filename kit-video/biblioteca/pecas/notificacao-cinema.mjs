/* ============================================================
   PEÇA `notificacao-cinema` — Alerta / Notificação Tátil v5
   Card de notificação cinematográfica com ícone, remetente,
   horário e mensagem entrando com física `elastico`.
   ============================================================ */

import { caixa, entrada, posicionada, px } from "./base.mjs";

export const contrato = {
  nome: "notificacao-cinema",
  camada: "core",
  funcao: "notificação ou alerta tátil com ícone, remetente, hora e mensagem entrando com física elástica",
  usa: "app, hora, titulo, mensagem, cor, x, y, w, at, anim",
  naoFaz: "não usar textos de vários parágrafos",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar(p = {}) {
  const {
    app = "ALERTA",
    hora = "",
    titulo = "",
    mensagem = "",
    cor = "var(--cyan)",
    w = 760,
    at = 0.25,
    anim = "elastico",
  } = p;

  if (!String(titulo).trim() && !String(mensagem).trim()) {
    throw new Error('notificacao-cinema: informe `titulo` ou `mensagem`');
  }

  const estilo = [];
  if (posicionada(p)) estilo.push("position:absolute", caixa({ ...p, w }));
  else estilo.push(`width:${px(w)}`);

  const html = `
  <div class="nc-card" style="${estilo.join(";")};border-color:${cor}" ${entrada(p, { at, anim })}>
    <div class="nc-top">
      <span class="nc-badge" style="background:${cor}" data-layout-ignore>●</span>
      <span class="nc-app t-body" style="color:${cor}">${esc(app)}</span>
      <span class="nc-time t-body" data-layout-ignore>${esc(hora)}</span>
    </div>
    <div class="nc-title t-display">${esc(titulo)}</div>
    <div class="nc-msg t-body">${esc(mensagem)}</div>
  </div>`;

  return {
    html,
    css: `
      .nc-card {
        padding: 30px 36px; border-radius: 24px;
        background: linear-gradient(155deg, rgba(var(--panel-2-rgb), 0.94), rgba(var(--panel-rgb), 0.98));
        border: 2px solid;
        box-shadow: 0 26px 56px rgba(0, 0, 0, 0.52), 0 0 34px rgba(var(--cyan-rgb), 0.18);
      }
      .nc-top { display: flex; align-items: center; gap: 14px; margin-bottom: 14px; }
      .nc-badge {
        width: 16px; height: 16px; border-radius: 50%; display: inline-block;
        color: transparent; box-shadow: 0 0 14px rgba(var(--cyan-rgb), 0.7);
      }
      .nc-app { font-size: 28px; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }
      .nc-time { margin-left: auto; font-size: 24px; color: var(--ink-dim); }
      .nc-title { font-size: 38px; line-height: 1.12; color: var(--ink); }
      .nc-msg { margin-top: 10px; font-size: 30px; line-height: 1.35; color: var(--ink-soft); }
    `,
  };
}
