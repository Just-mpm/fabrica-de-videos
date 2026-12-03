#!/usr/bin/env node
/* ============================================================
   CLI DE BUILD — KIT-VIDEO v3 (`motor/build.mjs`)
   Uso:
     node motor/build.mjs <montagem.mjs>
     node motor/build.mjs <montagem.mjs> --mapa
     node motor/build.mjs <montagem.mjs> --staging
     node motor/build.mjs <montagem.mjs> --out <dir>
     node motor/build.mjs <montagem.mjs> --episodio <slug>
     node motor/build.mjs <montagem.mjs> --render-source <dir>
     node motor/build.mjs <montagem.mjs> --strict --json [--forcar]

   - `--mapa` / `--dry-run`: dry-run completo (timeline, estações, âncoras,
     rabiscos medidos, plano de trilha e avisos) sem escrever disco.
   - `--episodio <slug>`: exporta pacote autocontido `.render-source/`
     direto em `../videos/<slug>/.render-source/` (com apenas os assets
     usados + `manifest.json`) sem poluir a pasta do kit.
   - `--render-source <dir>`: exporta pacote autocontido com `manifest.json`
     no diretório informado.
   - `--staging`: compila em `<os.tmpdir()>/kit-video-workspace/active/staging/<slug>/`
     mantendo `kit-video/` limpo.
   - `--strict`: bloqueia o build quando houver avisos.
   - `--forcar` / `--force`: força a escrita mesmo com erros ou avisos (depuração).
   - `--json`: imprime o resumo do build em JSON estruturado.
   ============================================================ */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { compilarFilme } from "./compilar.mjs";
import { garantirMotorJs } from "./motor.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const KIT_DIR = path.resolve(__dirname, "..");

export function parseArgs(argv) {
  const opts = {
    montagem: null,
    mapa: false,
    staging: false,
    episodio: null,
    renderSourceDir: null,
    out: null,
    semDom: false,
    semCatalogo: false,
    strict: false,
    forcar: false,
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--mapa" || a === "--dry-run") {
      opts.mapa = true;
    } else if (a === "--staging") {
      opts.staging = true;
    } else if (a === "--sem-dom") {
      opts.semDom = true;
    } else if (a === "--sem-catalogo") {
      opts.semCatalogo = true;
    } else if (a === "--strict") {
      opts.strict = true;
    } else if (a === "--forcar" || a === "--force") {
      opts.forcar = true;
    } else if (a === "--json") {
      opts.json = true;
    } else if (a === "--episodio" && argv[i + 1]) {
      opts.episodio = argv[++i];
    } else if (a.startsWith("--episodio=")) {
      opts.episodio = a.slice("--episodio=".length);
    } else if (a === "--render-source" && argv[i + 1]) {
      opts.renderSourceDir = argv[++i];
    } else if (a.startsWith("--render-source=")) {
      opts.renderSourceDir = a.slice("--render-source=".length);
    } else if (a === "--out" && argv[i + 1]) {
      opts.out = argv[++i];
    } else if (a.startsWith("--out=")) {
      opts.out = a.slice("--out=".length);
    } else if (!a.startsWith("-") && !opts.montagem) {
      opts.montagem = a;
    }
  }
  return opts;
}

function extrairAssetsReferenciados(indexHtml, composicoes) {
  const encontrados = new Set();
  const textos = [indexHtml, ...composicoes.values()];
  const re = /(?:src|href|url)\s*(?:=|\()\s*["']?(assets\/[^"'()\s>]+)/gi;

  for (const txt of textos) {
    let m;
    while ((m = re.exec(txt)) !== null) {
      const limpo = m[1].split(/[?#]/)[0];
      if (limpo && !limpo.includes("..")) encontrados.add(limpo);
    }
  }
  return encontrados;
}

function copiarRecursivo(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) copiarRecursivo(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function exportarPacoteAutocontido({ kitDir, outDir, compilado, criarManifest = false, slug = null }) {
  fs.mkdirSync(outDir, { recursive: true });
  const compDir = path.join(outDir, "compositions");
  fs.rmSync(compDir, { recursive: true, force: true });
  fs.mkdirSync(compDir, { recursive: true });

  fs.writeFileSync(path.join(outDir, "index.html"), compilado.indexHtml, "utf8");
  for (const [id, html] of compilado.composicoes.entries()) {
    fs.writeFileSync(path.join(compDir, `${id}.html`), html, "utf8");
  }

  // Se outDir for o próprio kitDir, apenas garante assets externos (ex.: trilha) + kit-motor.js
  if (path.resolve(outDir) === path.resolve(kitDir)) {
    garantirMotorJs(kitDir, outDir);
    for (const [rel, abs] of compilado.arquivosExternos.entries()) {
      const dst = path.join(outDir, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(abs, dst);
    }
    return;
  }

  // Pacote autocontido (staging ou .render-source): copia apenas base + assets referenciados
  const baseObrigatoria = [
    "assets/film.css",
    "assets/lib/gsap.min.js",
    "assets/lib/kit-motor.js",
  ];
  for (const rel of baseObrigatoria) {
    const src = path.join(kitDir, rel);
    const dst = path.join(outDir, rel);
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
  }

  // Fontes referenciadas pelo film.css
  copiarRecursivo(path.join(kitDir, "assets", "fonts"), path.join(outDir, "assets", "fonts"));

  // Assets efetivamente usados no HTML/compositions
  const refs = extrairAssetsReferenciados(compilado.indexHtml, compilado.composicoes);
  for (const rel of refs) {
    const dst = path.join(outDir, rel);
    if (compilado.arquivosExternos.has(rel)) {
      const extAbs = compilado.arquivosExternos.get(rel);
      if (fs.existsSync(extAbs)) {
        fs.mkdirSync(path.dirname(dst), { recursive: true });
        fs.copyFileSync(extAbs, dst);
      }
      continue;
    }
    const src = path.join(kitDir, rel);
    if (fs.existsSync(src) && fs.statSync(src).isFile()) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
    }
  }

  // Também copia quaisquer arquivosExternos (ex.: trilha mixada)
  for (const [rel, abs] of compilado.arquivosExternos.entries()) {
    const dst = path.join(outDir, rel);
    if (fs.existsSync(abs)) {
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(abs, dst);
    }
  }

  if (criarManifest) {
    const epSlug = slug || compilado.slug || "video";
    const mode = compilado.formato === "9:16" || compilado.durTotal <= 180 ? "short" : "long";
    const manifest = {
      version: 1,
      slug: epSlug,
      mode,
      compositionEntry: "index.html",
      outputFileName: `${epSlug}.mp4`,
      quality: "looks",
      workers: 4,
      fps: compilado.fps || 30,
      crf: 23,
    };
    fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");
  }
}

function imprimirMapa(compilado) {
  const { mapa, avisos, erros } = compilado;
  console.log(`\n=== MAPA DE TIMELINE — ${mapa.titulo} (${mapa.formato} · ${mapa.fps}fps · ${mapa.durTotal}s) ===\n`);

  console.log("CENAS:");
  for (const c of mapa.cenas) {
    console.log(`  [${c.start.toFixed(2)}s → ${c.fim.toFixed(2)}s] (${c.dur.toFixed(2)}s)  ${c.id}  <${c.bloco}>`);
    if (c.meta?.estacoes?.length) {
      for (const e of c.meta.estacoes) {
        const ch = (c.start + e.chegada).toFixed(2);
        const po = (c.start + e.pouso).toFixed(2);
        const sa = (c.start + e.saida).toFixed(2);
        console.log(
          `      • ${e.id}: chegada=${e.chegada.toFixed(2)}s (${ch}s)  pouso=${e.pouso.toFixed(2)}s (${po}s)  saida=${e.saida.toFixed(2)}s (${sa}s)`,
        );
      }
    }
  }

  if (mapa.transicoes.length) {
    console.log("\nTRANSIÇÕES:");
    for (const tr of mapa.transicoes) {
      console.log(`  [${tr.em.toFixed(2)}s · ${tr.dur.toFixed(2)}s]  ${tr.id} (${tr.nome})`);
    }
  }

  if (mapa.overlays.length) {
    console.log("\nOVERLAYS:");
    for (const ov of mapa.overlays) {
      console.log(`  [${ov.em.toFixed(2)}s → ${(ov.em + ov.dur).toFixed(2)}s]  ${ov.id} (${ov.nome})`);
    }
  }

  if (mapa.rabiscosMedidos.length) {
    console.log("\nRABISCOS MEDIDOS AUTOMATICAMENTE:");
    for (const r of mapa.rabiscosMedidos) {
      const b = r.caixa;
      console.log(
        `  • ${r.id} [${r.metodo}] cena=${r.cena} -> left=${b.left}, top=${b.top}, width=${b.width}, height=${b.height}`,
      );
    }
  }

  if (mapa.ancorasResolvidas.length) {
    console.log(`\nÂNCORAS DE FALA RESOLVIDAS (${mapa.ancorasResolvidas.length}):`);
    for (const a of mapa.ancorasResolvidas) {
      console.log(`  • ${a.onde}.${a.chave}: "${a.de}" → ${a.para}s (abs ${a.abs}s)`);
    }
  }

  if (mapa.trilha) {
    console.log(
      `\nTRILHA SONORA: origem=${mapa.trilha.lufsOrigem} LUFS -> alvo=${mapa.trilha.alvoLufs} LUFS (ganho ${mapa.trilha.ganhoDb} dB, ducking=${mapa.trilha.temDucking}, loop=${mapa.trilha.precisaLoop})`,
    );
  }

  console.log(`\nÁUDIOS: ${mapa.audios.length} faixas | SFX: ${mapa.sfx.length} clipes`);

  if (avisos.length) {
    console.log(`\nAVISOS (${avisos.length}):`);
    for (const av of avisos) {
      console.log(`  ⚠ [${av.codigo || "AVISO"}] ${av.onde || av.cena || ""}: ${av.mensagem}`);
    }
  }
  if (erros.length) {
    console.log(`\nERROS (${erros.length}):`);
    for (const er of erros) {
      console.log(`  ✖ [${er.codigo || "ERRO"}] ${er.onde || er.cena || ""}: ${er.mensagem}`);
    }
  }
  console.log("");
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.montagem) {
    console.error(
      "Uso: node motor/build.mjs <montagem.mjs> [--mapa] [--staging] [--out <dir>] [--episodio <slug>] [--render-source <dir>] [--strict] [--forcar] [--json]",
    );
    process.exit(1);
  }

  const montagemAbs = path.resolve(KIT_DIR, opts.montagem);
  if (!fs.existsSync(montagemAbs)) {
    console.error(`Montagem não encontrada: ${montagemAbs}`);
    process.exit(1);
  }

  const mod = await import(pathToFileURL(montagemAbs).href);
  const film = mod.default;

  const compilado = await compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: !opts.mapa,
    medirDom: !opts.semDom,
    escreverCatalogo: !opts.mapa && !opts.semCatalogo,
  });

  const bloqueado =
    (compilado.erros.length > 0 || (opts.strict && compilado.avisos.length > 0)) && !opts.forcar;

  if (opts.mapa) {
    if (opts.json) {
      console.log(
        JSON.stringify(
          {
            ok: !bloqueado,
            mapa: true,
            slug: compilado.slug,
            titulo: compilado.titulo,
            formato: compilado.formato,
            dimensoes: `${compilado.W}x${compilado.H}`,
            duracao: compilado.durTotal,
            composicoes: compilado.composicoes.size,
            erros: compilado.erros,
            avisos: compilado.avisos,
          },
          null,
          2,
        ),
      );
    } else {
      imprimirMapa(compilado);
    }
    process.exit(bloqueado ? 1 : 0);
  }

  let outDir = KIT_DIR;
  let criarManifest = false;
  const epSlug = opts.episodio || compilado.slug;

  if (opts.renderSourceDir) {
    outDir = path.resolve(KIT_DIR, opts.renderSourceDir);
    criarManifest = true;
  } else if (opts.episodio) {
    const repoRoot = path.resolve(KIT_DIR, "..");
    outDir = path.join(repoRoot, "videos", opts.episodio, ".render-source");
    criarManifest = true;
  } else if (opts.staging) {
    outDir = path.join(os.tmpdir(), "kit-video-workspace", "active", "staging", compilado.slug || "video");
  } else if (opts.out) {
    outDir = path.resolve(KIT_DIR, opts.out);
  }

  if (!bloqueado) {
    exportarPacoteAutocontido({
      kitDir: KIT_DIR,
      outDir,
      compilado,
      criarManifest,
      slug: epSlug,
    });
  }

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ok: !bloqueado,
          slug: compilado.slug,
          titulo: compilado.titulo,
          formato: compilado.formato,
          dimensoes: `${compilado.W}x${compilado.H}`,
          duracao: compilado.durTotal,
          composicoes: compilado.composicoes.size,
          outDir: bloqueado ? null : outDir,
          manifest: bloqueado ? false : criarManifest,
          erros: compilado.erros,
          avisos: compilado.avisos,
        },
        null,
        2,
      ),
    );
    process.exit(bloqueado ? 1 : 0);
  }

  if (bloqueado) {
    imprimirMapa(compilado);
    const motivo =
      compilado.erros.length > 0
        ? `${compilado.erros.length} erro(s)`
        : `${compilado.avisos.length} aviso(s) com --strict`;
    console.error(`Build interrompido com ${motivo} (use --forcar apenas para depuração).`);
    process.exit(1);
  }

  console.log(
    `[kit-video] OK: "${compilado.titulo}" (${compilado.formato} · ${compilado.durTotal}s · ${compilado.composicoes.size} composições) -> ${outDir}`,
  );
  if (compilado.mapa.rabiscosMedidos.length) {
    for (const r of compilado.mapa.rabiscosMedidos) {
      const b = r.caixa;
      console.log(`  [rabisco:${r.metodo}] ${r.id} (${r.cena}) -> { left:${b.left}, top:${b.top}, width:${b.width}, height:${b.height} }`);
    }
  }
  if (compilado.avisos.length) {
    console.log(`[kit-video] ${compilado.avisos.length} aviso(s):`);
    for (const av of compilado.avisos) {
      console.log(`  ⚠ [${av.codigo || "AVISO"}] ${av.onde || av.cena || ""}: ${av.mensagem}`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((err) => {
    console.error("[kit-video] ERRO:", err?.stack || err?.message || err);
    process.exit(1);
  });
}
