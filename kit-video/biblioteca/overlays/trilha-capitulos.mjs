/* ============================================================
   OVERLAY `trilha-capitulos` — Top Pill Tracker (16:9 e 9:16)
   Barra horizontal de pílulas nomeadas no topo indicando o
   capítulo ativo, os concluídos e os próximos. 100% tokenizada.
   ============================================================ */

export const contrato = {
  nome: "trilha-capitulos",
  funcao: "barra de pílulas nomeadas no topo indicando capítulos concluídos, ativo e futuros",
  duracao: "2,5–6 s (ou o bloco inteiro com persistente: true)",
  obrigatorios: ["itens"],
  opcionais: ["ativo", "persistente", "cor", "topo"],
  naoFaz: "não comporta mais de 7 capítulos com nomes longos (use 1–2 palavras por pílula)",
};

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function montar({ id, dur = 4, valores = {}, formato = "16:9", w = 1920, h = 1080 }) {
  const {
    itens = [],
    ativo = 1,
    persistente = false,
    cor = "var(--cyan)",
    topo = null,
  } = valores;

  const vertical = formato === "9:16";
  const topPx = topo != null ? topo : vertical ? 292 : 34;
  const sai = Math.max(0.6, Number(dur) - 0.35).toFixed(2);

  let idxAtivo = 0;
  if (typeof ativo === "string") {
    const alvo = ativo.trim().toLowerCase();
    const achado = itens.findIndex((it) => String(it).trim().toLowerCase() === alvo);
    idxAtivo = achado >= 0 ? achado : 0;
  } else if (Number.isFinite(Number(ativo))) {
    idxAtivo = Math.max(0, Math.min(itens.length - 1, Number(ativo) - 1));
  }

  const pilulas = itens
    .map((nome, i) => {
      const estado = i < idxAtivo ? "feito" : i === idxAtivo ? "ativo" : "futuro";
      const ponto =
        estado === "feito"
          ? `<span class="tc-dot tc-dot-feito"></span>`
          : estado === "ativo"
            ? `<span class="tc-dot tc-dot-ativo"></span>`
            : "";
      return `<div class="tc-pilula tc-${estado}" data-layout-ignore>${ponto}<span>${esc(nome)}</span></div>`;
    })
    .join("");

  const animSaida = persistente
    ? ""
    : ` data-at2="${sai}" data-anim2="fadeOut" data-dur2="0.32"`;

  return {
    transparent: true,
    css: `
      .tc-barra {
        position: absolute;
        left: 50%;
        top: ${topPx}px;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: ${vertical ? "wrap" : "nowrap"};
        gap: ${vertical ? "8px" : "10px"};
        max-width: ${vertical ? "820px" : "1680px"};
        padding: 8px 14px;
        border-radius: 999px;
        background: rgba(var(--bg-rgb), 0.82);
        border: 1.5px solid rgba(var(--line-rgb), 0.28);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
      }
      .tc-pilula {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: ${vertical ? "6px 12px" : "7px 16px"};
        border-radius: 999px;
        font-family: var(--display);
        font-weight: 800;
        font-size: ${vertical ? "14px" : "15px"};
        letter-spacing: 0.08em;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .tc-ativo {
        background: ${cor};
        color: var(--on-accent, var(--bg));
        box-shadow: 0 0 22px rgba(var(--cyan-rgb), 0.55);
      }
      .tc-feito {
        background: rgba(var(--cyan-rgb), 0.14);
        color: var(--ink);
        border: 1px solid rgba(var(--cyan-rgb), 0.42);
      }
      .tc-futuro {
        background: rgba(var(--line-rgb), 0.06);
        color: var(--ink-dim);
        border: 1px solid rgba(var(--line-rgb), 0.16);
      }
      .tc-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        display: inline-block;
      }
      .tc-dot-ativo {
        background: var(--on-accent, var(--bg));
      }
      .tc-dot-feito {
        background: var(--lime);
        box-shadow: 0 0 8px rgba(var(--lime-rgb), 0.7);
      }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${w}" data-height="${h}">
    <div class="tc-barra" data-at="0.08" data-anim="drop" data-dur="0.42"${animSaida}>
      ${pilulas}
    </div>
  </div>`,
  };
}
