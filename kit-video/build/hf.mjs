/* ============================================================
   RESOLVEDOR MULTIPLATAFORMA DO HYPERFRAMES CLI
   Usa o binário local do workspace (AI Studio) quando disponível
   e cai para npx hyperframes (0.9.104+) no OpenCode local.
   No comando `check`, ativa automaticamente `--caption-zone` e
   `--safe-zone shorts` quando a composição compilada for vertical
   (9:16 / Shorts), a menos que a flag já venha na linha de comando.
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(HERE, "..");
const DEFAULT_VERSION = "0.9.104";

export function localizarBinarioHyperframes(startDir = KIT_DIR) {
  const binNames =
    process.platform === "win32"
      ? ["hyperframes.cmd", "hyperframes.exe", "hyperframes"]
      : ["hyperframes"];

  let cur = path.resolve(startDir);
  for (let i = 0; i < 6; i += 1) {
    for (const name of binNames) {
      const candidate = path.join(cur, "node_modules", ".bin", name);
      if (fs.existsSync(candidate)) return candidate;
    }
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return null;
}

export function detectarFormatoComposicao(dir = KIT_DIR) {
  const indexPath = path.join(dir, "index.html");
  if (!fs.existsSync(indexPath)) return "16:9";
  try {
    const html = fs.readFileSync(indexPath, "utf8");
    const rootTag =
      html.match(/<div\b[^>]*\bdata-composition-id=["']main["'][^>]*>/i)?.[0] ??
      html.match(/<div\b[^>]*\bid=["']root["'][^>]*>/i)?.[0] ??
      html;
    const w = Number(rootTag.match(/data-width=["'](\d+)["']/i)?.[1] ?? 1920);
    const h = Number(rootTag.match(/data-height=["'](\d+)["']/i)?.[1] ?? 1080);
    return h > w ? "9:16" : "16:9";
  } catch {
    return "16:9";
  }
}

export function executarHyperframes(args, { cwd = KIT_DIR } = {}) {
  const finalArgs = [...args];
  const subcmd = finalArgs[0];

  if (subcmd === "check") {
    const targetDir = finalArgs[1] && !finalArgs[1].startsWith("-")
      ? path.resolve(cwd, finalArgs[1])
      : cwd;
    const formato = detectarFormatoComposicao(targetDir);
    if (formato === "9:16") {
      const jaTem = (flag) => finalArgs.some((a) => a === flag || a.startsWith(`${flag}=`));
      // a legendagem queima a faixa inferior: garante a zona da legenda
      if (!jaTem("--caption-zone")) {
        finalArgs.push("--caption-zone", "x0=0;y0=.79;x1=1;y1=1;severity=error");
      }
      // Shorts não é TikTok/Reels: sem isso o check cobra as três safe zones
      if (!jaTem("--safe-zone")) {
        finalArgs.push("--safe-zone", "shorts");
      }
    }
  }

  const localBin = localizarBinarioHyperframes(cwd);
  if (localBin) {
    const isWinCmd = process.platform === "win32" && localBin.toLowerCase().endsWith(".cmd");
    const res = spawnSync(localBin, finalArgs, {
      cwd,
      stdio: "inherit",
      shell: isWinCmd,
    });
    return res.status ?? 1;
  }

  const npxCmd = process.platform === "win32" ? "npx.cmd" : "npx";
  const res = spawnSync(npxCmd, ["--yes", `hyperframes@${DEFAULT_VERSION}`, ...finalArgs], {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  return res.status ?? 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (!args.length) {
    console.error("Uso: node build/hf.mjs <lint|check|preview|render|snapshot|publish> [opções]");
    process.exit(1);
  }
  const temAlvoExplicito = args[1] && !args[1].startsWith("-");
  const cwdEfetivo = temAlvoExplicito ? process.cwd() : KIT_DIR;
  const code = executarHyperframes(args, { cwd: cwdEfetivo });
  process.exit(code);
}
