/* ============================================================
   MEDIÇÃO AUTOMÁTICA DE ALVO PARA `rabisco` (2D / CUSTOM / CANVAS)
   Resolve `alvo` em duas camadas:
     1. Rápida (sem browser): se o alvo for um `pecaId` de uma peça
        com `{ x, y, w, h }` explícitos numa cena `livre`, devolve
        a caixa instantaneamente com `padding`.
     2. Real no DOM (headless Chromium do HyperFrames via CDP nativo):
        abre a cena compilada em um servidor HTTP efêmero local no
        viewport exato W×H, avança `window.__timelines[cenaId].time(at)`,
        mede `el.getBoundingClientRect()`, aplica `padding` e fecha
        tudo de forma limpa.
   Zero dependências externas (usa Node 22 WebSocket + http nativos).
   ============================================================ */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
};

const cacheDom = new Map();

/**
 * Normaliza `valores.alvo` (string ou objeto) em `{ cena, seletor, pecaId, padding, at }`.
 */
export function normalizarAlvo(alvo, paddingPadrao = 14) {
  if (!alvo) return null;

  if (typeof alvo === "string") {
    const raw = alvo.trim();
    if (!raw) return null;

    // Formato "cenaId#seletor" ou "cenaId::seletor"
    const sep = raw.indexOf("::");
    if (sep > 0) {
      const cena = raw.slice(0, sep).trim();
      const sel = raw.slice(sep + 2).trim();
      return {
        cena,
        seletor: sel,
        pecaId: /^[A-Za-z0-9_-]+$/.test(sel) ? sel : sel.startsWith("#") ? sel.slice(1) : null,
        padding: paddingPadrao,
        at: null,
      };
    }

    if (raw.startsWith("#") || raw.startsWith(".") || raw.includes("[") || raw.includes(" ")) {
      return {
        cena: null,
        seletor: raw,
        pecaId: raw.startsWith("#") && /^#[A-Za-z0-9_-]+$/.test(raw) ? raw.slice(1) : null,
        padding: paddingPadrao,
        at: null,
      };
    }

    // Identificador simples de peça (`id: "formula"`)
    return {
      cena: null,
      seletor: `#${raw}, [data-peca-id="${raw}"], [data-camada-id="${raw}"]`,
      pecaId: raw,
      padding: paddingPadrao,
      at: null,
    };
  }

  if (typeof alvo === "object") {
    const pad = Number.isFinite(Number(alvo.padding)) ? Number(alvo.padding) : paddingPadrao;
    const pecaId = alvo.pecaId || (typeof alvo.id === "string" ? alvo.id : null);
    let seletor = alvo.seletor || alvo.selector || null;
    if (!seletor && pecaId) {
      seletor = `#${pecaId}, [data-peca-id="${pecaId}"], [data-camada-id="${pecaId}"]`;
    }
    return {
      cena: alvo.cena || null,
      seletor,
      pecaId,
      padding: pad,
      at: Number.isFinite(Number(alvo.at)) ? Number(alvo.at) : null,
    };
  }

  return null;
}

/**
 * Busca recursivamente uma peça com `id === pecaId` que tenha `x, y, w, h` explícitos.
 */
function buscarPecaPorId(lista = [], pecaId) {
  for (const p of lista || []) {
    if (!p || typeof p !== "object") continue;
    if (p.id === pecaId) return p;
    if (Array.isArray(p.pecas)) {
      const hit = buscarPecaPorId(p.pecas, pecaId);
      if (hit) return hit;
    }
  }
  return null;
}

export function tentarMedirPecaEstatica(cenaObj, alvoNorm, { W = 1920, H = 1080 } = {}) {
  if (!cenaObj || !alvoNorm?.pecaId) return null;
  if (cenaObj.bloco !== "livre") return null;
  const peca = buscarPecaPorId(cenaObj.valores?.pecas, alvoNorm.pecaId);
  if (!peca) return null;

  const x = Number(peca.x ?? peca.left);
  const y = Number(peca.y ?? peca.top);
  const w = Number(peca.w ?? peca.width ?? peca.largura);
  const h = Number(peca.h ?? peca.height ?? peca.altura);
  if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) return null;

  const pad = Math.max(0, Number(alvoNorm.padding ?? 14));
  const left = Math.max(0, Math.round(x - pad));
  const top = Math.max(0, Math.round(y - pad));
  const width = Math.min(W - left, Math.round(w + pad * 2));
  const height = Math.min(H - top, Math.round(h + pad * 2));
  return {
    caixa: { left, top, width, height },
    metodo: "estatico",
  };
}

/**
 * Localiza o executável Chromium headless instalado pelo HyperFrames ou pelo sistema.
 * Suporta Windows (`.exe` + caminhos padrão) e Linux/macOS.
 */
export function localizarChromeHeadless({
  platform = process.platform,
  env = process.env,
  homedir = os.homedir(),
  basesExtras = [],
} = {}) {
  if (env.CHROME_PATH && fs.existsSync(env.CHROME_PATH)) {
    return env.CHROME_PATH;
  }

  const isWin = platform === "win32";
  const nomesBin = isWin
    ? new Set(["chrome-headless-shell.exe", "chrome.exe", "chromium.exe"])
    : new Set(["chrome-headless-shell", "chrome", "chromium"]);

  const bases = [
    ...basesExtras,
    path.join(homedir, ".cache", "hyperframes", "chrome"),
    ...(isWin
      ? [
          path.join(env.LOCALAPPDATA || path.join(homedir, "AppData", "Local"), "hyperframes", "chrome"),
          path.join(env.USERPROFILE || homedir, ".cache", "hyperframes", "chrome"),
        ]
      : ["/root/.cache/hyperframes/chrome"]),
  ];

  const vistos = new Set();
  for (const base of bases) {
    if (!base || vistos.has(base) || !fs.existsSync(base)) continue;
    vistos.add(base);
    const fila = [base];
    while (fila.length) {
      const dir = fila.shift();
      let entradas;
      try {
        entradas = fs.readdirSync(dir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const ent of entradas) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) {
          fila.push(full);
        } else if (nomesBin.has(isWin ? ent.name.toLowerCase() : ent.name)) {
          if (isWin) return full;
          try {
            fs.accessSync(full, fs.constants.X_OK);
            return full;
          } catch {
            // não executável
          }
        }
      }
    }
  }

  const candidatosSistema = isWin
    ? [
        path.join(env.PROGRAMFILES || "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
        path.join(env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Google", "Chrome", "Application", "chrome.exe"),
        path.join(env.LOCALAPPDATA || path.join(homedir, "AppData", "Local"), "Google", "Chrome", "Application", "chrome.exe"),
        path.join(env.PROGRAMFILES || "C:\\Program Files", "Microsoft", "Edge", "Application", "msedge.exe"),
        path.join(env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
      ]
    : [
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/google-chrome",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      ];

  for (const sys of candidatosSistema) {
    if (sys && fs.existsSync(sys)) return sys;
  }
  return null;
}

function extrairConteudoTemplate(templateHtml) {
  const m = /<template[^>]*>([\s\S]*?)<\/template>/i.exec(String(templateHtml || ""));
  return m ? m[1] : String(templateHtml || "");
}

function montarPaginaMedicao({ templateHtml, cenaId, W, H }) {
  const miolo = extrairConteudoTemplate(templateHtml);
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <style>
    html, body {
      margin: 0;
      padding: 0;
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: #071226;
    }
  </style>
  <script src="assets/lib/gsap.min.js"></script>
  <script src="assets/lib/kit-motor.js"></script>
  <script>window.__timelines = window.__timelines || {};</script>
</head>
<body>
${miolo}
<script>
  window.__medirAlvo = async function(seletor, localT) {
    if (document.fonts && document.fonts.ready) {
      try { await document.fonts.ready; } catch {}
    }
    const tl = window.__timelines && window.__timelines['${cenaId}'];
    if (tl && typeof tl.time === 'function' && Number.isFinite(localT)) {
      tl.time(Math.max(0, localT), false);
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const el = document.querySelector(seletor);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    };
  };
</script>
</body>
</html>`;
}

function iniciarServidorEphemero(kitDir, htmlPagina) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
      if (urlPath === "/" || urlPath === "/__medir.html") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(htmlPagina);
        return;
      }

      const rel = urlPath.replace(/^\/+/, "");
      const abs = path.resolve(kitDir, rel);
      const checkRel = path.relative(kitDir, abs);
      if (checkRel.startsWith("..") || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(abs).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(abs).pipe(res);
    });

    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function abrirCdp(chromePath, W, H, timeoutMs = 10000) {
  const args = [
    "--headless",
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--remote-debugging-port=0",
    `--window-size=${W},${H}`,
    "about:blank",
  ];
  const proc = spawn(chromePath, args, { stdio: ["ignore", "pipe", "pipe"] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderrBuf = "";
    const timer = setTimeout(() => {
      reject(new Error(`timeout iniciando Chrome headless (${stderrBuf.slice(-240)})`));
    }, timeoutMs);

    const onData = (chunk) => {
      stderrBuf += chunk.toString("utf8");
      const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuf);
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
      reject(new Error(`Chrome headless encerrou cedo (code ${code})`));
    });
  });

  // Descobre o target de página via HTTP /json/list na mesma porta
  const u = new URL(wsUrl);
  const res = await fetch(`http://127.0.0.1:${u.port}/json/list`);
  const targets = await res.json();
  const pageTarget = targets.find((t) => t.type === "page" && t.webSocketDebuggerUrl) || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) {
    proc.kill("SIGKILL");
    throw new Error("nenhum target de página CDP disponível");
  }

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout conectando WebSocket CDP")), 5000);
    ws.addEventListener("open", () => {
      clearTimeout(timer);
      resolve();
    });
    ws.addEventListener("error", (ev) => {
      clearTimeout(timer);
      reject(new Error(`erro WebSocket CDP: ${ev.message || "falha"}`));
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
      listeners.forEach((fn) => fn(msg));
    }
  });

  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = nextId++;
      pendentes.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }

  function waitEvent(eventName, waitMs = 8000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout aguardando ${eventName}`)), waitMs);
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
  }

  async function fechar() {
    try {
      ws.close();
    } catch {}
    try {
      proc.kill("SIGKILL");
    } catch {}
  }

  return { send, waitEvent, fechar };
}

/**
 * Mede o `getBoundingClientRect()` real de um seletor CSS dentro de uma cena compilada.
 */
export async function medirAlvoNoDom({
  kitDir,
  templateHtml,
  cenaId,
  seletor,
  localT = 0.2,
  W = 1920,
  H = 1080,
  padding = 14,
}) {
  if (!seletor || !templateHtml) return null;

  const hash = crypto
    .createHash("sha256")
    .update(`${cenaId}|${seletor}|${localT.toFixed(3)}|${W}x${H}|${padding}|${templateHtml}`)
    .digest("hex")
    .slice(0, 16);

  if (cacheDom.has(hash)) return cacheDom.get(hash);

  const chromePath = localizarChromeHeadless();
  if (!chromePath) return null;

  const htmlPagina = montarPaginaMedicao({ templateHtml, cenaId, W, H });
  const { server, port } = await iniciarServidorEphemero(kitDir, htmlPagina);
  let cdp = null;

  try {
    cdp = await abrirCdp(chromePath, W, H, 10000);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: W,
      height: H,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const loadDone = cdp.waitEvent("Page.loadEventFired", 8000);
    await cdp.send("Page.navigate", { url: `http://127.0.0.1:${port}/__medir.html` });
    await loadDone;

    const expr = `window.__medirAlvo(${JSON.stringify(seletor)}, ${Number(localT).toFixed(3)})`;
    const evalRes = await cdp.send("Runtime.evaluate", {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
    });

    const rect = evalRes?.result?.value;
    if (!rect || !Number.isFinite(rect.width) || rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    const pad = Math.max(0, Number(padding) || 0);
    const left = Math.max(0, Math.round(rect.left - pad));
    const top = Math.max(0, Math.round(rect.top - pad));
    const width = Math.min(W - left, Math.round(rect.width + pad * 2));
    const height = Math.min(H - top, Math.round(rect.height + pad * 2));

    const resultado = {
      caixa: { left, top, width, height },
      bruto: {
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      metodo: "dom",
      cena: cenaId,
      seletor,
      at: +Number(localT).toFixed(2),
    };
    cacheDom.set(hash, resultado);
    return resultado;
  } finally {
    if (cdp) await cdp.fechar();
    await new Promise((r) => server.close(r));
  }
}
