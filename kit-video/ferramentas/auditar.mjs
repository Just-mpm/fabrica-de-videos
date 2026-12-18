/* AUDITOR UNIFICADO + GERADOR DE SFX + PRANCHA DE FRAMES
   Uso (a partir da raiz do kit/skill):
     node ferramentas/auditar.mjs <montagem/slug.mjs> [--dir <outDir>]                 # auditoria deterministica da montagem
     node ferramentas/auditar.mjs <montagem/slug.mjs> --prancha [out] [--dir <outDir>] # gera folhas de contato (16:9 ou 9:16)
     node ferramentas/auditar.mjs --roteiro <roteiro.md> [--formato 16:9|9:16]
     node ferramentas/auditar.mjs --sfx [--forcar]                                     # sintetiza 16 WAVs em assets/sfx/
*/

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { fimMinimoDaMontagem as fimMin, cenaTemPecaFim as temPecaFim } from "../biblioteca/pecas/fim.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KIT_DIR = path.resolve(__dirname, "..");

/* ============================================================================
   1. SINTETIZADOR PROCEDURAL DE SFX (WAV 48 kHz mono 16-bit PCM, zero deps)
   ============================================================================ */

const SR = 48000;

function criarRng(seed = 1337) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function gravarWav(arquivo, samples) {
  let pico = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const a = Math.abs(samples[i]);
    if (a > pico) pico = a;
  }
  const alvo = 0.52; // ~ -5.7 dBFS (limpo, sem clipping)
  const ganho = pico > 1e-6 ? alvo / pico : 1;

  const numBytes = samples.length * 2;
  const buf = Buffer.alloc(44 + numBytes);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + numBytes, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(numBytes, 40);

  for (let i = 0; i < samples.length; i += 1) {
    const v = Math.max(-1, Math.min(1, samples[i] * ganho));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.mkdirSync(path.dirname(arquivo), { recursive: true });
  fs.writeFileSync(arquivo, buf);
}

function sintetizar(durSec, fn) {
  const n = Math.max(1, Math.round(durSec * SR));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const t = i / SR;
    const p = i / (n - 1 || 1);
    // micro-fade nas pontas (4ms) para zero estalo
    const fadeIn = Math.min(1, t / 0.004);
    const fadeOut = Math.min(1, (durSec - t) / 0.006);
    out[i] = fn(t, p, i) * fadeIn * fadeOut;
  }
  return out;
}

function filtrarLP(samples, cutoffHz) {
  const out = new Float32Array(samples.length);
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SR;
  const a = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < samples.length; i += 1) {
    y += a * (samples[i] - y);
    out[i] = y;
  }
  return out;
}

function filtrarHP(samples, cutoffHz) {
  const out = new Float32Array(samples.length);
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SR;
  const a = rc / (rc + dt);
  let y = 0;
  let prevX = 0;
  for (let i = 0; i < samples.length; i += 1) {
    y = a * (y + samples[i] - prevX);
    prevX = samples[i];
    out[i] = y;
  }
  return out;
}

function gerarCatalogoSfx() {
  const rng = criarRng(202604);
  return {
    "whoosh.wav": () => {
      const dur = 0.34;
      const bruto = sintetizar(dur, (t, p) => {
        const env = Math.sin(Math.PI * p) ** 1.4;
        const tom = Math.sin(2 * Math.PI * (140 + 260 * Math.sin(Math.PI * p)) * t) * 0.18;
        return (rng() * 0.85 + tom) * env;
      });
      return filtrarLP(filtrarHP(bruto, 180), 1900);
    },
    "leve.wav": () => {
      const dur = 0.24;
      const bruto = sintetizar(dur, (_t, p) => rng() * (Math.sin(Math.PI * p) ** 1.8));
      return filtrarLP(filtrarHP(bruto, 400), 2600);
    },
    "swoosh-grave.wav": () => {
      const dur = 0.42;
      const bruto = sintetizar(dur, (t, p) => {
        const env = Math.sin(Math.PI * p) ** 1.2;
        const sub = Math.sin(2 * Math.PI * (110 - 55 * p) * t) * 0.45;
        return (rng() * 0.65 + sub) * env;
      });
      return filtrarLP(bruto, 950);
    },
    "papel.wav": () => {
      const dur = 0.22;
      const bruto = sintetizar(dur, (_t, p) => {
        const pulso1 = Math.exp(-(((p - 0.25) / 0.18) ** 2));
        const pulso2 = 0.7 * Math.exp(-(((p - 0.62) / 0.22) ** 2));
        return rng() * (pulso1 + pulso2);
      });
      return filtrarLP(filtrarHP(bruto, 900), 5200);
    },
    "pop.wav": () => {
      let fase = 0;
      return sintetizar(0.13, (_t, p) => {
        const f = 460 * Math.exp(-p * 2.4) + 95;
        fase += (2 * Math.PI * f) / SR;
        const env = Math.exp(-p * 6.5);
        return (Math.sin(fase) * 0.9 + rng() * 0.12 * Math.exp(-p * 24)) * env;
      });
    },
    "thud.wav": () => {
      let fase = 0;
      return sintetizar(0.26, (_t, p) => {
        const f = 135 * Math.exp(-p * 3.1) + 42;
        fase += (2 * Math.PI * f) / SR;
        const env = Math.exp(-p * 5.2);
        return (Math.sin(fase) * 0.92 + rng() * 0.18 * Math.exp(-p * 18)) * env;
      });
    },
    "carimbo.wav": () => {
      let fase = 0;
      const bruto = sintetizar(0.19, (_t, p) => {
        const f = 190 * Math.exp(-p * 4.2) + 58;
        fase += (2 * Math.PI * f) / SR;
        const corpo = Math.sin(fase) * Math.exp(-p * 7.5);
        const estalo = rng() * Math.exp(-p * 28) * 0.7;
        return corpo * 0.8 + estalo;
      });
      return filtrarLP(bruto, 2400);
    },
    "tap.wav": () => {
      let fase = 0;
      return sintetizar(0.065, (_t, p) => {
        const f = 680 * Math.exp(-p * 3.5) + 180;
        fase += (2 * Math.PI * f) / SR;
        return (Math.sin(fase) * 0.65 + rng() * 0.35) * Math.exp(-p * 11);
      });
    },
    "clique.wav": () => {
      const bruto = sintetizar(0.075, (t, p) => {
        const click = Math.sin(2 * Math.PI * 1650 * t) * Math.exp(-p * 18);
        const corpo = Math.sin(2 * Math.PI * 420 * t) * Math.exp(-p * 12) * 0.5;
        return click + corpo + rng() * Math.exp(-p * 25) * 0.35;
      });
      return filtrarHP(bruto, 280);
    },
    "caneta.wav": () => {
      const dur = 0.21;
      const bruto = sintetizar(dur, (t, p) => {
        const env = Math.sin(Math.PI * p) ** 0.9;
        const rasgo = 0.65 + 0.35 * Math.sin(2 * Math.PI * 38 * t);
        return rng() * env * rasgo;
      });
      return filtrarLP(filtrarHP(bruto, 1600), 6400);
    },
    "marca-texto.wav": () => {
      const dur = 0.29;
      const bruto = sintetizar(dur, (t, p) => {
        const env = Math.sin(Math.PI * p) ** 0.7;
        const textura = 0.7 + 0.3 * Math.sin(2 * Math.PI * 24 * t);
        return rng() * env * textura;
      });
      return filtrarLP(filtrarHP(bruto, 750), 3400);
    },
    "contagem.wav": () =>
      sintetizar(0.085, (t, p) => {
        const env = Math.exp(-p * 8.5);
        return (Math.sin(2 * Math.PI * 880 * t) * 0.75 + Math.sin(2 * Math.PI * 1760 * t) * 0.25) * env;
      }),
    "mensagem.wav": () =>
      sintetizar(0.26, (t, p) => {
        const f = p < 0.42 ? 659.25 : 880;
        const localP = p < 0.42 ? p / 0.42 : (p - 0.42) / 0.58;
        const env = Math.exp(-localP * 4.5);
        return (Math.sin(2 * Math.PI * f * t) * 0.8 + Math.sin(2 * Math.PI * f * 2 * t) * 0.15) * env;
      }),
    "ding.wav": () =>
      sintetizar(0.45, (t, p) => {
        const env = Math.exp(-p * 4.2);
        return (
          Math.sin(2 * Math.PI * 1046.5 * t) * 0.75 +
          Math.sin(2 * Math.PI * 2093 * t) * 0.2 +
          Math.sin(2 * Math.PI * 3139.5 * t) * 0.08
        ) * env;
      }),
    "acerto.wav": () =>
      sintetizar(0.34, (t, p) => {
        const f = p < 0.33 ? 523.25 : p < 0.66 ? 659.25 : 783.99;
        const localP = (p % 0.333) / 0.333;
        const env = Math.exp(-localP * 3.8) * (1 - 0.2 * p);
        return (Math.sin(2 * Math.PI * f * t) * 0.82 + Math.sin(2 * Math.PI * f * 2 * t) * 0.18) * env;
      }),
    "erro.wav": () =>
      sintetizar(0.28, (t, p) => {
        const f = p < 0.48 ? 270 : 195;
        const localP = p < 0.48 ? p / 0.48 : (p - 0.48) / 0.52;
        const env = Math.exp(-localP * 4.2);
        return (Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(2 * Math.PI * f * 1.5 * t) * 0.25) * env;
      }),
  };
}

export function garantirSfxPadrao(kitDir = KIT_DIR, { forcar = false } = {}) {
  const dir = path.resolve(kitDir, "assets", "sfx");
  const catalogo = gerarCatalogoSfx();
  const criados = [];
  const mantidos = [];
  for (const [nome, gerar] of Object.entries(catalogo)) {
    const dest = path.join(dir, nome);
    if (!forcar && fs.existsSync(dest)) {
      mantidos.push(nome);
      continue;
    }
    gravarWav(dest, gerar());
    criados.push(nome);
  }
  return { dir, criados, mantidos, total: Object.keys(catalogo).length };
}

/* ============================================================================
   2. PORTAO DE ROTEIRO (--roteiro): detector de vicios de IA, gancho e ritmo
   ============================================================================ */

const CLICHES_IA = [
  /\bn[aã]o\s+(?:[eé]|se\s+trata\s+de)\b[^.!?\n]{2,60}[—–-]\s*(?:[eé]|mas)\b/i,
  /\bn[aã]o\s+se\s+trata\s+de\b/i,
  /\bem\s+um\s+mundo\s+onde\b/i,
  /\bmergulhar\s+(?:fundo|nessa|nesse|no|na)\b/i,
  /\bvale\s+ressaltar\b/i,
  /\bno\s+final\s+das\s+contas\b/i,
  /\ba\s+verdade\s+[eé]\s+que\b/i,
  /\bessa\s+jornada\b|\bjornada\s+fascinante\b/i,
  /\bdesvendar\s+(?:os\s+segredos|esse\s+mist[eé]rio)\b/i,
  /\bal[eé]m\s+disso,\b/i,
];

const ABERTURAS_GENERICAS = [
  /^(?:ol[aá]|oi|fala\s+pessoal|e\s+a[ií]|bem-?vind[oa]s?)\b/i,
  /^voc[eê]\s+j[aá]\s+parou\s+(?:pra|para)\s+pensar\b/i,
  /^(?:hoje\s+(?:n[oó]s\s+)?vamos|no\s+v[ií]deo\s+de\s+hoje)\b/i,
];

function auditarRoteiro(caminho, formato = "16:9") {
  const abs = path.resolve(caminho);
  if (!fs.existsSync(abs)) {
    console.error(`ERRO: roteiro não encontrado: ${abs}`);
    process.exitCode = 1;
    return;
  }
  const bruto = fs.readFileSync(abs, "utf8");
  const linhas = bruto.split(/\r?\n/);

  // Remove frontmatter, headings markdown, comentarios e marcacoes [cena]
  const falas = [];
  let emFrontmatter = false;
  for (let i = 0; i < linhas.length; i += 1) {
    const l = linhas[i].trim();
    if (i === 0 && l === "---") { emFrontmatter = true; continue; }
    if (emFrontmatter) { if (l === "---") emFrontmatter = false; continue; }
    if (!l || l.startsWith("#") || l.startsWith(">") || l.startsWith("<!--") || /^---+$/.test(l)) continue;
    const limpa = l
      .replace(/\[[^\]]+\]/g, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/\*([^*]+)\*/g, "$1")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\s+/g, " ")
      .trim();
    if (limpa) falas.push({ linha: i + 1, texto: limpa });
  }

  const textoCompleto = falas.map((f) => f.texto).join(" ");
  const palavras = textoCompleto.split(/\s+/).filter(Boolean);
  const durEst = +(palavras.length / 2.55).toFixed(1);
  const isShort = formato === "9:16" || /short/i.test(formato);

  const erros = [];
  const alertas = [];

  // 1. Duracao estimada
  if (isShort && (durEst < 22 || durEst > 68)) {
    alertas.push(`Duração estimada de ${durEst}s (${palavras.length} palavras) fora da janela ideal de Short (30–60s).`);
  } else if (!isShort && (durEst < 180 || durEst > 450)) {
    alertas.push(`Duração estimada de ${Math.round(durEst / 60)}m${Math.round(durEst % 60)}s (${palavras.length} palavras) fora da janela padrão de longo (4–6 min).`);
  }

  // 2. Gancho nas primeiras 15 palavras
  const inicio = palavras.slice(0, 15).join(" ");
  for (const rx of ABERTURAS_GENERICAS) {
    if (rx.test(inicio)) {
      erros.push(`Gancho genérico na abertura ("${inicio.slice(0, 70)}..."). Comece direto no atrito ou situação concreta.`);
    }
  }

  // 3. Travessoes de IA
  const travessoes = (textoCompleto.match(/[—–]/g) || []).length;
  const maxTrav = isShort ? 1 : 4;
  if (travessoes > maxTrav) {
    alertas.push(`Excesso de travessões (${travessoes} encontrados; teto sugerido: ${maxTrav}). Troque por ponto final ou vírgula natural.`);
  }

  // 4. Cliches de IA linha a linha
  for (const f of falas) {
    for (const rx of CLICHES_IA) {
      if (rx.test(f.texto)) {
        alertas.push(`Linha ${f.linha} — frase com cara de IA: "${f.texto.slice(0, 90)}"`);
        break;
      }
    }
  }

  // 5. Frases longas e monotonia
  const sentencas = textoCompleto.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
  const tamanhos = sentencas.map((s) => s.split(/\s+/).filter(Boolean).length);
  const longas = sentencas.filter((_s, idx) => tamanhos[idx] > 28);
  if (longas.length > 0) {
    alertas.push(`${longas.length} frase(s) com mais de 28 palavras (difíceis de narrar sem perder fôlego). Ex.: "${longas[0].slice(0, 80)}..."`);
  }
  if (tamanhos.length >= 6) {
    const media = tamanhos.reduce((a, b) => a + b, 0) / tamanhos.length;
    const variancia = tamanhos.reduce((a, b) => a + (b - media) ** 2, 0) / tamanhos.length;
    if (Math.sqrt(variancia) < 3.2) {
      alertas.push(`Ritmo uniforme (desvio padrão ${Math.sqrt(variancia).toFixed(1)} palavras/frase). Alterne frases curtas de impacto com explicações médias.`);
    }
  }

  console.log(`\n[AUDITOR ROTEIRO] ${path.basename(abs)} (${isShort ? "9:16 Short" : "16:9 Longo"})`);
  console.log(`Palavras: ${palavras.length} · Duração estimada: ~${durEst}s · Frases: ${sentencas.length}`);
  console.log(`Bloqueios: ${erros.length} · Alertas: ${alertas.length}`);
  if (erros.length) {
    console.log("\nBLOQUEIOS (corrigir antes do TTS):");
    erros.forEach((e) => console.log(`  [ERRO] ${e}`));
  }
  if (alertas.length) {
    console.log("\nALERTAS (revisar no pente-fino):");
    alertas.forEach((a) => console.log(`  [AVISO] ${a}`));
  }
  console.log("\nChecklist Duas Cadeiras antes de gravar a voz:");
  console.log("  1. O gancho dos primeiros 5s conversa com a capa sem repetir o título?");
  console.log("  2. Há pelo menos 1 exemplo concreto do cotidiano em vez de abstração?");
  console.log("  3. O final paga a pergunta/promessa feita na abertura?");

  if (erros.length > 0) process.exitCode = 1;
}

/* ============================================================================
   3. AUDITORIA DETERMINISTICA DA MONTAGEM
   ============================================================================ */

const PECAS_MUNDO_VISUAL = new Set([
  "figura", "imagem", "tela", "barco", "icone", "cartao", "grafico", "quadros",
  "feixe-luz", "aurora-liquida", "forma-viva", "camada-profunda", "papel-rasgado",
  "recorte-jornal", "polaroid", "odometro", "spotlight-foto", "comparador-cinema",
  "numero-impacto", "linha-historia", "mapa-rota", "tela-device", "notificacao-cinema",
  "medidor-cinema", "grafico-linha", "card-perfil", "fim",
  "capitulo", "lista-cinema", "citacao-cinema",
  "clipe-citacao", "prova-tela", "fala-cinetica", "carimbo-impacto", "caminho-menu",
  "quiz-comentarios", "telao", "captura", "ranking", "checklist",
  "comparar", "janela", "celular", "chat", "codigo", "terminal",
  "barra", "barras", "gauge", "fluxo", "etapas", "linha-tempo",
  "janela-noite", "pensamentos", "onda", "mar", "mapa", "porta", "quadro",
  "balanca", "cobertor", "ventilador", "cerebro-guarda", "tela-de-celular", "fundo",
]);

const PECAS_TEXTO_SOLTO = new Set(["titulo", "texto", "tag", "fala-cinetica"]);

function contarPalavrasPeca(p) {
  let texto = "";
  for (const k of ["texto", "titulo", "sub", "rotulo", "legenda", "nota", "mensagem", "citacao"]) {
    if (typeof p[k] === "string") texto += " " + p[k];
  }
  if (Array.isArray(p.linhas)) texto += " " + p.linhas.join(" ");
  if (Array.isArray(p.itens)) {
    for (const it of p.itens) {
      if (typeof it === "string") texto += " " + it;
      else if (it && typeof it === "object") texto += " " + (it.texto || it.titulo || it.rotulo || "");
    }
  }
  if (Array.isArray(p.pecas)) {
    return p.pecas.reduce((acc, sub) => acc + contarPalavrasPeca(sub), texto.trim().split(/\s+/).filter(Boolean).length);
  }
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

function coletarPecasRecursivo(pecas = [], out = []) {
  for (const p of pecas) {
    if (!p || typeof p !== "object") continue;
    out.push(p);
    if (Array.isArray(p.pecas)) coletarPecasRecursivo(p.pecas, out);
  }
  return out;
}

async function carregarMontagem(montagemArg) {
  const abs = path.resolve(KIT_DIR, montagemArg);
  if (!fs.existsSync(abs)) {
    throw new Error(`Montagem não encontrada: ${abs}`);
  }
  const mod = await import(pathToFileURL(abs).href + `?t=${Date.now()}`);
  const film = mod.default;
  if (!film || !Array.isArray(film.cenas)) {
    throw new Error(`Arquivo não exporta default { cenas: [...] }: ${abs}`);
  }
  return { abs, film };
}

export async function auditarMontagem(montagemArg, { dir = KIT_DIR, silencioso = false } = {}) {
  const { abs, film } = await carregarMontagem(montagemArg);
  const outDir = path.resolve(KIT_DIR, dir || KIT_DIR);
  const isShort = film.formato === "9:16";
  const erros = [];
  const alertas = [];
  /* a última cena com peça `fim` é esticada pelo build até o piso do cartão
     (fimMinimoDaMontagem): o auditor mede a mesma janela para não acusar
     "peça nunca aparece" ou "cena congelada" no cartão esticado */
  const fimB = fimMin(film);
  const dursB = film.cenas.map((c, i) =>
    i === film.cenas.length - 1 && fimB > 0 && temPecaFim(c) && Number(c.dur || 0) > 0 && Number(c.dur || 0) < fimB
      ? fimB
      : Number(c.dur || 0),
  );

  const posesUsadas = new Map();
  let cenasComFigura = 0;
  let assinaturaAnterior = null;
  let duracoesSeguidasIguais = 1;
  let durAnterior = null;

  // 1. Checagem por cena
  const idsCenas = new Set();
  film.cenas.forEach((cena, idx) => {
    const bloco = cena.bloco || "livre";
    const cid = cena.id || `c${String(idx + 1).padStart(2, "0")}-${bloco}`;
    idsCenas.add(cid);
    const dur = dursB[idx];
    const v = cena.valores || {};

    if (dur <= 0) {
      erros.push(`${cid}: duração inválida (${dur}s).`);
    }

    // Ritmo: duracoes muito iguais em sequencia
    if (durAnterior !== null && Math.abs(dur - durAnterior) < 0.35) {
      duracoesSeguidasIguais += 1;
      if (duracoesSeguidasIguais === 4) {
        alertas.push(`${cid}: 4+ cenas seguidas com duração quase idêntica (~${dur.toFixed(1)}s). Varie o ritmo dos cortes.`);
      }
    } else {
      duracoesSeguidasIguais = 1;
    }
    durAnterior = dur;

    if (bloco === "livre") {
      const pecasRaiz = Array.isArray(v.pecas) ? v.pecas : [];
      const todas = coletarPecasRecursivo(pecasRaiz);
      const usaLayoutAuto = Boolean(v.layout || v.pilha);

      if (pecasRaiz.length === 0) {
        erros.push(`${cid}: cena livre sem nenhuma peça.`);
        return;
      }

      // 1a. Mapa visual (detecta cena de slide)
      const temMundo = todas.some((p) => PECAS_MUNDO_VISUAL.has(p.tipo)) || Boolean(v.fundo || v.imagem || v.escuro);
      if (!temMundo && dur >= 3) {
        alertas.push(`${cid} (${dur.toFixed(1)}s): cena "slide" (só texto, sem imagem/ícone/gráfico/elemento visual).`);
      }

      // 1b. Poses e excesso de personagem
      let cenaTemFigura = false;
      for (const p of todas) {
        if (p.tipo === "figura") {
          cenaTemFigura = true;
          const pose = p.pose || "(sem pose)";
          if (!posesUsadas.has(pose)) posesUsadas.set(pose, []);
          posesUsadas.get(pose).push(cid);
        }
      }
      if (cenaTemFigura) cenasComFigura += 1;

      // 1c. Pecas soltas sem x/y (quando nao usa layout/pilha)
      if (!usaLayoutAuto) {
        for (const p of pecasRaiz) {
          if (PECAS_TEXTO_SOLTO.has(p.tipo)) {
            const temX = p.x !== undefined || p.left !== undefined || p.right !== undefined;
            const temY = p.y !== undefined || p.top !== undefined || p.bottom !== undefined;
            if (!temX || !temY) {
              alertas.push(`${cid}: peça "${p.tipo}" solta sem ${!temX ? "x" : "y"} (pode colar na borda; use layout auto ou x/y).`);
            }
          }
        }
      }

      // 1d. Tempos (`vazios` e `marcas-fora`) — usa tambem data-at resolvidos de compositions/<cid>.html quando ja buildado
      const temposNum = [];
      for (const p of todas) {
        if (typeof p.at === "number") {
          if (p.at >= dur - 0.08 && dur > 0.5) {
            erros.push(`${cid}: peça "${p.tipo}" tem at=${p.at}s >= duração da cena (${dur}s) — nunca aparece.`);
          } else if (p.at >= 0) {
            temposNum.push(p.at);
          }
        } else if (p.at === null) {
          temposNum.push(0);
        }
      }
      const compHtml = path.resolve(outDir, "compositions", `${cid}.html`);
      if (fs.existsSync(compHtml)) {
        const htmlTxt = fs.readFileSync(compHtml, "utf8");
        for (const m of htmlTxt.matchAll(/data-at="(\d+(?:\.\d+)?)"/g)) {
          const val = parseFloat(m[1]);
          if (Number.isFinite(val)) {
            if (val >= dur - 0.08 && dur > 0.5) {
              erros.push(`${cid}: data-at=${val}s resolvido >= duração da cena (${dur}s) — elemento nunca aparece.`);
            } else {
              temposNum.push(val);
            }
          }
        }
      }
      const temposUnicos = [...new Set(temposNum.map((t) => +t.toFixed(2)))].sort((a, b) => a - b);
      if (temposUnicos.length >= 2 && temposUnicos[1] - temposUnicos[0] > 1.5) {
        alertas.push(`${cid}: possível papel vazio — 1ª peça em ${temposUnicos[0].toFixed(2)}s e 2ª só em ${temposUnicos[1].toFixed(2)}s.`);
      }
      if (dur >= 7.5) {
        const beatsMeio = temposUnicos.filter((t) => t > 0.8 && t < dur - 0.8);
        if (beatsMeio.length === 0) {
          alertas.push(`${cid} (${dur.toFixed(1)}s): cena longa sem nenhum beat intermediário (pode parecer congelada).`);
        }
      }

      // 1e. Parede de texto
      const palavrasCena = pecasRaiz.reduce((acc, p) => acc + contarPalavrasPeca(p), 0);
      const tetoPalavras = isShort ? 20 : 34;
      if (palavrasCena > tetoPalavras) {
        alertas.push(`${cid}: parede de texto (${palavrasCena} palavras na tela; teto sugerido: ${tetoPalavras}).`);
      }

      // 1f. Cenas gemeas consecutivas
      const assinatura = `${v.layout || "livre"}|${v.tema || film.tema || "padrao"}|${pecasRaiz.map((p) => p.tipo).join(",")}`;
      if (assinatura === assinaturaAnterior && pecasRaiz.length > 0) {
        alertas.push(`${cid}: cena gêmea da anterior (mesmo layout, tema e tipos de peça). Varie a composição.`);
      }
      assinaturaAnterior = assinatura;
    } else {
      assinaturaAnterior = bloco;
    }
  });

  // 2. Poses repetidas e excesso de personagem
  for (const [pose, onde] of posesUsadas.entries()) {
    if (onde.length > 1) {
      alertas.push(`Pose "${pose}" repetida ${onde.length}x (${onde.join(", ")}). Varie poses para evitar repetição.`);
    }
  }
  if (film.cenas.length >= 5 && cenasComFigura / film.cenas.length > 0.65) {
    alertas.push(`Personagem (figura) em ${cenasComFigura}/${film.cenas.length} cenas (${Math.round((cenasComFigura / film.cenas.length) * 100)}%). Personagem é complemento, não muleta.`);
  }

  // 3. Saude sonora
  const temAudio = Array.isArray(film.audio) && film.audio.length > 0;
  if (!temAudio) {
    alertas.push(`Montagem sem trilha/narração em "audio".`);
  }
  const dirSfx = path.resolve(KIT_DIR, "assets", "sfx");
  const temSfxPasta = fs.existsSync(dirSfx) && fs.readdirSync(dirSfx).some((f) => f.endsWith(".wav"));
  if (film.sfxAuto !== false && !temSfxPasta) {
    alertas.push(`sfxAuto ativo, mas assets/sfx/ não tem WAVs. Rode "node ferramentas/auditar.mjs --sfx" (ou rode o build).`);
  }

  // 4. Checa compositions/ ja buildadas para palavras nao resolvidas (marcas-fora)
  const dirComp = path.resolve(outDir, "compositions");
  const composicoesVerificadas = [];
  if (fs.existsSync(dirComp)) {
    const htmls = fs.readdirSync(dirComp).filter((f) => {
      if (!f.endsWith(".html")) return false;
      if (/^(?:tr-|ov-)/.test(f)) return false;
      const base = f.slice(0, -5);
      return idsCenas.has(base) || /^(?:c|s)\d+/.test(base);
    });
    for (const h of htmls) {
      composicoesVerificadas.push(h);
      const txt = fs.readFileSync(path.join(dirComp, h), "utf8");
      const naoResolvidos = txt.match(/data-at="[^0-9"][^"]*"/g);
      if (naoResolvidos && naoResolvidos.length > 0) {
        erros.push(`${h}: âncora por palavra não resolvida (${naoResolvidos.slice(0, 3).join(", ")}). Confira fala.json.`);
      }
    }
  }

  // Score 0-100
  const score = Math.max(0, Math.min(100, 100 - erros.length * 18 - alertas.length * 5));

  if (!silencioso) {
    console.log(`\n[AUDITOR MONTAGEM] ${path.basename(abs)} · ${isShort ? "9:16" : "16:9"} · ${film.cenas.length} cenas (composições checadas: ${composicoesVerificadas.length})`);
    console.log(`Score: ${score}/100 · Bloqueios: ${erros.length} · Alertas: ${alertas.length}`);
    if (erros.length) {
      console.log("\nBLOQUEIOS (corrigir antes do render):");
      erros.forEach((e) => console.log(`  [ERRO] ${e}`));
    }
    if (alertas.length) {
      console.log("\nALERTAS (revisar):");
      alertas.forEach((a) => console.log(`  [AVISO] ${a}`));
    }
    if (!erros.length && !alertas.length) {
      console.log("  Nenhum erro ou alerta determinístico encontrado.");
    }
  }

  if (erros.length > 0 && !silencioso) process.exitCode = 1;
  return { score, erros, alertas, composicoesVerificadas, outDir };
}

/* ============================================================================
   4. GERADOR DE PRANCHA DE FRAMES CROSS-PLATFORM (--prancha)
   ============================================================================ */

function acharHfCli() {
  const candidatos = [
    path.resolve(KIT_DIR, "motor", "hf.js"),
    path.resolve(KIT_DIR, "motor", "hf.mjs"),
    path.resolve(KIT_DIR, "build", "hf.mjs"),
  ];
  return candidatos.find((c) => fs.existsSync(c)) || null;
}

async function gerarPrancha(montagemArg, prefixoOut = "work/prancha", { dir = KIT_DIR, timeoutSeg = 180 } = {}) {
  const { film } = await carregarMontagem(montagemArg);
  const outDir = path.resolve(KIT_DIR, dir || KIT_DIR);
  const hfCli = acharHfCli();
  if (!hfCli) {
    console.error("ERRO: CLI hf.mjs não encontrado em motor/.");
    process.exitCode = 1;
    return;
  }
  const indexHtml = path.resolve(outDir, "index.html");
  if (!fs.existsSync(indexHtml)) {
    console.error(`ERRO: index.html não encontrado em ${outDir}. Rode o build antes de --prancha.`);
    process.exitCode = 1;
    return;
  }

  const isShort = film.formato === "9:16";
  const fimP = fimMin(film);
  const dursP = film.cenas.map((c, i) =>
    i === film.cenas.length - 1 && fimP > 0 && temPecaFim(c) && Number(c.dur || 0) > 0 && Number(c.dur || 0) < fimP
      ? fimP
      : Number(c.dur || 0),
  );
  const pontos = [];
  let cursor = 0;
  film.cenas.forEach((cena, idx) => {
    const dur = dursP[idx];
    if (dur <= 0) return;
    const cid = cena.id || `c${String(idx + 1).padStart(2, "0")}-${cena.bloco || "livre"}`;
    const inicio = +(cursor + Math.min(0.18, dur * 0.15)).toFixed(2);
    const meio = +(cursor + dur * 0.5).toFixed(2);
    const fim = +(cursor + Math.max(0.2, dur - 0.25)).toFixed(2);

    pontos.push({ t: inicio, rotulo: `${cid} ini ${inicio}s` });
    if (dur >= 2.2) pontos.push({ t: meio, rotulo: `${cid} meio ${meio}s` });
    if (dur >= 4.0) pontos.push({ t: fim, rotulo: `${cid} fim ${fim}s` });
    cursor += dur;
  });

  // Limita a 24 frames (2 pranchas 4x3) pegando amostragem uniforme se filme for muito longo
  let selecionados = pontos;
  if (pontos.length > 24) {
    selecionados = [];
    for (let i = 0; i < 24; i += 1) {
      selecionados.push(pontos[Math.floor((i * pontos.length) / 24)]);
    }
  }

  const atArg = selecionados.map((p) => p.t).join(",");
  console.log(`[PRANCHA] Capturando ${selecionados.length} quadros estratégicos (${isShort ? "9:16" : "16:9"})...`);

  const tmpSnaps = path.resolve(KIT_DIR, "work", "_snaps_prancha");
  fs.rmSync(tmpSnaps, { recursive: true, force: true });
  fs.mkdirSync(tmpSnaps, { recursive: true });

  const timeoutMs = Math.max(10, Number(timeoutSeg) || 180) * 1000;
  console.log(`[PRANCHA] Executando hf snapshot (timeout ${Math.round(timeoutMs / 1000)}s) em ${outDir}...`);
  const snapArgs = [hfCli, "snapshot", outDir, "--at", atArg, "--no-end", "-o", tmpSnaps];
  const snap = spawnSync(process.execPath, snapArgs, {
    cwd: KIT_DIR,
    stdio: "inherit",
    timeout: timeoutMs,
  });
  if (snap.error?.code === "ETIMEDOUT") {
    fs.rmSync(tmpSnaps, { recursive: true, force: true });
    console.error(`ERRO: hf snapshot excedeu o timeout de ${Math.round(timeoutMs / 1000)}s (use --timeout <seg>).`);
    process.exitCode = 1;
    return;
  }
  if (snap.status !== 0) {
    fs.rmSync(tmpSnaps, { recursive: true, force: true });
    console.error("ERRO: hf snapshot falhou.");
    process.exitCode = 1;
    return;
  }

  // Coleta PNGs recursivamente em tmpSnaps (suporta raiz ou subpastas)
  const coletarPngs = (dir, acc = []) => {
    if (!fs.existsSync(dir)) return acc;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) coletarPngs(full, acc);
      else if (ent.name.endsWith(".png")) acc.push(full);
    }
    return acc;
  };
  const pngs = coletarPngs(tmpSnaps).sort((a, b) => {
    const na = parseFloat((/(\d+(?:\.\d+)?)s/.exec(path.basename(a)) || [])[1] || "0");
    const nb = parseFloat((/(\d+(?:\.\d+)?)s/.exec(path.basename(b)) || [])[1] || "0");
    return na - nb;
  });

  if (pngs.length === 0) {
    fs.rmSync(tmpSnaps, { recursive: true, force: true });
    console.error(`ERRO: nenhum PNG encontrado em ${tmpSnaps}.`);
    process.exitCode = 1;
    return;
  }

  const cols = isShort ? 4 : 3;
  const rows = 3;
  const porFolha = cols * rows;
  const cellW = isShort ? 360 : 640;
  const cellH = isShort ? 640 : 360;
  const outBase = path.resolve(KIT_DIR, prefixoOut);
  fs.mkdirSync(path.dirname(outBase), { recursive: true });

  const folhasGeradas = [];
  for (let start = 0; start < pngs.length; start += porFolha) {
    const lote = pngs.slice(start, start + porFolha);
    const folhaIdx = Math.floor(start / porFolha) + 1;
    const outFile = `${outBase}-${String(folhaIdx).padStart(2, "0")}.png`;

    const args = ["-y", "-hide_banner", "-loglevel", "error"];
    lote.forEach((p) => args.push("-i", p));

    const fontes = [
      "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
      "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
      "C:/Windows/Fonts/arialbd.ttf",
      "C:/Windows/Fonts/arial.ttf",
    ];
    const fonte = fontes.find((f) => fs.existsSync(f));
    const fontArg = fonte ? `:fontfile='${fonte.replace(/:/g, "\\:")}'` : "";

    // Tenta montar com drawtext (timestamp + cena); se ffmpeg sem libfreetype, cai para grade limpa
    const montarFiltro = (comTexto) => {
      const filtros = [];
      for (let i = 0; i < lote.length; i += 1) {
        const meta = selecionados[start + i];
        const nomeBase = path.basename(lote[i], ".png");
        const label = (meta ? meta.rotulo : nomeBase).replace(/[:'\\]/g, " ");
        const dt = comTexto
          ? `,drawbox=x=0:y=0:w=iw:h=34:color=black@0.75:t=fill,drawtext=text='${label}'${fontArg}:x=10:y=8:fontsize=20:fontcolor=white`
          : "";
        filtros.push(`[${i}:v]scale=${cellW}:${cellH}:force_original_aspect_ratio=decrease,pad=${cellW}:${cellH}:(ow-iw)/2:(oh-ih)/2:color=#141414${dt}[v${i}]`);
      }
      const n = lote.length;
      const atualRows = Math.ceil(n / cols);
      if (n === 1) {
        filtros.push(`[v0]copy[out]`);
      } else {
        const inputs = Array.from({ length: n }, (_, i) => `[v${i}]`).join("");
        filtros.push(`${inputs}xstack=inputs=${n}:layout=${Array.from({ length: n }, (_, i) => `${(i % cols) * cellW}_${Math.floor(i / cols) * cellH}`).join("|")}:fill=#141414[out]`);
      }
      return { fc: filtros.join(";"), atualRows };
    };

    let res = spawnSync("ffmpeg", [...args, "-filter_complex", montarFiltro(true).fc, "-map", "[out]", "-frames:v", "1", outFile], {
      encoding: "utf8",
      timeout: 60000,
    });
    if (res.status !== 0) {
      res = spawnSync("ffmpeg", [...args, "-filter_complex", montarFiltro(false).fc, "-map", "[out]", "-frames:v", "1", outFile], {
        encoding: "utf8",
        timeout: 60000,
      });
    }
    if (res.status === 0 && fs.existsSync(outFile)) {
      folhasGeradas.push(path.relative(KIT_DIR, outFile));
    } else {
      console.error(`AVISO: ffmpeg falhou na folha ${folhaIdx}: ${res.stderr || ""}`);
    }
  }

  fs.rmSync(tmpSnaps, { recursive: true, force: true });

  console.log(`\n[PRANCHA OK] ${folhasGeradas.length} folha(s) gerada(s):`);
  folhasGeradas.forEach((f) => console.log(`  - ${f}`));
  console.log("\nProtocolo Promotor dos 5 Defeitos (obrigatório antes de aprovar):");
  console.log("  Abra as pranchas acima e liste os 5 PIORES momentos (timestamp + defeito).");
  console.log("  Corrija todos os bloqueantes (texto cortado, sobreposição, frame 0 errado, cena vazia).");
}

/* ============================================================================
   5. ENTRYPOINT CLI
   ============================================================================ */

async function main() {
  const args = process.argv.slice(2);
  if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
    console.log(`Uso:
  node ferramentas/auditar.mjs <montagem/slug.mjs> [--dir <outDir>]                 Auditoria determinística
  node ferramentas/auditar.mjs <montagem/slug.mjs> --prancha [out] [--dir <outDir>] [--timeout <seg>]
  node ferramentas/auditar.mjs --roteiro <roteiro.md> [--formato 16:9|9:16]
  node ferramentas/auditar.mjs --sfx [--forcar]                                     Sintetiza 16 SFX WAV em assets/sfx/`);
    return;
  }

  let dirOpt = KIT_DIR;
  let timeoutSeg = 180;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--dir" && args[i + 1]) dirOpt = args[++i];
    else if (args[i].startsWith("--dir=")) dirOpt = args[i].slice("--dir=".length);
    else if (args[i] === "--timeout" && args[i + 1]) timeoutSeg = Number(args[++i]);
    else if (args[i].startsWith("--timeout=")) timeoutSeg = Number(args[i].slice("--timeout=".length));
  }

  if (args.includes("--sfx") || args.includes("--gerar-sfx")) {
    const forcar = args.includes("--forcar");
    const r = garantirSfxPadrao(KIT_DIR, { forcar });
    console.log(`[SFX] ${r.criados.length} criado(s), ${r.mantidos.length} mantido(s) em ${path.relative(KIT_DIR, r.dir)}/ (total: ${r.total})`);
    return;
  }

  const idxRot = args.indexOf("--roteiro");
  if (idxRot !== -1) {
    const arq = args[idxRot + 1];
    const idxFmt = args.indexOf("--formato");
    const fmt = idxFmt !== -1 ? args[idxFmt + 1] : "16:9";
    auditarRoteiro(arq, fmt);
    return;
  }

  // Primeiro argumento posicional (ignorando valores de --dir / --timeout / --prancha)
  const flagsComValor = new Set(["--dir", "--timeout", "--formato", "--roteiro"]);
  let montagemArg = null;
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (flagsComValor.has(a)) { i += 1; continue; }
    if (a === "--prancha") {
      if (args[i + 1] && !args[i + 1].startsWith("-")) i += 1;
      continue;
    }
    if (!a.startsWith("-")) { montagemArg = a; break; }
  }
  if (!montagemArg) {
    console.error("ERRO: informe o caminho da montagem.");
    process.exitCode = 1;
    return;
  }

  const idxPrancha = args.indexOf("--prancha");
  if (idxPrancha !== -1) {
    const out = args[idxPrancha + 1] && !args[idxPrancha + 1].startsWith("-") ? args[idxPrancha + 1] : "work/prancha";
    await gerarPrancha(montagemArg, out, { dir: dirOpt, timeoutSeg });
    return;
  }

  await auditarMontagem(montagemArg, { dir: dirOpt });
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isDirect) {
  main().catch((err) => {
    console.error(`ERRO: ${err.message}`);
    process.exitCode = 1;
  });
}
