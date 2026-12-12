/* ============================================================
   MOTOR DE COMPOSIÇÃO — KIT-VIDEO v3 (pasta protegida `motor/`)
   Gera:
     - Templates HyperFrames (`compositions/<id>.html`)
     - Raiz `index.html` com:
         · faixa única de legendas (`data-track-kind="captions"`)
         · empacotamento guloso de overlays e SFX em faixas sem colisão
         · z-index determinístico (cenas < transições < overlays < legenda < marca)
         · assets/lib/kit-motor.js seek-safe sincronizado
   ============================================================ */

import fs from "node:fs";
import path from "node:path";

function escapeAttr(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function fmtSec(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "0";
  return String(+Math.max(0, v).toFixed(3));
}

/**
 * Empacota itens com `{ start, dur }` no menor número possível de faixas
 * sem sobreposição (interval scheduling guloso).
 */
export function empacotarEmFaixas(itens = [], faixaInicial = 1, folga = 0.04) {
  const ordenados = itens
    .map((item, idx) => ({ item, idx, start: Number(item.start ?? item.em ?? 0), dur: Number(item.dur ?? 0) }))
    .sort((a, b) => a.start - b.start || a.idx - b.idx);

  const finsPorFaixa = [];
  const atribuidos = new Map();

  for (const entry of ordenados) {
    const fim = entry.start + Math.max(0.05, entry.dur);
    let faixaEscolhida = -1;
    for (let i = 0; i < finsPorFaixa.length; i += 1) {
      if (finsPorFaixa[i] + folga <= entry.start) {
        faixaEscolhida = i;
        break;
      }
    }
    if (faixaEscolhida === -1) {
      faixaEscolhida = finsPorFaixa.length;
      finsPorFaixa.push(fim);
    } else {
      finsPorFaixa[faixaEscolhida] = fim;
    }
    atribuidos.set(entry.idx, faixaInicial + faixaEscolhida);
  }

  return {
    totalFaixas: finsPorFaixa.length,
    proximaFaixa: faixaInicial + finsPorFaixa.length,
    faixaDe: (idx) => atribuidos.get(idx) ?? faixaInicial,
  };
}

/**
 * Envolve o retorno de `montar()` de uma cena, transição ou overlay num
 * `<template>` válido de subcomposição HyperFrames acoplado ao `window.__kitMotor`.
 */
export function envolverComposicao({
  id,
  dur,
  W,
  H,
  body = "",
  css = "",
  script = "",
  transparent = false,
  herdarEstilos = true,
  rawTemplate = null,
}) {
  if (rawTemplate) return rawTemplate;

  const linkCss = herdarEstilos ? '  <link rel="stylesheet" href="assets/film.css" />\n' : "";
  const cssPartes = [];
  if (transparent) {
    cssPartes.push("#root { position: absolute; inset: 0; background: transparent !important; }");
  } else {
    cssPartes.push("#root { position: absolute; inset: 0; }");
  }
  if (css && css.trim()) cssPartes.push(css.trim());

  const styleBlock = `  <style>\n${cssPartes.join("\n")}\n  </style>\n`;
  const hasExtra = Boolean(script && script.trim());

  const scriptBlock = hasExtra
    ? `  <script>
    (() => {
      const S = document.getElementById('root');
      const dur = ${fmtSec(dur)};
      const W = ${Math.round(W)};
      const H = ${Math.round(H)};
      window.__timelines = window.__timelines || {};
      window.__timelines['${id}'] = window.__kitMotor(S, { id: '${id}', dur, W, H }, (S, tl) => {
${script}
      });
    })();
  </script>`
    : `  <script>
    (() => {
      const S = document.getElementById('root');
      window.__timelines = window.__timelines || {};
      window.__timelines['${id}'] = window.__kitMotor(S, { id: '${id}', dur: ${fmtSec(dur)}, W: ${Math.round(W)}, H: ${Math.round(H)} });
    })();
  </script>`;

  return `<template>
${linkCss}${styleBlock}${body.trimEnd()}
${scriptBlock}
</template>
`;
}

/**
 * Gera o `index.html` raiz do HyperFrames garantindo:
 * - Cenas na faixa 1 (`graphics`)
 * - Transições na faixa 2 (`graphics`)
 * - Overlays não-legenda empacotados em faixas mínimas (`graphics`)
 * - TODAS as legendas (`nome === "legenda"`) numa única faixa dedicada (`captions`)
 * - Áudios principais (`voz`, `trilha`) em faixas próprias e SFX empacotados sem colisão
 */
export function gerarIndexHtml({
  titulo = "Kit-Video",
  W = 1920,
  H = 1080,
  fps = 30,
  durTotal = 10,
  cenas = [],
  transicoes = [],
  overlays = [],
  audios = [],
  sfx = [],
}) {
  let proxFaixa = 1;

  // Faixa 1: Cenas principais (sequenciais)
  const faixaCenas = proxFaixa;
  proxFaixa += 1;

  // Faixa 2: Transições (se houver)
  const packTrans = transicoes.length
    ? empacotarEmFaixas(transicoes, proxFaixa, 0.02)
    : { proximaFaixa: proxFaixa, faixaDe: () => proxFaixa };
  proxFaixa = packTrans.proximaFaixa;

  // Overlays separados: legendas (1 única faixa `captions`) vs gráficos (`graphics`)
  const overlaysLegenda = [];
  const overlaysGraficos = [];
  overlays.forEach((ov) => {
    if (ov.nome === "legenda") overlaysLegenda.push(ov);
    else overlaysGraficos.push(ov);
  });

  const packOvGraf = overlaysGraficos.length
    ? empacotarEmFaixas(overlaysGraficos, proxFaixa, 0.02)
    : { proximaFaixa: proxFaixa, faixaDe: () => proxFaixa };
  proxFaixa = packOvGraf.proximaFaixa;

  // Todas as legendas na MESMA faixa dedicada (`data-track-kind="captions"`)
  const faixaLegenda = overlaysLegenda.length ? proxFaixa : null;
  if (overlaysLegenda.length) proxFaixa += 1;

  // Áudios principais (voz, trilha, etc.):
  // - Clipes com `lane` explícito recebem faixa dedicada respeitando o lane pedido
  // - Clipes sem `lane` são empacotados em faixas mínimas sem sobreposição (como SFX)
  const faixasUsadasAudio = new Set();
  const audiosComLane = [];
  const audiosSemLane = [];
  audios.forEach((a, idx) => {
    if (Number.isInteger(a.lane)) audiosComLane.push({ a, idx });
    else audiosSemLane.push({ a, idx });
  });

  const audiosComFaixaMap = new Map();
  for (const { a, idx } of audiosComLane) {
    let faixa = a.lane >= proxFaixa && !faixasUsadasAudio.has(a.lane) ? a.lane : proxFaixa;
    while (faixasUsadasAudio.has(faixa)) faixa += 1;
    faixasUsadasAudio.add(faixa);
    if (faixa >= proxFaixa) proxFaixa = faixa + 1;
    audiosComFaixaMap.set(idx, { ...a, trackIndex: faixa });
  }

  if (audiosSemLane.length) {
    const packAud = empacotarEmFaixas(
      audiosSemLane.map((x) => x.a),
      proxFaixa,
      0.04,
    );
    audiosSemLane.forEach(({ a, idx }, subIdx) => {
      const faixa = packAud.faixaDe(subIdx);
      faixasUsadasAudio.add(faixa);
      audiosComFaixaMap.set(idx, { ...a, trackIndex: faixa });
    });
    proxFaixa = packAud.proximaFaixa;
  }

  const audiosComFaixa = audios.map((_, idx) => audiosComFaixaMap.get(idx));

  // SFX empacotados em faixas mínimas sem sobreposição
  const packSfx = sfx.length
    ? empacotarEmFaixas(sfx, proxFaixa, 0.04)
    : { proximaFaixa: proxFaixa, faixaDe: () => proxFaixa };
  proxFaixa = packSfx.proximaFaixa;

  const linhasHosts = [];

  // 1. Cenas
  cenas.forEach((c) => {
    linhasHosts.push(
      `    <div id="${escapeAttr(c.id)}" class="clip" data-composition-id="${escapeAttr(c.id)}" data-composition-src="compositions/${escapeAttr(c.id)}.html" data-start="${fmtSec(c.start)}" data-duration="${fmtSec(c.dur)}" data-track-index="${faixaCenas}" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:10"></div>`,
    );
  });

  // 2. Transições
  transicoes.forEach((tr, idx) => {
    const faixa = packTrans.faixaDe(idx);
    linhasHosts.push(
      `    <div id="${escapeAttr(tr.id)}" class="clip" data-composition-id="${escapeAttr(tr.id)}" data-composition-src="compositions/${escapeAttr(tr.id)}.html" data-start="${fmtSec(tr.em)}" data-duration="${fmtSec(tr.dur)}" data-track-index="${faixa}" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:30"></div>`,
    );
  });

  // 3. Overlays gráficos (z-index semântico: rabisco/carimbo/faísca < HUD < cinema-look < legenda < marca)
  const Z_OVERLAY = {
    rabisco: 45,
    carimbo: 46,
    faisca: 47,
    "barra-progresso": 50,
    "trilha-capitulos": 51,
    "baralho-hud": 51,
    "dock-hud": 51,
    canto: 52,
    "cinema-look": 55,
    marca: 70,
  };
  overlaysGraficos.forEach((ov, idx) => {
    const faixa = packOvGraf.faixaDe(idx);
    const zIndex = Z_OVERLAY[ov.nome] ?? 42 + (idx % 10);
    linhasHosts.push(
      `    <div id="${escapeAttr(ov.id)}" class="clip" data-composition-id="${escapeAttr(ov.id)}" data-composition-src="compositions/${escapeAttr(ov.id)}.html" data-start="${fmtSec(ov.em)}" data-duration="${fmtSec(ov.dur)}" data-track-index="${faixa}" data-track-kind="graphics" data-width="${W}" data-height="${H}" style="z-index:${zIndex}"></div>`,
    );
  });

  // 4. Legendas (faixa única `captions`)
  overlaysLegenda.forEach((ov) => {
    linhasHosts.push(
      `    <div id="${escapeAttr(ov.id)}" class="clip" data-composition-id="${escapeAttr(ov.id)}" data-composition-src="compositions/${escapeAttr(ov.id)}.html" data-start="${fmtSec(ov.em)}" data-duration="${fmtSec(ov.dur)}" data-track-index="${faixaLegenda}" data-track-kind="captions" data-width="${W}" data-height="${H}" style="z-index:60"></div>`,
    );
  });

  // 5. Áudios principais
  audiosComFaixa.forEach((a) => {
    const mediaStartAttr = Number(a.mediaStart) > 0 ? ` data-media-start="${fmtSec(a.mediaStart)}"` : "";
    const fadeInAttr = Number(a.fadeIn) > 0 ? ` data-fade-in="${fmtSec(a.fadeIn)}"` : "";
    const fadeOutAttr = Number(a.fadeOut) > 0 ? ` data-fade-out="${fmtSec(a.fadeOut)}"` : "";
    linhasHosts.push(
      `    <audio id="${escapeAttr(a.id)}" class="clip" src="${escapeAttr(a.src)}" data-start="${fmtSec(a.start)}" data-duration="${fmtSec(a.dur)}" data-volume="${Number(a.vol ?? 1).toFixed(2)}" data-track-index="${a.trackIndex}"${mediaStartAttr}${fadeInAttr}${fadeOutAttr}></audio>`,
    );
  });

  // 6. Efeitos sonoros (SFX)
  sfx.forEach((s, idx) => {
    const faixa = packSfx.faixaDe(idx);
    linhasHosts.push(
      `    <audio id="${escapeAttr(s.id)}" class="clip" src="${escapeAttr(s.src)}" data-start="${fmtSec(s.start)}" data-duration="${fmtSec(s.dur)}" data-volume="${Number(s.vol ?? 0.35).toFixed(2)}" data-track-index="${faixa}"></audio>`,
    );
  });

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeAttr(titulo)}</title>
  <link rel="stylesheet" href="assets/film.css" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: var(--paper, var(--bg, #071226));
    }
    #root {
      position: relative;
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: var(--paper, var(--bg, #071226));
    }
    #root > .clip {
      position: absolute;
      inset: 0;
    }
  </style>
  <script src="assets/lib/gsap.min.js"></script>
  <script src="assets/lib/kit-motor.js"></script>
</head>
<body>
  <div id="root" data-composition-id="main" data-start="0" data-duration="${fmtSec(durTotal)}" data-width="${W}" data-height="${H}" data-fps="${fps}">
${linhasHosts.join("\n")}
  </div>
  <script>
    window.__timelines = window.__timelines || {};
    window.__timelines['main'] = gsap.timeline({ paused: true });
  </script>
</body>
</html>
`;
}

/**
 * Garante que `assets/lib/kit-motor.js` exista no diretório de destino.
 */
export function garantirMotorJs(kitDir, outDir = kitDir) {
  const origem = path.join(kitDir, "assets", "lib", "kit-motor.js");
  const destino = path.join(outDir, "assets", "lib", "kit-motor.js");
  if (origem !== destino && fs.existsSync(origem)) {
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.copyFileSync(origem, destino);
  }
  return fs.existsSync(destino);
}
