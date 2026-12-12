/* ============================================================
   MIXAGEM DETERMINÍSTICA DE TRILHA SONORA (LUFS + FADES + DUCKING)
   - Aceita faixas locais em `assets/audio/` (ou catálogo opcional em
     `Trilhas Sonoras/comece-lendo-aqui.md` quando presente no workspace),
     com medição real via FFmpeg `ebur128` para qualquer arquivo
   - Normaliza ganho para o alvo sob narração (padrão -26 LUFS)
   - Aplica loop com crossfade suave quando o vídeo é maior que a faixa
   - Aplica ducking suave nas janelas de voz (`audio` da montagem)
   - Aplica fade-in e fade-out (obrigatório em faixas com saída seca)
   - Cacheia o MP3 final em `<os.tmpdir()>/kit-video-workspace/cache-trilhas/`
     para copiar apenas a faixa mixada para `.render-source/`
   ============================================================ */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";

export function diretorioCacheTrilhas() {
  return path.join(os.tmpdir(), "kit-video-workspace", "cache-trilhas");
}

function limparCacheTrilhas(cacheDir, { maxArquivos = 20, maxIdadeDias = 7 } = {}) {
  try {
    if (!fs.existsSync(cacheDir)) return;
    const limiteMs = Date.now() - maxIdadeDias * 24 * 60 * 60 * 1000;
    const itens = fs
      .readdirSync(cacheDir)
      .filter((n) => n.endsWith(".mp3"))
      .map((n) => {
        const abs = path.join(cacheDir, n);
        const st = fs.statSync(abs);
        return { abs, mtimeMs: st.mtimeMs };
      })
      .sort((a, b) => b.mtimeMs - a.mtimeMs);

    itens.forEach((item, idx) => {
      if (idx >= maxArquivos || item.mtimeMs < limiteMs) {
        fs.rmSync(item.abs, { force: true });
      }
    });
  } catch {
    // limpeza melhor-esforço não interrompe o build
  }
}

const catalogoCache = new Map();
const lufsArquivoCache = new Map();
const durArquivoCache = new Map();

export function localizarRaizTrilhas(kitDir = process.cwd()) {
  let atual = path.resolve(kitDir);
  for (let i = 0; i < 6; i += 1) {
    const candidato = path.join(atual, "Trilhas Sonoras");
    if (fs.existsSync(candidato) && fs.statSync(candidato).isDirectory()) {
      return candidato;
    }
    const pai = path.dirname(atual);
    if (pai === atual) break;
    atual = pai;
  }
  return null;
}

function parsePtNum(raw) {
  const n = Number.parseFloat(String(raw ?? "").trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/**
 * Faz o parse das tabelas de `/Trilhas Sonoras/comece-lendo-aqui.md`.
 * Retorna Map indexado por `pasta/arquivo` (minúsculo) e `arquivo` (minúsculo).
 */
export function carregarCatalogoTrilhas(mdPath) {
  if (!mdPath || !fs.existsSync(mdPath)) return new Map();
  const abs = path.resolve(mdPath);
  if (catalogoCache.has(abs)) return catalogoCache.get(abs);

  const mapa = new Map();
  const linhas = fs.readFileSync(abs, "utf8").split(/\r?\n/);
  let pastaAtual = "";

  for (const linha of linhas) {
    const hdr = /^###\s+3\.\d+\s+(.+?)\s+[—–-]\s+\d+\s+faixas/i.exec(linha.trim());
    if (hdr) {
      pastaAtual = hdr[1].trim();
      continue;
    }
    if (!linha.trim().startsWith("|")) continue;
    const cols = linha
      .split("|")
      .slice(1, -1)
      .map((c) => c.trim());
    if (cols.length < 10) continue;
    const arquivo = cols[0];
    if (!arquivo.toLowerCase().endsWith(".mp3")) continue;

    const entry = {
      pasta: pastaAtual,
      arquivo,
      durMin: parsePtNum(cols[1]),
      bpm: parsePtNum(cols[2]),
      lufs: parsePtNum(cols[3]),
      energia: parsePtNum(cols[4]),
      brilho: parsePtNum(cols[5]),
      arco: cols[6] || "",
      estereo: cols[7] || "",
      entrada: cols[8] || "",
      saida: cols[9] || "",
    };

    if (pastaAtual) {
      mapa.set(`${pastaAtual}/${arquivo}`.toLowerCase(), entry);
    }
    if (!mapa.has(arquivo.toLowerCase())) {
      mapa.set(arquivo.toLowerCase(), entry);
    }
  }

  catalogoCache.set(abs, mapa);
  return mapa;
}

export function resolverCaminhoTrilha(src, kitDir = process.cwd()) {
  if (!src || typeof src !== "string") return null;
  const limpo = src.trim();
  if (!limpo) return null;

  const localAbs = path.resolve(kitDir, limpo);
  if (fs.existsSync(localAbs)) {
    return { abs: localAbs, origem: "kit" };
  }

  const raizTrilhas = localizarRaizTrilhas(kitDir);
  if (raizTrilhas) {
    const semPrefixo = limpo.replace(/^\/?Trilhas Sonoras\//i, "");
    const acervoAbs = path.resolve(raizTrilhas, semPrefixo);
    const rel = path.relative(raizTrilhas, acervoAbs);
    if (!rel.startsWith("..") && fs.existsSync(acervoAbs)) {
      return { abs: acervoAbs, origem: "acervo", raizTrilhas };
    }
  }

  return null;
}

export function medirDuracaoFaixa(arquivoAbs) {
  if (!arquivoAbs || !fs.existsSync(arquivoAbs)) return null;
  if (durArquivoCache.has(arquivoAbs)) return durArquivoCache.get(arquivoAbs);
  try {
    const res = spawnSync(
      "ffprobe",
      ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", arquivoAbs],
      { encoding: "utf8", timeout: 8000 },
    );
    if (res.status !== 0 || res.error) return null;
    const val = Number.parseFloat(String(res.stdout ?? "").trim());
    if (Number.isFinite(val) && val > 0) {
      const arred = +val.toFixed(2);
      durArquivoCache.set(arquivoAbs, arred);
      return arred;
    }
  } catch {
    return null;
  }
  return null;
}

export function medirLufsFaixa(arquivoAbs, catalogo = null) {
  if (catalogo && arquivoAbs) {
    const base = path.basename(arquivoAbs).toLowerCase();
    const pasta = path.basename(path.dirname(arquivoAbs)).toLowerCase();
    const hit = catalogo.get(`${pasta}/${base}`) || catalogo.get(base);
    if (hit && Number.isFinite(hit.lufs)) return hit.lufs;
  }

  if (arquivoAbs && lufsArquivoCache.has(arquivoAbs)) {
    return lufsArquivoCache.get(arquivoAbs);
  }

  if (arquivoAbs && fs.existsSync(arquivoAbs)) {
    try {
      const res = spawnSync(
        "ffmpeg",
        ["-hide_banner", "-i", arquivoAbs, "-af", "ebur128=framelog=quiet", "-f", "null", "-"],
        { encoding: "utf8", timeout: 20000 },
      );
      if (res.status !== 0 || res.error) return null;
      const matches = [...String(res.stderr ?? "").matchAll(/I:\s*(-?[\d.]+)\s*LUFS/g)];
      if (matches.length > 0) {
        const lufs = Number.parseFloat(matches[matches.length - 1][1]);
        if (Number.isFinite(lufs)) {
          lufsArquivoCache.set(arquivoAbs, lufs);
          return lufs;
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Constrói a expressão FFmpeg de ducking suave sobre janelas de fala.
 * Retorna fator multiplicador linear ∈ [fatorMin, 1] avaliado por frame.
 */
export function construirExpressaoDucking(janelasVoz = [], duckCfg = {}) {
  const limpas = (janelasVoz || [])
    .filter((j) => j && Number.isFinite(j.start) && Number.isFinite(j.end) && j.end > j.start + 0.05)
    .sort((a, b) => a.start - b.start);
  if (!limpas.length) return null;

  // Mescla janelas separadas por menos de 0.35s para evitar bombeamento
  const mescladas = [];
  for (const j of limpas) {
    const ult = mescladas[mescladas.length - 1];
    if (ult && j.start - ult.end <= 0.35) {
      ult.end = Math.max(ult.end, j.end);
    } else {
      mescladas.push({ start: j.start, end: j.end });
    }
  }

  const reducaoDb = Number.isFinite(duckCfg.reducaoDb) ? Number(duckCfg.reducaoDb) : -5.5;
  const fatorMin = +Math.max(0.15, Math.min(0.95, Math.pow(10, reducaoDb / 20))).toFixed(4);
  const delta = +(1 - fatorMin).toFixed(4);
  const atk = Math.max(0.08, Number.isFinite(duckCfg.ataque) ? Number(duckCfg.ataque) : 0.25);
  const rel = Math.max(0.12, Number.isFinite(duckCfg.liberacao) ? Number(duckCfg.liberacao) : 0.55);

  // Soma a envoltória de atenuação limitada a 1 (clamp)
  const termos = mescladas.map((j) => {
    const s = +j.start.toFixed(2);
    const e = +j.end.toFixed(2);
    const sPre = +Math.max(0, s - atk).toFixed(2);
    const ePos = +(e + rel).toFixed(2);
    const rampIn = s > sPre ? `((t-${sPre})/${(s - sPre).toFixed(2)})` : "1";
    const rampOut = `((${ePos}-t)/${rel.toFixed(2)})`;
    return `if(between(t,${s},${e}),1,if(between(t,${sPre},${s}),${rampIn},if(between(t,${e},${ePos}),${rampOut},0)))`;
  });

  const soma = termos.length === 1 ? termos[0] : `min(1,${termos.join("+")})`;
  return `1-(${delta}*${soma})`;
}

/**
 * Planeja o grafo de filtros FFmpeg de forma 100% pura e determinística.
 */
export function construirPlanoMixagemTrilha(trilhaCfg, { durTotal, janelasVoz = [], lufsOrigem = -15.5, durOrigem = 150 } = {}) {
  const cfg = typeof trilhaCfg === "string" ? { src: trilhaCfg } : { ...(trilhaCfg || {}) };
  const alvoLufs = Number.isFinite(cfg.alvoLufs) ? Number(cfg.alvoLufs) : -26;
  const inicioFaixa = Math.max(0, Number.isFinite(cfg.inicioFaixa) ? Number(cfg.inicioFaixa) : 0);
  const durAlvo = Math.max(0.5, Number.isFinite(cfg.dur) ? Number(cfg.dur) : Number(durTotal) || 10);
  const fadeIn = Math.max(0, Math.min(durAlvo * 0.4, Number.isFinite(cfg.fadeIn) ? Number(cfg.fadeIn) : 1.5));
  const fadeOut = Math.max(0, Math.min(durAlvo * 0.45, Number.isFinite(cfg.fadeOut) ? Number(cfg.fadeOut) : 2.0));
  const crossfade = Math.max(0.5, Math.min(6, Number.isFinite(cfg.crossfade) ? Number(cfg.crossfade) : 3.0));

  const ganhoBruto = alvoLufs - lufsOrigem;
  const ganhoDb = +Math.max(-36, Math.min(12, ganhoBruto)).toFixed(2);

  const utilOrigem = Math.max(1, durOrigem - inicioFaixa);
  const precisaLoop = Boolean(cfg.loop) || utilOrigem < durAlvo - 0.25;
  const passoLoop = Math.max(4, utilOrigem - crossfade);
  const copias = precisaLoop ? Math.min(20, Math.max(2, Math.ceil((durAlvo - crossfade) / passoLoop) + 1)) : 1;

  const etapasPos = [];
  etapasPos.push(`atrim=start=0:duration=${durAlvo.toFixed(2)}`);
  etapasPos.push("asetpts=PTS-STARTPTS");
  etapasPos.push(`volume=${ganhoDb}dB`);

  const duckAtivo = cfg.ducking !== false;
  const duckCfg = cfg.ducking && typeof cfg.ducking === "object" ? cfg.ducking : {};
  const exprDuck = duckAtivo ? construirExpressaoDucking(janelasVoz, duckCfg) : null;
  if (exprDuck) {
    etapasPos.push(`volume=eval=frame:volume='${exprDuck}'`);
  }

  if (fadeIn > 0.05) {
    etapasPos.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
  }
  if (fadeOut > 0.05) {
    const stOut = Math.max(0, +(durAlvo - fadeOut).toFixed(2));
    etapasPos.push(`afade=t=out:st=${stOut.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
  }

  let filtroComplexo;
  if (copias <= 1) {
    const trimIn = inicioFaixa > 0 ? `atrim=start=${inicioFaixa.toFixed(2)},asetpts=PTS-STARTPTS,` : "";
    filtroComplexo = `[0:a]${trimIn}${etapasPos.join(",")}[out]`;
  } else {
    const partes = [];
    const trimIn = inicioFaixa > 0 ? `atrim=start=${inicioFaixa.toFixed(2)},asetpts=PTS-STARTPTS` : "anull";
    const splitSaidas = Array.from({ length: copias }, (_, i) => `[s${i}]`).join("");
    partes.push(`[0:a]${trimIn},asplit=${copias}${splitSaidas}`);
    let atual = "[s0]";
    for (let i = 1; i < copias; i += 1) {
      const prox = `[m${i}]`;
      partes.push(`${atual}[s${i}]acrossfade=d=${crossfade.toFixed(2)}:c1=tri:c2=tri${prox}`);
      atual = prox;
    }
    partes.push(`${atual}${etapasPos.join(",")}[out]`);
    filtroComplexo = partes.join(";");
  }

  return {
    alvoLufs,
    lufsOrigem,
    ganhoDb,
    durAlvo: +durAlvo.toFixed(2),
    inicioFaixa,
    fadeIn: +fadeIn.toFixed(2),
    fadeOut: +fadeOut.toFixed(2),
    crossfade: +crossfade.toFixed(2),
    precisaLoop,
    copias,
    temDucking: Boolean(exprDuck),
    filtroComplexo,
  };
}

/**
 * Resolve e processa `film.trilha`, gerando MP3 cacheado fora do kit em `/tmp/kit-video-workspace/cache-trilhas/`.
 */
export function prepararTrilhaMixada(
  trilhaCfg,
  { kitDir = process.cwd(), durTotal = 10, janelasVoz = [], executarFfmpeg = true } = {},
) {
  const cfg = typeof trilhaCfg === "string" ? { src: trilhaCfg } : { ...(trilhaCfg || {}) };
  if (!cfg.src) return null;

  const resolvido = resolverCaminhoTrilha(cfg.src, kitDir);
  if (!resolvido) {
    return {
      erro: {
        codigo: "TRILHA_INEXISTENTE",
        cena: "trilha",
        onde: cfg.src,
        campo: "trilha.src",
        mensagem: `trilha sonora não encontrada no kit nem em /Trilhas Sonoras/: "${cfg.src}"`,
        fix: `verifique o caminho em \`trilha.src\` (coloque o MP3/WAV em \`assets/audio/\` ou informe um caminho válido do acervo)`,
      },
    };
  }

  const raizTrilhas = resolvido.raizTrilhas || localizarRaizTrilhas(kitDir);
  const mdPath = raizTrilhas ? path.join(raizTrilhas, "comece-lendo-aqui.md") : null;
  const catalogo = carregarCatalogoTrilhas(mdPath);
  const lufsMedido = Number.isFinite(cfg.lufsOrigem)
    ? Number(cfg.lufsOrigem)
    : medirLufsFaixa(resolvido.abs, catalogo);
  const durMedida = medirDuracaoFaixa(resolvido.abs);

  if (durMedida === null) {
    return {
      erro: {
        codigo: "TRILHA_FFPROBE_ERRO",
        cena: "trilha",
        onde: cfg.src,
        campo: "trilha.src",
        mensagem: `não foi possível medir a duração da trilha "${cfg.src}" via ffprobe (arquivo corrompido ou ffprobe indisponível)`,
        fix: `verifique se \`ffprobe\` está no PATH e se "${cfg.src}" é um arquivo de áudio válido`,
      },
    };
  }

  if (lufsMedido === null && executarFfmpeg) {
    return {
      erro: {
        codigo: "TRILHA_LUFS_ERRO",
        cena: "trilha",
        onde: cfg.src,
        campo: "trilha.src",
        mensagem: `não foi possível medir LUFS da trilha "${cfg.src}" via ffmpeg ebur128`,
        fix: `verifique se \`ffmpeg\` está funcionando ou informe \`lufsOrigem\` manualmente em \`trilha\``,
      },
    };
  }

  const lufsOrigem = lufsMedido ?? -15.5;
  const durOrigem = durMedida;

  const plano = construirPlanoMixagemTrilha(cfg, {
    durTotal,
    janelasVoz,
    lufsOrigem,
    durOrigem,
  });

  const stat = fs.statSync(resolvido.abs);
  const chaveHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        abs: resolvido.abs,
        mtimeMs: Math.round(stat.mtimeMs),
        size: stat.size,
        plano: plano.filtroComplexo,
      }),
    )
    .digest("hex")
    .slice(0, 12);

  const cacheDir = diretorioCacheTrilhas();
  const srcRel = `assets/audio/trilha-${chaveHash}.mp3`;
  const dstAbs = path.join(cacheDir, `trilha-${chaveHash}.mp3`);
  const start = Number.isFinite(cfg.start) ? Number(cfg.start) : 0;

  if (!executarFfmpeg) {
    return {
      srcRel,
      absPath: fs.existsSync(dstAbs) ? dstAbs : null,
      dur: plano.durAlvo,
      vol: 1,
      start,
      plano,
      dryRun: true,
      cacheHit: fs.existsSync(dstAbs),
    };
  }

  if (fs.existsSync(dstAbs) && fs.statSync(dstAbs).size > 1024) {
    return { srcRel, absPath: dstAbs, dur: plano.durAlvo, vol: 1, start, plano, cacheHit: true };
  }

  fs.mkdirSync(cacheDir, { recursive: true });
  const usarScriptFiltro = plano.filtroComplexo.length > 1000 || (plano.temDucking && janelasVoz.length > 8);
  let scriptPath = null;
  const filtroArgs = [];
  if (usarScriptFiltro) {
    scriptPath = path.join(cacheDir, `fc-${chaveHash}-${process.pid}.txt`);
    fs.writeFileSync(scriptPath, plano.filtroComplexo, "utf8");
    filtroArgs.push("-filter_complex_script", scriptPath);
  } else {
    filtroArgs.push("-filter_complex", plano.filtroComplexo);
  }

  const args = [
    "-y",
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    resolvido.abs,
    ...filtroArgs,
    "-map",
    "[out]",
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:a",
    "libmp3lame",
    "-b:a",
    "192k",
    dstAbs,
  ];
  let proc;
  try {
    proc = spawnSync("ffmpeg", args, { encoding: "utf8", timeout: 60000 });
  } finally {
    if (scriptPath && fs.existsSync(scriptPath)) {
      try { fs.rmSync(scriptPath, { force: true }); } catch {}
    }
  }
  if (proc.status !== 0 || !fs.existsSync(dstAbs)) {
    return {
      erro: {
        codigo: "TRILHA_FFMPEG_ERRO",
        cena: "trilha",
        onde: cfg.src,
        campo: "trilha.src",
        mensagem: `falha ao mixar trilha "${cfg.src}": ${String(proc.stderr || proc.error?.message || "erro desconhecido").trim()}`,
        fix: `verifique se o arquivo de trilha é válido e se \`ffmpeg\` suporta \`libmp3lame\``,
      },
    };
  }

  limparCacheTrilhas(cacheDir);
  return { srcRel, absPath: dstAbs, dur: plano.durAlvo, vol: 1, start, plano, cacheHit: false };
}
