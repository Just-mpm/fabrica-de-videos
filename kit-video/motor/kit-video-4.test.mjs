/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v4 (Motor Cinematográfico)
   Execução: node --test motor/kit-video-4.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compilarFilme, OVERLAYS, TRANSICOES } from "./compilar.mjs";
import { PECAS } from "../biblioteca/pecas/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

test("v4 registra todas as 8 novas peças, 3 transições e overlay cinema-look", () => {
  for (const p of [
    "feixe-luz",
    "aurora-liquida",
    "forma-viva",
    "papel-rasgado",
    "recorte-jornal",
    "polaroid",
    "odometro",
    "camada-profunda",
    "citacao-cinema",
    "comparador-cinema",
    "numero-impacto",
    "lista-cinema",
    "mapa-rota",
    "tela-device",
  ]) {
    assert.ok(PECAS[p], `peça v4 "${p}" deve estar registrada`);
  }

  for (const t of ["chicote", "explosao-forma", "fita-corte"]) {
    assert.ok(TRANSICOES[t], `transição v4 "${t}" deve estar registrada`);
  }

  assert.ok(OVERLAYS["cinema-look"], 'overlay "cinema-look" deve estar registrado');
});

test("v4 compila cenas com temas, câmera viva, scripts de peças e look global", async () => {
  const film = {
    titulo: "Teste Cinema v4",
    slug: "teste-cinema-v4",
    formato: "16:9",
    fim: 0,
    look: { grao: 0.08, vinheta: 0.45, letterbox: true, impactos: [4.0] },
    cenas: [
      {
        bloco: "livre",
        dur: 4,
        tema: "noir-luz",
        valores: {
          camera: { zoomDe: 1, zoomPara: 1.05, respiracao: 0.4 },
          pecas: [
            { tipo: "forma-viva", etapa1: "Início", etapa2: "Sistema", etapa3: "Ritmo", at: 0.1, dur: 3.6 },
          ],
        },
      },
      {
        bloco: "livre",
        dur: 4,
        tema: "noir-luz",
        valores: {
          pecas: [
            { tipo: "feixe-luz", modo: "cone", texto: "Poder da luz", at: 0.2, dur: 3.2 },
          ],
        },
      },
      {
        bloco: "livre",
        dur: 4,
        tema: "editorial",
        valores: {
          pecas: [
            { tipo: "odometro", de: 1850, para: 1879, x: 140, y: 120, at: 0.2 },
            { tipo: "papel-rasgado", texto: "Era preciso durar mais", x: 140, y: 420, w: 920, at: 0.6 },
            { tipo: "recorte-jornal", manchete: "A LUZ", destaque: "MUDOU TUDO", x: 140, y: 660, w: 720, at: 1.0 },
          ],
        },
      },
    ],
    transicoes: [
      { nome: "explosao-forma", em: 3.7, dur: 0.6 },
      { nome: "chicote", em: 7.75, dur: 0.48 },
    ],
  };

  const res = await compilarFilme(film, { kitDir: KIT_DIR, medirDom: false });
  assert.equal(res.erros.length, 0, `não deve ter erros: ${JSON.stringify(res.erros)}`);
  assert.ok(res.indexHtml.includes("cinema-look"), "look global deve injetar overlay cinema-look");

  const c1 = res.composicoes.get("c01-livre");
  assert.ok(c1.includes('data-tema="noir-luz"'), "cena 1 deve receber data-tema noir-luz");
  assert.ok(c1.includes("lv-cam"), "cena 1 com camera deve embrulhar em .lv-cam");
  assert.ok(c1.includes("fv-wrap"), "cena 1 deve incluir peça forma-viva");

  const c2 = res.composicoes.get("c02-livre");
  assert.ok(c2.includes("fl-beam-rig"), "cena 2 deve incluir feixe volumétrico");

  const c3 = res.composicoes.get("c03-livre");
  assert.ok(c3.includes('data-tema="editorial"'), "cena 3 deve receber data-tema editorial");
  assert.ok(c3.includes("odo-strip"), "cena 3 deve incluir odômetro");
  assert.ok(c3.includes("pr-sheet"), "cena 3 deve incluir papel rasgado");
  assert.ok(c3.includes("rj-paper"), "cena 3 deve incluir recorte de jornal");
});

test("módulos v4 são 100% determinísticos (sem Math.random nem backdrop-filter)", () => {
  const arquivos = [
    "biblioteca/overlays/cinema-look.mjs",
    "biblioteca/pecas/feixe-luz.mjs",
    "biblioteca/pecas/aurora-liquida.mjs",
    "biblioteca/pecas/forma-viva.mjs",
    "biblioteca/pecas/papel-rasgado.mjs",
    "biblioteca/pecas/recorte-jornal.mjs",
    "biblioteca/pecas/polaroid.mjs",
    "biblioteca/pecas/odometro.mjs",
    "biblioteca/pecas/camada-profunda.mjs",
    "biblioteca/pecas/citacao-cinema.mjs",
    "biblioteca/pecas/comparador-cinema.mjs",
    "biblioteca/pecas/numero-impacto.mjs",
    "biblioteca/pecas/lista-cinema.mjs",
    "biblioteca/pecas/mapa-rota.mjs",
    "biblioteca/pecas/tela-device.mjs",
    "biblioteca/presets-cinema.mjs",
    "biblioteca/transicoes/chicote.mjs",
    "biblioteca/transicoes/explosao-forma.mjs",
    "biblioteca/transicoes/fita-corte.mjs",
  ];

  for (const rel of arquivos) {
    const src = fs.readFileSync(path.join(KIT_DIR, rel), "utf8");
    assert.ok(!/Math\.random\s*\(/.test(src), `${rel} não pode usar Math.random()`);
    assert.ok(!/backdrop-filter\s*:/i.test(src), `${rel} não pode usar backdrop-filter`);
  }
});

test("v4.2 suporta cena.transicao, sfxAuto global, x:'centro', presets e canvas com tema", async () => {
  const { presetCinema } = await import("../biblioteca/presets-cinema.mjs");
  const film = {
    ...presetCinema("documentario", "16:9"),
    titulo: "Teste v4.2 Ergonomia",
    slug: "teste-v42",
    formato: "16:9",
    fim: 0,
    cenas: [
      {
        id: "c1",
        bloco: "livre",
        dur: 4,
        valores: {
          pecas: [
            { tipo: "citacao-cinema", frase: "Feita para durar.", autor: "Livermore" },
          ],
        },
      },
      {
        id: "c2",
        bloco: "livre",
        dur: 4,
        transicao: "chicote",
        valores: {
          pecas: [
            { tipo: "papel-rasgado", texto: "Centralizado", x: "centro", y: 200, w: 800, at: 0.2 },
            { tipo: "comparador-cinema", esq: { titulo: "A" }, dir: { titulo: "B" }, at: 0.3 },
          ],
        },
      },
      {
        id: "c3",
        bloco: "canvas",
        dur: 4,
        tema: "noir-luz",
        transicao: { nome: "explosao-forma", dur: 0.6 },
        valores: {
          estacoes: [
            { id: "e1", pecas: [{ tipo: "numero-impacto", valor: 125, sufixo: " ANOS", at: 0.2 }] },
          ],
          camera: [{ alvo: "e1", at: 0, dur: 0 }],
        },
      },
    ],
  };

  const res = await compilarFilme(film, { kitDir: KIT_DIR, medirDom: false });
  assert.equal(res.erros.length, 0, `não deve ter erros: ${JSON.stringify(res.erros)}`);
  assert.equal(res.mapa.transicoes.length, 2, "deve gerar 2 transições a partir de cena.transicao");
  assert.ok(res.indexHtml.includes("sfx-01"), "sfxAuto: true deve injetar SFX automáticos");
  assert.ok(res.composicoes.get("c2").includes("left:560px"), "x: 'centro' com w=800 em 1920px deve calcular left:560px");
  assert.ok(res.composicoes.get("c3").includes('data-tema="noir-luz"'), "canvas deve aplicar data-tema");
});
