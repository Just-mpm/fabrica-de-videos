/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v2 (Compatibilidade & Peças)
   Execução: node --test motor/kit-video-2.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PECAS, montarPeca } from "../biblioteca/pecas/index.mjs";
import { tracos } from "../biblioteca/pecas/marcador.mjs";
import { compilarFilme, resolverAncorasRecursivo } from "./compilar.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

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
