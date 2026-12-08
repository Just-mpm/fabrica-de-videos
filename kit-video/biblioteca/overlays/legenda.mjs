/* ============================================================
   OVERLAY `legenda` — Legenda Dinâmica por Palavra (16:9 e 9:16)
   - Sincronizada com `film.fala` / `film.palavras` (ou `valores.palavras`)
   - 3 estilos: "karaoke" (destaque luminoso), "bloco" (pílula ativa
     estilo Shorts/Reels) e "minimal" (tipografia limpa sobre sombra)
   - 100% seek-safe: guiada pela timeline linear GSAP (sem rAF/CSS transition)
   - Respeita zonas seguras de Shorts 9:16 (acima da UI do YouTube) e 16:9
   ============================================================ */

import { QUADROS } from "../cenas/canvas-math.mjs";

export const contrato = {
  nome: "legenda",
  funcao: "legenda dinâmica sincronizada por palavra (karaokê, bloco ou minimal) para 16:9 e 9:16",
  obrigatorios: [],
  opcionais: [
    "palavras",
    "estilo",
    "palavrasPorLinha",
    "posicao",
    "margemBase",
    "tamanho",
    "corAtiva",
    "corTexto",
    "fundo",
    "maiuscula",
  ],
  naoFaz: "transcrição em tempo real; consome os timestamps já resolvidos de film.fala/film.palavras",
  observacao:
    "se `valores.palavras` for omitido, o compilador injeta automaticamente as palavras de `film.fala` / `film.palavras` já alinhadas ao `em` do overlay.",
};

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function jsonSeguro(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function normalizarPalavras(lista = [], offsetEm = 0, dur = 10) {
  const limpas = [];
  for (let i = 0; i < (lista || []).length; i += 1) {
    const item = lista[i];
    if (!item) continue;
    const texto = String(item.word ?? item.palavra ?? item.texto ?? item.text ?? "").trim();
    const startRaw = Number(item.start ?? item.inicio ?? item.t);
    if (!texto || !Number.isFinite(startRaw)) continue;
    const start = +(startRaw - offsetEm).toFixed(3);
    const endRaw = Number(item.end ?? item.fim);
    const nextStartRaw = Number(lista[i + 1]?.start ?? lista[i + 1]?.inicio ?? lista[i + 1]?.t);
    let end;
    if (Number.isFinite(endRaw) && endRaw > startRaw) {
      end = +(endRaw - offsetEm).toFixed(3);
    } else if (Number.isFinite(nextStartRaw) && nextStartRaw > startRaw) {
      end = +(Math.min(startRaw + 0.65, nextStartRaw) - offsetEm).toFixed(3);
    } else {
      end = +(start + 0.34).toFixed(3);
    }
    if (end < 0 || start > dur) continue;
    limpas.push({
      word: texto,
      start: Math.max(0, start),
      end: Math.min(dur, Math.max(start + 0.05, end)),
    });
  }
  return limpas;
}

export function agruparCuesLegenda(palavras = [], maxPorLinha = 5, maxDurCue = 3.4) {
  if (!palavras.length) return [];
  const cues = [];
  let atual = [];

  for (const p of palavras) {
    const gap = atual.length > 0 ? p.start - atual[atual.length - 1].end : 0;
    const span = atual.length > 0 ? p.end - atual[0].start : 0;
    if (atual.length > 0 && (atual.length >= maxPorLinha || gap > 0.7 || span > maxDurCue)) {
      cues.push(atual);
      atual = [];
    }
    atual.push(p);
    if (/[.!?…]["»”)]?$/.test(p.word)) {
      cues.push(atual);
      atual = [];
    }
  }
  if (atual.length > 0) cues.push(atual);

  return cues.map((lista, idx) => {
    const ultimoEnd = lista[lista.length - 1].end;
    const proxInicio = idx + 1 < cues.length ? cues[idx + 1][0].start : Infinity;
    const fimNatural = ultimoEnd + 0.22;
    const tetoProx = proxInicio > ultimoEnd ? proxInicio - 0.02 : ultimoEnd;
    return {
      inicio: lista[0].start,
      fim: +Math.max(ultimoEnd, Math.min(fimNatural, tetoProx)).toFixed(3),
      palavras: lista,
    };
  });
}

export function montar({ id, dur, valores = {}, formato = "16:9", offsetEm = 0 }) {
  const { w: W, h: H } = QUADROS[formato] ?? QUADROS["16:9"];
  const vertical = formato === "9:16";

  const estilo = ["karaoke", "bloco", "minimal"].includes(valores.estilo)
    ? valores.estilo
    : "karaoke";
  const maxPorLinha = Number.isFinite(Number(valores.palavrasPorLinha))
    ? Math.max(2, Math.min(10, Math.round(Number(valores.palavrasPorLinha))))
    : vertical
      ? 3
      : 6;
  const tamanho = Number.isFinite(Number(valores.tamanho))
    ? Number(valores.tamanho)
    : vertical
      ? 54
      : 42;
  const posicao = valores.posicao || "base";
  const margemBase = Number.isFinite(Number(valores.margemBase))
    ? Number(valores.margemBase)
    : vertical
      ? 480
      : 72;
  const corAtiva = valores.corAtiva || "var(--cyan)";
  const corTexto = valores.corTexto || "var(--ink)";
  const maiuscula = valores.maiuscula === true;
  const fundo = valores.fundo !== false;

  const palavrasNorm = normalizarPalavras(valores.palavras || [], offsetEm, dur);
  const cues = agruparCuesLegenda(palavrasNorm, maxPorLinha);

  const posCss =
    posicao === "topo"
      ? `top:${vertical ? 190 : 72}px;bottom:auto;`
      : posicao === "centro"
        ? `top:50%;transform:translateY(-50%);bottom:auto;`
        : `bottom:${margemBase}px;`;

  const cuesHtml = cues
    .map((cue, ci) => {
      const spans = cue.palavras
        .map(
          (w, wi) =>
            `<span class="lg-w" data-cw="${ci}-${wi}">${escapeHtml(w.word)}</span>`,
        )
        .join(" ");
      return `<div class="lg-cue" data-cue="${ci}" style="opacity:0;display:none">${spans}</div>`;
    })
    .join("\n");

  const payload = {
    dur,
    estilo,
    cues: cues.map((c) => ({
      i: c.inicio,
      f: c.fim,
      w: c.palavras.map((p) => [p.start, p.end]),
    })),
  };

  const script = `
  (() => {
    const cfg = ${jsonSeguro(payload)};
    const cueEls = cfg.cues.map((_, ci) => S.querySelector('[data-cue="' + ci + '"]'));
    const wordEls = cfg.cues.map((c, ci) =>
      c.w.map((_, wi) => S.querySelector('[data-cw="' + ci + '-' + wi + '"]'))
    );
    const drv = { t: 0 };

    function renderAt(t) {
      let ativoCue = -1;
      for (let i = 0; i < cfg.cues.length; i += 1) {
        if (t >= cfg.cues[i].i && t <= cfg.cues[i].f) {
          ativoCue = i;
          break;
        }
      }
      for (let i = 0; i < cueEls.length; i += 1) {
        const el = cueEls[i];
        if (!el) continue;
        if (i !== ativoCue) {
          el.style.display = 'none';
          el.style.opacity = '0';
          continue;
        }
        const cue = cfg.cues[i];
        const fadeIn = Math.min(1, Math.max(0, (t - cue.i) / 0.1));
        const fadeOut = Math.min(1, Math.max(0, (cue.f - t) / 0.12));
        el.style.display = 'inline-flex';
        el.style.opacity = Math.min(fadeIn, fadeOut).toFixed(3);

        const ws = wordEls[i];
        for (let j = 0; j < cue.w.length; j += 1) {
          const wEl = ws[j];
          if (!wEl) continue;
          const ws0 = cue.w[j][0];
          const ws1 = cue.w[j][1];
          const ativa = t >= ws0 && t <= ws1;
          const passada = t > ws1;
          wEl.classList.toggle('lg-ativa', ativa);
          wEl.classList.toggle('lg-passada', passada);
        }
      }
    }

    renderAt(0);
    if (cfg.dur > 0) {
      tl.to(drv, {
        t: cfg.dur,
        duration: cfg.dur,
        ease: 'none',
        onUpdate() { renderAt(drv.t); },
      }, 0);
    }
  })();`;

  const css = `
    .lg-wrap {
      position: absolute;
      left: ${vertical ? 64 : 180}px;
      right: ${vertical ? 64 : 180}px;
      ${posCss}
      display: flex;
      justify-content: center;
      pointer-events: none;
    }
    .lg-cue {
      display: inline-flex;
      flex-wrap: wrap;
      justify-content: center;
      align-items: baseline;
      gap: 0.24em 0.32em;
      max-width: 100%;
      padding: ${estilo === "minimal" || !fundo ? "4px 8px" : "14px 28px"};
      border-radius: 18px;
      background: ${estilo === "minimal" || !fundo ? "transparent" : "rgba(var(--bg-2-rgb), 0.80)"};
      border: ${estilo === "minimal" || !fundo ? "none" : "1px solid rgba(var(--line-rgb), 0.18)"};
      box-shadow: ${estilo === "minimal" || !fundo ? "none" : "0 16px 40px rgba(var(--shadow-rgb), 0.55)"};
      font-family: ${estilo === "bloco" ? "var(--display)" : "var(--body)"};
      font-size: ${tamanho}px;
      font-weight: ${estilo === "bloco" ? "800" : "700"};
      line-height: 1.24;
      letter-spacing: ${estilo === "bloco" ? "-0.01em" : "0.005em"};
      text-transform: ${maiuscula ? "uppercase" : "none"};
      text-align: center;
      text-shadow: 0 3px 16px rgba(var(--shadow-rgb), 0.85);
    }
    .lg-w {
      display: inline-block;
      color: ${corTexto};
      opacity: ${estilo === "karaoke" ? "0.68" : "0.92"};
      padding: ${estilo === "bloco" ? "2px 10px" : "0 2px"};
      border-radius: 10px;
      transform-origin: center bottom;
    }
    .lg-w.lg-passada {
      opacity: 0.96;
    }
    .lg-w.lg-ativa {
      opacity: 1;
      color: ${estilo === "bloco" ? "var(--on-accent)" : corAtiva};
      background: ${estilo === "bloco" ? corAtiva : "transparent"};
      text-shadow: ${estilo === "bloco" ? "none" : `0 0 22px ${corAtiva}, 0 3px 14px rgba(var(--shadow-rgb), 0.85)`};
      transform: scale(1.06);
    }`;

  return {
    css,
    script,
    body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <div class="lg-wrap" data-layout-ignore>
${cuesHtml}
    </div>
  </div>`,
  };
}
