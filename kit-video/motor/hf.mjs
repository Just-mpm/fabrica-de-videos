#!/usr/bin/env node
/* ============================================================
   WRAPPER HYPERFRAMES — KIT-VIDEO v3 (`motor/hf.mjs`)
   - Localiza automaticamente `node_modules/.bin/hyperframes` no workspace
     (fallback: `npx --yes hyperframes@0.9.104`).
   - Protege `canal/` contra sujeira `.hf-tmp` / `.hyperframes`:
     executa `lint`, `check`, `snapshot` e `render` em staging seguro
     em `/tmp/kit-video-workspace/active/hf-stage/` (ou limpa `.hf-tmp`
     e `.hyperframes` ao finalizar).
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

function localizarBinarioHyperframes(inicio = KIT_DIR) {
  let atual = path.resolve(inicio);
  for (let i = 0; i < 8; i += 1) {
    const bin = path.join(atual, "node_modules", ".bin", "hyperframes");
    if (fs.existsSync(bin)) return { cmd: bin, prefixArgs: [] };
    const pai = path.dirname(atual);
    if (pai === atual) break;
    atual = pai;
  }
  return { cmd: "npx", prefixArgs: ["--yes", "hyperframes@0.9.104"] };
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

function limparSujeiraHf(dirAlvo) {
  for (const nome of [".hf-tmp", ".hyperframes"]) {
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
    console.error("Uso: node motor/hf.mjs <lint|check|snapshot|render|preview|publish> [dir] [...flags]");
    process.exit(1);
  }

  const resto = args.slice(1);

  // Detecta se o primeiro argumento posicional é um diretório de projeto
  let dirAlvo = KIT_DIR;
  let flags = [...resto];
  if (flags[0] && !flags[0].startsWith("-")) {
    const cand = path.resolve(KIT_DIR, flags[0]);
    if (fs.existsSync(cand) && fs.statSync(cand).isDirectory()) {
      dirAlvo = cand;
      flags = flags.slice(1);
    }
  }

  const dentroDeCanal = dirAlvo.includes(`${path.sep}canal${path.sep}`);
  const comandosComStaging = new Set(["lint", "check", "snapshot", "render"]);
  const usarStaging = dentroDeCanal && comandosComStaging.has(subcmd);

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

  const { cmd, prefixArgs } = localizarBinarioHyperframes(KIT_DIR);
  const finalArgs = [...prefixArgs, subcmd, dirExec, ...flags];

  const proc = spawnSync(cmd, finalArgs, {
    stdio: "inherit",
    cwd: KIT_DIR,
    env: process.env,
  });

  // Limpeza garantida dentro de canal/ (nunca deixar .hf-tmp ou .hyperframes)
  if (dentroDeCanal) {
    limparSujeiraHf(dirAlvo);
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
