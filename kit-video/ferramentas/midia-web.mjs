#!/usr/bin/env node
/* ============================================================
   KIT-VIDEO — EXTRATOR DE MÍDIA WEB (ESM PURO · ZERO DEPS)
   Comandos:
     search    "<consulta>" [--type image|video|all] [--limit 8]
     wikimedia "<consulta>" [--index 1] [--type image|video|all] [--out-dir <pasta>] [--name <arquivo>] [--to-png] [--max-width <px>] [--trim-start <seg>] [--trim-duration <seg>]
     download  <url>        [--out-dir <pasta>] [--name <arquivo>] [--to-png] [--max-width <px>] [--trim-start <seg>] [--trim-duration <seg>]
     capture   <url>        [--out-dir <pasta>] [--name <arquivo>] [--viewport desktop|mobile] [--scale 1|2]
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import dns from "node:dns/promises";
import { spawn, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { localizarChromeHeadless } from "../motor/medir-alvo.mjs";

const USER_AGENT =
  "KitVideo-MidiaWeb/1.0 (+https://commons.wikimedia.org; educational video toolkit; Node.js)";
const DEFAULT_OUT_DIR_REL = path.join("assets", "imagens", "web");
const DEFAULT_MAX_BYTES = 100 * 1024 * 1024; // 100 MB
const DEFAULT_TIMEOUT_MS = 30_000;
const MAX_REDIRECTS = 5;

const MIME_TO_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
  "image/avif": ".avif",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/ogg": ".ogv",
  "video/quicktime": ".mov",
  "application/pdf": ".pdf",
};

const VIDEO_EXTS = new Set([".mp4", ".webm", ".mov", ".mkv", ".ogv", ".avi", ".m4v"]);
const IMAGE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif", ".bmp", ".tif", ".tiff"]);
const WINDOWS_RESERVED_NAMES = new Set([
  "con", "prn", "aux", "nul",
  "com1", "com2", "com3", "com4", "com5", "com6", "com7", "com8", "com9",
  "lpt1", "lpt2", "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9",
]);

/* ------------------------------------------------------------
   AJUDA CLI
   ------------------------------------------------------------ */

export function textoAjuda() {
  return `
Kit-Video — Extrator de Mídia Web (Wikimedia Commons · Download · Captura)

Uso:
  node ferramentas/midia-web.mjs <comando> <alvo> [opções]

Comandos:
  1) Buscar mídia livre no Wikimedia Commons (sem baixar):
     node ferramentas/midia-web.mjs search "<consulta>" [--type image|video|all] [--limit 8]

  2) Buscar e baixar direto do Wikimedia Commons (com créditos em sources.json):
     node ferramentas/midia-web.mjs wikimedia "<consulta>" [--index 1] [--type image|video|all] [--out-dir <pasta>] [--name <arquivo>] [--to-png] [--max-width <px>] [--trim-start <seg>] [--trim-duration <seg>]

  3) Baixar arquivo de URL pública (imagem, SVG/logo, vídeo, PDF):
     node ferramentas/midia-web.mjs download <url> [--out-dir <pasta>] [--name <arquivo>] [--to-png] [--max-width <px>] [--trim-start <seg>] [--trim-duration <seg>]

  4) Capturar print PNG limpo de página web em alta resolução:
     node ferramentas/midia-web.mjs capture <url> [--out-dir <pasta>] [--name <arquivo>] [--viewport desktop|mobile] [--scale 1|2]

Observações:
  - Se --out-dir não for informado, salva em assets/imagens/web/.
  - Apenas URLs públicas http/https são aceitas (proteção anti-SSRF ativa).
  - Limite de download: 100 MB · timeout de rede: 30s · máx. 5 redirects.
`.trim();
}

/* ------------------------------------------------------------
   PARSER DE ARGUMENTOS
   ------------------------------------------------------------ */

function lerValorFlag(argv, idx, flag) {
  const val = argv[idx + 1];
  if (val === undefined || val === "" || val.startsWith("-")) {
    throw new Error(`Informe um valor válido após ${flag}. Use --help para ver a sintaxe.`);
  }
  return val;
}

export function parseArgs(argv = []) {
  if (!Array.isArray(argv) || argv.length === 0 || argv.includes("--help") || argv.includes("-h")) {
    return { help: true };
  }

  const command = String(argv[0] || "").trim().toLowerCase();
  const validCommands = new Set(["search", "wikimedia", "download", "capture"]);
  if (!validCommands.has(command)) {
    throw new Error(
      `Comando desconhecido: "${argv[0]}". Use search, wikimedia, download ou capture (ou --help).`,
    );
  }

  const rest = argv.slice(1);
  const parsed = {
    help: false,
    command,
    positional: "",
    type: "image",
    limit: 8,
    index: 1,
    outDir: undefined,
    fileName: undefined,
    convertToPng: false,
    trimStartSec: undefined,
    trimDurationSec: undefined,
    maxWidth: undefined,
    viewport: "desktop",
    scale: 2,
  };

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    switch (token) {
      case "--type": {
        const val = lerValorFlag(rest, i, token).toLowerCase();
        if (!["image", "video", "all"].includes(val)) {
          throw new Error(`Valor inválido para --type: "${val}". Use image, video ou all.`);
        }
        parsed.type = val;
        i += 1;
        break;
      }
      case "--limit": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseInt(raw, 10);
        if (!Number.isFinite(n) || n < 1 || n > 50 || String(n) !== raw.trim()) {
          throw new Error(`Valor inválido para --limit: "${raw}". Use um inteiro entre 1 e 50.`);
        }
        parsed.limit = n;
        i += 1;
        break;
      }
      case "--index": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseInt(raw, 10);
        if (!Number.isFinite(n) || n < 1 || String(n) !== raw.trim()) {
          throw new Error(`Valor inválido para --index: "${raw}". Use um inteiro >= 1.`);
        }
        parsed.index = n;
        i += 1;
        break;
      }
      case "--out-dir":
      case "--dir":
        parsed.outDir = lerValorFlag(rest, i, token);
        i += 1;
        break;
      case "--name":
      case "--out":
      case "-o":
        parsed.fileName = lerValorFlag(rest, i, token);
        i += 1;
        break;
      case "--to-png":
        parsed.convertToPng = true;
        break;
      case "--trim-start": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseFloat(raw);
        if (!Number.isFinite(n) || n < 0) {
          throw new Error(`Valor inválido para --trim-start: "${raw}". Use segundos >= 0.`);
        }
        parsed.trimStartSec = n;
        i += 1;
        break;
      }
      case "--trim-duration": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseFloat(raw);
        if (!Number.isFinite(n) || n <= 0) {
          throw new Error(`Valor inválido para --trim-duration: "${raw}". Use segundos > 0.`);
        }
        parsed.trimDurationSec = n;
        i += 1;
        break;
      }
      case "--max-width": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseInt(raw, 10);
        if (!Number.isFinite(n) || n < 16 || String(n) !== raw.trim()) {
          throw new Error(`Valor inválido para --max-width: "${raw}". Use pixels >= 16.`);
        }
        parsed.maxWidth = n;
        i += 1;
        break;
      }
      case "--viewport": {
        const val = lerValorFlag(rest, i, token).toLowerCase();
        if (!["desktop", "mobile"].includes(val)) {
          throw new Error(`Valor inválido para --viewport: "${val}". Use desktop ou mobile.`);
        }
        parsed.viewport = val;
        i += 1;
        break;
      }
      case "--scale": {
        const raw = lerValorFlag(rest, i, token);
        const n = Number.parseInt(raw, 10);
        if (![1, 2].includes(n) || String(n) !== raw.trim()) {
          throw new Error(`Valor inválido para --scale: "${raw}". Use 1 ou 2.`);
        }
        parsed.scale = n;
        i += 1;
        break;
      }
      default:
        if (!token.startsWith("-") && !parsed.positional) {
          parsed.positional = token;
          break;
        }
        throw new Error(`Argumento desconhecido: "${token}". Use --help para ver as opções.`);
    }
  }

  if (!parsed.positional) {
    const alvo = command === "search" || command === "wikimedia" ? "os termos de busca" : "a URL";
    throw new Error(`Informe ${alvo} após "${command}". Use --help para ver exemplos.`);
  }

  return parsed;
}

/* ------------------------------------------------------------
   SEGURANÇA — SANITIZAÇÃO DE NOME & PROTEÇÃO ANTI-SSRF
   ------------------------------------------------------------ */

export function sanitizarNome(nomeBruto, fallback = "recurso") {
  const raw = String(nomeBruto ?? "").trim();
  if (!raw) return fallback;

  // Remove qualquer caminho (evita path traversal tipo ../../arquivo ou C:\foo\bar)
  const semCaminho = raw.replace(/\\/g, "/").split("/").filter(Boolean).pop() || "";
  const semTraversal = semCaminho.replace(/\.\.+/g, ".");

  // Remove caracteres de controle e caracteres inválidos no Windows
  let limpo = semTraversal
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[<>:"/\\|?*]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[\s.-]+|[\s.]+$/g, "");

  if (!limpo) return fallback;

  // Separa base e extensão para proteger nomes reservados do Windows e limitar tamanho
  const extMatch = /(\.[A-Za-z0-9]{1,10})$/.exec(limpo);
  let ext = extMatch ? extMatch[1].toLowerCase() : "";
  let base = ext ? limpo.slice(0, -ext.length) : limpo;

  base = base.replace(/^[\s.-]+|[\s.-]+$/g, "");
  if (!base) base = fallback;

  if (WINDOWS_RESERVED_NAMES.has(base.toLowerCase())) {
    base = `_${base}`;
  }

  const maxBaseLen = Math.max(16, 120 - ext.length);
  if (base.length > maxBaseLen) {
    base = base.slice(0, maxBaseLen).replace(/[\s.-]+$/g, "");
  }

  return `${base}${ext}`;
}

function ipv4ParaInt(ip) {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v < 0 || v > 255) return null;
    num = (num << 8) | v;
  }
  return num >>> 0;
}

function ehIpv4Bloqueado(ip) {
  const n = ipv4ParaInt(ip);
  if (n === null) return true;
  const a = (n >>> 24) & 255;
  const b = (n >>> 16) & 255;
  const c = (n >>> 8) & 255;

  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved/broadcast

  return false;
}

function expandirIpv6(ip) {
  const semZona = ip.split("%")[0].toLowerCase();

  // Trata sufixo IPv4 pontilhado (ex.: ::ffff:127.0.0.1)
  let work = semZona;
  const lastColon = work.lastIndexOf(":");
  if (lastColon !== -1 && work.slice(lastColon + 1).includes(".")) {
    const v4 = ipv4ParaInt(work.slice(lastColon + 1));
    if (v4 === null) return null;
    const hi = ((v4 >>> 16) & 0xffff).toString(16);
    const lo = (v4 & 0xffff).toString(16);
    work = `${work.slice(0, lastColon)}:${hi}:${lo}`;
  }

  const sides = work.split("::");
  if (sides.length > 2) return null;

  const left = sides[0] ? sides[0].split(":").filter(Boolean) : [];
  const right = sides.length === 2 && sides[1] ? sides[1].split(":").filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (sides.length === 1 && missing !== 0) return null;
  if (sides.length === 2 && missing < 1) return null;

  const groups = [
    ...left,
    ...Array(sides.length === 2 ? missing : 0).fill("0"),
    ...right,
  ];
  if (groups.length !== 8) return null;

  const nums = [];
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    nums.push(Number.parseInt(g, 16));
  }
  return nums;
}

export function ehIpBloqueado(ipBruto) {
  const ip = String(ipBruto || "").trim().replace(/^\[|\]$/g, "");
  const tipo = net.isIP(ip.split("%")[0]);
  if (tipo === 4) return ehIpv4Bloqueado(ip);
  if (tipo === 6) {
    const g = expandirIpv6(ip);
    if (!g) return true;

    const tudoZero = g.every((x) => x === 0);
    if (tudoZero) return true; // ::
    if (g.slice(0, 7).every((x) => x === 0) && g[7] === 1) return true; // ::1

    // ::ffff:0:0/96 (IPv4-mapped IPv6)
    if (g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0xffff) {
      const a = (g[6] >>> 8) & 255;
      const b = g[6] & 255;
      const c = (g[7] >>> 8) & 255;
      const d = g[7] & 255;
      return ehIpv4Bloqueado(`${a}.${b}.${c}.${d}`);
    }

    // 64:ff9b::/96 (NAT64)
    if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
      const a = (g[6] >>> 8) & 255;
      const b = g[6] & 255;
      const c = (g[7] >>> 8) & 255;
      const d = g[7] & 255;
      return ehIpv4Bloqueado(`${a}.${b}.${c}.${d}`);
    }

    if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 (unique local)
    if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
    if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
    if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // 2001:db8::/32 (docs)
    return false;
  }
  return true;
}

export async function validarUrlPublica(rawUrl, { lookup = dns.lookup, allowPrivate = false } = {}) {
  let parsed;
  try {
    parsed = new URL(String(rawUrl || "").trim());
  } catch {
    throw new Error(`URL inválida: "${rawUrl}". Informe uma URL completa começando com https:// ou http://.`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(
      `Protocolo bloqueado ("${parsed.protocol}"). Apenas URLs http:// e https:// são permitidas.`,
    );
  }

  const hostRaw = parsed.hostname.toLowerCase().replace(/\.+$/, "");
  const host = hostRaw.replace(/^\[|\]$/g, "");
  if (!host) {
    throw new Error(`URL sem hostname válido: "${rawUrl}".`);
  }

  if (allowPrivate) {
    return { url: parsed, hostname: host, addresses: [] };
  }

  if (
    host === "localhost" ||
    host === "localhost.localdomain" ||
    host === "metadata" ||
    host === "metadata.google.internal" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    throw new Error(`Host bloqueado por proteção anti-SSRF: "${host}".`);
  }

  if (net.isIP(host) !== 0) {
    if (ehIpBloqueado(host)) {
      throw new Error(`Endereço IP privado/local bloqueado por proteção anti-SSRF: "${host}".`);
    }
    return { url: parsed, hostname: host, addresses: [{ address: host, family: net.isIP(host) }] };
  }

  let addresses;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch (err) {
    throw new Error(`Não foi possível resolver DNS para "${host}": ${err.message}`);
  }

  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new Error(`Nenhum endereço DNS encontrado para "${host}".`);
  }

  for (const rec of addresses) {
    if (ehIpBloqueado(rec.address)) {
      throw new Error(
        `Host "${host}" resolve para IP privado/local bloqueado (${rec.address}) — proteção anti-SSRF.`,
      );
    }
  }

  return { url: parsed, hostname: host, addresses };
}

/* ------------------------------------------------------------
   FETCH SEGURO (ANTI-SSRF POR REDIRECT + LIMITE DE TAMANHO)
   ------------------------------------------------------------ */

async function fetchSeguro(
  rawUrl,
  {
    headers = {},
    timeoutMs = DEFAULT_TIMEOUT_MS,
    maxBytes = DEFAULT_MAX_BYTES,
    maxRedirects = MAX_REDIRECTS,
    fetchImpl = fetch,
    lookup = dns.lookup,
    allowPrivate = false,
  } = {},
) {
  let currentUrl = String(rawUrl);
  let redirects = 0;

  while (true) {
    await validarUrlPublica(currentUrl, { lookup, allowPrivate });

    const res = await fetchImpl(currentUrl, {
      method: "GET",
      redirect: "manual",
      headers: {
        "User-Agent": USER_AGENT,
        ...headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      redirects += 1;
      if (redirects > maxRedirects) {
        throw new Error(`Limite de ${maxRedirects} redirecionamentos excedido para "${rawUrl}".`);
      }
      currentUrl = new URL(res.headers.get("location"), currentUrl).href;
      continue;
    }

    if (!res.ok) {
      throw new Error(`Falha HTTP ${res.status} (${res.statusText || "erro"}) ao acessar "${currentUrl}".`);
    }

    const contentLengthHeader = res.headers.get("content-length");
    if (contentLengthHeader) {
      const declared = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declared) && declared > maxBytes) {
        throw new Error(
          `Arquivo excede o limite de ${(maxBytes / (1024 * 1024)).toFixed(0)} MB (${declared} bytes).`,
        );
      }
    }

    const chunks = [];
    let total = 0;

    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (total > maxBytes) {
            await reader.cancel();
            throw new Error(
              `Download interrompido: excedeu o limite de ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.`,
            );
          }
          chunks.push(Buffer.from(value));
        }
      } finally {
        reader.releaseLock();
      }
    } else {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.byteLength > maxBytes) {
        throw new Error(
          `Download excedeu o limite de ${(maxBytes / (1024 * 1024)).toFixed(0)} MB.`,
        );
      }
      chunks.push(buf);
      total = buf.byteLength;
    }

    return {
      finalUrl: currentUrl,
      status: res.status,
      contentType: (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase(),
      buffer: Buffer.concat(chunks, total),
    };
  }
}

/* ------------------------------------------------------------
   REGISTRO DE FONTES (sources.json IDEMPOTENTE)
   ------------------------------------------------------------ */

export function registrarFonte(destDir, entry) {
  fs.mkdirSync(destDir, { recursive: true });
  const sourcesPath = path.join(destDir, "sources.json");

  let data = { updatedAt: new Date().toISOString(), items: [] };
  if (fs.existsSync(sourcesPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(sourcesPath, "utf8"));
      if (Array.isArray(raw)) {
        data = { updatedAt: new Date().toISOString(), items: raw };
      } else if (raw && typeof raw === "object" && Array.isArray(raw.items)) {
        data = raw;
      }
    } catch {
      // Se sources.json estiver corrompido, recomeça limpo
    }
  }

  const now = new Date().toISOString();
  const normalizedEntry = {
    ...entry,
    updatedAt: now,
    addedAt: entry.addedAt || now,
  };

  const idx = data.items.findIndex(
    (it) =>
      it &&
      ((normalizedEntry.fileName && it.fileName === normalizedEntry.fileName) ||
        (normalizedEntry.savedPath && it.savedPath === normalizedEntry.savedPath)),
  );

  if (idx >= 0) {
    normalizedEntry.addedAt = data.items[idx].addedAt || now;
    data.items[idx] = { ...data.items[idx], ...normalizedEntry };
  } else {
    data.items.push(normalizedEntry);
  }

  data.updatedAt = now;
  fs.writeFileSync(sourcesPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");

  return { sourcesPath, entry: idx >= 0 ? data.items[idx] : normalizedEntry, total: data.items.length };
}

/* ------------------------------------------------------------
   WIKIMEDIA COMMONS — BUSCA
   ------------------------------------------------------------ */

function limparHtml(str) {
  if (!str) return null;
  const limpo = String(str)
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
  return limpo || null;
}

function montarCreditoSugerido({ author, license, source = "Wikimedia Commons" }) {
  const partes = [];
  if (author) partes.push(author);
  if (source) partes.push(source);
  const base = partes.join(" / ");
  return license ? `Fonte: ${base} (${license})` : `Fonte: ${base}`;
}

export async function searchWikimediaCommons({
  query,
  type = "image",
  limit = 8,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = fetch,
  lookup = dns.lookup,
  allowPrivate = false,
} = {}) {
  const q = String(query || "").trim();
  if (!q) throw new Error('Informe uma consulta não vazia para "search".');

  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 8));
  const fetchLimit = type === "all" ? safeLimit : Math.min(50, safeLimit * 3);

  const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
  apiUrl.searchParams.set("action", "query");
  apiUrl.searchParams.set("format", "json");
  apiUrl.searchParams.set("origin", "*");
  apiUrl.searchParams.set("generator", "search");
  apiUrl.searchParams.set("gsrsearch", q);
  apiUrl.searchParams.set("gsrnamespace", "6");
  apiUrl.searchParams.set("gsrlimit", String(fetchLimit));
  apiUrl.searchParams.set("prop", "imageinfo");
  apiUrl.searchParams.set("iiprop", "url|mime|size|extmetadata");

  const { buffer } = await fetchSeguro(apiUrl.href, {
    headers: { Accept: "application/json" },
    timeoutMs,
    maxBytes: 10 * 1024 * 1024,
    fetchImpl,
    lookup,
    allowPrivate,
  });

  const payload = JSON.parse(buffer.toString("utf8"));
  const pagesObj = payload?.query?.pages || {};
  const pages = Object.values(pagesObj).sort((a, b) => (a.index ?? 9999) - (b.index ?? 9999));

  const items = [];
  for (const page of pages) {
    const info = Array.isArray(page?.imageinfo) ? page.imageinfo[0] : null;
    if (!info?.url) continue;

    const mime = String(info.mime || "").toLowerCase();
    if (type === "image" && !mime.startsWith("image/")) continue;
    if (type === "video" && !mime.startsWith("video/")) continue;
    if (type === "all" && !mime.startsWith("image/") && !mime.startsWith("video/")) continue;

    const meta = info.extmetadata || {};
    const author = limparHtml(meta.Artist?.value || meta.Credit?.value);
    const license = limparHtml(meta.LicenseShortName?.value || meta.License?.value);
    const licenseUrl = meta.LicenseUrl?.value ? String(meta.LicenseUrl.value).trim() : null;
    const descriptionUrl = info.descriptionurl || info.descriptionshorturl || null;
    const rawFileName = String(page.title || "").replace(/^File:/i, "");
    const creditoSugerido = montarCreditoSugerido({ author, license });

    items.push({
      index: items.length + 1,
      title: page.title || rawFileName,
      fileName: sanitizarNome(rawFileName, `wikimedia-${items.length + 1}`),
      url: info.url,
      mime,
      width: Number.isFinite(info.width) ? info.width : null,
      height: Number.isFinite(info.height) ? info.height : null,
      author,
      license,
      licenseUrl,
      descriptionUrl,
      creditoSugerido,
    });

    if (items.length >= safeLimit) break;
  }

  return items;
}

/* ------------------------------------------------------------
   DOWNLOAD & PÓS-PROCESSAMENTO FFMPEG
   ------------------------------------------------------------ */

function inferirExtensao({ fileName, url, contentType }) {
  if (fileName) {
    const ext = path.extname(fileName).toLowerCase();
    if (ext && /^\.[a-z0-9]{1,8}$/.test(ext)) return ext;
  }
  if (contentType && MIME_TO_EXT[contentType]) {
    return MIME_TO_EXT[contentType];
  }
  try {
    const u = new URL(url);
    const ext = path.extname(u.pathname).toLowerCase();
    if (ext && /^\.[a-z0-9]{1,8}$/.test(ext)) return ext;
  } catch {}
  return ".bin";
}

function rodarFfmpeg(args, timeoutMs = 60_000) {
  const res = spawnSync("ffmpeg", args, {
    encoding: "utf8",
    timeout: timeoutMs,
    windowsHide: true,
  });
  if (res.error) {
    throw new Error(`Falha ao executar ffmpeg: ${res.error.message}. Verifique se o ffmpeg está no PATH.`);
  }
  if (res.status !== 0) {
    const detalhe = (res.stderr || res.stdout || "").trim().slice(-400);
    throw new Error(`ffmpeg encerrou com código ${res.status}: ${detalhe}`);
  }
}

export async function downloadWebAsset({
  url,
  destDir = path.resolve(process.cwd(), DEFAULT_OUT_DIR_REL),
  fileName,
  convertToPng = false,
  maxWidth,
  trimStartSec,
  trimDurationSec,
  attribution,
  maxBytes = DEFAULT_MAX_BYTES,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fetchImpl = fetch,
  lookup = dns.lookup,
  allowPrivate = false,
} = {}) {
  const { finalUrl, contentType, buffer } = await fetchSeguro(url, {
    timeoutMs,
    maxBytes,
    fetchImpl,
    lookup,
    allowPrivate,
  });

  fs.mkdirSync(destDir, { recursive: true });

  const ext = inferirExtensao({ fileName, url: finalUrl, contentType });
  let baseName;
  if (fileName) {
    baseName = sanitizarNome(fileName, "recurso");
    if (!path.extname(baseName)) baseName = `${baseName}${ext}`;
  } else {
    let urlBase = "";
    try {
      const u = new URL(finalUrl);
      urlBase = decodeURIComponent(path.basename(u.pathname));
    } catch {}
    baseName = sanitizarNome(urlBase || `recurso-${Date.now()}${ext}`, `recurso-${Date.now()}${ext}`);
    if (!path.extname(baseName)) baseName = `${baseName}${ext}`;
  }

  let finalPath = path.join(destDir, baseName);
  fs.writeFileSync(finalPath, buffer);

  const isVideo = contentType.startsWith("video/") || VIDEO_EXTS.has(path.extname(finalPath).toLowerCase());
  const isImage = contentType.startsWith("image/") || IMAGE_EXTS.has(path.extname(finalPath).toLowerCase());
  const precisaTrim = trimStartSec !== undefined || trimDurationSec !== undefined;
  let transformed = false;

  if (isVideo && (precisaTrim || maxWidth)) {
    const outName = `${path.basename(finalPath, path.extname(finalPath))}.mp4`;
    const tmpOut = path.join(destDir, `.tmp-${Date.now()}-${outName}`);
    const ffArgs = ["-y"];
    if (trimStartSec !== undefined) ffArgs.push("-ss", String(trimStartSec));
    ffArgs.push("-i", finalPath);
    if (trimDurationSec !== undefined) ffArgs.push("-t", String(trimDurationSec));
    if (maxWidth) ffArgs.push("-vf", `scale='min(${maxWidth},iw)':-2`);
    // Seek-safe para HyperFrames: GOP curto (-g 15) + yuv420p + faststart
    ffArgs.push("-c:v", "libx264", "-g", "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-c:a", "aac", "-b:a", "128k", tmpOut);

    rodarFfmpeg(ffArgs);
    const targetPath = path.join(destDir, outName);
    if (finalPath !== targetPath && fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
    fs.renameSync(tmpOut, targetPath);
    finalPath = targetPath;
    baseName = outName;
    transformed = true;
  } else if (isImage && (convertToPng || maxWidth)) {
    const outExt = convertToPng ? ".png" : path.extname(finalPath).toLowerCase();
    const outName = `${path.basename(finalPath, path.extname(finalPath))}${outExt}`;
    const tmpOut = path.join(destDir, `.tmp-${Date.now()}-${outName}`);
    const ffArgs = ["-y", "-i", finalPath];
    if (maxWidth) ffArgs.push("-vf", `scale='min(${maxWidth},iw)':-1`);
    ffArgs.push("-frames:v", "1", tmpOut);

    rodarFfmpeg(ffArgs);
    const targetPath = path.join(destDir, outName);
    if (finalPath !== targetPath && fs.existsSync(finalPath)) fs.unlinkSync(finalPath);
    fs.renameSync(tmpOut, targetPath);
    finalPath = targetPath;
    baseName = outName;
    transformed = true;
  }

  const stat = fs.statSync(finalPath);
  const creditoSugerido = attribution
    ? montarCreditoSugerido({
        author: attribution.author,
        license: attribution.license,
        source: attribution.source || "Web",
      })
    : `Fonte: ${new URL(finalUrl).hostname}`;

  const registro = registrarFonte(destDir, {
    fileName: baseName,
    savedPath: finalPath,
    url,
    finalUrl,
    mime: convertToPng && isImage ? "image/png" : contentType || null,
    bytes: stat.size,
    transformed,
    attribution: attribution || null,
    creditoSugerido,
  });

  return {
    fileName: baseName,
    savedPath: finalPath,
    relativePath: path.relative(process.cwd(), finalPath),
    url,
    finalUrl,
    mime: convertToPng && isImage ? "image/png" : contentType || null,
    bytes: stat.size,
    transformed,
    sourcesPath: registro.sourcesPath,
    attribution: attribution || null,
    creditoSugerido,
  };
}

/* ------------------------------------------------------------
   CAPTURA DE PÁGINA WEB (CHROME/EDGE HEADLESS VIA CDP)
   ------------------------------------------------------------ */

async function capturarViaCdp(chromePath, { url, width, height, scale, timeoutMs }) {
  const args = [
    "--headless=new",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--remote-debugging-port=0",
    `--window-size=${width},${height}`,
    "about:blank",
  ];

  const proc = spawn(chromePath, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let ws = null;

  try {
    const wsUrl = await new Promise((resolve, reject) => {
      let buf = "";
      const timer = setTimeout(() => {
        reject(new Error(`Timeout iniciando Chrome/Edge headless (${buf.slice(-200)})`));
      }, Math.min(timeoutMs, 15_000));

      const onData = (chunk) => {
        buf += chunk.toString("utf8");
        const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(buf);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      };
      proc.stderr.on("data", onData);
      proc.stdout.on("data", onData);
      proc.on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      });
      proc.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`Browser headless encerrou inesperadamente (código ${code})`));
      });
    });

    const u = new URL(wsUrl);
    const listRes = await fetch(`http://127.0.0.1:${u.port}/json/list`, {
      signal: AbortSignal.timeout(5000),
    });
    const targets = await listRes.json();
    const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl) || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error("Nenhum target de página CDP disponível.");
    }

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timeout conectando WebSocket CDP")), 5000);
      ws.addEventListener("open", () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener("error", (ev) => {
        clearTimeout(timer);
        reject(new Error(`Erro WebSocket CDP: ${ev.message || "falha"}`));
      });
    });

    let nextId = 1;
    const pendentes = new Map();
    const listeners = [];

    ws.addEventListener("message", (ev) => {
      let msg;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.id && pendentes.has(msg.id)) {
        const { resolve, reject } = pendentes.get(msg.id);
        pendentes.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        for (const fn of [...listeners]) fn(msg);
      }
    });

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = nextId++;
        const timer = setTimeout(() => {
          pendentes.delete(id);
          reject(new Error(`Timeout no comando CDP ${method}`));
        }, timeoutMs);
        pendentes.set(id, {
          resolve: (val) => {
            clearTimeout(timer);
            resolve(val);
          },
          reject: (err) => {
            clearTimeout(timer);
            reject(err);
          },
        });
        ws.send(JSON.stringify({ id, method, params }));
      });

    const waitEvent = (eventName, waitMs) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`Timeout aguardando ${eventName}`)), waitMs);
        const fn = (msg) => {
          if (msg.method === eventName) {
            clearTimeout(timer);
            const idx = listeners.indexOf(fn);
            if (idx >= 0) listeners.splice(idx, 1);
            resolve(msg.params);
          }
        };
        listeners.push(fn);
      });

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: scale,
      mobile: width <= 500,
    });

    const loadPromise = waitEvent("Page.loadEventFired", timeoutMs);
    await send("Page.navigate", { url });
    await loadPromise;

    // Pequena pausa para fontes web e layout estabilizarem
    await new Promise((r) => setTimeout(r, 400));

    const shot = await send("Page.captureScreenshot", { format: "png" });
    if (!shot?.data) throw new Error("CDP não retornou imagem PNG.");
    return Buffer.from(shot.data, "base64");
  } finally {
    try {
      ws?.close();
    } catch {}
    try {
      proc.kill("SIGKILL");
    } catch {}
  }
}

export async function captureWebpageScreenshot({
  url,
  destDir = path.resolve(process.cwd(), DEFAULT_OUT_DIR_REL),
  fileName,
  viewport = "desktop",
  scale = 2,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  lookup = dns.lookup,
  allowPrivate = false,
  chromePath: customChromePath,
} = {}) {
  const { url: parsedUrl } = await validarUrlPublica(url, { lookup, allowPrivate });

  const chromePath = customChromePath || localizarChromeHeadless();
  if (!chromePath) {
    throw new Error(
      "Nenhum Chrome/Edge headless encontrado. Instale Chrome/Edge ou defina a variável CHROME_PATH.",
    );
  }

  fs.mkdirSync(destDir, { recursive: true });

  const isMobile = viewport === "mobile";
  const width = isMobile ? 390 : 1440;
  const height = isMobile ? 844 : 900;
  const safeScale = scale === 1 ? 1 : 2;

  const slugPadrao = `${parsedUrl.hostname}-${viewport}.png`;
  let outName = sanitizarNome(fileName || slugPadrao, "captura.png");
  if (!outName.toLowerCase().endsWith(".png")) {
    outName = `${outName.replace(/\.[^.]+$/, "")}.png`;
  }
  const outPath = path.join(destDir, outName);

  const pngBuffer = await capturarViaCdp(chromePath, {
    url: parsedUrl.href,
    width,
    height,
    scale: safeScale,
    timeoutMs,
  });

  fs.writeFileSync(outPath, pngBuffer);
  const stat = fs.statSync(outPath);

  const creditoSugerido = `Captura: ${parsedUrl.hostname}`;
  const registro = registrarFonte(destDir, {
    fileName: outName,
    savedPath: outPath,
    url: parsedUrl.href,
    finalUrl: parsedUrl.href,
    mime: "image/png",
    bytes: stat.size,
    viewport,
    width: width * safeScale,
    height: height * safeScale,
    scale: safeScale,
    creditoSugerido,
  });

  return {
    fileName: outName,
    savedPath: outPath,
    relativePath: path.relative(process.cwd(), outPath),
    url: parsedUrl.href,
    mime: "image/png",
    viewport,
    width: width * safeScale,
    height: height * safeScale,
    scale: safeScale,
    bytes: stat.size,
    sourcesPath: registro.sourcesPath,
    creditoSugerido,
  };
}

/* ------------------------------------------------------------
   CLI RUNNER
   ------------------------------------------------------------ */

async function runCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(textoAjuda());
    return;
  }

  if (args.command === "search") {
    const items = await searchWikimediaCommons({
      query: args.positional,
      type: args.type,
      limit: args.limit,
    });
    console.log(
      JSON.stringify(
        { ok: true, query: args.positional, type: args.type, count: items.length, items },
        null,
        2,
      ),
    );
    return;
  }

  const destDir = args.outDir
    ? path.isAbsolute(args.outDir)
      ? path.resolve(args.outDir)
      : path.resolve(process.cwd(), args.outDir)
    : path.resolve(process.cwd(), DEFAULT_OUT_DIR_REL);

  if (args.command === "download") {
    const asset = await downloadWebAsset({
      url: args.positional,
      destDir,
      fileName: args.fileName,
      convertToPng: args.convertToPng,
      maxWidth: args.maxWidth,
      trimStartSec: args.trimStartSec,
      trimDurationSec: args.trimDurationSec,
    });
    console.log(JSON.stringify({ ok: true, asset }, null, 2));
    return;
  }

  if (args.command === "wikimedia") {
    const items = await searchWikimediaCommons({
      query: args.positional,
      type: args.type,
      limit: Math.max(8, args.index),
    });
    if (items.length === 0) {
      throw new Error(`Nenhum resultado encontrado no Wikimedia Commons para "${args.positional}".`);
    }
    const chosen = items[Math.max(0, Math.min(items.length - 1, args.index - 1))];
    const asset = await downloadWebAsset({
      url: chosen.url,
      destDir,
      fileName: args.fileName || chosen.fileName,
      convertToPng: args.convertToPng,
      maxWidth: args.maxWidth,
      trimStartSec: args.trimStartSec,
      trimDurationSec: args.trimDurationSec,
      attribution: {
        source: "Wikimedia Commons",
        title: chosen.title,
        author: chosen.author,
        license: chosen.license,
        licenseUrl: chosen.licenseUrl,
        descriptionUrl: chosen.descriptionUrl,
      },
    });
    console.log(
      JSON.stringify(
        { ok: true, chosen, asset, creditoSugerido: chosen.creditoSugerido },
        null,
        2,
      ),
    );
    return;
  }

  if (args.command === "capture") {
    const asset = await captureWebpageScreenshot({
      url: args.positional,
      destDir,
      fileName: args.fileName,
      viewport: args.viewport,
      scale: args.scale,
    });
    console.log(JSON.stringify({ ok: true, asset }, null, 2));
    return;
  }
}

function ehExecucaoDireta() {
  if (!process.argv[1]) return false;
  const entryHref = pathToFileURL(path.resolve(process.argv[1])).href;
  if (import.meta.url === entryHref) return true;
  if (process.platform === "win32") {
    return import.meta.url.toLowerCase() === entryHref.toLowerCase();
  }
  return false;
}

if (ehExecucaoDireta()) {
  runCli().catch((err) => {
    console.error(`Erro: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
