#!/usr/bin/env node
/* ============================================================
   WRAPPER HYPERFRAMES — KIT-VIDEO v3 (`motor/hf.mjs`)
   - Localiza automaticamente `node_modules/.bin/hyperframes` no workspace
     (suporte Windows `.cmd`/`.exe` e Unix; fallback `npx hyperframes@latest`).
   - Limpa `.hf-tmp` e `.hyperframes` ao finalizar quando executa em `kit-video/`
     (exceto `snapshot --keep` fora de staging) e suporta `--staging` opt-in
     em diretório temporário do sistema (`os.tmpdir()`).
   - Em composições 9:16 (1080×1920), injeta automaticamente
     `--safe-zone shorts` e `--caption-zone x0=0;y0=.82;x1=1;y1=1` em `check` quando não informado.
   ============================================================ */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KIT_DIR = path.resolve(__dirname, "..");

export function localizarBinarioHyperframes(inicio = KIT_DIR, platform = process.platform) {
  const binNames =
    platform === "win32"
      ? ["hyperframes.cmd", "hyperframes.exe", "hyperframes"]
      : ["hyperframes"];

  let atual = path.resolve(inicio);
  for (let i = 0; i < 8; i += 1) {
    for (const name of binNames) {
      const bin = path.join(atual, "node_modules", ".bin", name);
      if (fs.existsSync(bin)) {
        return {
          cmd: bin,
          prefixArgs: [],
          shell: platform === "win32" && bin.toLowerCase().endsWith(".cmd"),
        };
      }
    }
    const pai = path.dirname(atual);
    if (pai === atual) break;
    atual = pai;
  }
  return {
    cmd: platform === "win32" ? "npx.cmd" : "npx",
    prefixArgs: ["--yes", process.env.HF_VERSION ? `hyperframes@${process.env.HF_VERSION}` : "hyperframes@latest"],
    shell: platform === "win32",
  };
}

function detectarVertical(dirAlvo) {
  const idx = path.join(dirAlvo, "index.html");
  if (!fs.existsSync(idx)) return false;
  const html = fs.readFileSync(idx, "utf8");
  return /data-width=["']1080["']/.test(html) && /data-height=["']1920["']/.test(html);
}

export function aplicarFlagsVerticais(subcmd, flags, vertical) {
  const resultado = [...flags];
  if (vertical && subcmd === "check") {
    const temSafeZone = resultado.some((f) => f === "--safe-zone" || f.startsWith("--safe-zone="));
    const temCaptionZone = resultado.some((f) => f === "--caption-zone" || f.startsWith("--caption-zone="));
    if (!temSafeZone) resultado.push("--safe-zone", "shorts");
    if (!temCaptionZone) resultado.push("--caption-zone", "x0=0;y0=.82;x1=1;y1=1");
  }
  return resultado;
}

function limparSujeiraHf(dirAlvo, { preservarTmp = false } = {}) {
  const alvos = preservarTmp ? [".hyperframes"] : [".hf-tmp", ".hyperframes"];
  for (const nome of alvos) {
    const p = path.join(dirAlvo, nome);
    if (fs.existsSync(p)) {
      fs.rmSync(p, { recursive: true, force: true });
    }
  }
}

function copiarSeNecessario(srcDir, dstDir) {
  fs.rmSync(dstDir, { recursive: true, force: true });
  fs.mkdirSync(dstDir, { recursive: true });

  const ignorar = new Set([".hf-tmp", ".hyperframes", "node_modules", ".git", "work", "output"]);
  const copiar = (s, d) => {
    fs.mkdirSync(d, { recursive: true });
    for (const ent of fs.readdirSync(s, { withFileTypes: true })) {
      if (ignorar.has(ent.name)) continue;
      const sp = path.join(s, ent.name);
      const dp = path.join(d, ent.name);
      if (ent.isDirectory()) copiar(sp, dp);
      else fs.copyFileSync(sp, dp);
    }
  };
  copiar(srcDir, dstDir);
}

function main() {
  const args = process.argv.slice(2);
  const subcmd = args[0];
  if (!subcmd) {
    console.error("Uso: node motor/hf.mjs <lint|check|snapshot|render|preview|publish> [dir] [--staging] [...flags]");
    process.exit(1);
  }

  const resto = args.slice(1);

  // Detecta se o primeiro argumento posicional é um diretório de projeto
  let dirAlvo = KIT_DIR;
  let flags = [];
  let pediuStaging = false;
  for (const item of resto) {
    if (item === "--staging") {
      pediuStaging = true;
    } else {
      flags.push(item);
    }
  }

  if (flags[0] && !flags[0].startsWith("-")) {
    const cand = path.resolve(KIT_DIR, flags[0]);
    if (fs.existsSync(cand) && fs.statSync(cand).isDirectory()) {
      dirAlvo = cand;
      flags = flags.slice(1);
    }
  }

  const ehKitDir = path.resolve(dirAlvo) === KIT_DIR;
  const comandosComStaging = new Set(["lint", "check", "snapshot", "render"]);
  const usarStaging = pediuStaging && comandosComStaging.has(subcmd);

  let dirExec = dirAlvo;
  const stageDir = path.join(os.tmpdir(), "kit-video-workspace", "active", "hf-stage");

  if (usarStaging) {
    copiarSeNecessario(dirAlvo, stageDir);
    dirExec = stageDir;
  }

  // Se for 9:16 e comando `check` (nunca `lint` ou `snapshot`), ativa zonas seguras de Shorts automaticamente
  const vertical = detectarVertical(dirExec);
  flags = aplicarFlagsVerticais(subcmd, flags, vertical);

  // Se for `render` e `-o/--output` relativo foi passado, resolve em relação ao KIT_DIR original
  for (let i = 0; i < flags.length; i += 1) {
    if ((flags[i] === "-o" || flags[i] === "--output") && flags[i + 1]) {
      flags[i + 1] = path.resolve(KIT_DIR, flags[i + 1]);
    }
  }

  const { cmd, prefixArgs, shell } = localizarBinarioHyperframes(KIT_DIR);
  const finalArgs = [...prefixArgs, subcmd, dirExec, ...flags];

  const proc = spawnSync(cmd, finalArgs, {
    stdio: "inherit",
    cwd: KIT_DIR,
    env: process.env,
    shell,
  });

  // Limpeza garantida dentro do diretório do kit (preserva .hf-tmp se snapshot --keep sem staging)
  if (ehKitDir) {
    const preservarTmp = !usarStaging && subcmd === "snapshot" && flags.includes("--keep");
    limparSujeiraHf(dirAlvo, { preservarTmp });
  }
  // Se snapshot com --keep em staging, informa onde ficaram os PNGs
  if (usarStaging && subcmd === "snapshot" && flags.includes("--keep")) {
    const snapsDir = path.join(stageDir, ".hf-tmp");
    if (fs.existsSync(snapsDir)) {
      console.log(`[hf] snapshots preservados em: ${snapsDir}`);
    }
  }

  process.exit(proc.status ?? 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
