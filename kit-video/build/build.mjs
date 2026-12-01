/* ============================================================
   CLI DE BUILD DO KIT-VIDEO
   Uso:
     node build/build.mjs [montagem/arquivo.mjs]
     node build/build.mjs montagem/demo-canvas.mjs --episodio meu-video
     node build/build.mjs montagem/demo-canvas.mjs --render-source ../videos/ep/.render-source
     node build/build.mjs montagem/demo-canvas.mjs --strict --json
   ============================================================ */

import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { compilarFilme, gravarBuild } from "./compilar.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(HERE, "..");

function parseArgs(argv) {
  const opts = {
    entrada: "montagem/demo-canvas.mjs",
    renderSourceDir: null,
    episodio: null,
    strict: false,
    forcar: false,
    json: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--strict") opts.strict = true;
    else if (arg === "--forcar" || arg === "--force") opts.forcar = true;
    else if (arg === "--json") opts.json = true;
    else if (arg === "--render-source" && argv[i + 1]) {
      opts.renderSourceDir = argv[i + 1];
      i += 1;
    } else if (arg === "--episodio" && argv[i + 1]) {
      opts.episodio = argv[i + 1];
      i += 1;
    } else if (!arg.startsWith("-")) {
      opts.entrada = arg;
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const entradaAbs = path.resolve(KIT_DIR, opts.entrada);
  const mod = await import(pathToFileURL(entradaAbs).href);
  const film = mod.default;

  const resultado = compilarFilme(film, { kitDir: KIT_DIR, verificarAssets: true });

  const bloqueado =
    (resultado.erros.length > 0 || (opts.strict && resultado.avisos.length > 0)) && !opts.forcar;

  let gravacao = null;
  if (!bloqueado) {
    const destinoRenderSource = opts.renderSourceDir
      ? path.resolve(KIT_DIR, opts.renderSourceDir)
      : opts.episodio
        ? path.resolve(KIT_DIR, "..", "videos", opts.episodio, ".render-source")
        : null;

    if (destinoRenderSource) {
      gravacao = gravarBuild(resultado, {
        kitDir: KIT_DIR,
        outDir: destinoRenderSource,
        renderSource: true,
        slug: opts.episodio || resultado.slug,
      });
    } else {
      gravacao = gravarBuild(resultado, {
        kitDir: KIT_DIR,
        outDir: KIT_DIR,
        renderSource: false,
      });
    }
  }

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          ok: !bloqueado,
          slug: resultado.slug,
          formato: resultado.formato,
          dimensoes: `${resultado.W}x${resultado.H}`,
          duracao: resultado.durTotal,
          composicoes: resultado.composicoes.size,
          assets: resultado.assetsReferenciados.length,
          gravacao,
          erros: resultado.erros,
          avisos: resultado.avisos,
        },
        null,
        2,
      ),
    );
    process.exit(bloqueado ? 1 : 0);
  }

  console.log(
    `\n[kit-video] ${resultado.titulo} · ${resultado.formato} (${resultado.W}×${resultado.H}) · ${resultado.durTotal.toFixed(2)}s · ${resultado.composicoes.size} composições`,
  );

  if (resultado.avisos.length > 0) {
    console.log(`\nAvisos (${resultado.avisos.length}):`);
    for (const a of resultado.avisos) {
      console.log(`  ⚠ [${a.codigo}] ${a.onde}: ${a.mensagem}`);
    }
  }

  if (resultado.erros.length > 0) {
    console.error(`\nErros (${resultado.erros.length}):`);
    for (const e of resultado.erros) {
      console.error(`  ✗ [${e.codigo}] ${e.onde}: ${e.mensagem}`);
    }
  }

  if (bloqueado) {
    console.error("\nBuild bloqueado pelos erros acima (use --forcar apenas para depuração).");
    process.exit(1);
  }

  if (gravacao) {
    const modo = opts.renderSourceDir || opts.episodio
      ? `pacote .render-source/ (${gravacao.assetsCopiados} assets copiados + manifest.json)`
      : "composição local";
    console.log(`\n✓ Build concluído em ${gravacao.outDir} [${modo}]`);
  }
}

main().catch((err) => {
  console.error(`\n✗ [kit-video] Falha no build: ${err?.message || err}`);
  process.exit(1);
});
