/* ============================================================
   COMPILADOR — KIT-VIDEO v3 (`motor/compilar.mjs`)
   Compila uma montagem `.mjs` em:
     - `indexHtml` (HyperFrames raiz, faixa única `captions`, SFX sem colisão)
     - `composicoes` (Map<id, htmlTemplate>)
     - `arquivosExternos` (Map<relPath, absPath> — ex.: trilha mixada em `/tmp`)
     - `mapa` (timeline, estações `@chegada`/`@pouso`/`@saida`, âncoras, rabiscos)
     - `avisos` e `erros`
   Recursos v3 incluídos:
     - Resolução recursiva de âncoras de palavra dentro de peças compostas
     - Medição automática de `alvo` em overlays `rabisco` (estático + DOM headless)
     - Injeção automática de palavras em `legenda`
     - Janela mínima de cartão final (`fim` / `MIN_JANELA`)
     - Mixagem LUFS + ducking de `trilha` via `biblioteca/trilha.mjs`
     - Duração real de clipes de áudio/SFX via `ffprobe` (evita `clip_media_fit`)
     - Geração automática de `biblioteca/CATALOGO.md`
   ============================================================ */

import fs from "node:fs";
import path from "node:path";

import * as cenaLivre from "../biblioteca/cenas/livre.mjs";
import * as cenaCanvas from "../biblioteca/cenas/canvas.mjs";
import * as cenaCustom from "../biblioteca/cenas/custom.mjs";
import { QUADROS } from "../biblioteca/cenas/canvas-math.mjs";

import * as trScan from "../biblioteca/transicoes/scan.mjs";
import * as trTinta from "../biblioteca/transicoes/tinta.mjs";
import * as trCirculo from "../biblioteca/transicoes/circulo.mjs";
import * as trFaixa from "../biblioteca/transicoes/faixa.mjs";
import * as trCortina from "../biblioteca/transicoes/cortina.mjs";
import * as trChicote from "../biblioteca/transicoes/chicote.mjs";
import * as trExplosaoForma from "../biblioteca/transicoes/explosao-forma.mjs";
import * as trFitaCorte from "../biblioteca/transicoes/fita-corte.mjs";
import * as trZoomCorte from "../biblioteca/transicoes/zoom-corte.mjs";
import * as trFlashLuz from "../biblioteca/transicoes/flash-luz.mjs";
import * as trRasgo from "../biblioteca/transicoes/rasgo.mjs";
import * as trPersiana from "../biblioteca/transicoes/persiana.mjs";
import * as trFlashTema from "../biblioteca/transicoes/flash-tema.mjs";

import * as ovBarraProgresso from "../biblioteca/overlays/barra-progresso.mjs";
import * as ovCanto from "../biblioteca/overlays/canto.mjs";
import * as ovMarca from "../biblioteca/overlays/marca.mjs";
import * as ovCarimbo from "../biblioteca/overlays/carimbo.mjs";
import * as ovRabisco from "../biblioteca/overlays/rabisco.mjs";
import * as ovFaisca from "../biblioteca/overlays/faisca.mjs";
import * as ovLegenda from "../biblioteca/overlays/legenda.mjs";
import * as ovCinemaLook from "../biblioteca/overlays/cinema-look.mjs";
import * as ovTrilhaCapitulos from "../biblioteca/overlays/trilha-capitulos.mjs";

import { PECAS, cssDePecas, scriptsDePecas } from "../biblioteca/pecas/index.mjs";
import { MIN_JANELA } from "../biblioteca/pecas/fim.mjs";
import { caixasDaCena } from "../biblioteca/medidas.mjs";
import { prepararTrilhaMixada, medirDuracaoFaixa } from "../biblioteca/trilha.mjs";
import { efeito } from "../biblioteca/som.mjs";
import { garantirSfxPadrao } from "../ferramentas/auditar.mjs";

import { envolverComposicao, gerarIndexHtml } from "./motor.mjs";
import { normalizarAlvo, tentarMedirPecaEstatica, medirAlvoNoDom } from "./medir-alvo.mjs";

export const CENAS = {
  livre: cenaLivre,
  canvas: cenaCanvas,
  custom: cenaCustom,
};

export const TRANSICOES = {
  scan: trScan,
  tinta: trTinta,
  circulo: trCirculo,
  faixa: trFaixa,
  cortina: trCortina,
  chicote: trChicote,
  "explosao-forma": trExplosaoForma,
  "fita-corte": trFitaCorte,
  "zoom-corte": trZoomCorte,
  "flash-luz": trFlashLuz,
  rasgo: trRasgo,
  persiana: trPersiana,
  "flash-tema": trFlashTema,
};

export const OVERLAYS = {
  "barra-progresso": ovBarraProgresso,
  canto: ovCanto,
  marca: ovMarca,
  carimbo: ovCarimbo,
  rabisco: ovRabisco,
  faisca: ovFaisca,
  legenda: ovLegenda,
  "cinema-look": ovCinemaLook,
  "trilha-capitulos": ovTrilhaCapitulos,
};

const CHAVES_TEMPO_CENA = new Set(["at", "at2", "marcaAt"]);
const TOKENS_RESERVADOS_TEMPO = new Set(["no-foco"]);

function clonarProfundo(valor) {
  if (valor === null || typeof valor !== "object") return valor;
  if (Array.isArray(valor)) return valor.map(clonarProfundo);
  const out = {};
  for (const [k, v] of Object.entries(valor)) {
    out[k] = clonarProfundo(v);
  }
  return out;
}

function limparPalavra(raw) {
  return String(raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^[.,!?;:()[\]"'«»“”‘’—–…]+|[.,!?;:()[\]"'«»“”‘’—–…]+$/g, "");
}

function semAcentos(s) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Carrega e mescla todas as palavras alinhadas de `film.fala` e `film.palavras`.
 */
export function carregarPalavrasFala(film, kitDir = process.cwd()) {
  const palavras = [];

  if (Array.isArray(film.palavras)) {
    for (const p of film.palavras) {
      if (!p) continue;
      const word = String(p.word ?? p.palavra ?? p.texto ?? p.text ?? "").trim();
      const start = Number(p.start ?? p.inicio ?? p.t);
      const end = Number(p.end ?? p.fim);
      if (!word || !Number.isFinite(start)) continue;
      palavras.push({
        word,
        start: +start.toFixed(3),
        end: Number.isFinite(end) && end > start ? +end.toFixed(3) : +(start + 0.3).toFixed(3),
      });
    }
  }

  const fontesFala = Array.isArray(film.fala) ? film.fala : film.fala ? [film.fala] : [];
  for (const fonte of fontesFala) {
    if (!fonte) continue;
    const jsonRel = typeof fonte === "string" ? fonte : fonte.json || fonte.src;
    const offsetEm = typeof fonte === "object" && Number.isFinite(Number(fonte.em)) ? Number(fonte.em) : 0;
    if (!jsonRel) continue;
    const abs = path.resolve(kitDir, jsonRel);
    if (!fs.existsSync(abs)) {
      throw new Error(`fala: arquivo JSON não encontrado em "${jsonRel}"`);
    }
    const parsed = JSON.parse(fs.readFileSync(abs, "utf8"));
    const lista = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.words)
        ? parsed.words
        : Array.isArray(parsed.palavras)
          ? parsed.palavras
          : [];
    for (const p of lista) {
      const word = String(p.word ?? p.palavra ?? p.texto ?? p.text ?? "").trim();
      const start = Number(p.start ?? p.inicio ?? p.t);
      const end = Number(p.end ?? p.fim);
      if (!word || !Number.isFinite(start)) continue;
      palavras.push({
        word,
        start: +(start + offsetEm).toFixed(3),
        end: Number.isFinite(end) && end > start ? +(end + offsetEm).toFixed(3) : +(start + offsetEm + 0.3).toFixed(3),
      });
    }
  }

  palavras.sort((a, b) => a.start - b.start);
  return palavras;
}

/**
 * Resolve uma âncora de palavra do tipo `"palavra"`, `"palavra#2"`, `"palavra+0.2"`, `"palavra-0.15"`.
 * Retorna `null` se o valor já for número, expressão relativa (`@chegada`/`@pouso`/`@saida`/`=abs`)
 * ou token reservado (`"no-foco"`).
 */
export function resolverAncoraPalavra(valor, palavras, { janela = null, relativoA = 0 } = {}) {
  if (typeof valor !== "string") return null;
  const raw = valor.trim();
  if (!raw) return null;
  if (/^[@=]/.test(raw)) return null;
  if (TOKENS_RESERVADOS_TEMPO.has(raw)) return null;
  if (/^-?\d+(?:\.\d+)?$/.test(raw)) return null;

  // Expressão: <termo>[#<ocorrencia>][(+|-)<delta>]
  const m = /^(.+?)(?:#(\d+))?(?:([+-]\d+(?:\.\d+)?))?$/.exec(raw);
  if (!m) return null;
  const termoBruto = m[1].trim();
  const ocorrencia = m[2] ? Math.max(1, Number.parseInt(m[2], 10)) : 1;
  const delta = m[3] ? Number.parseFloat(m[3]) : 0;

  const alvoLimpo = limparPalavra(termoBruto);
  const alvoSemAcento = semAcentos(alvoLimpo);
  if (!alvoLimpo) return null;

  const buscarEm = (pool) => {
    const exatos = pool.filter((w) => limparPalavra(w.word) === alvoLimpo);
    if (exatos.length >= ocorrencia) return exatos[ocorrencia - 1];
    const semAc = pool.filter((w) => semAcentos(limparPalavra(w.word)) === alvoSemAcento);
    if (semAc.length >= ocorrencia) return semAc[ocorrencia - 1];
    return null;
  };

  let hit = null;
  if (janela) {
    const sub = palavras.filter((w) => w.start >= janela.inicio - 0.6 && w.start <= janela.fim + 0.6);
    hit = buscarEm(sub);
  }
  if (!hit) hit = buscarEm(palavras);
  if (!hit) return { naoEncontrada: true, raw, termo: termoBruto };

  const absT = hit.start + delta;
  const finalT = Math.max(0, +(absT - relativoA).toFixed(2));
  return {
    naoEncontrada: false,
    raw,
    palavra: hit.word,
    abs: +absT.toFixed(2),
    valor: finalT,
  };
}

/**
 * Percorre recursivamente qualquer estrutura da cena (incluindo peças aninhadas
 * dentro de `cartao`, `grupo`, `linha`, `comparar`, `janela`, `celular`, `passos`,
 * `linhas`, `itens`, `mensagens`, `camera`, `conectores`, `aparecer`) e resolve
 * todas as âncoras de palavra.
 */
export function resolverAncorasRecursivo(obj, palavras, ctx, registros = [], avisos = []) {
  if (!obj || typeof obj !== "object") return obj;

  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      resolverAncorasRecursivo(obj[i], palavras, ctx, registros, avisos);
    }
    return obj;
  }

  for (const [chave, val] of Object.entries(obj)) {
    if (typeof val === "string" && CHAVES_TEMPO_CENA.has(chave)) {
      const res = resolverAncoraPalavra(val, palavras, ctx);
      if (res) {
        if (res.naoEncontrada) {
          avisos.push({
            codigo: "ANCORA_NAO_ENCONTRADA",
            onde: ctx.onde || "cena",
            mensagem: `âncora de fala "${val}" não encontrada em film.fala/film.palavras (mantido 0)`,
          });
          obj[chave] = 0;
        } else {
          obj[chave] = res.valor;
          registros.push({
            onde: ctx.onde || "cena",
            chave,
            de: val,
            para: res.valor,
            abs: res.abs,
          });
        }
      }
      continue;
    }

    if (val && typeof val === "object") {
      resolverAncorasRecursivo(val, palavras, ctx, registros, avisos);
    }
  }
  return obj;
}

function cenaTemPecaFim(cena) {
  if (!cena || cena.bloco !== "livre") return false;
  const buscar = (lista) =>
    (lista || []).some((p) => p && (p.tipo === "fim" || (Array.isArray(p.pecas) && buscar(p.pecas))));
  return buscar(cena.valores?.pecas);
}

function injetarJanelaFim(cena, janelaDur) {
  const percorrer = (lista) => {
    for (const p of lista || []) {
      if (!p || typeof p !== "object") continue;
      if (p.tipo === "fim" && p.janela == null) {
        p.janela = janelaDur;
      }
      if (Array.isArray(p.pecas)) percorrer(p.pecas);
    }
  };
  percorrer(cena.valores?.pecas);
}

function verificarSobreposicaoCaixas(caixas = [], cenaId, avisos = []) {
  const textos = caixas.filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.y) && c.w > 0 && c.h > 0);
  for (let i = 0; i < textos.length; i += 1) {
    for (let j = i + 1; j < textos.length; j += 1) {
      const a = textos[i];
      const b = textos[j];
      if (a.camada && b.camada && a.camada !== b.camada) continue;
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > 24 && iy > 18) {
        avisos.push({
          codigo: "SOBREPOSICAO_TEXTO",
          onde: cenaId,
          mensagem: `possível sobreposição entre "${a.rotulo || a.tipo || "peça"}" e "${b.rotulo || b.tipo || "peça"}" (${Math.round(ix)}×${Math.round(iy)} px)`,
        });
      }
    }
  }
}

/**
 * Gera o conteúdo de `biblioteca/CATALOGO.md` diretamente dos contratos vivos.
 */
export function gerarCatalogoMd() {
  const esc = (s) => String(s ?? "—").replace(/\|/g, "\\|").replace(/\n+/g, " ");
  const lista = (v) => (Array.isArray(v) && v.length ? v.join(", ") : typeof v === "string" && v ? v : "—");

  const linhas = [
    "# Catálogo da biblioteca",
    "",
    "Gerado por `motor/compilar.mjs` a cada build. Não editar à mão.",
    "",
    "## As cenas",
    "",
    "O kit oferece três blocos de cena: `livre` (2D ágil no quadro fixo), `canvas` (palco 2.5D / Infinite Canvas) e `custom` (composição HTML/GSAP sob medida).",
    "",
    "| Bloco | Quando usar | Duração | Obrigatórios | Opcionais | Não faz |",
    "| --- | --- | --- | --- | --- | --- |",
  ];

  for (const [nome, mod] of Object.entries(CENAS)) {
    const c = mod.contrato || {};
    linhas.push(
      `| \`${nome}\` | ${esc(c.funcao)} | ${esc(c.duracao)} | ${esc(lista(c.obrigatorios))} | ${esc(lista(c.opcionais))} | ${esc(c.naoFaz)} |`,
    );
  }

  linhas.push("", "## Transições", "", "| Nome | Efeito | Duração |", "| --- | --- | --- |");
  for (const [nome, mod] of Object.entries(TRANSICOES)) {
    const c = mod.contrato || {};
    linhas.push(`| \`${nome}\` | ${esc(c.funcao)} | ${esc(c.duracao)} |`);
  }

  linhas.push("", "## Overlays", "", "| Nome | Efeito | Duração |", "| --- | --- | --- |");
  for (const [nome, mod] of Object.entries(OVERLAYS)) {
    const c = mod.contrato || {};
    linhas.push(`| \`${nome}\` | ${esc(c.funcao)} | ${esc(c.duracao)} |`);
  }

  linhas.push("", "## Peças (o desenho)", "", "| Peça | Quando usar | Aceita | Não faz |", "| --- | --- | --- |");
  for (const [nome, mod] of Object.entries(PECAS)) {
    const c = mod.contrato || {};
    const aceita = c.usa || lista([...(c.obrigatorios || []), ...(c.opcionais || [])]);
    linhas.push(`| \`${nome}\` | ${esc(c.funcao)} | ${esc(aceita)} | ${esc(c.naoFaz)} |`);
  }

  linhas.push("");
  return linhas.join("\n");
}

/**
 * Compila um objeto `film` (montagem `.mjs`) completo de forma determinística.
 */
export async function compilarFilme(
  filmOriginal,
  {
    kitDir = process.cwd(),
    executarFfmpeg = true,
    medirDom = true,
    escreverCatalogo = false,
  } = {},
) {
  if (!filmOriginal || typeof filmOriginal !== "object") {
    throw new Error("compilarFilme: montagem inválida (export default precisa ser um objeto)");
  }

  const film = clonarProfundo(filmOriginal);
  const formato = film.formato === "9:16" ? "9:16" : "16:9";
  const { w: W, h: H } = QUADROS[formato] ?? QUADROS["16:9"];
  const fps = Number.isFinite(Number(film.fps)) ? Number(film.fps) : 30;
  const titulo = film.titulo || film.slug || "Kit-Video";
  const slug = film.slug || "video";

  const erros = [];
  const avisos = [];
  const ancorasResolvidas = [];
  const rabiscosMedidos = [];
  const composicoes = new Map();
  const arquivosExternos = new Map(); // relPath -> absPath

  // 1. Carregar palavras de fala (se houver)
  const palavras = carregarPalavrasFala(film, kitDir);

  // 2. Normalizar e calcular timeline das cenas (incluindo MIN_JANELA do `fim`)
  if (!Array.isArray(film.cenas) || film.cenas.length === 0) {
    throw new Error("compilarFilme: `cenas` precisa ser uma lista não vazia");
  }

  const fimMinimo = film.fim === 0 ? 0 : Math.max(MIN_JANELA, Number(film.fim) || MIN_JANELA);
  const cenasPrep = [];
  let cursorT = 0;

  for (let i = 0; i < film.cenas.length; i += 1) {
    const c = film.cenas[i];
    const id = c.id || `c${String(i + 1).padStart(2, "0")}-${c.bloco || "cena"}`;
    let dur = Number(c.dur);
    if (!Number.isFinite(dur) || dur <= 0) {
      throw new Error(`cena "${id}": informe uma duração positiva em segundos (dur)`);
    }

    const ehUltima = i === film.cenas.length - 1;
    if (ehUltima && fimMinimo > 0 && cenaTemPecaFim(c)) {
      if (dur < fimMinimo) {
        avisos.push({
          codigo: "FIM_ESTICADO",
          onde: id,
          mensagem: `última cena com peça \`fim\` esticada de ${dur}s para ${fimMinimo}s (MIN_JANELA)`,
        });
        dur = fimMinimo;
      }
      injetarJanelaFim(c, dur);
    }

    const start = +cursorT.toFixed(3);
    cursorT = +(cursorT + dur).toFixed(3);
    cenasPrep.push({ ...c, id, start, dur: +dur.toFixed(3), fim: cursorT });
  }

  const durTotal = +cursorT.toFixed(3);

  // 3. Montar cada cena (resolvendo âncoras recursivamente dentro da janela da cena)
  const sfxExtrasColetados = [];
  const cenasMapa = [];
  const cwdAnterior = process.cwd();

  try {
    if (kitDir && fs.existsSync(kitDir)) process.chdir(kitDir);

    for (const cena of cenasPrep) {
      const mod = CENAS[cena.bloco];
      if (!mod) {
        throw new Error(
          `cena "${cena.id}": bloco "${cena.bloco}" não existe — use: ${Object.keys(CENAS).join(", ")}`,
        );
      }

      if (palavras.length > 0 && cena.valores) {
        resolverAncorasRecursivo(
          cena.valores,
          palavras,
          {
            onde: cena.id,
            janela: { inicio: cena.start, fim: cena.fim },
            relativoA: cena.start,
          },
          ancorasResolvidas,
          avisos,
        );
      }

      // Zera acumuladores de CSS, scripts e caixas de medição antes de montar a cena
      cssDePecas();
      scriptsDePecas();
      caixasDaCena();

      const valoresCena = { ...(cena.valores || {}) };
      if (!valoresCena.tema && (cena.tema || film.tema)) {
        valoresCena.tema = cena.tema || film.tema;
      }

      const res = mod.montar({
        id: cena.id,
        dur: cena.dur,
        valores: valoresCena,
        formato,
        indiceCena: cenasMapa.length,
        modoCinema: film.producao !== "cru",
      });

      const cssPecas = cssDePecas();
      const scriptsPecas = scriptsDePecas();
      const caixas = caixasDaCena();
      if (cena.bloco === "livre" && caixas.length > 1) {
        verificarSobreposicaoCaixas(caixas, cena.id, avisos);
      }

      if (Array.isArray(res.erros)) {
        res.erros.forEach((e) => erros.push({ ...e, cena: cena.id }));
      }
      if (Array.isArray(res.avisos)) {
        res.avisos.forEach((a) => avisos.push({ ...a, cena: cena.id }));
      }
      if (Array.isArray(res.sfxExtras)) {
        res.sfxExtras.forEach((sx) => {
          const absStart = +(cena.start + Number(sx.start ?? 0)).toFixed(3);
          if (absStart >= 0 && absStart < durTotal) {
            sfxExtrasColetados.push({ ...sx, start: absStart, origem: cena.id });
          }
        });
      }

      const cssCombinado = [cssPecas, res.css || ""].filter(Boolean).join("\n");
      const scriptCombinado = [scriptsPecas, res.script || ""].filter(Boolean).join("\n");
      const htmlComp = envolverComposicao({
        id: cena.id,
        dur: cena.dur,
        W,
        H,
        body: res.body || "",
        css: cssCombinado,
        script: scriptCombinado,
        transparent: Boolean(res.transparent),
        herdarEstilos: res.herdarEstilos !== false,
        rawTemplate: res.rawTemplate || null,
      });

      composicoes.set(cena.id, htmlComp);
      cenasMapa.push({
        id: cena.id,
        bloco: cena.bloco,
        start: cena.start,
        dur: cena.dur,
        fim: cena.fim,
        meta: res.meta || null,
      });
    }

    // 4. Montar transições (explícitas em `film.transicoes` + `cena.transicao` + rotação automática no modo Cinema-First)
    const modoCinema = film.producao !== "cru";
    const transicoesEntrada = [...(film.transicoes || [])];
    const cortesComTransicao = new Set();
    for (const tr of transicoesEntrada) {
      if (typeof tr.em === "number") cortesComTransicao.add(Math.round(tr.em));
    }
    const ROTACAO_TRANS = ["flash-luz", "chicote", "fita-corte", "rasgo", "zoom-corte"].filter((n) => TRANSICOES[n]);
    let idxTransAuto = 0;

    for (let ci = 0; ci < cenasPrep.length; ci += 1) {
      const cena = cenasPrep[ci];
      if (cena.start <= 0 || cena.transicao === false) continue;
      if (cena.transicao) {
        const trCfg = typeof cena.transicao === "string" ? { nome: cena.transicao } : cena.transicao;
        if (!trCfg?.nome) continue;
        const durTr = Math.max(0.1, Number(trCfg.dur) || (trCfg.nome === "chicote" ? 0.46 : 0.6));
        const emAuto = Math.max(0, +(cena.start - durTr * 0.48).toFixed(3));
        transicoesEntrada.push({
          nome: trCfg.nome,
          em: trCfg.em ?? emAuto,
          dur: durTr,
          valores: trCfg.valores || {},
        });
        cortesComTransicao.add(Math.round(cena.start));
      } else if (modoCinema && film.transicaoAuto !== false && ROTACAO_TRANS.length > 0) {
        const corte = Math.round(cena.start);
        const jaCoberto = transicoesEntrada.some(
          (t) => typeof t.em === "number" && Math.abs(t.em + (Number(t.dur) || 0.5) * 0.5 - cena.start) < 0.85,
        );
        if (!jaCoberto && !cortesComTransicao.has(corte)) {
          const nomeAuto = ROTACAO_TRANS[idxTransAuto % ROTACAO_TRANS.length];
          idxTransAuto += 1;
          const durTr = nomeAuto === "chicote" ? 0.44 : 0.48;
          transicoesEntrada.push({
            nome: nomeAuto,
            em: Math.max(0, +(cena.start - durTr * 0.5).toFixed(3)),
            dur: durTr,
            valores: {},
          });
        }
      }
    }

    // Guardrail suave de ritmo: avisa se 3+ cenas seguidas repetirem o mesmo layout
    let layoutAnt = null;
    let streakLayout = 0;
    for (const c of cenasPrep) {
      const lay = c.valores?.layout || null;
      if (lay && lay === layoutAnt) {
        streakLayout += 1;
        if (streakLayout === 3) {
          avisos.push({
            codigo: "RITMO_MONOTONO",
            onde: c.id,
            mensagem: `3 cenas seguidas usando layout "${lay}" — varie entre palco, split, mural, trio ou canvas para manter ritmo visual`,
          });
        }
      } else {
        layoutAnt = lay;
        streakLayout = lay ? 1 : 0;
      }
    }

    const transicoesPrep = [];
    for (let i = 0; i < transicoesEntrada.length; i += 1) {
      const tr = transicoesEntrada[i];
      const mod = TRANSICOES[tr.nome];
      if (!mod) {
        throw new Error(
          `transição "${tr.nome}" não existe — use: ${Object.keys(TRANSICOES).join(", ")}`,
        );
      }
      let em = tr.em;
      if (typeof em === "string" && palavras.length > 0) {
        const hit = resolverAncoraPalavra(em, palavras, { relativoA: 0 });
        if (hit && !hit.naoEncontrada) {
          ancorasResolvidas.push({ onde: `transicao:${tr.nome}`, chave: "em", de: em, para: hit.valor, abs: hit.abs });
          em = hit.valor;
        }
      }
      em = Math.max(0, Number(em) || 0);
      const dur = Math.max(0.1, Number(tr.dur) || 0.55);
      const id = tr.id || `tr-${String(i + 1).padStart(2, "0")}-${tr.nome}`;

      cssDePecas();
      const res = mod.montar({ id, dur, valores: tr.valores || {}, formato });
      const cssPecas = cssDePecas();
      const htmlComp = envolverComposicao({
        id,
        dur,
        W,
        H,
        body: res.body || "",
        css: [cssPecas, res.css || ""].filter(Boolean).join("\n"),
        script: res.script || "",
        transparent: res.transparent !== false,
        herdarEstilos: res.herdarEstilos !== false,
      });
      composicoes.set(id, htmlComp);
      transicoesPrep.push({ id, nome: tr.nome, em: +em.toFixed(3), dur: +dur.toFixed(3) });
    }

    // 5. Preparar lista de overlays (+ watermark opcional + cinema-look global via `film.look`)
    const overlaysBrutos = [...(film.overlays || [])];
    const jaTemMarca = overlaysBrutos.some((o) => o && o.nome === "marca");
    if (film.watermark && !jaTemMarca) {
      const wmValores = typeof film.watermark === "object" ? film.watermark : {};
      overlaysBrutos.unshift({ nome: "marca", em: 0, dur: durTotal, valores: wmValores });
    }
    const jaTemLook = overlaysBrutos.some((o) => o && o.nome === "cinema-look");
    const lookCfg = film.cinemaLook ?? film.look;
    const usarLookAuto = modoCinema && lookCfg !== false;
    if ((lookCfg || usarLookAuto) && !jaTemLook) {
      const lookValores = typeof lookCfg === "object" && lookCfg !== null ? lookCfg : { vinheta: 0.32, grao: 0.045 };
      overlaysBrutos.push({ nome: "cinema-look", em: 0, dur: durTotal, valores: lookValores });
    }

    const overlaysPrep = [];
    for (let i = 0; i < overlaysBrutos.length; i += 1) {
      const ov = overlaysBrutos[i];
      const mod = OVERLAYS[ov.nome];
      if (!mod) {
        throw new Error(
          `overlay "${ov.nome}" não existe — use: ${Object.keys(OVERLAYS).join(", ")}`,
        );
      }

      let em = ov.em;
      if (typeof em === "string" && palavras.length > 0) {
        const hit = resolverAncoraPalavra(em, palavras, { relativoA: 0 });
        if (hit && !hit.naoEncontrada) {
          ancorasResolvidas.push({ onde: `overlay:${ov.nome}`, chave: "em", de: em, para: hit.valor, abs: hit.abs });
          em = hit.valor;
        }
      }
      em = Math.max(0, Number(em) || 0);
      const dur = Math.max(0.1, Math.min(durTotal - em, Number(ov.dur) || 2));
      const id = ov.id || `ov-${String(i + 1).padStart(2, "0")}-${ov.nome}`;
      const valores = clonarProfundo(ov.valores || {});

      // Injeção automática de palavras em `legenda`
      if (ov.nome === "legenda" && !Array.isArray(valores.palavras)) {
        valores.palavras = palavras;
      }

      // Medição automática de `alvo` em `rabisco`
      if (ov.nome === "rabisco" && valores.alvo) {
        const padPadrao = Number.isFinite(Number(valores.padding)) ? Number(valores.padding) : 14;
        const alvoNorm = normalizarAlvo(valores.alvo, padPadrao);
        if (alvoNorm) {
          const cenaAlvo = alvoNorm.cena
            ? cenasPrep.find((c) => c.id === alvoNorm.cena)
            : cenasPrep.find((c) => em >= c.start && em < c.fim) || cenasPrep[0];

          let medido = null;
          if (cenaAlvo) {
            // 1) Tenta resolução estática rápida (`livre` com x/y/w/h)
            medido = tentarMedirPecaEstatica(cenaAlvo, alvoNorm, { W, H });

            // 2) Se não encontrou estaticamente, mede no DOM headless real no instante do rabisco
            if (!medido && medirDom && alvoNorm.seletor) {
              const localT =
                alvoNorm.at != null
                  ? alvoNorm.at
                  : Math.max(0.1, Math.min(cenaAlvo.dur - 0.05, em - cenaAlvo.start + 0.35));
              try {
                medido = await medirAlvoNoDom({
                  kitDir,
                  templateHtml: composicoes.get(cenaAlvo.id),
                  cenaId: cenaAlvo.id,
                  seletor: alvoNorm.seletor,
                  localT,
                  W,
                  H,
                  padding: alvoNorm.padding,
                });
              } catch (err) {
                avisos.push({
                  codigo: "RABISCO_MEDICAO_FALHOU",
                  onde: id,
                  mensagem: `falha ao medir alvo "${alvoNorm.seletor}" no DOM (${err.message}); usando caixa fallback`,
                });
              }
            }
          }

          if (medido?.caixa) {
            valores.caixa = medido.caixa;
            rabiscosMedidos.push({
              id,
              cena: cenaAlvo?.id || null,
              alvo: valores.alvo,
              metodo: medido.metodo,
              caixa: medido.caixa,
            });
          } else if (!valores.caixa) {
            avisos.push({
              codigo: "RABISCO_ALVO_NAO_ENCONTRADO",
              onde: id,
              mensagem: `alvo de rabisco não localizado (${JSON.stringify(valores.alvo)}); usando caixa padrão`,
            });
          }
        }
      }

      cssDePecas();
      const res = mod.montar({
        id,
        dur,
        valores,
        formato,
        offsetEm: em,
      });
      const cssPecas = cssDePecas();
      const htmlComp = envolverComposicao({
        id,
        dur,
        W,
        H,
        body: res.body || "",
        css: [cssPecas, res.css || ""].filter(Boolean).join("\n"),
        script: res.script || "",
        transparent: res.transparent !== false,
        herdarEstilos: res.herdarEstilos !== false,
      });
      composicoes.set(id, htmlComp);
      overlaysPrep.push({ id, nome: ov.nome, em: +em.toFixed(3), dur: +dur.toFixed(3) });
    }

    // 6. Áudios principais (`film.audio`) com duração validada via ffprobe
    const audiosPrep = [];
    const janelasVoz = [];

    for (let i = 0; i < (film.audio || []).length; i += 1) {
      const a = film.audio[i];
      if (!a?.src) continue;
      const id = a.id || `audio-${i + 1}`;
      const start = Math.max(0, Number(a.start ?? a.em ?? 0));
      const abs = path.resolve(kitDir, a.src);
      const durReal = fs.existsSync(abs) ? medirDuracaoFaixa(abs) : null;

      let dur = Number(a.dur);
      if (!Number.isFinite(dur) || dur <= 0) {
        dur = durReal ?? Math.max(0.5, durTotal - start);
      } else if (durReal && dur > durReal + 0.05) {
        // Evita clip_media_fit quando a montagem pede 0.1s a mais que o MP3 real
        dur = durReal;
      }
      dur = +Math.max(0.1, Math.min(dur, durTotal - start)).toFixed(3);

      audiosPrep.push({
        id,
        src: a.src,
        start: +start.toFixed(3),
        dur,
        vol: Number.isFinite(Number(a.vol)) ? Number(a.vol) : 1,
        lane: Number.isInteger(a.lane) ? a.lane : null,
        mediaStart: Number(a.mediaStart ?? 0),
        fadeIn: Number(a.fadeIn ?? 0),
        fadeOut: Number(a.fadeOut ?? 0),
      });

      janelasVoz.push({ start, end: start + dur });
    }

    // 7. Trilha sonora determinística (`film.trilha` via biblioteca/trilha.mjs)
    let trilhaInfo = null;
    if (film.trilha) {
      const resTrilha = prepararTrilhaMixada(film.trilha, {
        kitDir,
        durTotal,
        janelasVoz,
        executarFfmpeg,
      });
      if (resTrilha?.erro) {
        erros.push(resTrilha.erro);
      } else if (resTrilha) {
        trilhaInfo = resTrilha;
        if (resTrilha.absPath) {
          arquivosExternos.set(resTrilha.srcRel, resTrilha.absPath);
        }
        audiosPrep.push({
          id: "trilha-sonora",
          src: resTrilha.srcRel,
          start: +Number(resTrilha.start ?? 0).toFixed(3),
          dur: +Math.min(resTrilha.dur, durTotal - Number(resTrilha.start ?? 0)).toFixed(3),
          vol: Number(resTrilha.vol ?? 1),
          lane: null,
        });
      }
    }

    // 8. Efeitos sonoros (`film.sfx` + `canvas.sfxExtras` + sfxAuto inteligente com dedup 0.35s)
    const sfxAutoGerados = [];
    if (modoCinema && film.sfxAuto !== false) {
      try { garantirSfxPadrao(kitDir); } catch {}
      const ef = (src, t, alvo = -16) => efeito(src, t, { alvo, medir: path.resolve(kitDir, src) });
      for (const tr of transicoesPrep) {
        if (tr.nome === "chicote") {
          sfxAutoGerados.push(ef("assets/sfx/leve.wav", +(tr.em + 0.06).toFixed(3), -16));
        } else if (tr.nome === "explosao-forma") {
          sfxAutoGerados.push(ef("assets/sfx/pop.wav", +(tr.em + tr.dur * 0.42).toFixed(3), -15));
        } else if (tr.nome === "fita-corte" || tr.nome === "rasgo") {
          sfxAutoGerados.push(ef("assets/sfx/papel.wav", +(tr.em + 0.08).toFixed(3), -16));
        } else if (tr.nome === "zoom-corte" || tr.nome === "persiana") {
          sfxAutoGerados.push(ef("assets/sfx/thud.wav", +(tr.em + tr.dur * 0.42).toFixed(3), -15));
        } else if (tr.nome === "flash-luz") {
          sfxAutoGerados.push(ef("assets/sfx/leve.wav", +(tr.em + 0.08).toFixed(3), -17));
        } else {
          sfxAutoGerados.push(ef("assets/sfx/leve.wav", +(tr.em + 0.06).toFixed(3), -18));
        }
      }
      for (const cena of cenasPrep) {
        if (cena.bloco !== "livre" || !Array.isArray(cena.valores?.pecas)) continue;
        for (const p of cena.valores.pecas) {
          if (!p?.tipo) continue;
          const tPeca = cena.start + (Number.isFinite(Number(p.at)) ? Number(p.at) : 0.25);
          if (p.tipo === "odometro") {
            sfxAutoGerados.push(ef("assets/sfx/contagem.wav", +tPeca.toFixed(3), -16));
          } else if (p.tipo === "papel-rasgado") {
            sfxAutoGerados.push(ef("assets/sfx/papel.wav", +tPeca.toFixed(3), -16));
          } else if (p.tipo === "recorte-jornal") {
            sfxAutoGerados.push(ef("assets/sfx/papel.wav", +tPeca.toFixed(3), -16));
            const tMarca = cena.start + (Number.isFinite(Number(p.marcaAt)) ? Number(p.marcaAt) : 0.9);
            sfxAutoGerados.push(ef("assets/sfx/caneta.wav", +tMarca.toFixed(3), -16));
          } else if (p.tipo === "polaroid") {
            sfxAutoGerados.push(ef("assets/sfx/clique.wav", +tPeca.toFixed(3), -17));
          } else if (p.tipo === "notificacao-cinema") {
            sfxAutoGerados.push(ef("assets/sfx/mensagem.wav", +tPeca.toFixed(3), -16));
          } else if (p.tipo === "numero-impacto" || p.anim === "slam") {
            sfxAutoGerados.push(ef("assets/sfx/thud.wav", +tPeca.toFixed(3), -17));
          } else if (p.tipo === "marcador") {
            sfxAutoGerados.push(ef("assets/sfx/marca-texto.wav", +tPeca.toFixed(3), -17));
          }
        }
      }
    }

    // Deduplicacao temporal (janela 0.35s): manuais tem prioridade sobre auto-SFX
    const manuaisStart = [...(film.sfx || []), ...sfxExtrasColetados]
      .map((s) => Number(s?.start ?? s?.em))
      .filter((n) => Number.isFinite(n));
    const sfxAutoValidos = [];
    const autoTempos = [];
    for (const s of sfxAutoGerados) {
      if (!s?.src || !fs.existsSync(path.resolve(kitDir, s.src))) continue;
      const t = Number(s.start ?? 0);
      const colideManual = manuaisStart.some((mt) => Math.abs(mt - t) < 0.35);
      const colideAuto = autoTempos.some((at) => Math.abs(at - t) < 0.35);
      if (colideManual || colideAuto) continue;
      autoTempos.push(t);
      sfxAutoValidos.push(s);
    }
    const sfxBrutos = [...(film.sfx || []), ...sfxExtrasColetados, ...sfxAutoValidos];
    const sfxVistos = new Set();
    const sfxPrep = [];

    for (let i = 0; i < sfxBrutos.length; i += 1) {
      const s = sfxBrutos[i];
      if (!s?.src) continue;
      let start = s.start ?? s.em ?? 0;
      if (typeof start === "string" && palavras.length > 0) {
        const hit = resolverAncoraPalavra(start, palavras, { relativoA: 0 });
        if (hit && !hit.naoEncontrada) {
          ancorasResolvidas.push({ onde: `sfx:${s.src}`, chave: "start", de: start, para: hit.valor, abs: hit.abs });
          start = hit.valor;
        }
      }
      start = Math.max(0, Number(start) || 0);
      if (start >= durTotal - 0.04) continue;

      const chaveDedup = `${s.src}@${(Math.round(start * 20) / 20).toFixed(2)}`;
      if (sfxVistos.has(chaveDedup)) continue;
      sfxVistos.add(chaveDedup);

      const abs = path.resolve(kitDir, s.src);
      const durReal = fs.existsSync(abs) ? medirDuracaoFaixa(abs) : 0.8;
      let dur = Number.isFinite(Number(s.dur)) && Number(s.dur) > 0 ? Number(s.dur) : durReal;
      if (durReal && dur > durReal) dur = durReal;
      dur = +Math.max(0.08, Math.min(dur, durTotal - start)).toFixed(3);

      sfxPrep.push({
        id: s.id || `sfx-${String(sfxPrep.length + 1).padStart(2, "0")}`,
        src: s.src,
        start: +start.toFixed(3),
        dur,
        vol: Number.isFinite(Number(s.vol)) ? Number(s.vol) : 0.35,
      });
    }

    // 9. Gerar `index.html` final
    const indexHtml = gerarIndexHtml({
      titulo,
      W,
      H,
      fps,
      durTotal,
      cenas: cenasPrep,
      transicoes: transicoesPrep,
      overlays: overlaysPrep,
      audios: audiosPrep,
      sfx: sfxPrep,
    });

    // 10. Opcionalmente atualizar `biblioteca/CATALOGO.md`
    if (escreverCatalogo) {
      const catPath = path.join(kitDir, "biblioteca", "CATALOGO.md");
      fs.writeFileSync(catPath, gerarCatalogoMd(), "utf8");
    }

    return {
      titulo,
      slug,
      formato,
      W,
      H,
      fps,
      durTotal,
      indexHtml,
      composicoes,
      arquivosExternos,
      erros,
      avisos,
      mapa: {
        titulo,
        slug,
        formato,
        fps,
        durTotal,
        cenas: cenasMapa,
        transicoes: transicoesPrep,
        overlays: overlaysPrep,
        audios: audiosPrep,
        sfx: sfxPrep,
        trilha: trilhaInfo?.plano || null,
        ancorasResolvidas,
        rabiscosMedidos,
      },
    };
  } finally {
    if (process.cwd() !== cwdAnterior && fs.existsSync(cwdAnterior)) {
      process.chdir(cwdAnterior);
    }
  }
}
