/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v5.2 (Blindagem, Negativos, Cobertura & Anti-Vazamento)
   Execução: node --test motor/kit-video-7.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  compilarFilme,
  gerarCatalogoMd,
  verificarSobreposicaoCaixas,
  TEMAS_VALIDOS,
  ANIMS_VALIDOS,
} from "./compilar.mjs";
import {
  distanciaLevenshtein,
  sugerirMaisProximo,
  sugerirMaisProximos,
  formatarDiagnosticos,
} from "./validar.mjs";
import { gerarIndexHtml } from "./motor.mjs";
import { localizarChromeHeadless } from "./medir-alvo.mjs";
import { resolverTimeoutMs } from "./hf.mjs";
import { PECAS, montarPeca } from "../biblioteca/pecas/index.mjs";
import {
  medirDuracaoFaixa,
  medirLufsFaixa,
  prepararTrilhaMixada,
  construirExpressaoDucking,
} from "../biblioteca/trilha.mjs";
import { picoDe, efeito } from "../biblioteca/som.mjs";
import { auditarMontagem } from "../ferramentas/auditar.mjs";
import { gerarEsqueletoMontagem } from "../ferramentas/novo-video.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

test("validar.mjs: Levenshtein, sugestões e formatação de diagnósticos com Fix:", () => {
  assert.equal(distanciaLevenshtein("claro", "claro"), 0);
  assert.equal(distanciaLevenshtein("texto", "text"), 1);
  assert.equal(sugerirMaisProximo("documentaro", ["documentario", "financas", "ciencia"]), "documentario");
  assert.equal(sugerirMaisProximo("claro", TEMAS_VALIDOS), "claro-tech");
  assert.equal(sugerirMaisProximo("rises", ANIMS_VALIDOS), "rise");
  assert.deepEqual(
    sugerirMaisProximos("inteligencia", ["inteligência", "artificial", "modelo"], { limite: 2 }),
    ["inteligência"],
  );
  const txt = formatarDiagnosticos([
    { codigo: "TEMA_INVALIDO", cena: "c01", campo: "tema", mensagem: 'tema "claro" não existe', fix: 'use "claro-tech"' },
  ]);
  assert.match(txt, /TEMA_INVALIDO/);
  assert.match(txt, /Fix: use "claro-tech"/);
});

test("compilarFilme acumula múltiplos erros em 1 turno (bloco, tema, anim, transição, overlay, arquivos)", async () => {
  const film = {
    titulo: "Caos Multi-Erro",
    slug: "caos-multi-erro",
    formato: "16:9",
    tema: "claro",
    fim: 0,
    fala: [{ json: "montagem/nao-existe-fala.json", em: 0 }],
    trilha: { src: "assets/audio/trilha-fantasma.mp3" },
    audio: [{ id: "vo-1", src: "assets/audio/voz-fantasma.wav", start: 0 }],
    sfx: [{ id: "sfx-1", src: "assets/sfx/som-fantasma.wav", start: 0.5 }],
    transicoes: [{ nome: "chicot", em: 2.0, dur: 0.5 }],
    overlays: [{ nome: "legend", em: 0, dur: 2 }],
    cenas: [
      { id: "c01-bad-dur", bloco: "livre", dur: 0, valores: { pecas: [] } },
      { id: "c02-bad-bloco", bloco: "livr", dur: 3, valores: { pecas: [] } },
      {
        id: "c03-bad-anim-src",
        bloco: "livre",
        dur: 4,
        tema: "noirluz",
        valores: {
          pecas: [
            { tipo: "titulo", texto: "Oi", x: 100, y: 100, at: 0.2, anim: "rises", anim2: "fadeOt", at2: 3 },
            { tipo: "imagem", src: "assets/imagens/fantasma-xyz.png", x: 100, y: 300, w: 400, h: 300, at: 0.3 },
          ],
        },
      },
    ],
  };

  const res = await compilarFilme(film, {
    kitDir: KIT_DIR,
    executarFfmpeg: false,
    medirDom: false,
    escreverCatalogo: false,
  });

  const codigos = new Set(res.erros.map((e) => e.codigo));
  assert.ok(codigos.has("FALA_INEXISTENTE"), "deve detectar fala.json inexistente");
  assert.ok(codigos.has("TEMA_INVALIDO"), "deve detectar tema inválido");
  assert.ok(codigos.has("CENA_DUR_INVALIDA"), "deve detectar duração <= 0");
  assert.ok(codigos.has("BLOCO_DESCONHECIDO"), "deve detectar bloco desconhecido");
  assert.ok(codigos.has("ANIM_INVALIDO"), "deve detectar anim/anim2 inválido");
  assert.ok(codigos.has("ARQUIVO_INEXISTENTE"), "deve detectar imagem/audio/sfx inexistentes");
  assert.ok(codigos.has("TRILHA_INEXISTENTE"), "deve detectar trilha inexistente mesmo com executarFfmpeg=false");
  assert.ok(codigos.has("TRANSICAO_DESCONHECIDA"), "deve detectar transição desconhecida");
  assert.ok(codigos.has("OVERLAY_DESCONHECIDO"), "deve detectar overlay desconhecido");

  for (const e of res.erros) {
    assert.ok(e.mensagem && e.mensagem.length > 5, `erro sem mensagem: ${JSON.stringify(e)}`);
    assert.ok(e.fix && e.fix.length > 5, `erro sem fix: ${JSON.stringify(e)}`);
  }

  const errBloco = res.erros.find((e) => e.codigo === "BLOCO_DESCONHECIDO");
  assert.match(errBloco.fix, /livre/);
  const errTr = res.erros.find((e) => e.codigo === "TRANSICAO_DESCONHECIDA");
  assert.match(errTr.fix, /chicote/);
  const errOv = res.erros.find((e) => e.codigo === "OVERLAY_DESCONHECIDO");
  assert.match(errOv.fix, /legenda/);
});

test("ANCORA_NAO_ENCONTRADA é bloqueante em cenas, transições, overlays, SFX e quando fala está ausente", async () => {
  const res1 = await compilarFilme(
    {
      titulo: "Teste Ancora",
      formato: "16:9",
      fim: 0,
      palavras: [
        { word: "inteligência", start: 0.5, end: 1.0 },
        { word: "artificial", start: 1.1, end: 1.7 },
      ],
      cenas: [
        {
          id: "c01",
          bloco: "livre",
          dur: 4,
          valores: {
            pecas: [{ tipo: "titulo", texto: "Teste", x: 100, y: 100, at: "inteligenca" }],
          },
        },
      ],
      transicoes: [{ nome: "chicote", em: "palavra-inexistente", dur: 0.4 }],
      overlays: [{ nome: "carimbo", em: "outra-inexistente", dur: 1.0, valores: { texto: "OK" } }],
      sfx: [{ src: "assets/sfx/pop.wav", start: "sfx-inexistente" }],
    },
    { kitDir: KIT_DIR, executarFfmpeg: false, medirDom: false },
  );

  const errsAnc = res1.erros.filter((e) => e.codigo === "ANCORA_NAO_ENCONTRADA");
  assert.equal(errsAnc.length, 4, `esperava 4 erros de âncora, veio: ${JSON.stringify(errsAnc)}`);
  assert.match(errsAnc[0].fix, /inteligência/i, "deve sugerir palavra mais próxima");

  const res2 = await compilarFilme(
    {
      titulo: "Sem Fala",
      formato: "16:9",
      fim: 0,
      cenas: [
        {
          id: "c01",
          bloco: "livre",
          dur: 4,
          valores: {
            pecas: [{ tipo: "titulo", texto: "Teste", x: 100, y: 100, at: "comeco" }],
          },
        },
      ],
    },
    { kitDir: KIT_DIR, executarFfmpeg: false, medirDom: false },
  );
  assert.ok(
    res2.erros.some((e) => e.codigo === "ANCORA_NAO_ENCONTRADA"),
    "deve bloquear string de âncora quando film.fala está ausente",
  );
});

test("durVideo menor que cena.dur emite aviso VIDEO_CURTO_TELA_PRETA com segundos exatos", async () => {
  const tmpClipe = path.join(KIT_DIR, "work", "_tmp-v52-clipe.mp4");
  fs.mkdirSync(path.dirname(tmpClipe), { recursive: true });
  fs.writeFileSync(tmpClipe, Buffer.alloc(16));
  try {
    const res = await compilarFilme(
      {
        titulo: "Video Curto",
        formato: "16:9",
        fim: 0,
        cenas: [
          {
            id: "c01-clip",
            bloco: "livre",
            dur: 6.0,
            valores: {
              layout: "palco",
              pecas: [
                {
                  tipo: "clipe-citacao",
                  src: "work/_tmp-v52-clipe.mp4",
                  durVideo: 2.0,
                  credito: "Fonte",
                  at: 0,
                },
              ],
            },
          },
        ],
      },
      { kitDir: KIT_DIR, executarFfmpeg: false, medirDom: false },
    );

    const av = res.avisos.find((a) => a.codigo === "VIDEO_CURTO_TELA_PRETA");
    assert.ok(av, `esperava aviso VIDEO_CURTO_TELA_PRETA, avisos=${JSON.stringify(res.avisos)}`);
    assert.match(av.mensagem, /2\.00s/);
    assert.match(av.mensagem, /6s/);
    assert.ok(av.fix);
  } finally {
    if (fs.existsSync(tmpClipe)) fs.unlinkSync(tmpClipe);
  }
});

test("AUDIO_CORTADO, VIDEO_MUDO_NO_FINAL, AUDIO_OVERLAP e empacotamento de faixas de áudio", async () => {
  const resCut = await compilarFilme(
    {
      titulo: "Audio Cortado",
      formato: "16:9",
      fim: 0,
      audio: [{ id: "vo-1", src: "assets/audio/trilha-onde.mp3", start: 0 }],
      cenas: [{ id: "c01", bloco: "livre", dur: 3.0, valores: { pecas: [{ tipo: "titulo", texto: "Oi", x: 100, y: 100 }] } }],
    },
    { kitDir: KIT_DIR, executarFfmpeg: false, medirDom: false },
  );
  assert.ok(resCut.erros.some((e) => e.codigo === "AUDIO_CORTADO"), "deve emitir erro AUDIO_CORTADO");

  const resMudoOverlap = await compilarFilme(
    {
      titulo: "Mudo e Overlap",
      formato: "16:9",
      fim: 0,
      audio: [
        { id: "vo-1", src: "assets/audio/trilha-onde.mp3", start: 0, dur: 2.0 },
        { id: "vo-2", src: "assets/audio/trilha-onde.mp3", start: 1.0, dur: 2.0 },
      ],
      cenas: [{ id: "c01", bloco: "livre", dur: 8.0, valores: { pecas: [{ tipo: "titulo", texto: "Oi", x: 100, y: 100 }] } }],
    },
    { kitDir: KIT_DIR, executarFfmpeg: false, medirDom: false },
  );
  assert.ok(resMudoOverlap.avisos.some((a) => a.codigo === "VIDEO_MUDO_NO_FINAL"), "deve emitir aviso VIDEO_MUDO_NO_FINAL");
  assert.ok(resMudoOverlap.avisos.some((a) => a.codigo === "AUDIO_OVERLAP"), "deve emitir aviso AUDIO_OVERLAP");

  const html = gerarIndexHtml({
    durTotal: 10,
    cenas: [{ id: "c01", start: 0, dur: 10 }],
    audios: [
      { id: "vo-1", src: "a.wav", start: 0, dur: 3, vol: 1, lane: null },
      { id: "vo-2", src: "b.wav", start: 3.5, dur: 3, vol: 1, lane: null },
      { id: "vo-3", src: "c.wav", start: 7, dur: 2.5, vol: 1, lane: null },
    ],
  });
  const tracks = new Set([...html.matchAll(/<audio id="vo-\d"[^>]*data-track-index="(\d+)"/g)].map((m) => m[1]));
  assert.equal(tracks.size, 1, "áudios sequenciais sem lane devem compartilhar a mesma faixa");
});

test("verificarSobreposicaoCaixas respeita janela temporal (at/at2) e detecta invasão de safe zone 9:16", () => {
  const avisosNaoCoexistem = [];
  verificarSobreposicaoCaixas(
    [
      { tipo: "titulo", rotulo: "A", x: 100, y: 400, w: 600, h: 120, at: 0, at2: 2.0 },
      { tipo: "titulo", rotulo: "B", x: 100, y: 400, w: 600, h: 120, at: 2.5, at2: 4.0 },
    ],
    "c01",
    avisosNaoCoexistem,
    { formato: "9:16", W: 1080, H: 1920 },
  );
  assert.equal(
    avisosNaoCoexistem.filter((a) => a.codigo === "SOBREPOSICAO_TEXTO").length,
    0,
    "peças que não coexistem no tempo não devem acusar sobreposição",
  );

  const avisosSafe = [];
  verificarSobreposicaoCaixas(
    [
      { tipo: "titulo", rotulo: "Topo", x: 100, y: 120, w: 700, h: 100, at: 0 },
      { tipo: "titulo", rotulo: "Topo2", x: 120, y: 140, w: 700, h: 100, at: 0.5 },
    ],
    "c02",
    avisosSafe,
    { formato: "9:16", W: 1080, H: 1920 },
  );
  assert.ok(avisosSafe.some((a) => a.codigo === "SAFE_ZONE_INVADIDA"), "deve detectar invasão de safe zone 9:16");
  assert.ok(avisosSafe.some((a) => a.codigo === "SOBREPOSICAO_TEXTO"), "deve detectar sobreposição quando coexistem");
});

test("peças v5.2: validação de props com Levenshtein, aliases, \\n em titulo, prova-tela sem data-passos e sem defaults fake", () => {
  assert.throws(() => montarPeca("titulo-grande", { texto: "Oi" }), /você quis dizer "titulo"/);
  assert.throws(() => montarPeca("titulo", { text: "Oi" }), /você quis dizer "texto"/);
  assert.throws(() => montarPeca("comparador-cinema", { esqrda: {} }), /você quis dizer "esq"/);

  // Aliases ergonômicos
  const comp = montarPeca("comparador-cinema", {
    esquerda: { tag: "A", titulo: "Antes" },
    direita: { tag: "B", titulo: "Depois" },
    destaque: "dir",
    at: null,
  });
  assert.ok(comp.html.includes("Antes") && comp.html.includes("Depois"));

  // \n em titulo
  const tit = montarPeca("titulo", { texto: "Linha Um\nLinha Dois", at: null });
  assert.equal((tit.html.match(/<p class="t-display"/g) || []).length, 2);

  // prova-tela sem vazamento de data-passos
  const pt = montarPeca("prova-tela", {
    src: "assets/logomarca.png",
    passos: [{ at: 1, zoom: 1.5 }],
    at: 0.2,
  });
  assert.equal(pt.html.includes("data-passos"), false, "prova-tela não deve vazar data-passos");

  // carimbo-impacto com canto + at: null
  const ci = montarPeca("carimbo-impacto", { texto: "OK", canto: "tr", tom: "ok", at: null });
  assert.ok(ci.html.includes("data-peca-id") || ci.html.includes("ci-stamp"));

  // Sem defaults fake (Edison / Lâmpada / ERREI)
  assert.throws(() => montarPeca("citacao-cinema", {}), /frase/i);
  assert.throws(() => montarPeca("carimbo-impacto", {}), /texto/i);
  assert.throws(() => montarPeca("comparador-cinema", {}), /esq|dir/i);
});

test("gerarCatalogoMd separa Núcleo Recomendado (25) vs Especializadas / Legado", () => {
  const md = gerarCatalogoMd();
  assert.match(md, /## Peças — Núcleo Recomendado/);
  assert.match(md, /## Peças — Especializadas \/ Legado/);
  const coreCount = Object.values(PECAS).filter((m) => m.contrato?.camada === "core").length;
  assert.equal(coreCount, 25, `esperava 25 peças core, encontrou ${coreCount}`);
});

test("auditar.mjs detecta composições c01-*.html com --dir e reconhece peças v5.1", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-audit-"));
  try {
    const compDir = path.join(tmpDir, "compositions");
    fs.mkdirSync(compDir, { recursive: true });
    fs.writeFileSync(
      path.join(compDir, "c01-livre.html"),
      '<template><div id="root"><h1 data-at="palavra-perdida">Oi</h1></div></template>',
      "utf8",
    );
    const montPath = path.join(tmpDir, "montagem-teste.mjs");
    fs.writeFileSync(
      montPath,
      `export default {
        formato: "16:9",
        cenas: [
          { id: "c01-livre", bloco: "livre", dur: 4, valores: { layout: "palco", pecas: [{ tipo: "fala-cinetica", texto: "Teste visual", at: 0.2 }] } }
        ]
      };`,
      "utf8",
    );

    const res = await auditarMontagem(montPath, { dir: tmpDir, silencioso: true });
    assert.ok(res.composicoesVerificadas.includes("c01-livre.html"), "deve checar c01-livre.html");
    assert.ok(
      res.erros.some((e) => e.includes("palavra-perdida")),
      `deve acusar âncora não resolvida em c01-livre.html: ${JSON.stringify(res.erros)}`,
    );
    assert.ok(
      !res.alertas.some((a) => a.includes('cena "slide"')),
      `fala-cinetica não deve gerar falso positivo de cena slide: ${JSON.stringify(res.alertas)}`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("palavras.py: retorna exit 1 em erro, aceita --gap e emite warning quando falta áudio", () => {
  const pyScript = path.join(KIT_DIR, "ferramentas", "palavras.py");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-pal-"));
  try {
    const failRes = spawnSync("py", ["-3", pyScript, path.join(tmpDir, "nao-existe")], { encoding: "utf8" });
    assert.equal(failRes.status, 1, "deve retornar exit code 1 quando pasta não existe");

    const transDir = path.join(tmpDir, "trans");
    const audioDir = path.join(tmpDir, "audio");
    const outJson = path.join(tmpDir, "fala.json");
    fs.mkdirSync(transDir, { recursive: true });
    fs.mkdirSync(audioDir, { recursive: true });
    fs.writeFileSync(
      path.join(transDir, "01-parte.transcript.json"),
      JSON.stringify([{ text: "Olá", start: 0.1, end: 0.5 }]),
      "utf8",
    );
    fs.writeFileSync(
      path.join(transDir, "02-parte.transcript.json"),
      JSON.stringify([{ text: "Mundo", start: 0.0, end: 0.4 }]),
      "utf8",
    );

    const okWarn = spawnSync("py", ["-3", pyScript, transDir, audioDir, outJson, "--gap", "0.8"], { encoding: "utf8" });
    assert.equal(okWarn.status, 0, okWarn.stderr);
    assert.match(okWarn.stderr, /AVISO:/, "deve emitir AVISO quando faltar arquivo de áudio");
    const data = JSON.parse(fs.readFileSync(outJson, "utf8"));
    assert.equal(data.length, 2);
    assert.equal(data[1].start, 1.3);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("novo-video.mjs aceita claro-tech e falha com sugestão em --mundo inválido", () => {
  const ok = gerarEsqueletoMontagem({ slug: "meu-teste", formato: "16:9", mundo: "claro-tech" });
  assert.match(ok, /presetCinema\("claro-tech"/);

  assert.throws(
    () => gerarEsqueletoMontagem({ slug: "meu-teste", mundo: "documentaro" }),
    /você quis dizer "documentario"/,
  );
});

test("medir-alvo.mjs localiza chrome-headless-shell.exe no Windows e hf.mjs calcula timeout", () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-chrome-"));
  try {
    const fakeBin = path.join(tmpDir, "win64", "chrome-headless-shell.exe");
    fs.mkdirSync(path.dirname(fakeBin), { recursive: true });
    fs.writeFileSync(fakeBin, "", "utf8");

    const achado = localizarChromeHeadless({
      platform: "win32",
      env: {},
      homedir: tmpDir,
      basesExtras: [tmpDir],
    });
    assert.equal(achado, fakeBin, "deve localizar .exe no Windows");
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  assert.equal(resolverTimeoutMs("check", 45, {}), 45000);
  assert.equal(resolverTimeoutMs("preview", null, {}), undefined);
  assert.ok(resolverTimeoutMs("render", null, {}) >= 600000);
});

test("trilha.mjs e som.mjs não mascaram erros nem vazam prop medir", () => {
  assert.equal(medirDuracaoFaixa(path.join(KIT_DIR, "nao-existe.mp3")), null);
  assert.equal(medirLufsFaixa(path.join(KIT_DIR, "nao-existe.mp3")), null);

  const resTrilha = prepararTrilhaMixada("assets/audio/inexistente-999.mp3", {
    kitDir: KIT_DIR,
    durTotal: 10,
    executarFfmpeg: false,
  });
  assert.equal(resTrilha?.erro?.codigo, "TRILHA_INEXISTENTE");

  const expr = construirExpressaoDucking([
    { start: 0.5, end: 2.0 },
    { start: 3.0, end: 5.0 },
  ]);
  assert.ok(expr && expr.includes("between(t,"));

  assert.equal(picoDe(path.join(KIT_DIR, "nao-existe.wav")), null);
  const ef = efeito("assets/sfx/pop.wav", 1.2, { alvo: -16, medir: path.join(KIT_DIR, "assets/sfx/pop.wav") });
  assert.equal("medir" in ef, false, "efeito() não pode vazar prop `medir`");
  assert.ok(Number.isFinite(ef.vol) && ef.vol > 0);
});

test("kit-motor.js registra erros em window.__kitErrors e é seek-safe em maquina/embaralha", () => {
  const src = fs.readFileSync(path.join(KIT_DIR, "assets/lib/kit-motor.js"), "utf8");
  assert.ok(src.includes("window.__kitErrors"), "deve expor window.__kitErrors");
  assert.ok(src.includes("logKitError('data-passos'"), "deve registrar erro de JSON inválido em data-passos");
  assert.ok(src.includes("logKitError('extraFn'"), "deve registrar erro de extraFn em try/catch");
  assert.ok(src.includes("renderTexto(0)"), "maquina/embaralha deve resetar estado inicial em t=0 para seek-safety");
});

test("scan determinístico de TODAS as peças em biblioteca/pecas/*.mjs (zero Math.random e backdrop-filter)", () => {
  const dirPecas = path.join(KIT_DIR, "biblioteca", "pecas");
  const arquivos = fs.readdirSync(dirPecas).filter((f) => f.endsWith(".mjs"));
  assert.ok(arquivos.length >= 75, `esperava >= 75 arquivos de peças, encontrou ${arquivos.length}`);

  for (const arq of arquivos) {
    const src = fs.readFileSync(path.join(dirPecas, arq), "utf8");
    const semComentarios = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.ok(!/Math\.random\s*\(/.test(semComentarios), `biblioteca/pecas/${arq} não pode usar Math.random()`);
    assert.ok(!/backdrop-filter\s*:/i.test(semComentarios), `biblioteca/pecas/${arq} não pode usar backdrop-filter`);
  }

  for (const [nome, mod] of Object.entries(PECAS)) {
    assert.ok(mod && typeof mod.montar === "function", `peça ${nome} sem função montar()`);
  }
});

test("anti-vazamento de marca: zero referências a canais específicos no kit-video v5.2", () => {
  const proibido = /ia[- ]sem[- ]mist[eé]rio|descomplicando a intelig[eê]ncia|muse-confiavel|cadu\b/i;
  const alvos = [
    "GUIA-IA.md",
    "AGENTS.md",
    "COMO-CRIAR.md",
    "biblioteca/CATALOGO.md",
    "motor/validar.mjs",
    "motor/compilar.mjs",
    "motor/build.mjs",
    "motor/motor.mjs",
    "motor/hf.mjs",
    "motor/medir-alvo.mjs",
    "ferramentas/auditar.mjs",
    "ferramentas/novo-video.mjs",
    "ferramentas/palavras.py",
    "biblioteca/presets-cinema.mjs",
    "biblioteca/prosa.mjs",
    "biblioteca/som.mjs",
    "biblioteca/trilha.mjs",
    "biblioteca/cenas/livre.mjs",
    "assets/lib/kit-motor.js",
  ];
  const dirPecas = path.join(KIT_DIR, "biblioteca", "pecas");
  for (const f of fs.readdirSync(dirPecas)) {
    if (f.endsWith(".mjs")) alvos.push(`biblioteca/pecas/${f}`);
  }

  for (const rel of alvos) {
    const conteudo = fs.readFileSync(path.join(KIT_DIR, rel), "utf8");
    const m = conteudo.match(proibido);
    assert.equal(m, null, `vazamento de marca encontrado em ${rel}: "${m?.[0]}"`);
  }
});
