/* ============================================================
   TESTES UNITÁRIOS — KIT-VIDEO 2.0 (`canvas` 2.5D + `custom`)
   Executar a partir de `canal/template/kit-video/`:
     node --test build/kit-video-2.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync, rmSync, mkdirSync } from "node:fs";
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
import { compilar } from "./compilar.mjs";

test("zoomParaZ converte escala em deslocamento Z de perspectiva", () => {
  assert.equal(zoomParaZ(1, 1100), 0);
  assert.ok(Math.abs(zoomParaZ(2, 1100) - 550) < 0.01);
  assert.ok(Math.abs(zoomParaZ(0.5, 1100) - -1100) < 0.01);
});

test("resolverPoseCamera centraliza estação alvo com compensação exata de rotação 3D", () => {
  const estacoes = [
    { id: "e1", x: 2000, y: 300, z: -100, w: 1000, h: 600 },
  ];
  const W = 1920;
  const H = 1080;
  const pose = resolverPoseCamera(
    { alvo: "e1", rx: 24, ry: -12, zoom: 1.2 },
    { estacoes, W, H, perspectiva: 1100 },
  );

  // Centro da estação relativo ao centro do quadro
  const vx = 2500 - W / 2;
  const vy = 600 - H / 2;
  const vz = -100;
  const rot = rotacionarVetor(vx, vy, vz, 24, -12);

  // Após translate3d(pose) * rotateX * rotateY, o centro deve cair exatamente em (0, 0, zEfetivo)
  assert.ok(Math.abs(rot.x + pose.x) < 0.05);
  assert.ok(Math.abs(rot.y + pose.y) < 0.05);
  assert.ok(Math.abs(rot.z + pose.z - pose.zEfetivo) < 0.05);
});

test("resolverPoseCamera calcula enquadramento panorâmico 'geral' e adapta para 9:16", () => {
  const estacoes = [
    { id: "a", x: 0, y: 0, w: 1000, h: 600 },
    { id: "b", x: 2000, y: 1200, w: 1000, h: 600 },
  ];

  const geral16x9 = resolverPoseCamera(
    { alvo: "geral" },
    { estacoes, W: 1920, H: 1080, perspectiva: 1100 },
  );
  assert.ok(geral16x9.z < 0, "zoom-out panorâmico deve empurrar o mundo para Z negativo");

  // Em 9:16 (largura 1080), uma estação larga (1200px) deve recuar automaticamente para caber
  const estLarga = [{ id: "larga", x: 100, y: 200, w: 1200, h: 600 }];
  const poseShort = resolverPoseCamera(
    { alvo: "larga" },
    { estacoes: estLarga, W: 1080, H: 1920, perspectiva: 1100 },
  );
  assert.ok(poseShort.z < 0, "estação mais larga que 9:16 deve recuar automaticamente");
});

test("verificarOrcamentoZ alerta quando z efetivo aproxima demais da lente", () => {
  const ok = verificarOrcamentoZ([{ zEfetivo: 350 }], 1100);
  assert.equal(ok.length, 0);

  const perigo = verificarOrcamentoZ([{ zEfetivo: 820 }], 1100);
  assert.equal(perigo.length, 1);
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

test("compilar resolve ancoragem por palavra dentro de estacoes, camera e conectores", () => {
  mkdirSync("/tmp/kit-video-test", { recursive: true });
  const falaPath = "/tmp/kit-video-test/fala.json";
  writeFileSync(
    falaPath,
    JSON.stringify([
      { text: "Começo", start: 0.5, end: 0.9 },
      { text: "voo", start: 3.4, end: 3.8 },
      { text: "destino", start: 5.2, end: 5.6 },
    ]),
    "utf8",
  );

  try {
    const filme = compilar(
      {
        titulo: "Teste fala canvas",
        fala: [{ json: falaPath, em: 0 }],
        cenas: [
          {
            bloco: "canvas",
            dur: 10,
            valores: {
              estacoes: [
                {
                  id: "e1",
                  x: 100,
                  y: 100,
                  w: 900,
                  h: 500,
                  pecas: [{ tipo: "titulo", texto: "Início", x: 40, y: 40, at: "comeco" }],
                },
                {
                  id: "e2",
                  x: 1600,
                  y: 100,
                  w: 900,
                  h: 500,
                  pecas: [{ tipo: "titulo", texto: "Fim", x: 40, y: 40, at: "destino" }],
                },
              ],
              conectores: [{ de: "e1", para: "e2", at: "voo", dur: 0.9 }],
              camera: [
                { alvo: "e1", at: 0, dur: 0 },
                { alvo: "e2", at: "voo", dur: 1.2 },
              ],
            },
          },
        ],
      },
      { escreverCatalogo: false },
    );

    assert.equal(filme.scenes.length, 1);
    const s = filme.scenes[0];
    assert.equal(s.bloco, "canvas");
    assert.match(s.body, /data-at="3\.4"/);
    assert.match(s.body, /data-at="5\.2"/);
    assert.match(s.script, /"at":3\.4/);
  } finally {
    rmSync("/tmp/kit-video-test", { recursive: true, force: true });
  }
});

test("compilar suporta bloco custom inline e externo (src) e rejeita entrada inválida", () => {
  const inline = compilar(
    {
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
    },
    { escreverCatalogo: false },
  );
  assert.equal(inline.scenes[0].bloco, "custom");
  assert.match(inline.scenes[0].body, /id="box"/);
  assert.match(inline.scenes[0].script, /"valor":42/);

  const externo = compilar(
    {
      titulo: "Teste custom externo",
      cenas: [
        {
          bloco: "custom",
          dur: 6,
          valores: {
            src: "cenas-especiais/orbita-dados.html",
            dados: { titulo: "TESTE" },
          },
        },
      ],
    },
    { escreverCatalogo: false },
  );
  assert.ok(externo.scenes[0].rawTemplate);
  assert.match(externo.scenes[0].rawTemplate, /data-composition-id="s01"/);
  assert.match(externo.scenes[0].rawTemplate, /window\.__timelines\['s01'\]/);
  assert.match(externo.scenes[0].rawTemplate, /"titulo":"TESTE"/);

  assert.throws(() =>
    compilar(
      { titulo: "Inválido", cenas: [{ bloco: "custom", dur: 4, valores: {} }] },
      { escreverCatalogo: false },
    ),
  );
});

test("retrocompatibilidade: demo-livre.mjs e demo-canvas.mjs compilam sem erros", async () => {
  const demoLivre = (await import("../montagem/demo-livre.mjs")).default;
  const f1 = compilar(demoLivre, { escreverCatalogo: false });
  assert.ok(f1.scenes.length >= 9);

  const demoCanvas = (await import("../montagem/demo-canvas.mjs")).default;
  const f2 = compilar(demoCanvas, { escreverCatalogo: false });
  assert.equal(
    f2.scenes.filter((s) => s.track === 1).map((s) => s.bloco).join(","),
    "livre,canvas,custom,livre",
  );
});

test("robustez custom: escapa </script> e caracteres $ em dados e bloqueia path traversal", () => {
  const seguro = compilar(
    {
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
    },
    { escreverCatalogo: false },
  );
  const raw = seguro.scenes[0].rawTemplate;
  assert.ok(raw.includes("Ganhe $100 & $& \\u003c/script>\\u003cimg onerror=1>"));
  assert.ok(!raw.includes("</script><img"));

  assert.throws(
    () =>
      compilar(
        {
          titulo: "Traversal",
          cenas: [{ bloco: "custom", dur: 4, valores: { src: "../../package.json" } }],
        },
        { escreverCatalogo: false },
      ),
    /sai da pasta/,
  );
});

test("robustez canvas: props com peças + palavra, corte instantâneo dur:0, drift:false e validação de id", () => {
  mkdirSync("/tmp/kit-video-test-2", { recursive: true });
  const falaPath = "/tmp/kit-video-test-2/fala.json";
  writeFileSync(falaPath, JSON.stringify([{ text: "destaque", start: 2.1, end: 2.5 }]), "utf8");
  try {
    const filme = compilar(
      {
        titulo: "Canvas robusto",
        formato: "9:16",
        fala: [{ json: falaPath, em: 0 }],
        cenas: [
          {
            bloco: "canvas",
            dur: 60,
            valores: {
              drift: false,
              estacoes: [
                {
                  id: "e1",
                  x: 100,
                  y: 100,
                  w: 960,
                  h: 540,
                  pecas: [{ tipo: "titulo", texto: "Um", x: 20, y: 20, at: 0 }],
                },
                {
                  id: "e2",
                  x: 110,
                  y: 1200,
                  w: 960,
                  h: 540,
                  pecas: [{ tipo: "titulo", texto: "Dois", x: 20, y: 20, at: 2 }],
                },
              ],
              conectores: [{ de: "e1", para: "e2", estilo: "ortogonal", at: 1.5 }],
              props: [
                { x: 500, y: 800, z: 160, peca: { tipo: "texto", texto: "Flutuante", at: "destaque" } },
              ],
              camera: [
                { alvo: "e1", at: 0, dur: 0 },
                { alvo: "e2", at: 3, dur: 0 }, // corte instantâneo
              ],
            },
          },
          {
            bloco: "custom",
            dur: 5,
            valores: { src: "cenas-especiais/orbita-dados.html", dados: { titulo: "SHORT 9:16" } },
          },
        ],
      },
      { escreverCatalogo: false },
    );

    const c0 = filme.scenes[0];
    assert.match(c0.body, /data-width="1080"/);
    assert.match(c0.body, /data-height="1920"/);
    assert.match(c0.body, /data-at="2\.1"/); // prop.peca ancorado em palavra
    assert.match(c0.script, /if \(durLeg === 0\)/);
    assert.match(filme.scenes[1].rawTemplate, /data-width="1080"/);
    assert.match(filme.scenes[1].rawTemplate, /data-height="1920"/);

    // Conector ortogonal quase alinhado (|dx|=10 < 40) vira linha limpa sem degrau e aponta para baixo (90deg)
    const ortoLimpo = gerarPathConector(
      { de: "e1", para: "e2", estilo: "ortogonal" },
      [
        { id: "e1", x: 100, y: 100, z: 0, w: 960, h: 540 },
        { id: "e2", x: 110, y: 1200, z: 100, w: 960, h: 540 },
      ],
    );
    assert.equal((ortoLimpo.d.match(/L /g) || []).length, 1);
    assert.equal(ortoLimpo.anguloFim, 90);
    assert.equal(ortoLimpo.z, 42); // média (0+100)/2 - 8

    // Seta animada via polygon data-anim="pop" (sem marker-end fantasma antes da hora)
    assert.match(c0.body, /<polygon[^>]*data-anim="pop"/);
    assert.ok(!c0.body.includes("marker-end="));

    // Enquadramento 'geral' em 9:16 desloca suavemente para cima (safe zone Shorts)
    const geral9x16 = resolverPoseCamera(
      { alvo: "geral" },
      {
        estacoes: [
          { id: "a", x: 0, y: 0, w: 900, h: 500 },
          { id: "b", x: 0, y: 1400, w: 900, h: 500 },
        ],
        W: 1080,
        H: 1920,
        perspectiva: 1100,
      },
    );
    assert.ok(geral9x16.y < 0);

    // ID de estação com caracteres inválidos deve ser rejeitado
    assert.throws(
      () =>
        compilar(
          {
            titulo: "ID inválido",
            cenas: [
              {
                bloco: "canvas",
                dur: 5,
                valores: {
                  estacoes: [
                    { id: 'est"1', x: 0, y: 0, pecas: [{ tipo: "titulo", texto: "X", x: 0, y: 0 }] },
                  ],
                },
              },
            ],
          },
          { escreverCatalogo: false },
        ),
      /inválido/,
    );
  } finally {
    rmSync("/tmp/kit-video-test-2", { recursive: true, force: true });
  }
});

test("v2.1 amostrarConector avalia exatamente início, meio e fim em curva Bézier e polilinha", () => {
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

test("v2.1 aplicarLayoutEstacoes calcula grade serpentina, trilha e espiral preservando overrides manuais", () => {
  const base = [
    { id: "a", w: 1000, h: 600 },
    { id: "b", w: 1000, h: 600 },
    { id: "c", w: 1000, h: 600 },
    { id: "d", w: 1000, h: 600, x: 9999, z: 77 },
  ];

  const grade = aplicarLayoutEstacoes(base, "grade", "16:9");
  // Linha 0: a (col 0) < b (col 1); Linha 1 serpentina: c (col 1) > d (col 0 se não tivesse override)
  assert.ok(grade[0].x < grade[1].x);
  assert.equal(grade[1].x, grade[2].x); // serpentina desce na coluna 1
  assert.ok(grade[2].y > grade[1].y);
  // Override manual em d preservado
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

test("v2.1 gerarConectoresAuto cria trilhas sequenciais sincronizadas com a câmera", () => {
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
  assert.equal(auto[0].at, 3.4); // 0.1s antes do voo
  assert.equal(auto[1].de, "e2");
  assert.equal(auto[1].para, "e3");
  assert.equal(auto[1].estilo, "ortogonal"); // descida vertical na grade serpentina
  assert.equal(auto[1].at, 7.1);
});

test("v2.1 expandirMacrosCamera expande mergulho, sobrevoo, orbita e revelacao e rejeita estilo inválido", () => {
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
  // mergulho(2) + sobrevoo(2) + orbita(2) + revelacao(1) = 7 pernas
  assert.equal(exp.length, 7);
  assert.equal(exp[0].at, 0);
  assert.equal(exp[0].dur, 0);
  assert.equal(exp[1].rx, 0);
  assert.equal(exp[1].ry, 0);
  assert.equal(exp[3].rx, 0); // pouso plano do sobrevoo
  assert.equal(exp[5].rx, 0); // pouso plano da órbita
  assert.equal(exp[6].foco, "todos"); // revelacao no geral

  // sobrevoo como primeira perna também semeia pose t=0
  const expSob0 = expandirMacrosCamera([{ alvo: "e1", estilo: "sobrevoo", at: 0.2, dur: 1.0 }], { estacoes });
  assert.equal(expSob0.length, 2);
  assert.equal(expSob0[0].at, 0);
  assert.equal(expSob0[0].dur, 0);

  assert.throws(
    () => expandirMacrosCamera([{ alvo: "e1", estilo: "teleporte", at: 0, dur: 1 }], { estacoes }),
    /inválido/,
  );
});

test("v2.1 geometriaMinimapa e flags pulso / focoDestaque / minimapa na compilação", () => {
  const ests = [
    { id: "e1", x: 100, y: 100, w: 1000, h: 600 },
    { id: "e2", x: 1700, y: 100, w: 1000, h: 600 },
  ];
  const geo = gerarPathConector({ de: "e1", para: "e2" }, ests);
  const mm = geometriaMinimapa(ests, [geo], { w: 224, h: 126, pad: 14 });
  assert.equal(mm.caixas.length, 2);
  assert.equal(mm.linhas.length, 1);
  assert.ok(mm.caixas[0].x >= 14 && mm.caixas[1].x + mm.caixas[1].w <= 210.5);

  // Padrão: pulso=true e focoDestaque=true, minimapa=false
  const padrao = compilar(
    {
      titulo: "Defaults v2.1",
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
    },
    { escreverCatalogo: false },
  );
  assert.match(padrao.scenes[0].body, /class="cv-cometa"/);
  assert.match(padrao.scenes[0].script, /"focoDestaque":\{"intensidade":1,"ativo":true\}/);
  assert.ok(!padrao.scenes[0].body.includes('class="cv-minimapa"'));

  // Opt-out de pulso e focoDestaque + opt-in de minimapa
  const customFlags = compilar(
    {
      titulo: "Flags v2.1",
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
    },
    { escreverCatalogo: false },
  );
  assert.ok(!customFlags.scenes[0].body.includes('class="cv-cometa"'));
  assert.match(customFlags.scenes[0].script, /"focoDestaque":\{"intensidade":1,"ativo":false\}/);
  assert.match(customFlags.scenes[0].body, /class="cv-minimapa"/);
  assert.match(customFlags.scenes[0].script, /"ocultarNoGeral":true/);
});

test("robustez visual: px() normaliza números/shorthands, cartao aplica padding:32px e hud-corner herda --card-r", () => {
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

test("v2.1 gerarCameraAuto e camera: 'auto' montam tour completo + geral sem pernas manuais", () => {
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

  const filme = compilar(
    {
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
    },
    { escreverCatalogo: false },
  );
  assert.match(filme.scenes[0].body, /class="cv-cometa"/);
  assert.match(filme.scenes[0].body, /class="cv-minimapa"/);
  assert.match(filme.scenes[0].script, /"ehGeral":true/);
});



