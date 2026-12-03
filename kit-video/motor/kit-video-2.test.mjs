/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v2 (Compatibilidade & Peças)
   Execução: node --test motor/kit-video-2.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  zoomParaZ,
  rotacionarVetor,
  resolverPoseCamera,
  verificarOrcamentoZ,
  gerarPathConector,
  amostrarConector,
  aplicarLayoutEstacoes,
  gerarConectoresAuto,
  gerarCameraAuto,
  expandirMacrosCamera,
  geometriaMinimapa,
} from "../biblioteca/cenas/canvas-math.mjs";
import { px } from "../biblioteca/pecas/base.mjs";
import { montar as montarCartao } from "../biblioteca/pecas/cartao.mjs";
import { PECAS, montarPeca } from "../biblioteca/pecas/index.mjs";
import { tracos } from "../biblioteca/pecas/marcador.mjs";
import { exportarPacoteAutocontido } from "./build.mjs";
import { compilarFilme, resolverAncorasRecursivo } from "./compilar.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

const compilarTeste = (film) =>
  compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: false,
    medirDom: false,
    escreverCatalogo: false,
  });

test("marcador.pontosCaixa não cruza o canto superior esquerdo na diagonal", () => {
  const svg = tracos("caixa", 480, 96, 7, 34);
  assert.ok(svg && svg.length > 0);

  // Extrai os `<path d="M ... L ..." data-seg>`
  const paths = [...svg.matchAll(/d="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(paths.length >= 24, "deveria gerar segmentos de traço");

  // O último segmento (sobrepasso de fechamento) deve correr horizontalmente na borda superior,
  // sem risco diagonal cruzando o canto superior esquerdo.
  const ultimo = paths[paths.length - 1];
  const pts = [...ultimo.matchAll(/[ML]([\d.-]+)\s+([\d.-]+)/g)].map((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);
  assert.ok(pts.length >= 2);
  const [x1, y1] = pts[0];
  const [x2, y2] = pts[pts.length - 1];
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  assert.ok(
    dy <= Math.max(4, dx * 0.25),
    `segmento final não pode ser um risco diagonal acentuado: dx=${dx.toFixed(1)}, dy=${dy.toFixed(1)}`,
  );
});

test("peças legadas usam tipografia >= 28px e largura fluida sem pixels rígidos", () => {
  // barra fluida
  const b = montarPeca("barra", { rotulo: "Paralaxe", valor: 80, max: 100 });
  assert.ok(b.html.includes("grid-template-columns"), "barra deve usar CSS Grid fluido");
  assert.ok(b.html.includes("width:100%"), "barra em fluxo deve usar width:100%");

  // ranking fluido e >=28px
  const rk = montarPeca("ranking", {
    titulo: "Escala",
    linhas: [{ nome: "Fundo", valor: 25 }],
    unidade: "%",
  });
  assert.ok(rk.css.includes("font-size:28px"), "ranking deve ter unidade/nota >= 28px");
  assert.ok(rk.css.includes("flex:0 1 30%"), "ranking deve usar nome fluido");

  // medidor >= 28px
  const md = montarPeca("medidor", { valor: 98, rotulo: "precisão" });
  assert.ok(md.html.includes("font-size:28px"), "rótulo do medidor deve ser >= 28px");

  // tabela >= 28px e max-width:100%
  const tb = montarPeca("tabela", { colunas: ["A", "B"], linhas: [["1", "2"]], legenda: "Nota" });
  const tbOut = `${tb.css || ""}\n${tb.html || ""}`;
  assert.ok(tbOut.includes("max-width:100%"), "tabela deve ter max-width:100%");
  assert.ok(tbOut.includes("font-size:28px"), "cabeçalho/legenda de tabela >= 28px");

  // fim >= 28px
  const fm = montarPeca("fim", { titulo: "CANAL", sub: "Slogan" });
  const fmOut = `${fm.css || ""}\n${fm.html || ""}`;
  assert.ok(fmOut.includes("font-size:28px"), "slot do cartão fim deve usar >= 28px");
});

test("resolução recursiva de âncoras de fala funciona dentro de peças compostas", () => {
  const palavras = [
    { word: "Cartões", start: 4.5, end: 4.9 },
    { word: "dimensões?", start: 8.2, end: 8.7 },
    { word: "profundidade", start: 6.1, end: 6.6 },
  ];

  const valores = {
    pecas: [
      {
        tipo: "cartao",
        at: "cartões",
        passos: [{ at: "dimensões?", anim: "pulsarForte" }],
        pecas: [
          {
            tipo: "linha",
            pecas: [{ tipo: "chip", texto: "Z", at: "profundidade+0.2" }],
          },
        ],
      },
    ],
  };

  const reg = [];
  const avisos = [];
  resolverAncorasRecursivo(
    valores,
    palavras,
    { onde: "s01", janela: { inicio: 0, fim: 12 }, relativoA: 0 },
    reg,
    avisos,
  );

  assert.equal(avisos.length, 0);
  assert.equal(valores.pecas[0].at, 4.5);
  assert.equal(valores.pecas[0].passos[0].at, 8.2);
  assert.equal(valores.pecas[0].pecas[0].pecas[0].at, 6.3);
  assert.equal(reg.length, 3);
});

test("compilação end-to-end de montagem v2 (demo-canvas.mjs) sem erros", async () => {
  const { default: film } = await import("../montagem/demo-canvas.mjs");
  const out = await compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: false,
    medirDom: false,
    escreverCatalogo: false,
  });

  assert.equal(out.erros.length, 0, `erros inesperados: ${JSON.stringify(out.erros)}`);
  assert.ok(out.indexHtml.includes('data-composition-id="main"'));
  assert.ok(out.composicoes.size >= 4);
  assert.ok(Object.keys(PECAS).length >= 45);
});

/* ---------------- canvas-math (câmera, conectores, layouts) ---------------- */

test("zoomParaZ e resolverPoseCamera calculam perspectiva 3D, geral e 9:16", () => {
  assert.equal(zoomParaZ(1, 1100), 0);
  assert.ok(Math.abs(zoomParaZ(2, 1100) - 550) < 0.01);
  assert.ok(Math.abs(zoomParaZ(0.5, 1100) - -1100) < 0.01);

  const estacoes = [{ id: "e1", x: 2000, y: 300, z: -100, w: 1000, h: 600 }];
  const pose = resolverPoseCamera(
    { alvo: "e1", rx: 24, ry: -12, zoom: 1.2 },
    { estacoes, W: 1920, H: 1080, perspectiva: 1100 },
  );
  const rot = rotacionarVetor(2500 - 1920 / 2, 600 - 1080 / 2, -100, 24, -12);
  assert.ok(Math.abs(rot.x + pose.x) < 0.05);
  assert.ok(Math.abs(rot.y + pose.y) < 0.05);
  assert.ok(Math.abs(rot.z + pose.z - pose.zEfetivo) < 0.05);

  const geral = resolverPoseCamera(
    { alvo: "geral" },
    {
      estacoes: [
        { id: "a", x: 0, y: 0, w: 1000, h: 600 },
        { id: "b", x: 2000, y: 1200, w: 1000, h: 600 },
      ],
      W: 1920,
      H: 1080,
      perspectiva: 1100,
    },
  );
  assert.ok(geral.z < 0, "zoom-out panorâmico deve empurrar o mundo para Z negativo");

  const poseShort = resolverPoseCamera(
    { alvo: "larga" },
    { estacoes: [{ id: "larga", x: 100, y: 200, w: 1200, h: 600 }], W: 1080, H: 1920, perspectiva: 1100 },
  );
  assert.ok(poseShort.z < 0, "estação mais larga que 9:16 deve recuar automaticamente");
  assert.equal(verificarOrcamentoZ([{ zEfetivo: 350 }], 1100).length, 0);
  assert.equal(verificarOrcamentoZ([{ zEfetivo: 820 }], 1100).length, 1);
});

test("gerarPathConector e amostrarConector suportam curva, reto e ortogonal", () => {
  const estacoes = [
    { id: "e1", x: 100, y: 100, w: 800, h: 400 },
    { id: "e2", x: 1500, y: 300, w: 800, h: 400 },
  ];

  const curva = gerarPathConector({ de: "e1", para: "e2", estilo: "curva" }, estacoes);
  assert.match(curva.d, /^M .* C /);
  const pIni = amostrarConector(curva.curva, 0);
  const pMeio = amostrarConector(curva.curva, 0.5);
  const pFim = amostrarConector(curva.curva, 1);
  assert.ok(Math.abs(pIni.x - curva.p1.x) < 0.2 && Math.abs(pFim.x - curva.p2.x) < 0.2);
  assert.ok(pMeio.x > pIni.x && pMeio.x < pFim.x);

  const reto = gerarPathConector({ de: "e1", para: "e2", estilo: "reto" }, estacoes);
  assert.match(reto.d, /^M .* L /);

  const orto = gerarPathConector({ de: "e1", para: "e2", estilo: "ortogonal" }, estacoes);
  assert.equal((orto.d.match(/L /g) || []).length, 3);
  assert.throws(() => gerarPathConector({ de: "e1", para: "nao-existe" }, estacoes));
});

test("layouts, conectores auto, macros de câmera e minimapa funcionam em conjunto", () => {
  const base = [
    { id: "e1", w: 1000, h: 600 },
    { id: "e2", w: 1000, h: 600 },
    { id: "e3", w: 1000, h: 600 },
    { id: "e4", w: 1000, h: 600, x: 9999, z: 77 },
  ];
  const grade = aplicarLayoutEstacoes(base, "grade", "16:9");
  assert.ok(grade[0].x < grade[1].x);
  assert.equal(grade[1].x, grade[2].x);
  assert.equal(grade[3].x, 9999);
  assert.equal(grade[3].z, 77);

  const trilha9x16 = aplicarLayoutEstacoes(base.slice(0, 3), "trilha", "9:16");
  assert.ok(trilha9x16[0].y < trilha9x16[1].y && trilha9x16[1].y < trilha9x16[2].y);

  const autoCon = gerarConectoresAuto(
    grade.slice(0, 3),
    "auto",
    [
      { alvo: "e1", at: 0, dur: 0 },
      { alvo: "e2", at: 3.5, dur: 1.2 },
      { alvo: "e3", at: 7.2, dur: 1.2 },
    ],
    "grade",
  );
  assert.equal(autoCon.length, 2);
  assert.equal(autoCon[0].de, "e1");
  assert.equal(autoCon[1].para, "e3");

  const tour = gerarCameraAuto(grade.slice(0, 3), "auto", 14);
  assert.equal(tour[0].estilo, "mergulho");
  assert.equal(tour[tour.length - 1].alvo, "geral");

  const exp = expandirMacrosCamera(
    [
      { alvo: "e1", estilo: "mergulho", at: 0.25, dur: 1.1 },
      { alvo: "e2", estilo: "sobrevoo", at: 3.0, dur: 2.0 },
      { alvo: "geral", estilo: "revelacao", at: 8.0, dur: 1.5 },
    ],
    { estacoes: grade.slice(0, 3) },
  );
  assert.ok(exp.length >= 5);
  assert.throws(
    () => expandirMacrosCamera([{ alvo: "e1", estilo: "teleporte", at: 0, dur: 1 }], { estacoes: grade }),
    /inválido/,
  );

  const geo = gerarPathConector({ de: "e1", para: "e2" }, grade.slice(0, 2));
  const mm = geometriaMinimapa(grade.slice(0, 2), [geo], { w: 224, h: 126, pad: 14 });
  assert.equal(mm.caixas.length, 2);
  assert.equal(mm.linhas.length, 1);
});

/* ---------------- montagens reais, custom e exportação ---------------- */

test("compila demo-livre 16:9 e demo-shorts 9:16 sem erros bloqueantes", async () => {
  const { default: demoLivre } = await import("../montagem/demo-livre.mjs");
  const livre = await compilarTeste(demoLivre);
  assert.equal(livre.erros.length, 0, JSON.stringify(livre.erros));
  assert.equal(livre.formato, "16:9");

  const { default: demoShorts } = await import("../montagem/demo-shorts.mjs");
  const shorts = await compilarTeste(demoShorts);
  assert.equal(shorts.erros.length, 0, JSON.stringify(shorts.erros));
  assert.equal(shorts.formato, "9:16");
  assert.equal(shorts.W, 1080);
  assert.equal(shorts.H, 1920);
  const htmls = [...shorts.composicoes.values()].join("\n");
  assert.match(htmls, /class="lv-pilha"/);
  assert.match(htmls, /class="fm fm-vertical"/);
});

test("bloco custom suporta inline e externo (src), escapa </script> e bloqueia path traversal", async () => {
  const inline = await compilarTeste({
    titulo: "Teste custom inline",
    cenas: [
      {
        bloco: "custom",
        dur: 5,
        valores: {
          html: '<div id="box">Oi</div>',
          css: "#box { color: var(--cyan); }",
          script: "tl.fromTo('#box', { opacity: 0 }, { opacity: 1, duration: 1 }, 0);",
          dados: { valor: 42 },
        },
      },
    ],
  });
  const htmlInline = [...inline.composicoes.values()][0];
  assert.match(htmlInline, /id="box"/);
  assert.match(htmlInline, /"valor":42/);

  const seguro = await compilarTeste({
    titulo: "Teste custom externo",
    cenas: [
      {
        bloco: "custom",
        dur: 5,
        valores: {
          src: "cenas-especiais/orbita-dados.html",
          dados: { titulo: "Ganhe $100 & </script><img onerror=1>" },
        },
      },
    ],
  });
  const htmlExterno = [...seguro.composicoes.values()][0];
  assert.ok(!htmlExterno.includes("</script><img"));
  assert.ok(htmlExterno.includes("\\u003c/script>"));

  await assert.rejects(
    () =>
      compilarTeste({
        titulo: "Traversal",
        cenas: [{ bloco: "custom", dur: 4, valores: { src: "../../package.json" } }],
      }),
    /sai da pasta/,
  );
});

test("peça fichario usa data-rot (sem conflito CSS transform) e px()/cartao normalizam estilos", async () => {
  const res = await compilarTeste({
    titulo: "Fichário",
    cenas: [
      {
        bloco: "livre",
        dur: 6,
        valores: {
          pecas: [
            {
              tipo: "fichario",
              w: 640,
              x: 140,
              y: 300,
              at: 0.2,
              cartoes: [
                { nome: "artigo.pdf", icone: "pdf", at: 0.6 },
                { nome: "aula", icone: "caderno", at: 1.1 },
              ],
            },
          ],
        },
      },
    ],
  });
  const html = [...res.composicoes.values()][0];
  assert.match(html, /class="fi-cartao"[^>]*data-rot="-4"/);
  assert.doesNotMatch(html, /class="fi-cartao"[^>]*style="[^"]*transform:rotate/);

  assert.equal(px(32), "32px");
  assert.equal(px("28 36"), "28px 36px");
  const card = montarCartao({
    tom: "destaque",
    hud: true,
    pad: 32,
    raio: 20,
    borda: 3,
    pecas: [{ tipo: "chip", texto: "Teste", at: null }],
  });
  assert.match(card.html, /padding:32px/);
  assert.match(card.html, /--card-r:20px/);
  assert.match(card.html, /class="hud-corner tl" data-layout-ignore/);
});

test("exportarPacoteAutocontido cria pacote .render-source/ com assets e manifest.json válido", async () => {
  const { default: demoShorts } = await import("../montagem/demo-shorts.mjs");
  const compilado = await compilarTeste(demoShorts);
  assert.equal(compilado.erros.length, 0);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-video-rs-"));
  try {
    exportarPacoteAutocontido({
      kitDir: KIT_DIR,
      outDir: tmpDir,
      compilado,
      criarManifest: true,
      slug: "ep-teste-shorts",
    });

    assert.ok(fs.existsSync(path.join(tmpDir, "index.html")));
    assert.ok(fs.existsSync(path.join(tmpDir, "manifest.json")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "film.css")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "lib", "gsap.min.js")));
    assert.ok(fs.existsSync(path.join(tmpDir, "assets", "lib", "kit-motor.js")));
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
