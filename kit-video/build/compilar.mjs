/* ============================================================
   COMPILADOR ENXUTO DO KIT-VIDEO (16:9 e 9:16)
   - Monta cenas (`livre`, `canvas`, `custom`), transições e overlays
   - Resolve âncoras de voz (`at: "palavra#2+0.1"`) recursivamente
   - Executa guardas estáticos (erros bloqueantes vs avisos úteis)
   - Emite composição local OU pacote `.render-source/` autocontido
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

import * as cenaLivre from "../biblioteca/cenas/livre.mjs";
import * as cenaCanvas from "../biblioteca/cenas/canvas.mjs";
import * as cenaCustom from "../biblioteca/cenas/custom.mjs";

import * as trScan from "../biblioteca/transicoes/scan.mjs";
import * as trFaixa from "../biblioteca/transicoes/faixa.mjs";
import * as trCirculo from "../biblioteca/transicoes/circulo.mjs";
import * as trCortina from "../biblioteca/transicoes/cortina.mjs";
import * as trTinta from "../biblioteca/transicoes/tinta.mjs";

import * as ovCanto from "../biblioteca/overlays/canto.mjs";
import * as ovBarraProgresso from "../biblioteca/overlays/barra-progresso.mjs";
import * as ovMarca from "../biblioteca/overlays/marca.mjs";
import * as ovCarimbo from "../biblioteca/overlays/carimbo.mjs";
import * as ovFaisca from "../biblioteca/overlays/faisca.mjs";
import * as ovRabisco from "../biblioteca/overlays/rabisco.mjs";

import { cssDePecas } from "../biblioteca/pecas/index.mjs";
import { MIN_JANELA } from "../biblioteca/pecas/fim.mjs";
import { caixasDaCena, larguraDe, LINHA_TOM } from "../biblioteca/medidas.mjs";
import { codigoMotorCompartilhado, scriptDoMotor } from "./motor.mjs";

export const QUADROS = {
  "16:9": { w: 1920, h: 1080, margemX: 140, margemDir: 60, margemTopo: 100, margemFundo: 90 },
  "9:16": { w: 1080, h: 1920, margemX: 88, margemDir: 88, margemTopo: 180, margemFundo: 380 },
};

const CENAS = {
  livre: cenaLivre,
  canvas: cenaCanvas,
  custom: cenaCustom,
};

const TRANSICOES = {
  scan: trScan,
  faixa: trFaixa,
  circulo: trCirculo,
  cortina: trCortina,
  tinta: trTinta,
};

const OVERLAYS = {
  canto: ovCanto,
  "barra-progresso": ovBarraProgresso,
  marca: ovMarca,
  carimbo: ovCarimbo,
  faisca: ovFaisca,
  rabisco: ovRabisco,
};

const duracaoAudioCache = new Map();

function normalizarPalavra(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

function lerPalavrasDeArquivo(arq) {
  const parsed = JSON.parse(fs.readFileSync(arq, "utf8"));
  return Array.isArray(parsed) ? parsed : (parsed.words ?? parsed.palavras ?? []);
}

/* Aceita as três formas de declarar a transcrição:
   - `fala: [{ json, em }]`  (um arquivo por bloco de narração, `em` = atraso do bloco)
   - `fala: "caminho/fala.json"` (arquivo único, já com tempos absolutos)
   - `palavras: [{ word, start }]` (lista inline) */
function carregarPalavras(film, kitDir, erros = []) {
  const mapa = new Map();
  const lista = []; // ordem da transcrição, para casar por prefixo como antes

  const adicionar = (bruto, offset = 0) => {
    for (const item of bruto ?? []) {
      if (!item) continue;
      const raw = item.word ?? item.palavra ?? item.texto ?? item.text;
      const tempo = item.start ?? item.inicio ?? item.t;
      if (raw == null || !Number.isFinite(Number(tempo))) continue;
      const chave = normalizarPalavra(raw);
      if (!chave) continue;
      const seg = Number(tempo) + offset;
      if (!mapa.has(chave)) mapa.set(chave, []);
      mapa.get(chave).push(seg);
      lista.push({ chave, tempo: seg });
    }
  };

  const carregarArquivo = (rel, offset = 0) => {
    const arq = path.resolve(kitDir, rel);
    if (!fs.existsSync(arq)) {
      erros.push({
        codigo: "FALA_INEXISTENTE",
        onde: rel,
        mensagem: `arquivo de transcrição não existe: ${rel}`,
      });
      return;
    }
    try {
      adicionar(lerPalavrasDeArquivo(arq), offset);
    } catch (erro) {
      erros.push({
        codigo: "FALA_INVALIDA",
        onde: rel,
        mensagem: `transcrição ilegível (${rel}): ${erro.message}`,
      });
    }
  };

  if (Array.isArray(film.palavras)) {
    adicionar(film.palavras);
  } else if (Array.isArray(film.fala)) {
    for (const bloco of film.fala) {
      if (!bloco?.json) continue;
      carregarArquivo(bloco.json, Number(bloco.em) || 0);
    }
  } else if (typeof film.fala === "string" && film.fala.trim()) {
    carregarArquivo(film.fala);
  }

  for (const tempos of mapa.values()) tempos.sort((a, b) => a - b);
  Object.defineProperty(mapa, "lista", { value: lista, enumerable: false });
  return mapa;
}

export function resolverTempoAncora(valor, mapaPalavras, offsetCena = 0) {
  if (valor === null || valor === undefined) return { ok: true, valor };
  if (typeof valor === "number") {
    return Number.isFinite(valor)
      ? { ok: true, valor: +valor.toFixed(2) }
      : { ok: false, motivo: `tempo numérico inválido (${valor})` };
  }
  if (typeof valor !== "string") return { ok: true, valor };

  const txt = valor.trim();
  if (!txt) return { ok: true, valor: null };
  if (/^[+-]?\d+(?:\.\d+)?$/.test(txt)) {
    return { ok: true, valor: +Number(txt).toFixed(2) };
  }

  // Formato: palavra[#ocorrencia][+/-deslocamento]
  const m = /^([^#+\-\s]+)(?:#(\d+))?([+-]\d+(?:\.\d+)?)?$/.exec(txt);
  if (!m) {
    return { ok: false, motivo: `âncora "${txt}" com formato inválido` };
  }

  const chave = normalizarPalavra(m[1]);
  const indice = m[2] ? Math.max(1, Number(m[2])) - 1 : 0;
  const delta = m[3] ? Number(m[3]) : 0;
  let lista = mapaPalavras.get(chave);
  // se não existe a palavra exata, aceita começo de palavra ("transform" → "transformação")
  if (!lista || lista.length <= indice) {
    const aproximadas = (mapaPalavras.lista ?? [])
      .filter((w) => w.chave.startsWith(chave))
      .map((w) => w.tempo)
      .sort((a, b) => a - b);
    if (aproximadas.length > indice) lista = aproximadas;
  }
  if (!lista || lista.length <= indice) {
    return { ok: false, motivo: `palavra "${txt}" não encontrada na transcrição` };
  }

  let seg = lista[indice] + delta - offsetCena;
  if (seg > -0.05 && seg < 0) seg = 0;
  return { ok: true, valor: +seg.toFixed(2) };
}

const CHAVES_TEMPO = new Set(["at", "at2", "marcaAt"]);

function resolverAncorasRecursivo(no, mapaPalavras, offsetCena, erros, contexto, dentroDeT = false) {
  if (Array.isArray(no)) {
    return no.map((item, idx) =>
      resolverAncorasRecursivo(item, mapaPalavras, offsetCena, erros, `${contexto}[${idx}]`, false),
    );
  }
  if (!no || typeof no !== "object") return no;

  const copia = {};
  for (const [k, v] of Object.entries(no)) {
    // dentro de `t` toda string é um tempo da peça (artefato, estudio, sala, fusao...)
    const ehTempo = CHAVES_TEMPO.has(k) || dentroDeT;
    if (ehTempo && typeof v === "string") {
      const res = resolverTempoAncora(v, mapaPalavras, offsetCena);
      if (!res.ok) {
        erros.push({ codigo: "ANCORA_NAO_RESOLVIDA", onde: `${contexto}.${k}`, mensagem: res.motivo });
        copia[k] = v;
      } else {
        copia[k] = res.valor;
      }
      continue;
    }

    const objetoDeTempos = k === "t" && v && typeof v === "object" && !Array.isArray(v);
    copia[k] = resolverAncorasRecursivo(
      v,
      mapaPalavras,
      offsetCena,
      erros,
      `${contexto}.${k}`,
      objetoDeTempos ? true : dentroDeT,
    );
  }
  return copia;
}

function medirDuracaoAudio(arquivoAbs) {
  if (duracaoAudioCache.has(arquivoAbs)) return duracaoAudioCache.get(arquivoAbs);
  if (!fs.existsSync(arquivoAbs)) return 1.5;
  try {
    const res = spawnSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", arquivoAbs],
      { encoding: "utf8", timeout: 5000 },
    );
    const val = Number.parseFloat(String(res.stdout ?? "").trim());
    if (Number.isFinite(val) && val > 0) {
      const rounded = +val.toFixed(2);
      duracaoAudioCache.set(arquivoAbs, rounded);
      return rounded;
    }
  } catch {
    // fallback silencioso
  }
  return 1.5;
}

function criarTemplateHtml({ id, dur, W, H, transparent = false, herdarEstilos = true, css = "", body = "", scriptExtra = "" }) {
  const estiloRaiz = transparent
    ? `    #root {
      position: absolute;
      inset: 0;
      background: transparent;
    }`
    : `    #root {
      position: absolute;
      inset: 0;
      overflow: hidden;
      background-color: var(--bg);
      background-image:
        radial-gradient(1000px 620px at 82% 4%, rgba(var(--cyan-rgb), 0.13), transparent 62%),
        radial-gradient(980px 720px at 8% 96%, rgba(var(--blue-rgb), 0.20), transparent 64%),
        linear-gradient(rgba(var(--line-rgb), 0.05) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--line-rgb), 0.05) 1px, transparent 1px);
      background-size: auto, auto, 80px 80px, 80px 80px;
      font-family: var(--body);
      color: var(--ink);
    }`;

  const linkCss = herdarEstilos ? `  <link rel="stylesheet" href="assets/film.css" />\n` : "";
  const motor = scriptDoMotor({ id, dur, W, H, scriptExtra });

  return `<template>
${linkCss}  <style>
${estiloRaiz}
${css}
  </style>
${body}
  <script>
${motor}
</script>
</template>
`;
}

function extrairAssetsDeHtml(html) {
  const encontrados = new Set();
  const reAttr = /\b(?:src|href)=["']([^"']+)["']/gi;
  for (const m of html.matchAll(reAttr)) {
    const val = m[1].trim();
    if (!val || /^(?:https?:|data:|#|mailto:|tel:)/i.test(val)) continue;
    encontrados.add(val.split(/[?#]/)[0]);
  }
  const reUrl = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
  for (const m of html.matchAll(reUrl)) {
    const val = m[1].trim();
    if (!val || /^(?:https?:|data:|#)/i.test(val)) continue;
    encontrados.add(val.split(/[?#]/)[0]);
  }
  return [...encontrados];
}

function coletarAssetsTransitivos(htmls, kitDir) {
  const visitados = new Set();
  const fila = [];

  for (const html of htmls) {
    for (const ref of extrairAssetsDeHtml(html)) {
      if (!ref.startsWith("compositions/")) fila.push({ rel: ref, baseDir: kitDir });
    }
  }

  while (fila.length > 0) {
    const { rel, baseDir } = fila.shift();
    const abs = path.resolve(baseDir, rel);
    const normRel = path.relative(kitDir, abs).split(path.sep).join("/");
    if (!normRel || normRel.startsWith("..") || visitados.has(normRel)) continue;
    visitados.add(normRel);

    if (normRel.toLowerCase().endsWith(".css") && fs.existsSync(abs)) {
      const cssTxt = fs.readFileSync(abs, "utf8");
      const cssDir = path.dirname(abs);
      for (const m of cssTxt.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
        const sub = m[1].trim().split(/[?#]/)[0];
        if (!sub || /^(?:https?:|data:|#)/i.test(sub)) continue;
        fila.push({ rel: sub, baseDir: cssDir });
      }
    }
  }

  return [...visitados].sort();
}

function auditarHtmlComposicao({ id, dur, html, bloco, erros, avisos }) {
  // 1. Âncoras não resolvidas e tempos fora da duração
  const reAt = /<([a-zA-Z0-9-]+)\b([^>]*)\bdata-at(2?)="([^"]+)"([^>]*)>/g;
  const temposEntrada = [];

  for (const m of html.matchAll(reAt)) {
    const attrsFull = `${m[2]} ${m[5]}`;
    const ehAt2 = m[3] === "2";
    const val = m[4].trim();
    const numVal = Number(val);
    const animMatch = attrsFull.match(new RegExp(`data-anim${ehAt2 ? "2" : ""}="([^"]+)"`));
    const anim = animMatch ? animMatch[1] : "rise";

    if (!Number.isFinite(numVal)) {
      erros.push({
        codigo: "ANCORA_NAO_RESOLVIDA",
        onde: id,
        mensagem: `data-at${ehAt2 ? "2" : ""}="${val}" não foi resolvido para segundos`,
      });
      continue;
    }

    if (numVal < -0.03 || numVal > dur - 0.03) {
      erros.push({
        codigo: "TEMPO_FORA_DA_CENA",
        onde: id,
        mensagem: `data-at${ehAt2 ? "2" : ""}="${numVal}" está fora da janela da cena (0..${dur}s)`,
      });
    } else if (
      bloco &&
      !ehAt2 &&
      dur >= 2.2 &&
      numVal > dur - 1.0 &&
      !["fadeOut", "pulso", "onda", "ondaCampo", "transparenta"].includes(anim)
    ) {
      avisos.push({
        codigo: "ENTRADA_TARDIA",
        onde: id,
        mensagem: `elemento entra em ${numVal}s numa cena de ${dur}s (menos de 1,0s antes do corte)`,
      });
    }

    if (!ehAt2) temposEntrada.push(numVal);

    // 2. Conflito de CSS transform inline no mesmo elemento animado por GSAP
    const styleMatch = attrsFull.match(/\bstyle="([^"]*)"/i);
    if (styleMatch && /(?:^|;)\s*transform\s*:/i.test(styleMatch[1])) {
      erros.push({
        codigo: "CONFLITO_CSS_GSAP_TRANSFORM",
        onde: id,
        mensagem: `elemento <${m[1]}> combina CSS transform inline com animação GSAP (${anim}) — use data-rot ou wrapper`,
      });
    }
  }

  // 3. Ritmo da cena (vazio inicial / cauda longa em cenas `livre`)
  if (bloco === "livre" && temposEntrada.length > 0) {
    const unicos = [...new Set(temposEntrada)].sort((a, b) => a - b);
    const primeiro = unicos[0];
    const segundo = unicos.find((v) => v > primeiro + 0.05);
    const ultimo = unicos[unicos.length - 1];
    if (segundo !== undefined && segundo - primeiro > 1.2) {
      avisos.push({
        codigo: "COMECO_VAZIO",
        onde: id,
        mensagem: `distância de ${(segundo - primeiro).toFixed(2)}s entre a 1ª e a 2ª entrada`,
      });
    }
    if (dur - ultimo > 4.2 && !html.includes('class="fm"')) {
      avisos.push({
        codigo: "CAUDA_LONGA",
        onde: id,
        mensagem: `última entrada em ${ultimo}s deixa ${(dur - ultimo).toFixed(1)}s sem novas entradas`,
      });
    }
  }
}

function caixaAlturaEstimada(cx) {
  if (cx.linhas && cx.linhas > 0) {
    return cx.linhas * cx.tamanho * (cx.lh || 0.92);
  }
  const wDisp = cx.w ?? Math.max(cx.larguraTexto || 400, 1);
  const numLinhas = cx.w ? Math.max(1, Math.ceil((cx.larguraTexto || 0) / Math.max(1, wDisp))) : 1;
  return numLinhas * cx.tamanho * (cx.lh || LINHA_TOM.body);
}

function auditarCaixasTexto({ id, caixas, W, margemDir, estacoesMap, avisos }) {
  // Estouro horizontal
  for (const cx of caixas) {
    const limiteW = cx.grupo && estacoesMap.has(cx.grupo)
      ? estacoesMap.get(cx.grupo).w - 24
      : W - margemDir;
    const larguraReal = cx.w != null && cx.peca === "texto" ? cx.w : (cx.larguraTexto ?? 0);
    if (cx.x + larguraReal > limiteW + 6) {
      avisos.push({
        codigo: "ESTOURO_HORIZONTAL",
        onde: cx.grupo ? `${id}/${cx.grupo}` : id,
        mensagem: `${cx.peca} "${cx.texto.slice(0, 36)}" alcança ${Math.round(cx.x + larguraReal)}px (limite útil ${Math.round(limiteW)}px)`,
      });
    }
  }

  // Sobreposição no mesmo grupo
  const porGrupo = new Map();
  for (const cx of caixas) {
    const chave = cx.grupo || "__cena__";
    if (!porGrupo.has(chave)) porGrupo.set(chave, []);
    porGrupo.get(chave).push(cx);
  }

  for (const [grupo, lista] of porGrupo.entries()) {
    for (let i = 0; i < lista.length; i += 1) {
      const a = lista[i];
      const ax1 = a.x;
      const ax2 = a.x + (a.w != null && a.peca === "texto" ? a.w : (a.larguraTexto ?? 0));
      const ay1 = a.y;
      const ay2 = a.y + caixaAlturaEstimada(a);

      for (let j = i + 1; j < lista.length; j += 1) {
        const b = lista[j];
        const bx1 = b.x;
        const bx2 = b.x + (b.w != null && b.peca === "texto" ? b.w : (b.larguraTexto ?? 0));
        const by1 = b.y;
        const by2 = b.y + caixaAlturaEstimada(b);

        const sobreX = Math.min(ax2, bx2) - Math.max(ax1, bx1);
        const sobreY = Math.min(ay2, by2) - Math.max(ay1, by1);
        if (sobreX > 8 && sobreY > 8) {
          avisos.push({
            codigo: "SOBREPOSICAO_TEXTO",
            onde: grupo === "__cena__" ? id : `${id}/${grupo}`,
            mensagem: `${a.peca} "${a.texto.slice(0, 26)}" pode colidir com ${b.peca} "${b.texto.slice(0, 26)}" (${Math.round(sobreX)}×${Math.round(sobreY)}px)`,
          });
        }
      }
    }
  }
}

function auditarTruncamentoPecas(pecas, id, avisos) {
  if (!Array.isArray(pecas)) return;
  for (const p of pecas) {
    if (!p || typeof p !== "object") continue;
    if (p.tipo === "prompt" && p.texto) {
      const w = Number(p.w ?? 880);
      const util = Math.max(120, w - (p.enviar === false ? 130 : 210));
      const est = larguraDe(String(p.texto), "mono", 28, 0);
      if (est > util) {
        avisos.push({
          codigo: "TRUNCAMENTO_PROMPT",
          onde: id,
          mensagem: `prompt "${String(p.texto).slice(0, 36)}" (~${Math.round(est)}px) pode cortar na caixa útil de ${util}px`,
        });
      }
    }
    if (p.tipo === "terminal" && Array.isArray(p.linhas)) {
      const w = Number(p.w ?? 780);
      const fonte = Number(p.fonte ?? 28);
      const util = Math.max(160, w - 96);
      for (const l of p.linhas) {
        if (!l?.texto) continue;
        const est = larguraDe(String(l.texto), "mono", fonte, 0);
        if (est > util) {
          avisos.push({
            codigo: "TRUNCAMENTO_TERMINAL",
            onde: id,
            mensagem: `linha de terminal "${String(l.texto).slice(0, 36)}" (~${Math.round(est)}px) pode cortar na largura útil de ${util}px`,
          });
        }
      }
    }
    if (Array.isArray(p.pecas)) auditarTruncamentoPecas(p.pecas, id, avisos);
    if (p.esquerda?.pecas) auditarTruncamentoPecas(p.esquerda.pecas, id, avisos);
    if (p.direita?.pecas) auditarTruncamentoPecas(p.direita.pecas, id, avisos);
  }
}

function contemFim(pecas = []) {
  return Array.isArray(pecas) && pecas.some((p) => p?.tipo === "fim");
}

function prepararPecasComFim(pecas, dur, formato) {
  return pecas.map((p) => {
    if (p?.tipo === "fim") {
      return { ...p, janela: p.janela ?? dur, formato: p.formato ?? formato };
    }
    return p;
  });
}

export function compilarFilme(film, { kitDir = process.cwd(), verificarAssets = true } = {}) {
  if (!film || !Array.isArray(film.cenas) || film.cenas.length === 0) {
    throw new Error("Montagem inválida: informe ao menos uma cena em `cenas`");
  }

  const formato = QUADROS[film.formato] ? film.formato : "16:9";
  const quadro = QUADROS[formato];
  const { w: W, h: H } = quadro;
  const fps = Number.isFinite(Number(film.fps)) ? Math.round(Number(film.fps)) : 30;
  const slug = String(film.slug || "episodio").trim();
  const titulo = String(film.titulo || slug);

  const erros = [];
  const avisos = [];
  const mapaPalavras = carregarPalavras(film, kitDir, erros);
  const composicoes = new Map();
  const itensTimeline = [];
  const sfxAutomaticos = [];

  let cursor = 0;

  // 1. Cenas
  for (let i = 0; i < film.cenas.length; i += 1) {
    const cenaRaw = film.cenas[i];
    const id = `s${String(i + 1).padStart(2, "0")}`;
    const bloco = cenaRaw.bloco || "livre";
    const modCena = CENAS[bloco];
    if (!modCena) {
      throw new Error(`Cena "${id}": bloco "${bloco}" não existe (use: ${Object.keys(CENAS).join(", ")})`);
    }

    let dur = Number(cenaRaw.dur);
    if (!Number.isFinite(dur) || dur <= 0) {
      throw new Error(`Cena "${id}": informe uma duração positiva em "dur"`);
    }

    // Estica cena com cartão final para o mínimo de leitura (MIN_JANELA)
    if (bloco === "livre" && contemFim(cenaRaw.valores?.pecas) && dur < MIN_JANELA && !cenaRaw.forcarDur) {
      dur = MIN_JANELA;
    }

    const start = +cursor.toFixed(2);
    let valores = resolverAncorasRecursivo(cenaRaw.valores ?? {}, mapaPalavras, start, erros, id);
    if (bloco === "livre" && contemFim(valores.pecas)) {
      valores = { ...valores, pecas: prepararPecasComFim(valores.pecas, dur, formato) };
    }

    // Limpa filas acumuladas antes de montar a cena
    caixasDaCena();
    cssDePecas();

    const prevCwd = process.cwd();
    let saida;
    try {
      if (bloco === "custom" && path.resolve(prevCwd) !== path.resolve(kitDir)) {
        process.chdir(kitDir);
      }
      saida = modCena.montar({ id, dur, valores, formato });
    } finally {
      if (process.cwd() !== prevCwd) process.chdir(prevCwd);
    }

    const cssPecas = cssDePecas();
    const caixas = caixasDaCena();

    const html = saida.rawTemplate
      ? saida.rawTemplate
      : criarTemplateHtml({
          id,
          dur,
          W,
          H,
          transparent: Boolean(saida.transparent),
          herdarEstilos: saida.herdarEstilos !== false,
          css: [cssPecas, saida.css || ""].filter(Boolean).join("\n"),
          body: saida.body || "",
          scriptExtra: saida.script || "",
        });

    // Coleta sons automáticos de marcas em títulos (`data-marca-som`)
    for (const m of html.matchAll(/data-at="([\d.]+)"[^>]*data-marca-som="([^"]+)"[^>]*data-marca-vol="([\d.]+)"/g)) {
      const som = m[2];
      if (som && som !== "0") {
        sfxAutomaticos.push({
          src: som,
          start: +(start + Number(m[1])).toFixed(2),
          vol: Number(m[3]) || 0.14,
        });
      }
    }

    auditarHtmlComposicao({ id, dur, html, bloco, erros, avisos });

    const estacoesMap = new Map();
    if (bloco === "canvas" && Array.isArray(valores.estacoes)) {
      for (const est of valores.estacoes) {
        if (est?.id) estacoesMap.set(est.id, { w: Number(est.w ?? 1200), h: Number(est.h ?? 680) });
      }
    }
    auditarCaixasTexto({ id, caixas, W, margemDir: quadro.margemDir, estacoesMap, avisos });
    if (bloco === "livre") auditarTruncamentoPecas(valores.pecas, id, avisos);
    if (bloco === "canvas" && Array.isArray(valores.estacoes)) {
      for (const est of valores.estacoes) auditarTruncamentoPecas(est.pecas, `${id}/${est.id}`, avisos);
    }

    composicoes.set(`compositions/${id}.html`, html);
    itensTimeline.push({ id, src: `compositions/${id}.html`, start, dur, trackIndex: 1 });
    cursor += dur;
  }

  const durTotal = +cursor.toFixed(2);

  // 2. Transições
  const transicoes = Array.isArray(film.transicoes) ? film.transicoes : [];
  for (let i = 0; i < transicoes.length; i += 1) {
    const t = transicoes[i];
    const id = `t${String(i + 1).padStart(2, "0")}`;
    const mod = TRANSICOES[t.nome];
    if (!mod) {
      throw new Error(`Transição "${id}": nome "${t.nome}" não existe (use: ${Object.keys(TRANSICOES).join(", ")})`);
    }
    const resEm = resolverTempoAncora(t.em, mapaPalavras, 0);
    if (!resEm.ok || resEm.valor == null) {
      erros.push({ codigo: "ANCORA_NAO_RESOLVIDA", onde: id, mensagem: resEm.motivo || "campo `em` inválido" });
      continue;
    }
    const dur = Number(t.dur ?? 0.6);
    const saida = mod.montar({ id, dur, valores: t.valores ?? {}, formato });
    const html = criarTemplateHtml({
      id,
      dur,
      W,
      H,
      transparent: true,
      css: saida.css || "",
      body: saida.body || "",
      scriptExtra: saida.script || "",
    });
    auditarHtmlComposicao({ id, dur, html, bloco: null, erros, avisos });
    composicoes.set(`compositions/${id}.html`, html);
    itensTimeline.push({ id, src: `compositions/${id}.html`, start: resEm.valor, dur, trackIndex: 6 });
  }

  // 3. Overlays
  const overlays = Array.isArray(film.overlays) ? film.overlays : [];
  for (let i = 0; i < overlays.length; i += 1) {
    const o = overlays[i];
    const id = `o${String(i + 1).padStart(2, "0")}`;
    const mod = OVERLAYS[o.nome];
    if (!mod) {
      throw new Error(`Overlay "${id}": nome "${o.nome}" não existe (use: ${Object.keys(OVERLAYS).join(", ")})`);
    }
    const resEm = resolverTempoAncora(o.em, mapaPalavras, 0);
    if (!resEm.ok || resEm.valor == null) {
      erros.push({ codigo: "ANCORA_NAO_RESOLVIDA", onde: id, mensagem: resEm.motivo || "campo `em` inválido" });
      continue;
    }
    const dur = Number(o.dur ?? 2.4);
    const aceitas = new Set([
      ...(mod.contrato?.obrigatorios || []),
      ...(mod.contrato?.opcionais || []),
    ]);
    if (aceitas.size > 0 && o.valores) {
      for (const chave of Object.keys(o.valores)) {
        if (!aceitas.has(chave)) {
          console.warn(
            `[overlay] ${id} (${o.nome}): prop "${chave}" ignorada — aceitas: ${[...aceitas].join(", ")}`,
          );
        }
      }
    }
    const saida = mod.montar({ id, dur, valores: o.valores ?? {}, formato });
    const html = criarTemplateHtml({
      id,
      dur,
      W,
      H,
      transparent: true,
      css: saida.css || "",
      body: saida.body || "",
      scriptExtra: saida.script || "",
    });
    auditarHtmlComposicao({ id, dur, html, bloco: null, erros, avisos });
    composicoes.set(`compositions/${id}.html`, html);
    itensTimeline.push({ id, src: `compositions/${id}.html`, start: resEm.valor, dur, trackIndex: 7 });
  }

  // 4. Áudios (voz / trilha / SFX)
  const audioTags = [];
  const audioFiles = new Set();

  const audiosPrincipais = Array.isArray(film.audio) ? film.audio : [];
  for (let i = 0; i < audiosPrincipais.length; i += 1) {
    const a = audiosPrincipais[i];
    if (!a?.src) continue;
    const resStart = resolverTempoAncora(a.start ?? 0, mapaPalavras, 0);
    if (!resStart.ok) {
      erros.push({ codigo: "ANCORA_NAO_RESOLVIDA", onde: a.id || `audio-${i + 1}`, mensagem: resStart.motivo });
      continue;
    }
    const durAudio = Number.isFinite(Number(a.dur))
      ? Number(a.dur)
      : medirDuracaoAudio(path.resolve(kitDir, a.src));
    const vol = a.vol ?? 1;
    const lane = a.lane ?? (i + 2);
    audioFiles.add(a.src);
    audioTags.push(
      `    <audio id="${a.id || `audio-${i + 1}`}" class="clip" src="${a.src}" data-start="${Number(resStart.valor ?? 0).toFixed(2)}" data-duration="${durAudio.toFixed(2)}" data-volume="${vol}" data-track-index="${lane}"></audio>`,
    );
  }

  const sfxLista = [...(Array.isArray(film.sfx) ? film.sfx : []), ...sfxAutomaticos];
  for (let i = 0; i < sfxLista.length; i += 1) {
    const fx = sfxLista[i];
    if (!fx?.src) continue;
    const resStart = resolverTempoAncora(fx.start ?? 0, mapaPalavras, 0);
    if (!resStart.ok) {
      erros.push({ codigo: "ANCORA_NAO_RESOLVIDA", onde: `fx-${i + 1}`, mensagem: resStart.motivo });
      continue;
    }
    const durFx = Number.isFinite(Number(fx.dur))
      ? Number(fx.dur)
      : medirDuracaoAudio(path.resolve(kitDir, fx.src));
    const vol = fx.vol ?? 0.3;
    const fxId = `fx-${String(i + 1).padStart(2, "0")}`;
    audioFiles.add(fx.src);
    audioTags.push(
      `    <audio id="${fxId}" class="clip" src="${fx.src}" data-start="${Number(resStart.valor ?? 0).toFixed(2)}" data-duration="${durFx.toFixed(2)}" data-volume="${vol}" data-track-index="${20 + i}"></audio>`,
    );
  }

  // 5. HTML principal (index.html)
  const divsComposicao = itensTimeline
    .map(
      (item) => `      <div
        id="${item.id}"
        data-composition-id="${item.id}"
        data-composition-src="${item.src}"
        data-start="${item.start.toFixed(2)}"
        data-duration="${item.dur.toFixed(2)}"
        data-track-index="${item.trackIndex}"
        data-track-kind="graphics"
        data-width="${W}"
        data-height="${H}"
      ></div>`,
    )
    .join("\n");

  const wmPos = formato === "9:16" ? "right:34px;top:64px" : "right:54px;bottom:46px";
  const wmHtml = film.watermark
    ? `\n      <div id="wm"><img src="${typeof film.watermark === "string" ? film.watermark : "assets/logomarca.png"}" alt="" /></div>`
    : "";

  const indexHtml = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <title>${titulo}</title>
    <link rel="stylesheet" href="assets/film.css" />
    <script src="assets/lib/gsap.min.js"></script>
    <script src="assets/lib/kit-motor.js"></script>
    <style>
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: var(--bg); }
      #root { position: relative; width: 100%; height: 100%; overflow: hidden; }
      #wm { position: absolute; ${wmPos}; width: 84px; height: 84px; opacity: 0.4; z-index: 900; pointer-events: none; }
      #wm img { width: 100%; height: 100%; object-fit: contain; }
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="${durTotal.toFixed(2)}"
      data-fps="${fps}"
      data-width="${W}"
      data-height="${H}"
    >
${divsComposicao}${wmHtml}
${audioTags.length ? `\n${audioTags.join("\n")}\n` : ""}
    </div>
    <script>
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`;

  // 6. Coleta e validação de assets locais referenciados
  const todosHtmls = [indexHtml, ...composicoes.values()];
  const assetsReferenciados = coletarAssetsTransitivos(todosHtmls, kitDir);

  if (verificarAssets) {
    for (const rel of assetsReferenciados) {
      if (rel === "assets/lib/kit-motor.js") continue;
      const abs = path.resolve(kitDir, rel);
      if (!fs.existsSync(abs)) {
        erros.push({
          codigo: "ASSET_INEXISTENTE",
          onde: rel,
          mensagem: `arquivo local referenciado não existe: ${rel}`,
        });
      }
    }
  }

  const mode = film.mode === "short" || film.mode === "long"
    ? film.mode
    : formato === "9:16" || durTotal <= 185
      ? "short"
      : "long";

  const manifest = {
    version: 1,
    slug,
    mode,
    compositionEntry: "index.html",
    outputFileName: `${slug}.mp4`,
    audioFiles: [...audioFiles],
    quality: film.quality || "looks",
    workers: 4,
    fps,
    crf: Number.isFinite(Number(film.crf)) ? Math.round(Number(film.crf)) : 23,
  };

  return {
    slug,
    titulo,
    formato,
    W,
    H,
    fps,
    durTotal,
    indexHtml,
    composicoes,
    assetsReferenciados,
    audioFiles: [...audioFiles],
    manifest,
    erros,
    avisos,
  };
}

export function gravarBuild(resultado, { kitDir = process.cwd(), outDir = kitDir, renderSource = false, slug = null } = {}) {
  const destDir = path.resolve(outDir);
  const compDir = path.join(destDir, "compositions");
  fs.mkdirSync(compDir, { recursive: true });

  // Limpa composições órfãs de builds anteriores para evitar falsos erros no lint/check
  const esperados = new Set([...resultado.composicoes.keys()].map((k) => path.basename(k)));
  for (const existing of fs.readdirSync(compDir)) {
    if (existing.endsWith(".html") && !esperados.has(existing)) {
      fs.rmSync(path.join(compDir, existing), { force: true });
    }
  }

  fs.writeFileSync(path.join(destDir, "index.html"), resultado.indexHtml, "utf8");
  const motorPath = path.join(destDir, "assets", "lib", "kit-motor.js");
  fs.mkdirSync(path.dirname(motorPath), { recursive: true });
  fs.writeFileSync(motorPath, codigoMotorCompartilhado(), "utf8");
  for (const [relPath, html] of resultado.composicoes.entries()) {
    const abs = path.join(destDir, relPath);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, html, "utf8");
  }

  let assetsCopiados = 0;
  if (renderSource) {
    for (const rel of resultado.assetsReferenciados) {
      if (rel === "assets/lib/kit-motor.js") {
        assetsCopiados += 1;
        continue;
      }
      const srcAbs = path.resolve(kitDir, rel);
      const dstAbs = path.resolve(destDir, rel);
      if (!fs.existsSync(srcAbs)) continue;
      if (srcAbs === dstAbs) continue;
      fs.mkdirSync(path.dirname(dstAbs), { recursive: true });
      fs.copyFileSync(srcAbs, dstAbs);
      assetsCopiados += 1;
    }

    const manifestFinal = {
      ...resultado.manifest,
      slug: slug || resultado.manifest.slug,
      outputFileName: `${slug || resultado.manifest.slug}.mp4`,
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(
      path.join(destDir, "manifest.json"),
      `${JSON.stringify(manifestFinal, null, 2)}\n`,
      "utf8",
    );
  }

  return {
    outDir: destDir,
    composicoesGravadas: resultado.composicoes.size,
    assetsCopiados,
  };
}
