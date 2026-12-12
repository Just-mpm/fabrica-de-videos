/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v5.1 (Editorial & Prova Real)
   Execução: node --test motor/kit-video-6.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compilarFilme, TRANSICOES, OVERLAYS } from "./compilar.mjs";
import { PECAS } from "../biblioteca/pecas/index.mjs";
import { presetCinema, PRESETS_CINEMA } from "../biblioteca/presets-cinema.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

test("v5.1 registra as 6 novas peças, transição flash-tema, overlay trilha-capitulos e preset claro-tech", () => {
  for (const p of [
    "clipe-citacao",
    "prova-tela",
    "fala-cinetica",
    "carimbo-impacto",
    "caminho-menu",
    "quiz-comentarios",
  ]) {
    assert.ok(PECAS[p], `peça v5.1 "${p}" deve estar registrada`);
    assert.ok(PECAS[p].contrato?.nome === p, `contrato de "${p}" deve bater com o nome`);
  }

  assert.ok(TRANSICOES["flash-tema"], "transição flash-tema deve estar registrada");
  assert.ok(OVERLAYS["trilha-capitulos"], "overlay trilha-capitulos deve estar registrado");
  assert.ok(PRESETS_CINEMA["claro-tech"], "preset claro-tech deve existir");
});

test("v5.1 compila filme completo com todas as novas peças, claro-tech, flash-tema, trilha-capitulos e camera.keyframes sem erros", async () => {
  const filme = {
    titulo: "Demo v5.1 Editorial",
    slug: "demo-v51",
    formato: "16:9",
    fim: 0,
    overlays: [
      {
        nome: "trilha-capitulos",
        em: 0,
        dur: 12,
        valores: {
          itens: ["INTRO", "TESTE", "PROVA", "LIMITE", "RESUMO"],
          ativo: 2,
          persistente: true,
        },
      },
    ],
    cenas: [
      {
        id: "c01-fala",
        bloco: "livre",
        dur: 4.5,
        transicao: "flash-tema",
        valores: {
          layout: "palco",
          camera: {
            zoomDe: 1.0,
            keyframes: [
              { at: 1.2, scale: 1.14, ox: "50%", oy: "45%", dur: 0.6 },
              { at: 3.0, scale: 1.0, ox: "50%", oy: "50%", dur: 0.5 },
            ],
          },
          pecas: [
            {
              tipo: "fala-cinetica",
              texto: "O método **simples** e *direto* para ~~chutar~~ testar",
              at: 0.2,
            },
            {
              tipo: "carimbo-impacto",
              texto: "CONFIRMADO",
              sub: "TESTE PRÁTICO",
              tom: "ok",
              x: 1320,
              y: 160,
              at: 1.5,
            },
          ],
        },
      },
      {
        id: "c02-prova",
        bloco: "livre",
        dur: 5.0,
        transicao: "flash-tema",
        valores: {
          tema: "claro-tech",
          layout: "split",
          pecas: [
            {
              tipo: "clipe-citacao",
              src: "work/_tmp-v51-clipe.mp4",
              durVideo: 4.5,
              credito: "Fonte: Canal de Referência",
              timestamp: "02:15",
              titulo: "Demonstração em vídeo",
              rotY: -4,
              zooms: [{ at: 1.4, dur: 0.7, scale: 1.5, ox: "60%", oy: "45%" }],
              destaques: [{ x: 0.4, y: 0.35, w: 0.25, h: 0.14, at: 2.1, rotulo: "DETALHE", cursor: true }],
            },
            {
              tipo: "caminho-menu",
              passos: ["Configurações", "Geral", "Detalhes"],
              at: 0.4,
            },
          ],
        },
      },
      {
        id: "c03-quiz",
        bloco: "livre",
        dur: 4.5,
        valores: {
          ...presetCinema("claro-tech", "16:9"),
          layout: "palco",
          pecas: [
            {
              tipo: "quiz-comentarios",
              pergunta: "Qual etapa gera mais resultado?",
              opcoes: [
                { letra: "A", texto: "Planejamento" },
                { letra: "B", texto: "Execução" },
                { letra: "C", texto: "Revisão" },
              ],
              cta: "COMENTA A LETRA",
              at: 0.2,
            },
          ],
        },
      },
      {
        id: "c04-tela",
        bloco: "livre",
        dur: 4.5,
        valores: {
          layout: "palco",
          pecas: [
            {
              tipo: "prova-tela",
              src: "assets/logomarca.png",
              tituloJanela: "Painel · Visão Geral",
              credito: "Tela real",
              rotY: -5,
              desfocado: true,
              passos: [
                { at: 0.6, revelar: true },
                { at: 1.2, zoom: 1.6, caixa: { x: 0.25, y: 0.3, w: 0.4, h: 0.2, rotulo: "DESTAQUE" }, cursor: true },
              ],
            },
          ],
        },
      },
    ],
  };

  const tmpClipe = path.join(KIT_DIR, "work", "_tmp-v51-clipe.mp4");
  fs.mkdirSync(path.dirname(tmpClipe), { recursive: true });
  fs.writeFileSync(tmpClipe, Buffer.alloc(16));
  let res;
  try {
    res = await compilarFilme(filme, { kitDir: KIT_DIR });
  } finally {
    if (fs.existsSync(tmpClipe)) fs.unlinkSync(tmpClipe);
  }
  assert.equal(res.erros.length, 0, `não deve haver erros: ${JSON.stringify(res.erros)}`);

  const c01 = res.composicoes.get("c01-fala");
  assert.ok(c01.includes("fk-ancora"), "fala-cinetica deve renderizar âncora");
  assert.ok(c01.includes("fk-enfase"), "fala-cinetica deve renderizar ênfase");
  assert.ok(c01.includes("fk-risco"), "fala-cinetica deve renderizar tachado");
  assert.ok(c01.includes("ci-stamp"), "carimbo-impacto deve renderizar selo");
  assert.ok(c01.includes("const kfs ="), "camera.keyframes deve ser compilado na cena livre");

  const c02 = res.composicoes.get("c02-prova");
  assert.ok(c02.includes('data-tema="claro-tech"'), "tema claro-tech deve ser aplicado");
  assert.ok(c02.includes("Canal de Referência"), "clipe-citacao deve renderizar badge de crédito");
  assert.ok(c02.includes("cm-wrap"), "caminho-menu deve renderizar breadcrumb");
  assert.ok(!c02.includes("backdrop-filter"), "clipe-citacao 3D não deve usar backdrop-filter");

  const c03 = res.composicoes.get("c03-quiz");
  assert.ok(c03.includes("qz-wrap"), "quiz-comentarios deve renderizar enquete");

  const c04 = res.composicoes.get("c04-tela");
  assert.ok(c04.includes("pt-wrap"), "prova-tela deve renderizar janela 3D");
  assert.ok(!c04.includes("backdrop-filter"), "prova-tela 3D não deve usar backdrop-filter");

  const tr = [...res.composicoes.keys()].find((k) => k.includes("flash-tema"));
  assert.ok(tr, "transição flash-tema deve estar nas composições");

  const ov = [...res.composicoes.keys()].find((k) => k.includes("trilha-capitulos"));
  assert.ok(ov, "overlay trilha-capitulos deve estar nas composições");
});

test("módulos v5.1 do template são 100% genéricos (sem vazamento de marca de canal específico)", () => {
  const motorJs = fs.readFileSync(path.join(KIT_DIR, "assets/lib/kit-motor.js"), "utf8");
  assert.ok(motorJs.includes("kind === 'tachar'"), "kit-motor.js deve suportar gesto tachar");

  const filmCss = fs.readFileSync(path.join(KIT_DIR, "assets/film.css"), "utf8");
  assert.ok(filmCss.includes('[data-tema="claro-tech"]'), "film.css deve definir tema claro-tech");

  const novosArquivos = [
    "biblioteca/pecas/clipe-citacao.mjs",
    "biblioteca/pecas/prova-tela.mjs",
    "biblioteca/pecas/fala-cinetica.mjs",
    "biblioteca/pecas/carimbo-impacto.mjs",
    "biblioteca/pecas/caminho-menu.mjs",
    "biblioteca/pecas/quiz-comentarios.mjs",
    "biblioteca/overlays/trilha-capitulos.mjs",
    "biblioteca/transicoes/flash-tema.mjs",
  ];
  for (const rel of novosArquivos) {
    const txt = fs.readFileSync(path.join(KIT_DIR, rel), "utf8");
    assert.ok(!/ia\s*sem\s*mist[eé]rio|matheus\s*celtic|muse\s*ai/i.test(txt), `${rel} não deve vazar marca específica`);
  }
});
