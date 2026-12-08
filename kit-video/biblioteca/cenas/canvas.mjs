/* ============================================================
   CENA `canvas` v3.0 — 2.5D Motion Graphics / Infinite Canvas
   Palco espacial contínuo em CSS 3D (perspective + preserve-3d):
   - Layouts: grade, trilha, espiral, hub, arvore, corredor-z
   - Câmera 3D: rz (roll), sub-alvo "est#peca", regiao, multi-alvo ["e1","e2"],
     alinhar em estações inclinadas, arco parabólico em Z (`arco`/`salto`),
     seguir curva de conector (`seguir`/`trilha`), macros cinematográficos
   - Tempo relativo por estação (`tempoRelativo`, `@chegada+0.2`, `@pouso+0.3`)
   - Profundidade interna 2.5D por peça (`z` com smart DOF preserve-3d)
   - Molduras (`hud`, `vidro`, `blueprint`, `cartao`, `flutuante`) + foco sem moldura
   - Ciclo de vida de estação (`aparecer: "no-foco"` | `{ at, anim, dur }`)
   - Estação `custom` embutida no mundo 2.5D + zonas + rótulos de conectores
   - Clima dinâmico por ato (`acento`) + props animados + atmosfera 3D determinística
   - Auto-SFX sincronizado com voos de câmera e cometas (`sfxAuto`)
   ============================================================ */

import { existsSync, readFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { htmlDePecas } from "../pecas/index.mjs";
import { entrada } from "../pecas/base.mjs";
import { caixasDaCena, registrarCaixa } from "../medidas.mjs";
import { efeito } from "../som.mjs";
import {
  QUADROS,
  aplicarPresetCanvas,
  caixaEstacao,
  extrairIdEstacao,
  limitesDoMundo,
  aplicarLayoutEstacoes,
  gerarConectoresAuto,
  gerarCameraAuto,
  expandirMacrosCamera,
  resolverPoseCamera,
  verificarOrcamentoZ,
  gerarPathConector,
  amostrarConector,
  resolverTemposRelativosEstacoes,
  calcularGeometriaZonas,
  gerarAtmosfera3D,
  geometriaMinimapa,
} from "./canvas-math.mjs";

const CORES_ACENTO_VALIDAS = new Set(["cyan", "lime", "amber", "red", "violet", "blue"]);

function tokenCorRgb(cor, fallback = "cyan") {
  let c = String(cor || "").trim().toLowerCase();
  const varMatch = /^var\(--([a-z0-9-]+)\)$/.exec(c);
  if (varMatch) c = varMatch[1];
  return CORES_ACENTO_VALIDAS.has(c) ? c : fallback;
}

function jsonSeguroParaScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const contrato = {
  nome: "canvas",
  funcao:
    "palco 2.5D / Infinite Canvas v3: 6 layouts automáticos, câmera 3D com roll/sub-alvo/multi-alvo/arco/seguir/alinhar, tempo relativo, paralaxe interna por peça, molduras estilizadas, estação custom embutida, zonas, climas dinâmicos, atmosfera 3D e Auto-SFX",
  duracao: "5–180 s (cena mista ou vídeo inteiro em plano-sequência)",
  durMax: 600,
  obrigatorios: ["estacoes"],
  opcionais: [
    "preset",
    "layout",
    "camera",
    "conectores",
    "zonas",
    "props",
    "atmosfera",
    "acento",
    "tempoRelativo",
    "autoFadePassadas",
    "sfxAuto",
    "fundo",
    "perspectiva",
    "drift",
    "dof",
    "focoDestaque",
    "pulso",
    "minimapa",
    "motionBlur",
    "moldura",
  ],
  naoFaz: "estação sem id, alvo de câmera inexistente, texto para leitura sem pouso da câmera",
  observacao:
    "`preset`: 'explicador'|'mapa'|'tunel'|'shorts'. `layout`: 'grade'|'trilha'|'espiral'|'hub'|'arvore'|'corredor-z'. `camera`: suporta `alvo: 'est#peca'`, `alvo: ['e1','e2']`, `regiao`, `alinhar: true`, `rz`, `arco`, `seguir`, e `estilo: 'mergulho'|'sobrevoo'|'revelacao'|'orbita'|'salto'|'trilha'`. `tempoRelativo`, `@chegada`/`@pouso`/`@saida` e `=abs` sincronizam peças à câmera. `sfxAuto: true` gera whooshes automáticos nos voos.",
};

function normalizarOpcao(valor, defaults, padraoAtivo = true) {
  if (valor === false) return { ...defaults, ativo: false };
  if (valor === true) return { ...defaults, ativo: true };
  if (valor === undefined || valor === null) return { ...defaults, ativo: padraoAtivo };
  return { ...defaults, ...valor, ativo: valor.ativo !== false };
}

function coletarMapaPecas(estacoes = []) {
  const porEstacao = new Map();
  const caminhar = (lista, mapa, offX = 0, offY = 0) => {
    if (!Array.isArray(lista)) return;
    for (const p of lista) {
      if (!p || typeof p !== "object") continue;
      const px = Number.isFinite(Number(p.x ?? p.left)) ? Number(p.x ?? p.left) : 0;
      const py = Number.isFinite(Number(p.y ?? p.top)) ? Number(p.y ?? p.top) : 0;
      const semDimensao = p.w == null || p.h == null;
      const pw = Number.isFinite(Number(p.w)) ? Number(p.w) : 420;
      const ph = Number.isFinite(Number(p.h)) ? Number(p.h) : 180;
      const pz = Number.isFinite(Number(p.z)) ? Number(p.z) : 0;
      if (p.id != null && String(p.id).trim()) {
        mapa.set(String(p.id).trim(), {
          x: offX + px,
          y: offY + py,
          w: pw,
          h: ph,
          z: pz,
          _semDimensao: semDimensao,
        });
      }
      if (Array.isArray(p.pecas)) caminhar(p.pecas, mapa, offX + px, offY + py);
      if (Array.isArray(p.esquerda?.pecas)) caminhar(p.esquerda.pecas, mapa, offX + px, offY + py);
      if (Array.isArray(p.direita?.pecas)) caminhar(p.direita.pecas, mapa, offX + px + pw * 0.5, offY + py);
    }
  };
  for (const est of estacoes) {
    const mapa = new Map();
    caminhar(est.pecas, mapa);
    porEstacao.set(est.id, mapa);
  }
  return porEstacao;
}

function temPecaComZ(pecas = []) {
  if (!Array.isArray(pecas)) return false;
  for (const p of pecas) {
    if (!p || typeof p !== "object") continue;
    if (Number.isFinite(Number(p.z)) && Number(p.z) !== 0) return true;
    if (temPecaComZ(p.pecas)) return true;
  }
  return false;
}

function resolverEstiloMoldura(est) {
  const m = est.moldura ?? est.estiloMoldura ?? false;
  if (m === false || m === null || m === undefined || m === "nenhuma") return null;
  if (m === true || m === "hud") return "hud";
  if (["vidro", "blueprint", "cartao", "flutuante"].includes(String(m))) return String(m);
  return "hud";
}

function carregarCustomEstacao(est, c, idCena) {
  const cfg = est.custom && typeof est.custom === "object"
    ? est.custom
    : { src: est.src, html: est.html, css: est.css, script: est.script, dados: est.dados };

  if (cfg.src && cfg.html) {
    throw new Error(`canvas "${idCena}" estação "${est.id}": informe "src" OU "html", não os dois`);
  }

  let html = cfg.html || "";
  if (cfg.src) {
    const raiz = resolve(process.cwd());
    const alvo = resolve(raiz, cfg.src);
    const rel = relative(raiz, alvo);
    if (rel.startsWith("..") || rel.includes("..\\")) {
      throw new Error(`canvas "${idCena}" estação "${est.id}": caminho "${cfg.src}" sai da pasta do kit-video`);
    }
    if (!existsSync(alvo)) {
      throw new Error(`canvas "${idCena}" estação "${est.id}": arquivo "${cfg.src}" não encontrado`);
    }
    html = readFileSync(alvo, "utf8");
  }

  const scriptEnvolvido = cfg.script
    ? `(() => {
    const elEst = S.querySelector('[data-estacao="${est.id}"]');
    if (!elEst) return;
    ((S, tl, dur, W, H, dados) => {
${cfg.script}
    })(elEst, tl, cfg.dur, ${c.w}, ${c.h}, ${jsonSeguroParaScript(cfg.dados ?? {})});
  })();`
    : "";

  return {
    html,
    css: cfg.css || "",
    script: scriptEnvolvido,
  };
}

function fundoEspacialHtml(fundo) {
  const tipo = typeof fundo === "string" ? fundo : fundo?.qual ?? "grade-infinita";
  if (tipo === "vazio") return "";
  const opacidade = typeof fundo === "object" && Number.isFinite(fundo?.opacidade) ? fundo.opacidade : 0.85;

  if (tipo === "pontos") {
    return `
      <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
        <div class="cv-pontos cv-bg-tile"></div>
      </div>`;
  }

  if (tipo === "aurora") {
    return `
      <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
        <div class="cv-bg-orbs">
          <div class="cv-orb-acento" style="width:1100px;height:820px;left:14%;top:10%"></div>
          <div class="glow-blue" style="width:1280px;height:960px;left:46%;top:36%"></div>
          <div class="cv-orb-acento" style="width:900px;height:680px;left:28%;top:56%;opacity:.55"></div>
        </div>
      </div>`;
  }

  return `
    <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
      <div class="cv-grade cv-bg-tile"></div>
      <div class="cv-bg-orbs">
        <div class="glow-blue" style="width:1280px;height:940px;left:12%;top:16%;opacity:.48"></div>
        <div class="cv-orb-acento" style="width:1040px;height:780px;left:54%;top:42%;opacity:.34"></div>
      </div>
    </div>`;
}

function zonasHtml(zonasGeo = [], W = 1920, H = 1080, avisos = null) {
  if (!zonasGeo.length) return "";
  const limiteArea = 3.5 * W * H;
  return zonasGeo
    .map((z) => {
      const tok = tokenCorRgb(z.cor, "cyan");
      const grande = z.w * z.h > limiteArea;
      if (grande && Array.isArray(avisos)) {
        avisos.push({
          codigo: "ZONA_GIGANTE",
          onde: z.id,
          mensagem: `zona "${z.id}" (${z.w}x${z.h}) excede 3.5x a área do quadro — renderizada sem translateZ para preservar memória 3D`,
        });
      }
      const lbl = z.rotulo
        ? `<div class="cv-zona-lbl" data-layout-ignore>${escapeHtml(z.rotulo)}</div>`
        : "";
      const temRot =
        Math.abs(z.rx || 0) > 0.001 || Math.abs(z.ry || 0) > 0.001 || Math.abs(z.rz || 0) > 0.001;
      const originStyle =
        temRot && Number.isFinite(z.originX) && Number.isFinite(z.originY)
          ? `;transform-origin:${z.originX}px ${z.originY}px`
          : "";
      const zStyle = grande
        ? ""
        : temRot
          ? `;transform:translateZ(${z.baseZ ?? 0}px) rotateX(${z.rx || 0}deg) rotateY(${z.ry || 0}deg) rotateZ(${z.rz || 0}deg) translateZ(${z.offsetZ ?? -26}px)`
          : `;transform:translateZ(${z.z}px)`;
      return `
      <div class="cv-zona" id="${escapeHtml(z.id)}" data-zona="${escapeHtml(z.id)}" data-layout-allow-overflow data-layout-ignore style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;--zn-rgb:var(--${tok}-rgb);--zn-op:${z.opacidade}${originStyle}${zStyle}">
        ${lbl}
      </div>`;
    })
    .join("\n");
}

function atmosferaHtml(atmo) {
  if (!atmo) return "";
  const tok = tokenCorRgb(atmo.cor, "cyan");
  if (atmo.tipo === "grid-3d") {
    return `
      <div class="cv-atmo-grid3d" data-layout-allow-overflow data-layout-ignore style="left:${atmo.x}px;top:${atmo.y}px;width:${atmo.w}px;height:${atmo.h}px;opacity:${atmo.opacidade};--atmo-rgb:var(--${tok}-rgb);transform:translateZ(${atmo.z}px)"></div>`;
  }
  const dots = atmo.itens
    .map(
      (pt, i) =>
        `<div class="cv-atmo-dot" data-atmo-idx="${i}" data-layout-ignore style="left:${pt.x}px;top:${pt.y}px;width:${pt.r * 2}px;height:${pt.r * 2}px;opacity:${pt.op};--atmo-rgb:var(--${tok}-rgb);transform:translateZ(${pt.z}px)"></div>`,
    )
    .join("\n");
  return `
      <div class="cv-atmo-layer" data-layout-allow-overflow data-layout-ignore>
${dots}
      </div>`;
}

function construirConectores(conectores, estacoes, pulsoGlobal) {
  if (!conectores.length) return { markup: "", geos: [], cometas: [] };

  const geos = [];
  const cometas = [];

  const markup = conectores
    .map((c, idx) => {
      const geo = gerarPathConector(c, estacoes);
      geos.push(geo);

      const cor = c.cor || "rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 1)";
      const grossura = Number.isFinite(c.grossura) ? c.grossura : 3.5;
      const at = Number.isFinite(c.at) ? c.at : 0.4;
      const dur = Number.isFinite(c.dur) ? c.dur : 0.9;
      const seta = c.seta !== false;
      const trilha = c.trilha !== false;
      const pontoFimAt = +(at + dur * 0.86).toFixed(2);

      const pulsoSpec =
        c.pulso === false
          ? { ativo: false }
          : c.pulso === true || c.pulso === undefined
            ? { ...pulsoGlobal }
            : { ...pulsoGlobal, ...c.pulso, ativo: c.pulso.ativo !== false };

      let cometaMarkup = "";
      if (pulsoSpec.ativo) {
        const corPulso = pulsoSpec.cor || cor;
        const tam = Number.isFinite(pulsoSpec.tamanho) ? Number(pulsoSpec.tamanho) : 6;
        const pAt = Number.isFinite(pulsoSpec.at) ? Number(pulsoSpec.at) : +(at + 0.08).toFixed(2);
        const pDur = Number.isFinite(pulsoSpec.dur) ? Math.max(0.35, Number(pulsoSpec.dur)) : +Math.max(0.85, dur * 1.12).toFixed(2);
        const ciclos = Number.isFinite(pulsoSpec.ciclos) ? Math.max(1, Math.min(4, Math.round(pulsoSpec.ciclos))) : 1;

        cometas.push({
          idx,
          curva: geo.curva,
          at: pAt,
          dur: pDur,
          ciclos,
        });

        cometaMarkup = `
        <g class="cv-cometa" data-cometa="${idx}" opacity="0">
          <circle class="cv-cm-t3" cx="0" cy="0" r="${(tam * 0.48).toFixed(1)}" fill="${corPulso}" opacity="0.34" />
          <circle class="cv-cm-t2" cx="0" cy="0" r="${(tam * 0.72).toFixed(1)}" fill="${corPulso}" opacity="0.58" />
          <circle class="cv-cm-t1" cx="0" cy="0" r="${(tam * 0.92).toFixed(1)}" fill="${corPulso}" opacity="0.86" />
          <circle class="cv-cm-halo" cx="0" cy="0" r="${(tam * 2.15).toFixed(1)}" fill="${corPulso}" opacity="0.38" />
          <circle class="cv-cm-head" cx="0" cy="0" r="${(tam * 1.1).toFixed(1)}" fill="#ffffff" style="filter:drop-shadow(0 0 12px ${corPulso})" />
        </g>`;
      }

      const setaMarkup = seta
        ? `<g transform="translate(${geo.p2.x.toFixed(1)} ${geo.p2.y.toFixed(1)}) rotate(${geo.anguloFim})">
             <polygon points="-14,-8 4,0 -14,8" fill="${cor}" style="transform-origin:0 0;filter:drop-shadow(0 0 8px ${cor})" data-at="${pontoFimAt}" data-anim="pop" data-dur="0.28" />
           </g>`
        : `<circle cx="${geo.p2.x.toFixed(1)}" cy="${geo.p2.y.toFixed(1)}" r="7" fill="${cor}" style="filter:drop-shadow(0 0 10px ${cor})" data-at="${pontoFimAt}" data-anim="pop" data-dur="0.32" />`;

      let rotuloMarkup = "";
      if (c.rotulo) {
        const meio = amostrarConector(geo.curva, Number.isFinite(c.rotuloPos) ? Number(c.rotuloPos) : 0.5);
        const rotuloAt = +(at + dur * 0.42).toFixed(2);
        rotuloMarkup = `
      <div class="cv-con-rotulo-wrap" data-layout-allow-overflow data-layout-ignore style="left:${meio.x.toFixed(1)}px;top:${meio.y.toFixed(1)}px;transform:translate3d(-50%,-50%,${geo.z + 4}px)">
        <span class="cv-con-rotulo" style="--con-cor:${cor}" data-at="${rotuloAt}" data-anim="pop" data-dur="0.36">${escapeHtml(c.rotulo)}</span>
      </div>`;
      }

      return `
      <svg class="cv-conectores" data-layout-allow-overflow data-layout-ignore width="1" height="1" viewBox="0 0 1 1" style="overflow:visible;transform:translateZ(${geo.z}px)">
        ${trilha ? `<path d="${geo.d}" fill="none" stroke="${cor}" stroke-width="${Math.max(1.5, grossura - 1.5)}" stroke-dasharray="10 12" opacity="0.22" />` : ""}
        <path d="${geo.d}" fill="none" stroke="${cor}" stroke-width="${grossura}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1.1" style="filter:drop-shadow(0 0 10px rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.55))" data-at="${at}" data-anim="draw" data-dur="${dur}" />
        <circle cx="${geo.p1.x.toFixed(1)}" cy="${geo.p1.y.toFixed(1)}" r="7" fill="${cor}" style="filter:drop-shadow(0 0 10px ${cor})" data-at="${Math.max(0, +(at - 0.1).toFixed(2))}" data-anim="pop" data-dur="0.32" />
        ${setaMarkup}
        ${cometaMarkup}
      </svg>${rotuloMarkup}`;
    })
    .join("\n");

  return { markup, geos, cometas };
}

function propsHtml(props = [], caixasAcumuladas = null) {
  if (!props.length) return { markup: "", propsAnim: [] };
  const propsAnim = [];
  const markup = props
    .map((pr, idx) => {
      const x = Number(pr.x ?? 0);
      const y = Number(pr.y ?? 0);
      const z = Number(pr.z ?? 170);
      const rx = Number(pr.rx ?? 0);
      const ry = Number(pr.ry ?? 0);
      const blur = Number.isFinite(pr.blur) ? pr.blur : z > 80 ? 3 : 0;
      const op = Number.isFinite(pr.opacidade) ? pr.opacidade : z > 80 ? 0.55 : 0.7;

      let interno = "";
      if (pr.peca && typeof pr.peca === "object") {
        caixasDaCena();
        interno = htmlDePecas([{ ...pr.peca, x: 0, y: 0 }]);
        const caixasProp = caixasDaCena();
        if (caixasAcumuladas) {
          for (const cx of caixasProp) caixasAcumuladas.push({ ...cx, grupo: `prop-${idx + 1}` });
        }
      } else if (Array.isArray(pr.pecas)) {
        caixasDaCena();
        interno = htmlDePecas(pr.pecas);
        const caixasProp = caixasDaCena();
        if (caixasAcumuladas) {
          for (const cx of caixasProp) caixasAcumuladas.push({ ...cx, grupo: `prop-${idx + 1}` });
        }
      } else if (pr.forma === "anel") {
        const d = Number(pr.tamanho ?? 240);
        const cor = pr.cor || "rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.9)";
        interno = `<div style="width:${d}px;height:${d}px;border-radius:50%;border:2px solid ${cor};box-shadow:0 0 32px rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.22)"></div>`;
      } else if (pr.forma === "grade-hud") {
        const w = Number(pr.w ?? 220);
        const h = Number(pr.h ?? 140);
        interno = `<div style="width:${w}px;height:${h}px;border:1.5px solid rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.45);border-radius:18px;background:rgba(var(--panel-rgb),0.32)"></div>`;
      } else if (pr.texto) {
        const tam = Number(pr.tamanho ?? 160);
        const cor = pr.cor || "rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.18)";
        interno = `<div class="t-display" style="font-size:${tam}px;color:${cor};white-space:nowrap">${pr.texto}</div>`;
      }

      const propId = `prop-${idx + 1}`;
      const temAnimEntrada = pr.at != null || Array.isArray(pr.passos);
      const attrsIn = temAnimEntrada ? ` ${entrada(pr, { anim: pr.anim || "fade" })}` : "";

      if (pr.flutuar || pr.girar) {
        propsAnim.push({
          id: propId,
          flutuar: pr.flutuar === true ? { amp: 18, dur: 4.5 } : (pr.flutuar || null),
          girar: pr.girar === true ? { deg: 360, dur: 18 } : (pr.girar || null),
        });
      }

      const corpoProp = temAnimEntrada || pr.flutuar || pr.girar
        ? `<div class="cv-prop-in"${attrsIn}>${interno}</div>`
        : interno;

      return `
      <div class="cv-prop" id="${propId}" data-layout-allow-overflow data-layout-ignore style="left:${x}px;top:${y}px;opacity:${op};filter:${blur > 0 ? `blur(${blur}px)` : "none"};transform:translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg)">
        ${corpoProp}
      </div>`;
    })
    .join("\n");

  return { markup, propsAnim };
}

function minimapaHtml(mmGeo, mmCfg, formato) {
  if (!mmCfg.ativo || !mmGeo) return "";
  const vertical = formato === "9:16";
  const pos = mmCfg.posicao || "inferior-dir";
  const rotulo = mmCfg.rotulo || "MAPA";
  const bottom = vertical ? 240 : 34;
  const side = vertical ? 28 : 38;
  const top = vertical ? 96 : 34;

  const posStyle =
    pos === "superior-dir"
      ? `top:${top}px;right:${side}px`
      : pos === "superior-esq"
        ? `top:${top}px;left:${side}px`
        : pos === "inferior-esq"
          ? `bottom:${bottom}px;left:${side}px`
          : `bottom:${bottom}px;right:${side}px`;

  const linhasSvg = mmGeo.linhas
    .map(
      (l) =>
        `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.38)" stroke-width="1.4" stroke-dasharray="3 3" />`,
    )
    .join("");

  const caixasSvg = mmGeo.caixas
    .map(
      (c) =>
        `<rect class="cv-mm-est" data-mm-est="${c.id}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="3" fill="rgba(var(--panel-2-rgb),0.72)" stroke="rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.42)" stroke-width="1.2" />`,
    )
    .join("");

  return `
    <div class="cv-minimapa" data-layout-ignore style="${posStyle}">
      <div class="cv-mm-hdr" data-layout-ignore>
        <span class="cv-mm-dot" data-layout-ignore></span>
        <span class="cv-mm-lbl" data-layout-ignore>${escapeHtml(rotulo)}</span>
      </div>
      <svg class="cv-mm-svg" data-layout-ignore width="${mmGeo.w}" height="${mmGeo.h}" viewBox="0 0 ${mmGeo.w} ${mmGeo.h}">
        ${linhasSvg}
        ${caixasSvg}
        <rect class="cv-mm-view" x="0" y="0" width="24" height="14" rx="2.5" fill="rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.14)" stroke="rgb(var(--cv-acento-rgb, var(--cyan-rgb)))" stroke-width="1.8" />
      </svg>
    </div>`;
}

function resolverFocos(perna, todasIds) {
  if (perna.foco === "todos") return todasIds;
  if (Array.isArray(perna.foco)) return perna.foco.map((x) => extrairIdEstacao(String(x)));
  if (typeof perna.foco === "string") return [extrairIdEstacao(perna.foco)];
  if (perna.alvo === "geral" || !perna.alvo) return todasIds;
  if (Array.isArray(perna.alvo)) return perna.alvo.map((x) => extrairIdEstacao(String(x)));
  return [extrairIdEstacao(perna.alvo)];
}

function encontrarCurvaSeguir(seguir, prevPerna, currPerna, conectoresGeo) {
  if (!seguir || !conectoresGeo.length) return null;
  if (typeof seguir === "number" && conectoresGeo[seguir]) {
    return { curva: conectoresGeo[seguir].curva, invertido: false };
  }
  const de = extrairIdEstacao(Array.isArray(prevPerna?.alvo) ? prevPerna.alvo[0] : prevPerna?.alvo);
  const para = extrairIdEstacao(Array.isArray(currPerna?.alvo) ? currPerna.alvo[0] : currPerna?.alvo);
  if (!de || !para) return null;
  const direto = conectoresGeo.find((g) => g.de === de && g.para === para);
  if (direto) return { curva: direto.curva, invertido: false };
  const reverso = conectoresGeo.find((g) => g.de === para && g.para === de);
  if (reverso) return { curva: reverso.curva, invertido: true };
  return null;
}

function gerarSfxAutoCanvas(sfxAutoCfg, pernas, poses, cometas) {
  if (!sfxAutoCfg) return [];
  const cfg = sfxAutoCfg === true ? {} : sfxAutoCfg;
  const alvoBase = Number.isFinite(cfg.alvo) ? Number(cfg.alvo) : -18;
  const sfxLongo = cfg.longo || "assets/sfx/acervo/transicao_whoosh-medio_01.wav";
  const sfxCurto = cfg.curto || "assets/sfx/acervo/transicao_swipe-esq-dir_01.wav";
  const sfxGeral = cfg.geral || "assets/sfx/acervo/transicao_downer_01.wav";
  const sfxCometa = cfg.cometaSrc || "assets/sfx/leve.wav";

  const saida = [];
  const temposUsados = [];
  const podeTocarEm = (t) => !temposUsados.some((x) => Math.abs(x - t) < 0.32);

  for (let i = 1; i < pernas.length; i += 1) {
    const leg = pernas[i];
    const prevPose = poses[i - 1];
    const currPose = poses[i];
    const durLeg = Number.isFinite(leg.dur) ? Number(leg.dur) : 1.15;
    if (durLeg <= 0.05) continue;
    const dx = Math.abs(currPose.x - prevPose.x);
    const dy = Math.abs(currPose.y - prevPose.y);
    const dz = Math.abs(currPose.z - prevPose.z);
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 140 && Math.abs(currPose.rx - prevPose.rx) < 8 && Math.abs(currPose.ry - prevPose.ry) < 8) {
      continue;
    }

    const t = Math.max(0, +(leg._at + 0.02).toFixed(2));
    if (!podeTocarEm(t)) continue;

    let src = sfxCurto;
    let alvo = alvoBase;
    if (leg.alvo === "geral") {
      src = sfxGeral;
      alvo = alvoBase - 1;
    } else if (dist > 850 || dz > 220 || Number.isFinite(leg.arco)) {
      src = sfxLongo;
    }
    const item = cfg.vol != null
      ? { src, start: t, vol: Number(cfg.vol) }
      : efeito(src, t, { alvo });
    saida.push(item);
    temposUsados.push(t);
  }

  if (cfg.cometa !== false && Array.isArray(cometas)) {
    for (const cm of cometas) {
      const t = Math.max(0, +Number(cm.at).toFixed(2));
      if (!podeTocarEm(t)) continue;
      const item = cfg.volCometa != null
        ? { src: sfxCometa, start: t, vol: Number(cfg.volCometa) }
        : efeito(sfxCometa, t, { alvo: alvoBase - 4 });
      saida.push(item);
      temposUsados.push(t);
    }
  }

  return saida;
}

function gerarScriptCamera({
  id,
  dur,
  W,
  H,
  perspectiva,
  autoFadePassadas,
  poses,
  pernas,
  estacoes,
  conectoresGeo,
  todasIds,
  acentoPadrao,
  driftCfg,
  dofCfg,
  focoDestaqueCfg,
  blurCfg,
  fatorParalaxe,
  cometas,
  minimapaData,
  ciclosVida,
  propsAnim,
  atmoData,
  scriptsCustomEstacoes,
}) {
  const estacoesPorId = new Map(estacoes.map((e) => [e.id, e]));
  const acentoPadraoTok = tokenCorRgb(acentoPadrao, "cyan");

  const plano = pernas.map((p, i) => {
    const idPrincipal = Array.isArray(p.alvo) ? extrairIdEstacao(String(p.alvo[0])) : extrairIdEstacao(p.alvo);
    const estAlvo = idPrincipal ? estacoesPorId.get(idPrincipal) : null;
    const acentoLeg = tokenCorRgb(p.acento || estAlvo?.acento || acentoPadraoTok, acentoPadraoTok);
    const seguirInfo = i > 0 ? encontrarCurvaSeguir(p.seguir, pernas[i - 1], p, conectoresGeo) : null;

    return {
      at: Number.isFinite(p._at) ? Number(p._at) : i === 0 ? 0 : i * 3,
      dur: Number.isFinite(p.dur) ? Number(p.dur) : i === 0 ? 0 : 1.15,
      ehGeral: p.alvo === "geral",
      ease:
        p.ease ||
        (i > 0 && Math.abs(poses[i].z - poses[i - 1].z) > 160 ? "power4.out" : "power2.inOut"),
      pose: {
        x: poses[i].x,
        y: poses[i].y,
        z: poses[i].z,
        rx: poses[i].rx,
        ry: poses[i].ry,
        rz: poses[i].rz ?? 0,
      },
      arco: Number.isFinite(p.arco) ? Number(p.arco) : 0,
      seguir: seguirInfo,
      acento: acentoLeg,
      blur: p.blur !== undefined ? p.blur : blurCfg.ativo,
      picoBlur: Number.isFinite(p.picoBlur) ? Number(p.picoBlur) : blurCfg.pico,
      focos: resolverFocos(p, todasIds),
    };
  });

  const temClimaDinamico = plano.some((pl) => pl.acento !== "cyan") || acentoPadraoTok !== "cyan";
  const estacoesZ = estacoes.map((e) => ({ id: e.id, z: Number(e.z ?? 0) }));

  const cfg = {
    id,
    dur,
    W,
    H,
    perspectiva,
    autoFadePassadas: Boolean(autoFadePassadas),
    plano,
    todasIds,
    estacoesZ,
    temClimaDinamico,
    drift: driftCfg,
    dof: dofCfg,
    focoDestaque: focoDestaqueCfg,
    fatorParalaxe,
    cometas,
    minimapa: minimapaData,
    ciclosVida,
    propsAnim,
    atmo: atmoData && atmoData.itens?.length ? atmoData.itens : null,
  };

  const extraCustom = scriptsCustomEstacoes.length ? `\n${scriptsCustomEstacoes.join("\n")}` : "";

  return `
  (() => {
    const cfg = ${jsonSeguroParaScript(cfg)};
    const stage = S.querySelector('.cv-stage');
    const world = S.querySelector('.cv-world');
    const bgTile = S.querySelector('.cv-bg-tile');
    const bgOrbs = S.querySelector('.cv-bg-orbs');
    const blurNode = S.querySelector('#cv-blur-' + cfg.id);
    const mmEl = S.querySelector('.cv-minimapa');
    const mmView = S.querySelector('.cv-mm-view');
    if (!stage || !world || !cfg.plano.length) return;

    const p0 = cfg.plano[0].pose;
    const cam = { x: p0.x, y: p0.y, z: p0.z, rx: p0.rx, ry: p0.ry, rz: p0.rz || 0 };
    const drift = { dx: 0, dy: 0, drx: 0, dry: 0 };
    const traj = { ax: 0, ay: 0, az: 0 };

    // Clima dinâmico por ato: lê os RGB oficiais de assets/film.css
    let acentoCor = null;
    const lerRgbToken = (tok) => {
      const raw = (getComputedStyle(S).getPropertyValue('--' + tok + '-rgb') ||
        getComputedStyle(document.documentElement).getPropertyValue('--' + tok + '-rgb') || '77,226,255').trim();
      const p = raw.split(',').map((n) => parseFloat(n.trim()));
      return { r: p[0] || 77, g: p[1] || 226, b: p[2] || 255 };
    };
    if (cfg.temClimaDinamico) {
      const ini = lerRgbToken(cfg.plano[0].acento || 'cyan');
      acentoCor = { r: ini.r, g: ini.g, b: ini.b };
      S.style.setProperty('--cv-acento-rgb', Math.round(ini.r) + ',' + Math.round(ini.g) + ',' + Math.round(ini.b));
    }

    function evalCurva(curva, uBruto) {
      const u = Math.max(0, Math.min(1, uBruto));
      const pts = curva.pontos;
      if (curva.tipo === 'cubic' && pts.length === 4) {
        const inv = 1 - u;
        const inv2 = inv * inv;
        const u2 = u * u;
        return {
          x: inv2 * inv * pts[0][0] + 3 * inv2 * u * pts[1][0] + 3 * inv * u2 * pts[2][0] + u2 * u * pts[3][0],
          y: inv2 * inv * pts[0][1] + 3 * inv2 * u * pts[1][1] + 3 * inv * u2 * pts[2][1] + u2 * u * pts[3][1],
        };
      }
      let total = 0;
      const lens = [];
      for (let i = 1; i < pts.length; i += 1) {
        const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        lens.push(s);
        total += s;
      }
      if (total <= 0) return { x: pts[0][0], y: pts[0][1] };
      const alvo = u * total;
      let acc = 0;
      for (let i = 0; i < lens.length; i += 1) {
        const s = lens[i];
        if (acc + s >= alvo || i === lens.length - 1) {
          const f = s > 0 ? Math.max(0, Math.min(1, (alvo - acc) / s)) : 0;
          return {
            x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
            y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
          };
        }
        acc += s;
      }
      const fim = pts[pts.length - 1];
      return { x: fim[0], y: fim[1] };
    }

    // Estações, smart DOF (filter:none quando em foco preserva preserve-3d!) e near-plane fade
    const estMap = new Map();
    const dofStates = new Map();
    const mmEstMap = new Map();
    const estZMap = new Map();
    (cfg.estacoesZ || []).forEach((item) => estZMap.set(item.id, item.z));
    cfg.todasIds.forEach((eid) => {
      const el = S.querySelector('[data-estacao="' + eid + '"]');
      if (el) {
        estMap.set(eid, el);
        dofStates.set(eid, { blur: 0, op: 1 });
      }
      const mmRect = S.querySelector('[data-mm-est="' + eid + '"]');
      if (mmRect) mmEstMap.set(eid, mmRect);
    });

    function writeDofENearPlane() {
      const camZTotal = cam.z + traj.az;
      const nearStart = cfg.autoFadePassadas ? cfg.perspectiva * 0.22 : cfg.perspectiva * 0.68;
      const nearSpan = cfg.autoFadePassadas ? cfg.perspectiva * 0.26 : cfg.perspectiva * 0.24;
      estMap.forEach((el, eid) => {
        const st = dofStates.get(eid);
        if (!st) return;
        const ez = (estZMap.get(eid) || 0) + camZTotal;
        const nearFade = ez > nearStart ? Math.max(0, 1 - (ez - nearStart) / nearSpan) : 1;
        const opFinal = st.op * nearFade;
        el.style.opacity = opFinal.toFixed(3);
        el.style.visibility = opFinal <= 0.01 ? 'hidden' : 'visible';
        if (cfg.dof.ativo) {
          el.style.filter = st.blur < 0.06 ? 'none' : 'blur(' + st.blur.toFixed(2) + 'px)';
        }
      });
    }

    // Trajetórias auxiliares (arco parabólico em Z e seguir curva de conector)
    const arcosAtivos = [];
    const seguirAtivos = [];

    function recalcTraj() {
      let ax = 0;
      let ay = 0;
      let az = 0;
      for (let i = 0; i < arcosAtivos.length; i += 1) {
        const a = arcosAtivos[i];
        if (a.drv.p > 0.0005 && a.drv.p < 0.9995) {
          az += Math.sin(Math.PI * a.drv.p) * a.arco;
        }
      }
      for (let i = 0; i < seguirAtivos.length; i += 1) {
        const sg = seguirAtivos[i];
        const u = sg.drv.u;
        if (u > 0.0005 && u < 0.9995) {
          const uEval = sg.invertido ? 1 - u : u;
          const pt = evalCurva(sg.curva, uEval);
          const linX = sg.pIni.x + (sg.pFim.x - sg.pIni.x) * u;
          const linY = sg.pIni.y + (sg.pFim.y - sg.pIni.y) * u;
          ax -= (pt.x - linX);
          ay -= (pt.y - linY);
        }
      }
      traj.ax = ax;
      traj.ay = ay;
      traj.az = az;
    }

    function applyCamera() {
      recalcTraj();
      const x = cam.x + drift.dx + traj.ax;
      const y = cam.y + drift.dy + traj.ay;
      const z = cam.z + traj.az;
      const rx = cam.rx + drift.drx;
      const ry = cam.ry + drift.dry;
      const rz = cam.rz || 0;
      const rzStr = Math.abs(rz) > 0.001 ? ' rotateZ(' + rz.toFixed(3) + 'deg)' : '';
      world.style.transform =
        'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, ' + z.toFixed(2) + 'px) ' +
        'rotateX(' + rx.toFixed(3) + 'deg) rotateY(' + ry.toFixed(3) + 'deg)' + rzStr;
      if (bgTile) {
        bgTile.style.backgroundPosition = (x * cfg.fatorParalaxe).toFixed(1) + 'px ' + (y * cfg.fatorParalaxe).toFixed(1) + 'px';
      }
      if (bgOrbs) {
        const ox = Math.max(-140, Math.min(140, x * 0.08));
        const oy = Math.max(-90, Math.min(90, y * 0.08));
        bgOrbs.style.transform = 'translate3d(' + ox.toFixed(1) + 'px, ' + oy.toFixed(1) + 'px, 0px)';
      }
      if (acentoCor) {
        S.style.setProperty('--cv-acento-rgb', Math.round(acentoCor.r) + ',' + Math.round(acentoCor.g) + ',' + Math.round(acentoCor.b));
      }
      if (mmView && cfg.minimapa) {
        const mm = cfg.minimapa;
        const escalaCam = Math.max(0.18, cfg.perspectiva / Math.max(140, cfg.perspectiva - z));
        const vw = cfg.W / escalaCam;
        const vh = cfg.H / escalaCam;
        const cxMundo = cfg.W / 2 - x;
        const cyMundo = cfg.H / 2 - y;
        const rw = Math.max(10, Math.min(mm.w - 4, vw * mm.escala));
        const rh = Math.max(8, Math.min(mm.h - 4, vh * mm.escala));
        const rxMm = mm.offX + (cxMundo - vw / 2 - mm.minX) * mm.escala;
        const ryMm = mm.offY + (cyMundo - vh / 2 - mm.minY) * mm.escala;
        const clampedX = Math.max(2, Math.min(mm.w - rw - 2, rxMm));
        const clampedY = Math.max(2, Math.min(mm.h - rh - 2, ryMm));
        mmView.setAttribute('x', clampedX.toFixed(1));
        mmView.setAttribute('y', clampedY.toFixed(1));
        mmView.setAttribute('width', rw.toFixed(1));
        mmView.setAttribute('height', rh.toFixed(1));
      }
    }

    applyCamera();

    // Motion blur direcional na LENTE (.cv-stage)
    const blurProxy = { bx: 0, by: 0 };
    const filterRef = 'url(#cv-streak-' + cfg.id + ')';
    function writeBlur() {
      if (!blurNode) return;
      const bx = Math.max(0, blurProxy.bx);
      const by = Math.max(0, blurProxy.by);
      if (bx < 0.08 && by < 0.08) {
        stage.style.filter = 'none';
        blurNode.setAttribute('stdDeviation', '0 0');
      } else {
        stage.style.filter = filterRef;
        blurNode.setAttribute('stdDeviation', bx.toFixed(2) + ' ' + by.toFixed(2));
      }
    }
    writeBlur();

    // Cometas de energia sobre conectores
    const cometaStates = (cfg.cometas || []).map((c) => {
      const grp = S.querySelector('[data-cometa="' + c.idx + '"]');
      if (!grp) return null;
      return {
        curva: c.curva,
        at: c.at,
        dur: c.dur,
        ciclos: c.ciclos || 1,
        grp,
        head: grp.querySelector('.cv-cm-head'),
        halo: grp.querySelector('.cv-cm-halo'),
        t1: grp.querySelector('.cv-cm-t1'),
        t2: grp.querySelector('.cv-cm-t2'),
        t3: grp.querySelector('.cv-cm-t3'),
        drv: { u: 0 },
      };
    }).filter(Boolean);

    function setCircle(el, pt) {
      if (!el) return;
      el.setAttribute('cx', pt.x.toFixed(1));
      el.setAttribute('cy', pt.y.toFixed(1));
    }

    function writeCometas() {
      for (let i = 0; i < cometaStates.length; i += 1) {
        const st = cometaStates[i];
        const u = st.drv.u;
        if (u <= 0.002 || u >= 0.998) {
          st.grp.setAttribute('opacity', '0');
          continue;
        }
        const env = u < 0.1 ? u / 0.1 : u > 0.88 ? (1 - u) / 0.12 : 1;
        st.grp.setAttribute('opacity', Math.max(0, Math.min(1, env)).toFixed(3));
        const pHead = evalCurva(st.curva, u);
        setCircle(st.head, pHead);
        setCircle(st.halo, pHead);
        setCircle(st.t1, evalCurva(st.curva, Math.max(0, u - 0.042)));
        setCircle(st.t2, evalCurva(st.curva, Math.max(0, u - 0.088)));
        setCircle(st.t3, evalCurva(st.curva, Math.max(0, u - 0.138)));
      }
    }

    cometaStates.forEach((st) => {
      tl.set(st.drv, { u: 0 }, 0);
      for (let c = 0; c < st.ciclos; c += 1) {
        const inicio = st.at + c * (st.dur + 1.4);
        if (inicio >= cfg.dur) break;
        tl.fromTo(st.drv, { u: 0 }, { u: 1, duration: st.dur, ease: 'power1.inOut' }, inicio);
      }
    });
    writeCometas();

    // Ciclo de vida de estações ('aparecer')
    (cfg.ciclosVida || []).forEach((cv) => {
      const elEst = estMap.get(cv.id);
      const corpo = elEst ? elEst.querySelector('.cv-est-corpo') : null;
      if (!corpo) return;
      const durCv = cv.dur || 0.72;
      if (cv.anim === 'emergirZ') {
        tl.fromTo(corpo, { y: 48, scale: 0.88, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: durCv, ease: 'power3.out' }, cv.at);
      } else if (cv.anim === 'desdobrar') {
        tl.fromTo(corpo, { rotationX: -28, scaleY: 0.74, opacity: 0, transformOrigin: 'center top' }, { rotationX: 0, scaleY: 1, opacity: 1, duration: durCv, ease: 'power3.out' }, cv.at);
      } else if (cv.anim === 'flip3D') {
        tl.fromTo(corpo, { rotationY: -72, opacity: 0, transformOrigin: 'center center' }, { rotationY: 0, opacity: 1, duration: durCv, ease: 'power3.out' }, cv.at);
      } else {
        tl.fromTo(corpo, { scale: 0.8, opacity: 0 }, { scale: 1, opacity: 1, duration: durCv, ease: 'back.out(1.35)' }, cv.at);
      }
    });

    // Props animados (flutuar / girar) sobre .cv-prop-in (sem conflitar com translateZ externo)
    (cfg.propsAnim || []).forEach((pa) => {
      const inner = S.querySelector('#' + pa.id + ' .cv-prop-in');
      if (!inner || cfg.dur <= 0) return;
      if (pa.flutuar) {
        const amp = Number(pa.flutuar.amp) || 18;
        const dFl = Number(pa.flutuar.dur) || 4.5;
        const reps = Math.max(1, Math.ceil(cfg.dur / dFl) * 2);
        tl.to(inner, { y: -amp, duration: dFl / 2, repeat: reps, yoyo: true, ease: 'sine.inOut' }, 0);
      }
      if (pa.girar) {
        const deg = Number(pa.girar.deg) || 360;
        const dGr = Number(pa.girar.dur) || 18;
        const totalDeg = (deg / dGr) * cfg.dur;
        tl.to(inner, { rotation: totalDeg, duration: cfg.dur, ease: 'none' }, 0);
      }
    });

    // Atmosfera 3D determinística (flutuação sutil por partícula guiada pela timeline)
    const atmoEls = cfg.atmo ? cfg.atmo.map((pt, i) => ({
      el: S.querySelector('[data-atmo-idx="' + i + '"]'),
      pt,
    })).filter((x) => x.el) : [];
    const atmoDrv = { t: 0 };
    if (atmoEls.length && cfg.dur > 0) {
      tl.to(atmoDrv, { t: cfg.dur, duration: cfg.dur, ease: 'none' }, 0);
    }
    function writeAtmo() {
      if (!atmoEls.length) return;
      const t = atmoDrv.t;
      for (let i = 0; i < atmoEls.length; i += 1) {
        const item = atmoEls[i];
        const pt = item.pt;
        const dy = Math.sin(t * 0.65 + pt.fase) * pt.amp;
        const dx = Math.cos(t * 0.45 + pt.fase) * (pt.amp * 0.55);
        item.el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,' + pt.z + 'px)';
      }
    }
    writeAtmo();

    function aplicarFoco(focos, ehGeral, at, durLeg, easeLeg, imediato) {
      const ativos = new Set(focos);
      const todosAtivos = ativos.size >= cfg.todasIds.length && cfg.todasIds.length > 1;
      estMap.forEach((el, eid) => {
        const emFoco = ativos.has(eid);
        const zIdx = emFoco ? 2 : 1;
        const st = dofStates.get(eid);
        const alvoBlur = cfg.dof.ativo ? (emFoco ? 0 : cfg.dof.blur) : 0;
        const alvoOp = cfg.dof.ativo ? (emFoco ? 1 : cfg.dof.dim) : 1;
        const alvoFoco = cfg.focoDestaque.ativo ? (emFoco ? (todosAtivos ? 0.45 : cfg.focoDestaque.intensidade) : 0) : 0;

        if (imediato || durLeg <= 0) {
          tl.set(el, { zIndex: zIdx, '--foco': alvoFoco }, at);
          if (st) tl.set(st, { blur: alvoBlur, op: alvoOp }, at);
        } else {
          tl.set(el, { zIndex: zIdx }, at);
          if (cfg.focoDestaque.ativo) {
            tl.to(el, { '--foco': alvoFoco, duration: durLeg, ease: easeLeg }, at);
          }
          if (st && cfg.dof.ativo) {
            tl.to(st, { blur: alvoBlur, op: alvoOp, duration: durLeg, ease: easeLeg }, at);
          }
        }
      });

      if (mmEstMap.size) {
        mmEstMap.forEach((rect, eid) => {
          const emFoco = ativos.has(eid);
          const alvoFill = emFoco ? 'rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.45)' : 'rgba(var(--panel-2-rgb),0.72)';
          const alvoStroke = emFoco ? 'rgb(var(--cv-acento-rgb, var(--cyan-rgb)))' : 'rgba(var(--cv-acento-rgb, var(--cyan-rgb)),0.36)';
          if (imediato || durLeg <= 0) {
            tl.set(rect, { attr: { fill: alvoFill, stroke: alvoStroke } }, at);
          } else {
            tl.set(rect, { attr: { fill: alvoFill, stroke: alvoStroke } }, at + durLeg * 0.45);
          }
        });
      }

      if (mmEl && cfg.minimapa && cfg.minimapa.ocultarNoGeral) {
        const alvoMmOp = ehGeral ? 0 : 1;
        if (imediato || durLeg <= 0) {
          tl.set(mmEl, { opacity: alvoMmOp }, at);
        } else {
          tl.to(mmEl, { opacity: alvoMmOp, duration: Math.min(0.45, durLeg * 0.55), ease: 'power2.out' }, at);
        }
      }
    }

    tl.set(cam, { x: p0.x, y: p0.y, z: p0.z, rx: p0.rx, ry: p0.ry, rz: p0.rz || 0 }, 0);
    tl.set(blurProxy, { bx: 0, by: 0 }, 0);
    aplicarFoco(cfg.plano[0].focos, cfg.plano[0].ehGeral, 0, 0, 'none', true);

    for (let i = 1; i < cfg.plano.length; i += 1) {
      const prev = cfg.plano[i - 1];
      const leg = cfg.plano[i];
      const at = Math.max(0, leg.at);
      const durLeg = Math.max(0, leg.dur);

      if (durLeg === 0) {
        tl.set(
          cam,
          { x: leg.pose.x, y: leg.pose.y, z: leg.pose.z, rx: leg.pose.rx, ry: leg.pose.ry, rz: leg.pose.rz || 0 },
          at,
        );
        if (acentoCor && leg.acento) {
          const rgb = lerRgbToken(leg.acento);
          tl.set(acentoCor, { r: rgb.r, g: rgb.g, b: rgb.b }, at);
        }
        aplicarFoco(leg.focos, leg.ehGeral, at, 0, 'none', true);
        continue;
      }

      tl.to(
        cam,
        {
          x: leg.pose.x,
          y: leg.pose.y,
          z: leg.pose.z,
          rx: leg.pose.rx,
          ry: leg.pose.ry,
          rz: leg.pose.rz || 0,
          duration: durLeg,
          ease: leg.ease,
        },
        at,
      );

      if (leg.arco) {
        const drvA = { p: 0 };
        arcosAtivos.push({ drv: drvA, arco: leg.arco });
        tl.set(drvA, { p: 0 }, 0);
        tl.fromTo(drvA, { p: 0 }, { p: 1, duration: durLeg, ease: 'none' }, at);
      }

      if (leg.seguir && leg.seguir.curva) {
        const drvS = { u: 0 };
        const pIni = evalCurva(leg.seguir.curva, leg.seguir.invertido ? 1 : 0);
        const pFim = evalCurva(leg.seguir.curva, leg.seguir.invertido ? 0 : 1);
        seguirAtivos.push({ drv: drvS, curva: leg.seguir.curva, invertido: Boolean(leg.seguir.invertido), pIni, pFim });
        tl.set(drvS, { u: 0 }, 0);
        tl.fromTo(drvS, { u: 0 }, { u: 1, duration: durLeg, ease: leg.ease }, at);
      }

      if (acentoCor && leg.acento) {
        const rgb = lerRgbToken(leg.acento);
        tl.to(acentoCor, { r: rgb.r, g: rgb.g, b: rgb.b, duration: durLeg, ease: 'power2.inOut' }, at);
      }

      aplicarFoco(leg.focos, leg.ehGeral, at, durLeg, leg.ease, false);

      if (leg.blur && blurNode) {
        const dx = Math.abs(leg.pose.x - prev.pose.x);
        const dy = Math.abs(leg.pose.y - prev.pose.y);
        const dz = Math.abs(leg.pose.z - prev.pose.z);
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 40) {
          const pico = Math.min(18, leg.picoBlur);
          let px = 0;
          let py = 0;
          if (dx > dy * 1.4 && dx >= dz * 0.8) {
            px = pico;
          } else if (dy > dx * 1.4 && dy >= dz * 0.8) {
            py = pico;
          } else {
            px = pico * 0.72;
            py = pico * 0.72;
          }
          const ehOut = String(leg.ease).endsWith('.out');
          const subida = durLeg * (ehOut ? 0.22 : 0.42);
          const descida = durLeg - subida;
          tl.to(blurProxy, { bx: px, by: py, duration: subida, ease: 'power2.in' }, at);
          tl.to(blurProxy, { bx: 0, by: 0, duration: descida, ease: 'power3.out' }, at + subida);
        }
      }
    }

    if (cfg.drift.ativo && cfg.dur > 0) {
      const ciclos = cfg.drift.ciclos || Math.max(1, Math.round(cfg.dur / 6));
      const drvDrift = { p: 0 };
      tl.to(
        drvDrift,
        {
          p: Math.PI * 2 * ciclos,
          duration: cfg.dur,
          ease: 'none',
          onUpdate() {
            drift.dx = Math.sin(drvDrift.p) * cfg.drift.ampX;
            drift.dy = Math.sin(drvDrift.p * 1.31) * cfg.drift.ampY;
            drift.drx = Math.sin(drvDrift.p * 0.77) * cfg.drift.ampRot;
            drift.dry = Math.cos(drvDrift.p * 0.63) * (cfg.drift.ampRot * 0.7);
          },
        },
        0,
      );
    } else if (cfg.dur > 0) {
      tl.to({}, { duration: cfg.dur, ease: 'none' }, 0);
    }

    writeDofENearPlane();

    const prevUpdate = tl.eventCallback('onUpdate');
    tl.eventCallback('onUpdate', function () {
      if (prevUpdate) prevUpdate.apply(this, arguments);
      applyCamera();
      writeDofENearPlane();
      writeBlur();
      writeCometas();
      writeAtmo();
    });${extraCustom}
  })();`;
}

function extrairPalavrasEstacao(pecas = []) {
  if (!Array.isArray(pecas)) return 0;
  let palavras = 0;
  const contar = (s) => {
    const lista = String(s ?? "").trim().split(/\s+/).filter(Boolean);
    palavras += lista.length;
  };
  for (const p of pecas) {
    if (!p || typeof p !== "object") continue;
    if (["texto", "titulo", "alerta", "fonte", "mito-verdade"].includes(p.tipo)) {
      if (p.texto) contar(p.texto);
      if (Array.isArray(p.linhas)) p.linhas.forEach(contar);
      if (p.mito) contar(p.mito);
      if (p.verdade) contar(p.verdade);
    }
    if (Array.isArray(p.pecas)) palavras += extrairPalavrasEstacao(p.pecas);
    if (Array.isArray(p.esquerda?.pecas)) palavras += extrairPalavrasEstacao(p.esquerda.pecas);
    if (Array.isArray(p.direita?.pecas)) palavras += extrairPalavrasEstacao(p.direita.pecas);
  }
  return palavras;
}

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const valoresEfetivos = aplicarPresetCanvas(valores);
  const {
    estacoes: estacoesEntrada = [],
    layout = null,
    camera = [],
    conectores: conectoresEntrada = [],
    zonas = [],
    props = [],
    atmosfera = false,
    acento = "cyan",
    tempoRelativo = false,
    autoFadePassadas,
    sfxAuto = false,
    fundo = "grade-infinita",
    perspectiva = 1100,
    drift = true,
    dof = true,
    focoDestaque = true,
    pulso = true,
    minimapa = false,
    motionBlur = true,
    moldura = false,
    tema = null,
  } = valoresEfetivos;
  const temaAttr = tema && tema !== "padrao" ? ` data-tema="${tema}"` : "";

  const erros = [];
  const avisos = [];
  const layoutTipo = typeof layout === "string" ? layout : layout?.tipo || null;
  const autoFade = autoFadePassadas !== undefined ? Boolean(autoFadePassadas) : layoutTipo === "corredor-z";

  const { w: W, h: H } = QUADROS[formato] ?? QUADROS["16:9"];

  if (!Array.isArray(estacoesEntrada) || estacoesEntrada.length === 0) {
    throw new Error(`canvas "${id}": estacoes vazia — informe ao menos uma estação`);
  }

  const idsVistos = new Set();
  for (const est of estacoesEntrada) {
    if (!est || !est.id) {
      throw new Error(`canvas "${id}": toda estação precisa de um campo "id"`);
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(String(est.id))) {
      throw new Error(
        `canvas "${id}": id de estação "${est.id}" inválido — use apenas letras, números, "-" ou "_"`,
      );
    }
    if (idsVistos.has(est.id)) {
      throw new Error(`canvas "${id}": id de estação repetido "${est.id}"`);
    }
    idsVistos.add(est.id);
    const temPecas = Array.isArray(est.pecas) && est.pecas.length > 0;
    const temCustom = Boolean(est.custom || est.html || est.src);
    if (!temPecas && !temCustom) {
      throw new Error(`canvas "${id}": estação "${est.id}" está sem peças (ou bloco custom)`);
    }
  }

  // 1. Aplica layout espacial automático (preservando x/y/z manuais quando presentes)
  const estacoesLayout = aplicarLayoutEstacoes(estacoesEntrada, layout, formato);
  const todasIds = estacoesLayout.map((e) => e.id);

  // 2. Gera tour automático (`camera: "auto"`) e expande macros (mergulho, sobrevoo, revelacao, orbita, salto, trilha)
  const pernasEntrada = gerarCameraAuto(estacoesLayout, camera, dur);
  const pernasExpandidas = expandirMacrosCamera(pernasEntrada, { estacoes: estacoesLayout });

  const pernas = pernasExpandidas
    .map((p, idx) => ({ ...p, _at: Number.isFinite(p.at) ? Number(p.at) : idx === 0 ? 0 : idx * 3, _idx: idx }))
    .sort((a, b) => a._at - b._at || a._idx - b._idx);

  if (pernas[0].dur > 0 || pernas[0]._at > 0) {
    console.log(
      `[canvas] ${id}: a primeira perna da câmera define a pose inicial em t=0 (at: 0, dur: 0); use a segunda perna para iniciar o movimento`,
    );
  }
  for (let i = 1; i < pernas.length; i += 1) {
    const prev = pernas[i - 1];
    const curr = pernas[i];
    const prevDur = Number.isFinite(prev.dur) ? Math.max(0, Number(prev.dur)) : i - 1 === 0 ? 0 : 1.15;
    if (prev._at + prevDur > curr._at + 0.01) {
      const msg = `pernas ${i} e ${i + 1} da câmera se sobrepõem (${(prev._at + prevDur).toFixed(2)}s > ${curr._at.toFixed(2)}s) — ajuste at/dur para evitar conflito de movimento`;
      erros.push({ codigo: "CAMERA_SOBREPOSICAO", onde: `${id}:perna-${i + 1}`, mensagem: msg });
    }
  }

  // 2.5 Resolve tempos relativos (`tempoRelativo` / `@chegada+0.2` / `@pouso+0.3` / `@saida-0.3` / `=abs`)
  const estacoes = resolverTemposRelativosEstacoes(estacoesLayout, pernas, tempoRelativo, dur);

  // 3. Mapeia peças com `id` para sub-alvos ("est#peca") e resolve poses 3D da câmera
  const pecasPorEstacao = coletarMapaPecas(estacoes);
  for (const p of pernas) {
    if (typeof p.alvo === "string" && p.alvo.includes("#")) {
      const idxHash = p.alvo.indexOf("#");
      const estId = p.alvo.slice(0, idxHash);
      const pecaId = p.alvo.slice(idxHash + 1);
      const pb = pecasPorEstacao.get(estId)?.get(pecaId);
      if (pb?._semDimensao) {
        avisos.push({
          codigo: "SUBALVO_SEM_DIMENSAO",
          onde: `${id}:${p.alvo}`,
          mensagem: `sub-alvo "${p.alvo}" sem w/h explícitos — usando caixa estimada (${pb.w}x${pb.h})`,
        });
      }
    }
  }
  const poses = pernas.map((p) =>
    resolverPoseCamera(p, { estacoes, W, H, perspectiva, pecasPorEstacao }),
  );
  for (const msgZ of verificarOrcamentoZ(poses, perspectiva)) {
    erros.push({ codigo: "Z_ORCAMENTO_ESTOURO", onde: id, mensagem: msgZ });
  }

  // Diagnóstico editorial: tempo curto de leitura por estação visitada
  for (const est of estacoes) {
    const tCam = est._temposCamera;
    if (!tCam) continue;
    const palavrasEst = extrairPalavrasEstacao(est.pecas);
    if (palavrasEst < 4) continue;
    const chegadaEfetiva = (tCam.chegada ?? 0) + ((tCam.pouso ?? 0) - (tCam.chegada ?? 0)) * 0.45;
    const tempoVisivel = Math.max(0, (tCam.saida ?? dur) - chegadaEfetiva);
    const piso = +(0.5 + 0.3 * palavrasEst).toFixed(2);
    if (tempoVisivel > 0 && tempoVisivel < piso) {
      avisos.push({
        codigo: "LEITURA_CURTA",
        onde: `${id}:${est.id}`,
        mensagem: `estação "${est.id}" fica ${tempoVisivel.toFixed(2)}s visível (< ${piso}s para ${palavrasEst} palavras)`,
      });
    }
  }

  // 4. Resolve conectores + zonas + atmosfera 3D
  const conectoresResolvidos = gerarConectoresAuto(estacoes, conectoresEntrada, pernas, layout);
  const pulsoCfg = normalizarOpcao(pulso, { tamanho: 6, ciclos: 1 }, true);
  const { markup: conectoresMarkup, geos: conectoresGeo, cometas } = construirConectores(
    conectoresResolvidos,
    estacoes,
    pulsoCfg,
  );
  const zonasGeo = calcularGeometriaZonas(zonas, estacoes);
  const zonasMarkup = zonasHtml(zonasGeo, W, H, avisos);
  const limMundo = limitesDoMundo(estacoes);
  const atmoData = gerarAtmosfera3D(atmosfera, limMundo, W, H);
  const atmoMarkup = atmosferaHtml(atmoData);

  // 5. Monta estações (peças padrão ou custom embutido) e props isolando caixas de texto
  const caixasAcumuladas = [];
  const ciclosVida = [];
  const cssExtraEstacoes = [];
  const scriptsCustomEstacoes = [];

  const estacoesMarkup = estacoes
    .map((est) => {
      const c = caixaEstacao(est);
      caixasDaCena();
      const temCustom = Boolean(est.custom || est.html || est.src);
      let interno = "";

      if (temCustom) {
        const resCustom = carregarCustomEstacao(est, c, id);
        if (resCustom.css) cssExtraEstacoes.push(resCustom.css);
        if (resCustom.script) scriptsCustomEstacoes.push(resCustom.script);
        interno = `<div class="cv-est-custom" style="position:relative;width:100%;height:100%;overflow:hidden">${resCustom.html}</div>`;
      } else {
        const usarPilha = est.layout === "pilha" || est.pilha === true || (est.pilha && typeof est.pilha === "object");
        if (usarPilha) {
          const cfg = est.pilha && typeof est.pilha === "object" ? est.pilha : {};
          const pad = Number.isFinite(cfg.pad) ? cfg.pad : 44;
          const gap = Number.isFinite(cfg.gap) ? cfg.gap : 22;
          const alinhar = cfg.alinhar ?? "flex-start";
          const larguraEst = Math.max(200, c.w - pad * 2);
          const absolutas = [];
          const fluxo = [];
          for (const p of est.pecas) {
            if (["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null)) {
              absolutas.push(p);
            } else {
              fluxo.push(p);
            }
          }
          const htmlAbs = absolutas.length ? htmlDePecas(absolutas, { formato, larguraUtil: c.w - 48 }) : "";
          const htmlFluxo = fluxo.length
            ? `<div class="cv-est-pilha" style="position:absolute;inset:${pad}px;display:flex;flex-direction:column;gap:${gap}px;align-items:${alinhar}">${htmlDePecas(fluxo, { formato, larguraUtil: larguraEst })}</div>`
            : "";
          interno = `${htmlAbs}\n${htmlFluxo}`;
        } else {
          interno = htmlDePecas(est.pecas, { formato, larguraUtil: c.w - 48 });
        }
      }

      const caixasEst = caixasDaCena();
      for (const cx of caixasEst) {
        caixasAcumuladas.push({ ...cx, grupo: est.id });
      }

      const estiloMol = resolverEstiloMoldura(est);
      const molduraMarkup = estiloMol
        ? `<div class="cv-est-moldura cv-mol-${estiloMol}" data-layout-ignore></div>`
        : "";
      const usa3d = temPecaComZ(est.pecas);
      const classesEst = [
        "cv-estacao",
        usa3d ? "cv-est-3d" : "",
        !estiloMol ? "cv-est-sem-moldura" : "",
      ].filter(Boolean).join(" ");

      let conteudoFinal = `${molduraMarkup}\n${interno}`;
      if (est.aparecer) {
        const ap = est.aparecer === "no-foco"
          ? { anim: "brotar", dur: 0.7 }
          : typeof est.aparecer === "object"
            ? est.aparecer
            : { anim: "brotar", dur: 0.7 };
        const atAp = Number.isFinite(ap.at)
          ? Number(ap.at)
          : Math.max(0, +((est._temposCamera?.chegada ?? 0) - 0.12).toFixed(2));
        ciclosVida.push({
          id: c.id,
          at: atAp,
          anim: ap.anim || "brotar",
          dur: Number.isFinite(ap.dur) ? Number(ap.dur) : 0.72,
        });
        conteudoFinal = `<div class="cv-est-corpo">${conteudoFinal}</div>`;
      }

      return `
      <div class="${classesEst}" id="est-${c.id}" data-estacao="${c.id}" data-layout-allow-overflow style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;--ez:${c.z}px;--erx:${c.rx}deg;--ery:${c.ry}deg;--erz:${c.rz}deg;--foco:0;opacity:1">
        ${conteudoFinal}
      </div>`;
    })
    .join("\n");

  const { markup: propsMarkup, propsAnim } = propsHtml(props, caixasAcumuladas);
  for (const cx of caixasAcumuladas) registrarCaixa(cx);

  // 6. Opções de câmera, foco, holofote, minimapa HUD e Auto-SFX
  const driftCfg = normalizarOpcao(drift, { ampX: 5, ampY: 3, ampRot: 0.35, ciclos: 0 }, true);
  const dofCfg = normalizarOpcao(dof, { blur: 8, dim: 0.45 }, true);
  const focoDestaqueCfg = normalizarOpcao(focoDestaque, { intensidade: 1 }, true);
  const blurCfg = normalizarOpcao(motionBlur, { pico: 11 }, true);
  const mmCfg = normalizarOpcao(
    minimapa,
    { posicao: "inferior-dir", ocultarNoGeral: true, rotulo: "MAPA" },
    false,
  );

  const mmCaixa = formato === "9:16" ? { w: 184, h: 108, pad: 12 } : { w: 224, h: 126, pad: 14 };
  const mmGeo = mmCfg.ativo ? geometriaMinimapa(estacoes, conectoresGeo, mmCaixa) : null;
  const mmRuntimeData = mmGeo
    ? {
        w: mmGeo.w,
        h: mmGeo.h,
        escala: mmGeo.escala,
        offX: mmGeo.offX,
        offY: mmGeo.offY,
        minX: mmGeo.minX,
        minY: mmGeo.minY,
        ocultarNoGeral: mmCfg.ocultarNoGeral !== false,
      }
    : null;

  const fundoZ = typeof fundo === "object" && Number.isFinite(fundo?.z) ? Number(fundo.z) : -340;
  const fatorParalaxe =
    typeof fundo === "object" && Number.isFinite(fundo?.paralaxe)
      ? Math.max(0, Math.min(1, Number(fundo.paralaxe)))
      : +Math.max(0.15, Math.min(0.75, (perspectiva / (perspectiva + Math.abs(fundoZ))) * 0.55)).toFixed(3);

  const sfxExtras = gerarSfxAutoCanvas(sfxAuto, pernas, poses, cometas);

  const scriptExtra = gerarScriptCamera({
    id,
    dur,
    W,
    H,
    perspectiva,
    autoFadePassadas: autoFade,
    poses,
    pernas,
    estacoes,
    conectoresGeo,
    todasIds,
    acentoPadrao: acento,
    driftCfg,
    dofCfg,
    focoDestaqueCfg,
    blurCfg,
    fatorParalaxe,
    cometas,
    minimapaData: mmRuntimeData,
    ciclosVida,
    propsAnim,
    atmoData,
    scriptsCustomEstacoes,
  });

  const acentoTok = tokenCorRgb(acento, "cyan");

  const css = `
    #root {
      --cv-acento-rgb: var(--${acentoTok}-rgb);
    }
    .cv-bg-parallax {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .cv-bg-orbs {
      position: absolute;
      inset: -8%;
      pointer-events: none;
    }
    .cv-orb-acento {
      position: absolute;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.24), transparent 64%);
      pointer-events: none;
    }
    .cv-stage {
      position: absolute;
      inset: 0;
      perspective: ${perspectiva}px;
      perspective-origin: 50% 50%;
    }
    .cv-world {
      position: absolute;
      left: 0;
      top: 0;
      width: ${W}px;
      height: ${H}px;
      transform-style: preserve-3d;
      transform-origin: 50% 50%;
      will-change: transform;
    }
    .cv-grade {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(var(--line-rgb), 0.11) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--line-rgb), 0.11) 1px, transparent 1px),
        linear-gradient(rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.08) 1px, transparent 1px);
      background-size: 96px 96px, 96px 96px, 480px 480px, 480px 480px;
    }
    .cv-pontos {
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.34) 2px, transparent 2px);
      background-size: 64px 64px;
    }
    .cv-zona {
      position: absolute;
      border-radius: 28px;
      border: 1.5px dashed rgba(var(--zn-rgb, var(--cyan-rgb)), 0.36);
      background: rgba(var(--zn-rgb, var(--cyan-rgb)), var(--zn-op, 0.08));
      pointer-events: none;
    }
    .cv-zona-lbl {
      position: absolute;
      top: 18px;
      left: 24px;
      padding: 5px 14px;
      border-radius: 8px;
      font-family: var(--mono);
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: rgb(var(--zn-rgb, var(--cyan-rgb)));
      background: rgba(var(--bg-2-rgb), 0.78);
      border: 1px solid rgba(var(--zn-rgb, var(--cyan-rgb)), 0.38);
    }
    .cv-atmo-layer {
      position: absolute;
      inset: 0;
      transform-style: preserve-3d;
      pointer-events: none;
    }
    .cv-atmo-dot {
      position: absolute;
      border-radius: 50%;
      background: rgba(var(--atmo-rgb, var(--cyan-rgb)), 0.85);
      box-shadow: 0 0 8px rgba(var(--atmo-rgb, var(--cyan-rgb)), 0.45);
      pointer-events: none;
    }
    .cv-atmo-grid3d {
      position: absolute;
      pointer-events: none;
      background-image:
        linear-gradient(rgba(var(--atmo-rgb, var(--cyan-rgb)), 0.22) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--atmo-rgb, var(--cyan-rgb)), 0.22) 1px, transparent 1px);
      background-size: 120px 120px;
    }
    .cv-conectores {
      position: absolute;
      left: 0;
      top: 0;
      pointer-events: none;
    }
    .cv-con-rotulo-wrap {
      position: absolute;
      pointer-events: none;
    }
    .cv-con-rotulo {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 999px;
      font-family: var(--mono);
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--ink);
      background: rgba(var(--bg-2-rgb), 0.88);
      border: 1.5px solid var(--con-cor, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.75));
      box-shadow: 0 8px 24px rgba(var(--shadow-rgb), 0.55);
      white-space: nowrap;
    }
    .cv-estacao {
      position: absolute;
      transform-origin: center center;
      transform: translateZ(var(--ez, 0px)) rotateX(var(--erx, 0deg)) rotateY(var(--ery, 0deg)) rotateZ(var(--erz, 0deg));
      ${dofCfg.ativo ? "will-change: filter, opacity;" : ""}
    }
    .cv-est-3d {
      transform-style: preserve-3d;
    }
    .cv-est-3d .cv-est-corpo {
      transform-style: preserve-3d;
    }
    .cv-est-corpo {
      position: relative;
      width: 100%;
      height: 100%;
    }
    .cv-est-sem-moldura::before {
      content: "";
      position: absolute;
      inset: -24px;
      border-radius: var(--r-lg);
      background: radial-gradient(ellipse at 50% 50%, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(var(--foco, 0) * 0.08)), transparent 72%);
      pointer-events: none;
    }
    .cv-est-moldura {
      position: absolute;
      inset: 0;
      border: 1.5px solid rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(0.24 + var(--foco, 0) * 0.58));
      border-radius: var(--r-lg);
      background: rgba(var(--bg-2-rgb), 0.48);
      box-shadow:
        0 28px 64px rgba(var(--shadow-rgb), 0.45),
        0 0 calc(var(--foco, 0) * 44px) rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(var(--foco, 0) * 0.34)),
        inset 0 0 calc(var(--foco, 0) * 26px) rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(var(--foco, 0) * 0.12));
      pointer-events: none;
    }
    .cv-mol-vidro {
      /* Vidro fosco multicamada sem backdrop-filter: imune a artefatos de recorte 3D no compositor software do Chromium */
      background:
        linear-gradient(128deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.04) 26%, transparent 52%, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.08) 100%),
        radial-gradient(ellipse at 18% 12%, rgba(255, 255, 255, 0.11), transparent 56%),
        linear-gradient(155deg, rgba(var(--panel-rgb), 0.84), rgba(var(--bg-2-rgb), 0.74));
      border-width: 1.5px;
      border-color: rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(0.28 + var(--foco, 0) * 0.56));
      box-shadow:
        0 30px 72px rgba(var(--shadow-rgb), 0.54),
        inset 0 1.5px 0 rgba(255, 255, 255, 0.28),
        inset 1px 0 0 rgba(255, 255, 255, 0.12),
        inset 0 -1px 0 rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.16),
        0 0 calc(var(--foco, 0) * 42px) rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(var(--foco, 0) * 0.32));
    }
    .cv-mol-blueprint {
      border-style: dashed;
      border-radius: 10px;
      background-color: rgba(var(--bg-2-rgb), 0.56);
      background-image:
        linear-gradient(rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.08) 1px, transparent 1px);
      background-size: 32px 32px;
    }
    .cv-mol-cartao {
      border-color: rgba(var(--line-rgb), calc(0.22 + var(--foco, 0) * 0.48));
      background: rgba(var(--panel-rgb), 0.86);
      box-shadow:
        0 24px 56px rgba(var(--shadow-rgb), 0.52),
        0 0 calc(var(--foco, 0) * 32px) rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(var(--foco, 0) * 0.24));
    }
    .cv-mol-flutuante {
      border: none;
      background: radial-gradient(ellipse at 50% 50%, rgba(var(--cv-acento-rgb, var(--cyan-rgb)), calc(0.06 + var(--foco, 0) * 0.12)), transparent 74%);
      box-shadow: none;
    }
    .cv-prop {
      position: absolute;
      pointer-events: none;
      transform-origin: center center;
    }
    .cv-prop-in {
      transform-origin: center center;
    }
    .cv-minimapa {
      position: absolute;
      z-index: 40;
      padding: 10px 12px 10px;
      border-radius: 14px;
      background: rgba(var(--bg-2-rgb), 0.78);
      border: 1px solid rgba(var(--cv-acento-rgb, var(--cyan-rgb)), 0.38);
      box-shadow: 0 14px 36px rgba(var(--shadow-rgb), 0.55);
      pointer-events: none;
    }
    .cv-mm-hdr {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 6px;
    }
    .cv-mm-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgb(var(--cv-acento-rgb, var(--cyan-rgb)));
      box-shadow: 0 0 8px rgb(var(--cv-acento-rgb, var(--cyan-rgb)));
    }
    .cv-mm-lbl {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--ink-soft);
    }
    .cv-mm-svg {
      display: block;
    }${cssExtraEstacoes.length ? `\n${cssExtraEstacoes.join("\n")}` : ""}`;

  const meta = {
    layout: layoutTipo || "manual",
    preset: valoresEfetivos.preset || null,
    perspectiva,
    autoFadePassadas: autoFade,
    pernas: pernas.map((p, idx) => ({
      indice: idx + 1,
      alvo: Array.isArray(p.alvo) ? p.alvo.join(",") : (p.alvo || "manual"),
      at: +Number(p._at ?? 0).toFixed(2),
      dur: +Number(p.dur ?? (idx === 0 ? 0 : 1.15)).toFixed(2),
      zEfetivo: poses[idx]?.zEfetivo ?? 0,
    })),
    estacoes: estacoes.map((e) => ({
      id: e.id,
      chegada: e._temposCamera?.chegada ?? 0,
      pouso: e._temposCamera?.pouso ?? 0,
      saida: e._temposCamera?.saida ?? dur,
    })),
  };

  return {
    css,
    script: scriptExtra,
    sfxExtras,
    erros,
    avisos,
    meta,
    body: `
  <div id="root" class="hf-scene"${temaAttr} data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <svg width="0" height="0" aria-hidden="true" style="position:absolute">
      <defs>
        <filter id="cv-streak-${id}" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur id="cv-blur-${id}" in="SourceGraphic" stdDeviation="0 0" />
        </filter>
      </defs>
    </svg>
    ${fundoEspacialHtml(fundo)}
    <div class="cv-stage">
      <div class="cv-world" data-layout-allow-overflow>
        ${zonasMarkup}
        ${atmoMarkup}
        ${conectoresMarkup}
        ${estacoesMarkup}
        ${propsMarkup}
      </div>
    </div>
    ${minimapaHtml(mmGeo, mmCfg, formato)}
    ${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}
  </div>`,
  };
}
