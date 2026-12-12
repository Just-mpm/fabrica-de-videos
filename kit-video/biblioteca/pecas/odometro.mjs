/* ============================================================
   PEÇA `odometro` — Contador Mecânico de Anos / Números v4
   Inspirada em 01:01–01:03 da referência: cada dígito gira em
   seu próprio rolo vertical com easing físico (`odometro`).
   Suporta visual `papel` (editorial) ou `escuro` (noir/tech).
   ============================================================ */

import { caixa, entrada, posicionada } from "./base.mjs";

export const contrato = {
  nome: "odometro",
  camada: "core",
  funcao: "contador mecânico de anos ou números onde cada dígito rola verticalmente na timeline",
  usa: "de, para, rotulo, estilo (papel|escuro), tamanho, x, y, at, dur",
  naoFaz: "não aceita texto longo (pensado para anos ou números de até 6 dígitos)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar(p = {}) {
  const {
    de = 0,
    para = null,
    rotulo = "",
    estilo = "papel",
    tamanho = 112,
    at = 0.25,
    dur = 1.25,
  } = p;

  if (para == null || String(para).trim() === "") {
    throw new Error("odometro: falta `para` (ex.: de: 2020, para: 2026)");
  }

  const strPara = String(para);
  const strDe = String(de).padStart(strPara.length, "0").slice(-strPara.length);
  const cellH = Math.round(tamanho * 1.18);

  const colunas = strPara.split("").map((ch, idx) => {
    if (!/\d/.test(ch)) {
      return `<span class="odo-sep" style="height:${cellH}px;line-height:${cellH}px">${esc(ch)}</span>`;
    }
    const d0 = Number.parseInt(strDe[idx], 10);
    const d1 = Number.parseInt(ch, 10);
    const digitoIni = Number.isFinite(d0) ? d0 : 0;
    // Garante pelo menos 1 giro parcial expressivo quando dígitos mudam
    const passos = [];
    const total = d1 === digitoIni ? 1 : ((d1 - digitoIni + 10) % 10) + 1;
    for (let k = 0; k < total; k += 1) {
      passos.push((digitoIni + k) % 10);
    }
    const offsetY = -((passos.length - 1) * cellH);
    const itens = passos
      .map((n, i) => {
        const ign = i < passos.length - 1 ? " data-layout-ignore" : "";
        return `<div class="odo-digit"${ign} style="height:${cellH}px;line-height:${cellH}px">${n}</div>`;
      })
      .join("");
    return `<span class="odo-col" style="height:${cellH}px"><span class="odo-strip" data-start-y="0" data-offset-y="${offsetY}">${itens}</span></span>`;
  });

  const pos = posicionada(p) ? `position:absolute;${caixa(p)}` : "";
  const clsTema = estilo === "escuro" ? "odo-dark" : "odo-paper";

  const html = `
  <div class="odo-wrap ${clsTema}" style="${pos}" ${entrada(p, { at, anim: "odometro", dur })}>
    ${rotulo ? `<div class="odo-label">${esc(rotulo)}</div>` : ""}
    <div class="odo-window editorial-serif" style="font-size:${tamanho}px;height:${cellH}px">
      ${colunas.join("")}
    </div>
  </div>`;

  return {
    html,
    css: `
      .odo-wrap { display: inline-flex; flex-direction: column; align-items: center; }
      .odo-paper {
        background: linear-gradient(170deg, #f5ead2 0%, #e5d4b1 100%);
        border: 2px solid rgba(72, 54, 34, 0.35);
        border-radius: 10px;
        padding: 26px 46px;
        color: #1f1914;
        box-shadow: 0 24px 44px rgba(0, 0, 0, 0.6);
      }
      .odo-dark {
        background: linear-gradient(160deg, rgba(16, 26, 52, 0.94), rgba(6, 10, 22, 0.98));
        border: 2px solid rgba(0, 212, 255, 0.45);
        border-radius: 18px;
        padding: 24px 44px;
        color: #f4f9ff;
        box-shadow: 0 0 42px rgba(0, 212, 255, 0.22), 0 24px 48px rgba(0, 0, 0, 0.65);
      }
      .odo-label {
        font-family: var(--body); font-size: 28px; font-weight: 800; letter-spacing: 0.14em;
        text-transform: uppercase; opacity: 0.72; margin-bottom: 10px;
      }
      .odo-window {
        display: inline-flex; align-items: center; font-weight: 900; overflow: hidden;
      }
      .odo-col {
        display: inline-block; overflow: hidden; position: relative; min-width: 0.64em; text-align: center;
      }
      .odo-strip { display: flex; flex-direction: column; will-change: transform; }
      .odo-digit { display: block; text-align: center; }
      .odo-sep { display: inline-block; padding: 0 4px; }
    `,
  };
}
