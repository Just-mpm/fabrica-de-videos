/* ============================================================
   TESTES — KIT-VIDEO 2.x (`livre`, `canvas` 2.5D e `custom`)
   Executar a partir de `kit-video/`:
     node --test build/kit-video-2.test.mjs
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
import { compilarFilme, gravarBuild } from "./compilar.mjs";
import demoCanvas from "../montagem/demo-canvas.mjs";
import demoLivre from "../montagem/demo-livre.mjs";
import demoShorts from "../montagem/demo-shorts.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(HERE, "..");

/* compila sem tocar no disco nem cobrar assets (o teste só olha a estrutura) */
const compilar = (filme, opcoes = {}) =>
  compilarFilme(filme, { kitDir: KIT_DIR, verificarAssets: false, ...opcoes });

const cenaHtml = (res, id = "s01") => res.composicoes.get(`compositions/${id}.html`);

/* transcrição temporária no formato dos blocos de narração */
function comFala(palavras, em = 0) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-video-fala-"));
  const json = path.join(dir, "fala.json");
  fs.writeFileSync(json, JSON.stringify(palavras), "utf8");
  return { bloco: { json, em }, limpar: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

/* ---------------- canvas-math (câmera, conectores, layouts) ---------------- */

test("zoomParaZ converte escala em deslocamento Z de perspectiva", () => {
  assert.equal(zoomParaZ(1, 1100), 0);
  assert.ok(Math.abs(zoomParaZ(2, 1100) - 550) < 0.01);
  assert.ok(Math.abs(zoomParaZ(0.5, 1100) - -1100) < 0.01);
});

test("resolverPoseCamera centraliza estação alvo com compensação exata de rotação 3D", () => {
  const estacoes = [{ id: "e1", x: 2000, y: 300, z: -100, w: 1000, h: 600 }];
  const pose = resolverPoseCamera(
    { alvo: "e1", rx: 24, ry: -12, zoom: 1.2 },
    { estacoes, W: 1920, H: 1080, perspectiva: 1100 },
  );

  const vx = 2500 - 1920 / 2;
  const vy = 600 - 1080 / 2;
  const rot = rotacionarVetor(vx, vy, -100, 24, -12);

  assert.ok(Math.abs(rot.x + pose.x) < 0.05);
  assert.ok(Math.abs(rot.y + pose.y) < 0.05);
  assert.ok(Math.abs(rot.z + pose.z - pose.zEfetivo) < 0.05);
});

test("resolverPoseCamera calcula enquadramento panorâmico 'geral' e adapta para 9:16", () => {
  const estacoes = [
    { id: "a", x: 0, y: 0, w: 1000, h: 600 },
    { id: "b", x: 2000, y: 1200, w: 1000, h: 600 },
  ];
  const geral16x9 = resolverPoseCamera({ alvo: "geral" }, { estacoes, W: 1920, H: 1080, perspectiva: 1100 });
  assert.ok(geral16x9.z < 0, "zoom-out panorâmico deve empurrar o mundo para Z negativo");

  const estLarga = [{ id: "larga", x: 100, y: 200, w: 1200, h: 600 }];
  const poseShort = resolverPoseCamera({ alvo: "larga" }, { estacoes: estLarga, W: 1080, H: 1920, perspectiva: 1100 });
  assert.ok(poseShort.z < 0, "estação mais larga que 9:16 deve recuar automaticamente");
});

test("verificarOrcamentoZ alerta quando z efetivo aproxima demais da lente", () => {
  assert.equal(verificarOrcamentoZ([{ zEfetivo: 350 }], 1100).length, 0);
  assert.equal(verificarOrcamentoZ([{ zEfetivo: 820 }], 1100).length, 1);
});

test("gerarPathConector suporta estilos curva, reto e ortogonal", () => {
  const estacoes = [
    { id: "e1", x: 100, y: 100, w: 800, h: 400 },
    { id: "e2", x: 1400, y: 200, w: 800, h: 400 },
  ];

  const curva = gerarPathConector({ de: "e1", para: "e2", estilo: "curva" }, estacoes);
  assert.match(curva.d, /^M .* C /);
  assert.ok(curva.p1.x > 900 && curva.p2.x < 1400);

  const reto = gerarPathConector({ de: "e1", para: "e2", estilo: "reto" }, estacoes);
  assert.match(reto.d, /^M .* L /);

  const orto = gerarPathConector({ de: "e1", para: "e2", estilo: "ortogonal" }, estacoes);
  assert.equal((orto.d.match(/L /g) || []).length, 3);

  assert.throws(() => gerarPathConector({ de: "e1", para: "nao-existe" }, estacoes));
});

test("amostrarConector avalia exatamente início, meio e fim em curva Bézier e polilinha", () => {
  const estacoes = [
    { id: "e1", x: 100, y: 100, w: 800, h: 400 },
    { id: "e2", x: 1500, y: 300, w: 800, h: 400 },
  ];

  const geoCurva = gerarPathConector({ de: "e1", para: "e2", estilo: "curva" }, estacoes);
  assert.equal(geoCurva.curva.tipo, "cubic");
  const pIni = amostrarConector(geoCurva.curva, 0);
  const pMeio = amostrarConector(geoCurva.curva, 0.5);
  const pFim = amostrarConector(geoCurva.curva, 1);
  assert.ok(Math.abs(pIni.x - geoCurva.p1.x) < 0.2 && Math.abs(pIni.y - geoCurva.p1.y) < 0.2);
  assert.ok(Math.abs(pFim.x - geoCurva.p2.x) < 0.2 && Math.abs(pFim.y - geoCurva.p2.y) < 0.2);
  assert.ok(pMeio.x > pIni.x && pMeio.x < pFim.x);

  const geoOrto = gerarPathConector({ de: "e1", para: "e2", estilo: "ortogonal" }, estacoes);
  assert.equal(geoOrto.curva.tipo, "poly");
  const oIni = amostrarConector(geoOrto.curva, 0);
  const oFim = amostrarConector(geoOrto.curva, 1);
  assert.ok(Math.abs(oIni.x - geoOrto.p1.x) < 0.2 && Math.abs(oFim.x - geoOrto.p2.x) < 0.2);
});

test("aplicarLayoutEstacoes calcula grade serpentina, trilha e espiral preservando overrides manuais", () => {
  const base = [
    { id: "a", w: 1000, h: 600 },
    { id: "b", w: 1000, h: 600 },
    { id: "c", w: 1000, h: 600 },
    { id: "d", w: 1000, h: 600, x: 9999, z: 77 },
  ];

  const grade = aplicarLayoutEstacoes(base, "grade", "16:9");
  assert.ok(grade[0].x < grade[1].x);
  assert.equal(grade[1].x, grade[2].x); // serpentina desce na coluna 1
  assert.ok(grade[2].y > grade[1].y);
  assert.equal(grade[3].x, 9999);
  assert.equal(grade[3].z, 77);

  const trilha = aplicarLayoutEstacoes(base.slice(0, 3), "trilha", "16:9");
  assert.ok(trilha[0].x < trilha[1].x && trilha[1].x < trilha[2].x);

  const trilha9x16 = aplicarLayoutEstacoes(base.slice(0, 3), "trilha", "9:16");
  assert.ok(trilha9x16[0].y < trilha9x16[1].y && trilha9x16[1].y < trilha9x16[2].y);

  const espiral = aplicarLayoutEstacoes(base.slice(0, 4), "espiral", "16:9");
  assert.equal(espiral[0].x, 120);
  assert.notEqual(espiral[1].x, espiral[2].x);

  assert.throws(() => aplicarLayoutEstacoes(base, "hexagono", "16:9"), /inválido/);
});

test("gerarConectoresAuto cria trilhas sequenciais sincronizadas com a câmera", () => {
  const est = aplicarLayoutEstacoes(
    [
      { id: "e1", w: 1000, h: 600 },
      { id: "e2", w: 1000, h: 600 },
      { id: "e3", w: 1000, h: 600 },
    ],
    "grade",
    "16:9",
  );
  const pernas = [
    { alvo: "e1", at: 0, dur: 0 },
    { alvo: "e2", at: 3.5, dur: 1.2 },
    { alvo: "e3", at: 7.2, dur: 1.2 },
  ];
  const auto = gerarConectoresAuto(est, "auto", pernas, "grade");
  assert.equal(auto.length, 2);
  assert.equal(auto[0].de, "e1");
  assert.equal(auto[0].para, "e2");
  assert.equal(auto[0].at, 3.4);
  assert.equal(auto[1].de, "e2");
  assert.equal(auto[1].para, "e3");
  assert.equal(auto[1].estilo, "ortogonal");
  assert.equal(auto[1].at, 7.1);
});

test("expandirMacrosCamera expande mergulho, sobrevoo, orbita e revelacao e rejeita estilo inválido", () => {
  const estacoes = [
    { id: "e1", x: 100, y: 100, w: 1000, h: 600 },
    { id: "e2", x: 1800, y: 100, w: 1000, h: 600 },
    { id: "e3", x: 1800, y: 1100, w: 1000, h: 600 },
  ];
  const exp = expandirMacrosCamera(
    [
      { alvo: "e1", estilo: "mergulho", at: 0.25, dur: 1.1 },
      { alvo: "e2", estilo: "sobrevoo", at: 3.0, dur: 2.0 },
      { alvo: "e3", estilo: "orbita", at: 6.5, dur: 2.0 },
      { alvo: "geral", estilo: "revelacao", at: 10.0, dur: 1.6 },
    ],
    { estacoes },
  );
  assert.equal(exp.length, 7);
  assert.equal(exp[0].at, 0);
  assert.equal(exp[0].dur, 0);
  assert.equal(exp[1].rx, 0);
  assert.equal(exp[1].ry, 0);
  assert.equal(exp[3].rx, 0);
  assert.equal(exp[5].rx, 0);
  assert.equal(exp[6].foco, "todos");

  const expSob0 = expandirMacrosCamera([{ alvo: "e1", estilo: "sobrevoo", at: 0.2, dur: 1.0 }], { estacoes });
  assert.equal(expSob0.length, 2);
  assert.equal(expSob0[0].at, 0);
  assert.equal(expSob0[0].dur, 0);

  assert.throws(
    () => expandirMacrosCamera([{ alvo: "e1", estilo: "teleporte", at: 0, dur: 1 }], { estacoes }),
    /inválido/,
  );
});

test("gerarCameraAuto monta tour completo + geral sem pernas manuais", () => {
  const est = [
    { id: "e1", w: 900, h: 500 },
    { id: "e2", w: 900, h: 500 },
    { id: "e3", w: 900, h: 500 },
  ];
  const tour = gerarCameraAuto(est, "auto", 14);
  assert.equal(tour.length, 4);
  assert.equal(tour[0].alvo, "e1");
  assert.equal(tour[0].estilo, "mergulho");
  assert.equal(tour[3].alvo, "geral");
  assert.equal(tour[3].estilo, "revelacao");

  const filme = compilar({
    titulo: "Canvas zero-config",
    cenas: [
      {
        bloco: "canvas",
        dur: 14,
        valores: {
          layout: "grade",
          conectores: "auto",
          camera: "auto",
          minimapa: true,
          estacoes: [
            { id: "a", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "A", x: 20, y: 20, at: 0 }] },
            { id: "b", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "B", x: 20, y: 20, at: 3 }] },
            { id: "c", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "C", x: 20, y: 20, at: 6 }] },
          ],
        },
      },
    ],
  });
  const html = cenaHtml(filme);
  assert.match(html, /class="cv-cometa"/);
  assert.match(html, /class="cv-minimapa"/);
  assert.match(html, /"ehGeral":true/);
});

test("geometriaMinimapa e flags pulso / focoDestaque / minimapa na compilação", () => {
  const ests = [
    { id: "e1", x: 100, y: 100, w: 1000, h: 600 },
    { id: "e2", x: 1700, y: 100, w: 1000, h: 600 },
  ];
  const geo = gerarPathConector({ de: "e1", para: "e2" }, ests);
  const mm = geometriaMinimapa(ests, [geo], { w: 224, h: 126, pad: 14 });
  assert.equal(mm.caixas.length, 2);
  assert.equal(mm.linhas.length, 1);
  assert.ok(mm.caixas[0].x >= 14 && mm.caixas[1].x + mm.caixas[1].w <= 210.5);

  const padrao = compilar({
    titulo: "Defaults",
    cenas: [
      {
        bloco: "canvas",
        dur: 8,
        valores: {
          layout: "trilha",
          conectores: "auto",
          estacoes: [
            { id: "a", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "A", x: 20, y: 20, at: 0 }] },
            { id: "b", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "B", x: 20, y: 20, at: 2 }] },
          ],
          camera: [
            { alvo: "a", estilo: "mergulho", at: 0.2, dur: 1.0 },
            { alvo: "b", estilo: "sobrevoo", at: 3.0, dur: 1.6 },
          ],
        },
      },
    ],
  });
  const htmlPadrao = cenaHtml(padrao);
  assert.match(htmlPadrao, /class="cv-cometa"/);
  assert.match(htmlPadrao, /"focoDestaque":\{"intensidade":1,"ativo":true\}/);
  assert.ok(!htmlPadrao.includes('class="cv-minimapa"'));

  const customFlags = compilar({
    titulo: "Flags",
    cenas: [
      {
        bloco: "canvas",
        dur: 8,
        valores: {
          layout: "grade",
          conectores: "auto",
          pulso: false,
          focoDestaque: false,
          minimapa: true,
          estacoes: [
            { id: "a", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "A", x: 20, y: 20, at: 0 }] },
            { id: "b", w: 900, h: 500, moldura: true, pecas: [{ tipo: "titulo", texto: "B", x: 20, y: 20, at: 2 }] },
          ],
          camera: [
            { alvo: "a", at: 0, dur: 0 },
            { alvo: "geral", estilo: "revelacao", at: 4.0, dur: 1.5 },
          ],
        },
      },
    ],
  });
  const htmlFlags = cenaHtml(customFlags);
  assert.ok(!htmlFlags.includes('class="cv-cometa"'));
  assert.match(htmlFlags, /"focoDestaque":\{"intensidade":1,"ativo":false\}/);
  assert.match(htmlFlags, /class="cv-minimapa"/);
  assert.match(htmlFlags, /"ocultarNoGeral":true/);
});

/* ---------------- montagens reais (16:9, 9:16, custom) ---------------- */

test("compila demo-livre 16:9 e demo-canvas 16:9 sem erros bloqueantes", () => {
  const livre = compilar(demoLivre, { verificarAssets: true });
  assert.equal(livre.erros.length, 0, JSON.stringify(livre.erros));
  assert.equal(livre.durTotal, 55.5);

  const canvas = compilar(demoCanvas, { verificarAssets: true });
  assert.equal(canvas.erros.length, 0, JSON.stringify(canvas.erros));
  assert.equal(canvas.formato, "16:9");
  assert.equal(canvas.W, 1920);
  assert.equal(canvas.H, 1080);
  assert.equal(canvas.durTotal, 32);
  assert.match(canvas.indexHtml, /data-composition-id="main"[\s\S]*data-duration="32\.00"/);
  assert.ok(canvas.composicoes.has("compositions/s01.html"));
  assert.ok(canvas.composicoes.has("compositions/s02.html"));
  assert.ok(canvas.composicoes.has("compositions/t01.html"));
  assert.ok(canvas.composicoes.has("compositions/o01.html"));
});

test("compila demo-shorts 9:16 com paridade vertical, pilha opt-in e zero conflitos CSS/GSAP", () => {
  const res = compilar(demoShorts, { verificarAssets: true });
  assert.equal(res.erros.length, 0, `Erros inesperados: ${JSON.stringify(res.erros)}`);
  assert.equal(res.formato, "9:16");
  assert.equal(res.W, 1080);
  assert.equal(res.H, 1920);
  assert.equal(res.manifest.mode, "short");

  const s01 = cenaHtml(res, "s01");
  assert.match(s01, /class="lv-pilha"/);
  assert.match(s01, /data-width="1080" data-height="1920"/);

  assert.match(cenaHtml(res, "s03"), /class="fm fm-vertical"/);

  const t01 = cenaHtml(res, "t01");
  assert.match(t01, /data-width="1080" data-height="1920"/);
  assert.match(t01, /data-to="1936"/);

  const o02 = cenaHtml(res, "o02");
  assert.match(o02, /data-width="1080" data-height="1920"/);
  assert.doesNotMatch(o02, /transform:rotate\([^)]+\)[^>]*data-anim="slamRot"/);
});

test("compilar suporta bloco custom inline e externo (src) e rejeita entrada inválida", () => {
  const inline = compilar({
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
  const htmlInline = cenaHtml(inline);
  assert.match(htmlInline, /id="box"/);
  assert.match(htmlInline, /"valor":42/);

  const externo = compilar({
    titulo: "Teste custom externo",
    cenas: [
      {
        bloco: "custom",
        dur: 6,
        valores: { src: "cenas-especiais/orbita-dados.html", dados: { titulo: "TESTE" } },
      },
    ],
  });
  const htmlExterno = cenaHtml(externo);
  assert.match(htmlExterno, /data-composition-id="s01"/);
  assert.match(htmlExterno, /window\.__timelines\['s01'\]/);
  assert.match(htmlExterno, /"titulo":"TESTE"/);

  assert.throws(() =>
    compilar({ titulo: "Inválido", cenas: [{ bloco: "custom", dur: 4, valores: {} }] }),
  );
});

test("robustez custom: escapa </script> e caracteres $ em dados e bloqueia path traversal", () => {
  const seguro = compilar({
    titulo: "Teste custom seguro",
    cenas: [
      {
        bloco: "custom",
        dur: 5,
        valores: {
          src: "cenas-especiais/orbita-dados.html",
          dados: { titulo: "Ganhe $100 & $& </script><img onerror=1>" },
        },
      },
    ],
  });
  const raw = cenaHtml(seguro);
  assert.ok(!raw.includes("</script><img"));
  assert.ok(raw.includes("\\u003c/script>"));

  assert.throws(
    () =>
      compilar({
        titulo: "Traversal",
        cenas: [{ bloco: "custom", dur: 4, valores: { src: "../../package.json" } }],
      }),
    /sai da pasta/,
  );
});

/* ---------------- ancoragem por palavra ---------------- */

test("compilar resolve ancoragem por palavra dentro de estacoes, camera e conectores", () => {
  const fala = comFala([
    { text: "Começo", start: 0.5, end: 0.9 },
    { text: "voo", start: 3.4, end: 3.8 },
    { text: "destino", start: 5.2, end: 5.6 },
  ]);
  try {
    const filme = compilar({
      titulo: "Teste fala canvas",
      fala: [fala.bloco],
      cenas: [
        {
          bloco: "canvas",
          dur: 10,
          valores: {
            estacoes: [
              { id: "e1", x: 100, y: 100, w: 900, h: 500, pecas: [{ tipo: "titulo", texto: "Início", x: 40, y: 40, at: "comeco" }] },
              { id: "e2", x: 1600, y: 100, w: 900, h: 500, pecas: [{ tipo: "titulo", texto: "Fim", x: 40, y: 40, at: "destino" }] },
            ],
            conectores: [{ de: "e1", para: "e2", at: "voo", dur: 0.9 }],
            camera: [
              { alvo: "e1", at: 0, dur: 0 },
              { alvo: "e2", at: "voo", dur: 1.2 },
            ],
          },
        },
      ],
    });

    assert.equal(filme.erros.length, 0, JSON.stringify(filme.erros));
    const html = cenaHtml(filme);
    assert.match(html, /data-at="3\.4"/);
    assert.match(html, /data-at="5\.2"/);
    assert.match(html, /"at":3\.4/);
  } finally {
    fala.limpar();
  }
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
            { tipo: "cartao", at: "agora", pecas: [{ tipo: "chip", texto: "ok", at: "agora+0.3" }] },
          ],
        },
      },
      {
        bloco: "livre",
        dur: 4.5,
        valores: {
          layout: "pilha",
          pecas: [{ tipo: "checklist", at: "segundo", itens: [{ texto: "Passo", at: "item" }] }],
        },
      },
    ],
  };

  const resOk = compilar(filmeOk);
  assert.equal(resOk.erros.length, 0, JSON.stringify(resOk.erros));
  assert.match(cenaHtml(resOk, "s01"), /data-at="1\.4"/);
  // Cena 2 começa em 4.5s; palavra "item" em 6.4s => tempo relativo 1.90s
  assert.match(cenaHtml(resOk, "s02"), /data-at="1\.90"/);

  const filmeQuebrado = structuredClone(filmeOk);
  filmeQuebrado.cenas[0].valores.pecas[1].pecas[0].at = "palavra_inexistente";
  const resErr = compilar(filmeQuebrado);
  assert.ok(resErr.erros.some((e) => e.codigo === "ANCORA_NAO_RESOLVIDA"));
});

test("resolve âncoras dentro do `t` das peças (ritmo interno) e aceita começo de palavra", () => {
  const fala = comFala([
    { text: "primeira", start: 0.4 },
    { text: "segunda", start: 1.8 },
    { text: "automaticamente", start: 3.2 },
    { text: "quarta", start: 4.6 },
  ]);
  const montagem = (t) => ({
    titulo: "Ritmo interno",
    fala: [fala.bloco],
    cenas: [
      {
        bloco: "livre",
        dur: 6,
        valores: { pecas: [{ tipo: "artefato", x: 100, y: 170, w: 880, at: 0, t }] },
      },
    ],
  });
  try {
    // `t.abas` é tempo interno da peça (não é `at`): o resolvedor precisa descer nele
    const res = compilar(montagem({ abas: "primeira", grafico: "segunda", quiz: "automatic", check: "quarta" }));
    assert.equal(res.erros.length, 0, JSON.stringify(res.erros));
    const html = cenaHtml(res);
    assert.match(html, /data-at="0\.40"/); // abas em 0.4s
    assert.match(html, /data-at="1\.80"/); // gráfico em 1.8s
    // "automatic" casou por prefixo com "automaticamente" (3.2s) e gerou o quiz em 3.55s
    assert.match(html, /data-at="3\.55"/);

    const quebrado = compilar(montagem({ abas: "palavra_inexistente" }));
    assert.ok(quebrado.erros.some((e) => e.codigo === "ANCORA_NAO_RESOLVIDA"));
  } finally {
    fala.limpar();
  }
});

test("aceita fala como lista de blocos [{json, em}] com deslocamento de cada bloco", () => {
  const a = comFala([{ text: "gancho", start: 0.5 }], 0);
  const b = comFala([{ text: "fecho", start: 1.0 }], 4);
  try {
    const res = compilar({
      titulo: "Dois blocos",
      fala: [a.bloco, b.bloco],
      cenas: [
        {
          bloco: "livre",
          dur: 10,
          valores: {
            pecas: [
              { tipo: "titulo", texto: "A", x: 140, y: 200, at: "gancho" },
              { tipo: "texto", texto: "B", x: 140, y: 500, at: "fecho" },
            ],
          },
        },
      ],
    });
    assert.equal(res.erros.length, 0, JSON.stringify(res.erros));
    const html = cenaHtml(res);
    assert.match(html, /data-at="0\.5"/);
    assert.match(html, /data-at="5"/); // 1.0 + em 4
  } finally {
    a.limpar();
    b.limpar();
  }

  const semArquivo = compilar({
    titulo: "Fala ausente",
    fala: [{ json: "work/transcricoes/nao-existe/fala.json", em: 0 }],
    cenas: [{ bloco: "livre", dur: 3, valores: { pecas: [{ tipo: "titulo", texto: "X", x: 140, y: 200, at: 0 }] } }],
  });
  assert.ok(semArquivo.erros.some((e) => e.codigo === "FALA_INEXISTENTE"));
});

/* ---------------- guardas e exportação ---------------- */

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

  const res = compilar(filme, { verificarAssets: true });
  assert.ok(res.erros.some((e) => e.codigo === "TEMPO_FORA_DA_CENA"));
  assert.ok(res.erros.some((e) => e.codigo === "ASSET_INEXISTENTE"));
  assert.ok(res.avisos.some((a) => a.codigo === "TRUNCAMENTO_PROMPT"));
});

test("peça fichario animada não mistura CSS transform com GSAP (usa data-rot)", () => {
  const res = compilar({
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
  assert.equal(res.erros.filter((e) => e.codigo === "CONFLITO_CSS_GSAP_TRANSFORM").length, 0);
  const html = cenaHtml(res);
  assert.match(html, /class="fi-cartao"[^>]*data-rot="-4"/);
  assert.doesNotMatch(html, /class="fi-cartao"[^>]*style="[^"]*transform:rotate/);
});

test("auditoria não acusa estouro em texto com largura definida (quebra automática)", () => {
  const res = compilar({
    titulo: "Texto com largura",
    cenas: [
      {
        bloco: "livre",
        dur: 6,
        valores: {
          pecas: [
            {
              tipo: "texto",
              tom: "lead",
              texto: "quando a frase é forte, a fonte aparece ao lado.",
              tamanho: 34,
              x: 1200,
              y: 400,
              largura: 580,
              at: 0.4,
            },
          ],
        },
      },
    ],
  });
  assert.ok(!res.avisos.some((a) => a.codigo === "ESTOURO_HORIZONTAL"), JSON.stringify(res.avisos));
});

test("exportação .render-source/ cria pacote autocontido com assets transitivos e manifest.json válido", () => {
  const res = compilar(demoShorts, { verificarAssets: true });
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

/* ---------------- robustez visual ---------------- */

test("px() normaliza números/shorthands, cartao aplica padding e hud-corner herda --card-r", () => {
  assert.equal(px(32), "32px");
  assert.equal(px("28 36"), "28px 36px");
  assert.equal(px("0 24"), "0px 24px");
  assert.equal(px("38px 42px"), "38px 42px");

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
  assert.match(card.html, /--card-bw:3px/);
  assert.match(card.html, /class="hud-corner tl" data-layout-ignore/);
});
