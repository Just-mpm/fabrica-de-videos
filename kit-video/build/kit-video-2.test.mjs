import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compilarFilme, gravarBuild } from "./compilar.mjs";
import demoCanvas from "../montagem/demo-canvas.mjs";
import demoShorts from "../montagem/demo-shorts.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(HERE, "..");

test("compila demo-canvas 16:9 sem erros bloqueantes e com duração exata", () => {
  const res = compilarFilme(demoCanvas, { kitDir: KIT_DIR, verificarAssets: true });
  assert.equal(res.erros.length, 0, `Erros inesperados: ${JSON.stringify(res.erros)}`);
  assert.equal(res.formato, "16:9");
  assert.equal(res.W, 1920);
  assert.equal(res.H, 1080);
  assert.equal(res.durTotal, 32);
  assert.match(res.indexHtml, /data-composition-id="main"[\s\S]*data-duration="32\.00"/);
  assert.ok(res.composicoes.has("compositions/s01.html"));
  assert.ok(res.composicoes.has("compositions/s02.html"));
  assert.ok(res.composicoes.has("compositions/t01.html"));
  assert.ok(res.composicoes.has("compositions/o01.html"));
});

test("compila demo-shorts 9:16 com paridade vertical, pilha opt-in e zero conflitos CSS/GSAP", () => {
  const res = compilarFilme(demoShorts, { kitDir: KIT_DIR, verificarAssets: true });
  assert.equal(res.erros.length, 0, `Erros inesperados: ${JSON.stringify(res.erros)}`);
  assert.equal(res.formato, "9:16");
  assert.equal(res.W, 1080);
  assert.equal(res.H, 1920);
  assert.equal(res.manifest.mode, "short");

  const s01 = res.composicoes.get("compositions/s01.html");
  assert.match(s01, /class="lv-pilha"/);
  assert.match(s01, /data-width="1080" data-height="1920"/);

  const s03 = res.composicoes.get("compositions/s03.html");
  assert.match(s03, /class="fm fm-vertical"/);

  const t01 = res.composicoes.get("compositions/t01.html");
  assert.match(t01, /data-width="1080" data-height="1920"/);
  assert.match(t01, /data-to="1936"/);

  const o02 = res.composicoes.get("compositions/o02.html");
  assert.match(o02, /data-width="1080" data-height="1920"/);
  assert.doesNotMatch(o02, /transform:rotate\([^)]+\)[^>]*data-anim="slamRot"/);
});

test("resolve âncoras de voz recursivamente em peças compostas e bloqueia palavra ausente", () => {
  const filmeOk = {
    titulo: "Teste Âncoras",
    slug: "teste-ancoras",
    formato: "16:9",
    palavras: [
      { word: "Começamos", start: 0.2 },
      { word: "agora", start: 1.1 },
      { word: "segundo", start: 5.5 },
      { word: "item", start: 6.4 },
    ],
    cenas: [
      {
        bloco: "livre",
        dur: 4.5,
        valores: {
          layout: "pilha",
          pecas: [
            { tipo: "titulo", texto: "Teste", at: "comecamos" },
            {
              tipo: "cartao",
              at: "agora",
              pecas: [{ tipo: "chip", texto: "ok", at: "agora+0.3" }],
            },
          ],
        },
      },
      {
        bloco: "livre",
        dur: 4.5,
        valores: {
          layout: "pilha",
          pecas: [
            {
              tipo: "checklist",
              at: "segundo",
              itens: [{ texto: "Passo", at: "item" }],
            },
          ],
        },
      },
    ],
  };

  const resOk = compilarFilme(filmeOk, { kitDir: KIT_DIR, verificarAssets: false });
  assert.equal(resOk.erros.length, 0, JSON.stringify(resOk.erros));
  assert.match(resOk.composicoes.get("compositions/s01.html"), /data-at="1\.4"/);
  // Cena 2 começa em 4.5s; palavra "item" em 6.4s => tempo relativo 1.90s
  assert.match(resOk.composicoes.get("compositions/s02.html"), /data-at="1\.90"/);

  const filmeQuebrado = structuredClone(filmeOk);
  filmeQuebrado.cenas[0].valores.pecas[1].pecas[0].at = "palavra_inexistente";
  const resErr = compilarFilme(filmeQuebrado, { kitDir: KIT_DIR, verificarAssets: false });
  assert.ok(resErr.erros.some((e) => e.codigo === "ANCORA_NAO_RESOLVIDA"));
});

test("guardas estáticos bloqueiam tempo fora da cena, asset ausente e avisam sobre truncamento", () => {
  const filme = {
    titulo: "Teste Guardas",
    slug: "teste-guardas",
    formato: "16:9",
    cenas: [
      {
        bloco: "livre",
        dur: 3.0,
        valores: {
          pecas: [
            { tipo: "titulo", texto: "Fora do tempo", x: 140, y: 180, at: 4.5 },
            { tipo: "imagem", src: "assets/nao-existe-mesmo.png", x: 140, y: 360, w: 200, h: 200, at: 0.5 },
            {
              tipo: "prompt",
              x: 140,
              y: 620,
              w: 460,
              at: 0.6,
              texto: "este texto é propositalmente muito comprido para testar o alerta de truncamento",
            },
          ],
        },
      },
    ],
  };

  const res = compilarFilme(filme, { kitDir: KIT_DIR, verificarAssets: true });
  assert.ok(res.erros.some((e) => e.codigo === "TEMPO_FORA_DA_CENA"));
  assert.ok(res.erros.some((e) => e.codigo === "ASSET_INEXISTENTE"));
  assert.ok(res.avisos.some((a) => a.codigo === "TRUNCAMENTO_PROMPT"));
});

test("exportação .render-source/ cria pacote autocontido com assets transitivos e manifest.json válido", () => {
  const res = compilarFilme(demoShorts, { kitDir: KIT_DIR, verificarAssets: true });
  assert.equal(res.erros.length, 0);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-video-rs-"));
  try {
    const grav = gravarBuild(res, {
      kitDir: KIT_DIR,
      outDir: tmpDir,
      renderSource: true,
      slug: "ep-teste-shorts",
    });

    assert.ok(grav.assetsCopiados > 0);
    assert.ok(fs.existsSync(path.join(tmpDir, "index.html")));
    assert.ok(fs.existsSync(path.join(tmpDir, "manifest.json")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "film.css")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "lib", "gsap.min.js")));
    // Garante que fontes @font-face referenciadas no CSS foram copiadas transitivamente
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "fonts")));

    const manifest = JSON.parse(fs.readFileSync(path.join(tmpDir, "manifest.json"), "utf8"));
    assert.equal(manifest.version, 1);
    assert.equal(manifest.slug, "ep-teste-shorts");
    assert.equal(manifest.mode, "short");
    assert.equal(manifest.compositionEntry, "index.html");
    assert.equal(manifest.outputFileName, "ep-teste-shorts.mp4");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
