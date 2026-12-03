/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v3 (Canvas 2.5D, Vidro, Zonas, Rabisco)
   Execução: node --test motor/kit-video-3.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  calcularGeometriaZonas,
  resolverTemposRelativosEstacoes,
} from "../biblioteca/cenas/canvas-math.mjs";
import * as cenaCanvas from "../biblioteca/cenas/canvas.mjs";
import * as pecaEstudio from "../biblioteca/pecas/estudio.mjs";
import * as pecaModelo from "../biblioteca/pecas/modelo.mjs";
import * as pecaCaptura from "../biblioteca/pecas/captura.mjs";
import * as pecaBarras from "../biblioteca/pecas/barras.mjs";
import { parseArgs } from "./build.mjs";
import { compilarFilme } from "./compilar.mjs";
import { aplicarFlagsVerticais, localizarBinarioHyperframes } from "./hf.mjs";
import { normalizarAlvo, tentarMedirPecaEstatica } from "./medir-alvo.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

test("moldura vidro não usa backdrop-filter (evita glitch 3D do compositor Chromium)", () => {
  const res = cenaCanvas.montar({
    id: "teste-vidro",
    dur: 8,
    formato: "16:9",
    valores: {
      estacoes: [
        {
          id: "est-v",
          x: 0,
          y: 0,
          w: 900,
          h: 500,
          ry: 14,
          moldura: "vidro",
          pecas: [{ tipo: "titulo", texto: "VIDRO", x: 40, y: 40, at: 0.1 }],
        },
      ],
      camera: [{ alvo: "est-v", alinhar: true, at: 0.1, dur: 0.8 }],
    },
  });

  const cssSemComentarios = res.css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/backdrop-filter\s*:/i.test(cssSemComentarios), "CSS do canvas não deve conter backdrop-filter em contexto 3D");
  assert.ok(res.css.includes(".cv-mol-vidro"), "deve definir estilo .cv-mol-vidro");
});

test("zonas aceitam alias padding e herdam rotação 3D de estações inclinadas", () => {
  const estacoes = [
    { id: "est-vidro", x: 1000, y: 200, z: 0, w: 1080, h: 620, rx: 0, ry: 14, rz: 0 },
  ];
  const zonas = calcularGeometriaZonas(
    [{ id: "z-v", rotulo: "PAINEL DE VIDRO", estacoes: ["est-vidro"], padding: 75 }],
    estacoes,
  );

  assert.equal(zonas.length, 1);
  assert.equal(zonas[0].ry, 14, "zona deve herdar ry=14 da estação contida");
  assert.equal(zonas[0].w, 1080 + 150, "zona deve respeitar alias `padding` (75 cada lado)");
  assert.equal(zonas[0].h, 620 + 150 + 44, "zona com rótulo inclui 44px extras no topo");
  assert.equal(zonas[0].offsetZ, -26, "zona deve recuar no espaço local inclinado");
});

test("tempoRelativo escalona peças sem `at` em estações pós-t=0 sem quebrar `at: null`", () => {
  const estacoes = [
    {
      id: "est-1",
      pecas: [{ tipo: "titulo", texto: "A" }],
    },
    {
      id: "est-2",
      pecas: [
        { tipo: "tag", texto: "t1" },
        { tipo: "titulo", texto: "t2" },
        { tipo: "chip", texto: "estatico", at: null },
      ],
    },
  ];

  const pernas = [
    { alvo: "est-1", _at: 0, dur: 0 },
    { alvo: "est-2", _at: 4.0, dur: 1.5 },
  ];

  const resolvido = resolverTemposRelativosEstacoes(estacoes, pernas, true, 12);
  assert.equal(resolvido[1].pecas[0].at, 4.1, "primeira peça sem `at` deve entrar em @chegada+0.10");
  assert.equal(resolvido[1].pecas[1].at, 4.24, "segunda peça sem `at` deve escalonar +0.14s");
  assert.equal(resolvido[1].pecas[2].at, null, "`at: null` explícito deve continuar estático");
});

test("normalizarAlvo e medição estática de rabisco calculam caixa com padding", () => {
  const norm = normalizarAlvo({ cena: "s01", pecaId: "box-1", padding: 12 });
  assert.equal(norm.cena, "s01");
  assert.equal(norm.pecaId, "box-1");
  assert.equal(norm.padding, 12);

  const cena = {
    id: "s01",
    bloco: "livre",
    valores: {
      pecas: [{ id: "box-1", tipo: "cartao", x: 200, y: 300, w: 400, h: 120 }],
    },
  };
  const med = tentarMedirPecaEstatica(cena, norm, { W: 1920, H: 1080 });
  assert.deepEqual(med, {
    caixa: { left: 188, top: 288, width: 424, height: 144 },
    metodo: "estatico",
  });
});

test("múltiplos overlays `legenda` compartilham a mesma faixa única `captions`", async () => {
  const film = {
    titulo: "Teste legendas",
    formato: "16:9",
    cenas: [
      {
        bloco: "livre",
        dur: 8,
        valores: {
          pecas: [{ tipo: "titulo", texto: "Legendas", x: 140, y: 180, at: 0.1 }],
        },
      },
    ],
    overlays: [
      { nome: "legenda", em: 0.5, dur: 2.0, valores: { texto: "Primeira frase" } },
      { nome: "legenda", em: 3.0, dur: 2.0, valores: { texto: "Segunda frase" } },
      { nome: "legenda", em: 5.5, dur: 2.0, valores: { texto: "Terceira frase" } },
    ],
  };

  const out = await compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: false,
    medirDom: false,
    escreverCatalogo: false,
  });

  assert.equal(out.erros.length, 0, `erros inesperados: ${JSON.stringify(out.erros)}`);

  const captionTracks = new Set(
    [...out.indexHtml.matchAll(/data-track-index="(\d+)"\s+data-track-kind="captions"/g)].map(
      (m) => m[1],
    ),
  );
  assert.equal(captionTracks.size, 1, "todas as legendas sequenciais devem compartilhar 1 única faixa captions");
});

test("compilação end-to-end de demo-canvas-v3.mjs sem erros e com trilha autocontida", async () => {
  const { default: film } = await import("../montagem/demo-canvas-v3.mjs");
  assert.equal(film.trilha.src, "assets/audio/trilha-onde.mp3");

  const out = await compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: false,
    medirDom: false,
    escreverCatalogo: false,
  });

  assert.equal(out.erros.length, 0, `erros inesperados: ${JSON.stringify(out.erros)}`);
  assert.ok(out.mapa.cenas.length === 2);
  assert.ok(out.mapa.cenas[1].meta?.estacoes?.length === 4);
});

test("build.mjs parseArgs suporta flags v2 (--strict, --forcar, --json, --render-source) e v3", () => {
  const opts = parseArgs([
    "montagem/demo-canvas-v3.mjs",
    "--mapa",
    "--strict",
    "--forcar",
    "--json",
    "--render-source",
    "../videos/ep/.render-source",
    "--sem-dom",
    "--sem-catalogo",
  ]);
  assert.equal(opts.montagem, "montagem/demo-canvas-v3.mjs");
  assert.equal(opts.mapa, true);
  assert.equal(opts.strict, true);
  assert.equal(opts.forcar, true);
  assert.equal(opts.json, true);
  assert.equal(opts.renderSourceDir, "../videos/ep/.render-source");
  assert.equal(opts.semDom, true);
  assert.equal(opts.semCatalogo, true);
});

test("hf.mjs resolve binário/npx de forma multiplataforma (Windows e Unix)", () => {
  const win = localizarBinarioHyperframes(KIT_DIR, "win32");
  if (win.prefixArgs.length > 0) {
    assert.equal(win.cmd, "npx.cmd");
    assert.equal(win.shell, true);
  } else {
    assert.match(win.cmd, /hyperframes(\.cmd|\.exe)?$/i);
  }

  const unix = localizarBinarioHyperframes(KIT_DIR, "linux");
  if (unix.prefixArgs.length > 0) {
    assert.equal(unix.cmd, "npx");
    assert.equal(unix.shell, false);
  } else {
    assert.match(unix.cmd, /hyperframes$/);
    assert.equal(unix.shell, false);
  }
});

test("hf.mjs injeta --safe-zone/--caption-zone apenas em check 9:16 (nunca em lint ou snapshot)", () => {
  assert.deepEqual(aplicarFlagsVerticais("lint", ["--json"], true), ["--json"]);
  assert.deepEqual(aplicarFlagsVerticais("snapshot", ["--frames", "3"], true), ["--frames", "3"]);
  assert.deepEqual(aplicarFlagsVerticais("check", ["--json"], true), [
    "--json",
    "--safe-zone",
    "shorts",
    "--caption-zone",
    "x0=0;y0=.82;x1=1;y1=1",
  ]);
  assert.deepEqual(aplicarFlagsVerticais("check", ["--json"], false), ["--json"]);
  assert.deepEqual(
    aplicarFlagsVerticais("check", ["--safe-zone=reels"], true),
    ["--safe-zone=reels", "--caption-zone", "x0=0;y0=.82;x1=1;y1=1"],
  );
});

test("peça estudio não usa backdrop-filter", () => {
  const res = pecaEstudio.montar({});
  const cssSemComentarios = res.css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/backdrop-filter\s*:/i.test(cssSemComentarios), "estudio.mjs não deve conter backdrop-filter");
});

test("peças modelo, captura e barras mantêm textos de leitura >= 28px", () => {
  const mod = pecaModelo.montar({ nome: "Gemini", versao: "2.5", papel: "Raciocínio", nota: "Uso geral", w: 320 });
  assert.match(mod.css, /\.modelo-papel\{[^}]*font-size:28px/);
  assert.match(mod.css, /\.modelo-nota\{[^}]*font-size:28px/);
  assert.match(mod.html, /class="modelo-topo" data-layout-ignore/);

  const cap = pecaCaptura.montar({
    src: "assets/desenhos/exemplo.png",
    destaques: [{ x: 0.1, y: 0.1, w: 0.3, h: 0.2, rotulo: "Destaque" }],
    legenda: "Fonte oficial",
  });
  assert.match(cap.css, /\.cap-rotulo\{[^}]*font-size:28px/);
  assert.match(cap.css, /\.cap-legenda\{[^}]*font-size:28px/);
  assert.match(cap.html, /class="cap-url" data-layout-ignore/);

  const bar = pecaBarras.montar({
    w: 500,
    itens: [
      { rotulo: "A", valor: 10 },
      { rotulo: "B", valor: 20 },
      { rotulo: "C", valor: 30 },
      { rotulo: "D", valor: 40 },
    ],
  });
  const fontes = [...bar.html.matchAll(/class="ba-valor"[^>]*font-size:(\d+)px/g)].map((m) => Number(m[1]));
  assert.equal(fontes.length, 4);
  for (const fs of fontes) {
    assert.ok(fs >= 28, `esperava fonte >= 28px em .ba-valor, veio ${fs}px`);
  }
});
