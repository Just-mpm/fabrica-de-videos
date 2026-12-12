/* ============================================================
   SUÍTE DE TESTES — KIT-VIDEO v5 (Estúdio Universal & Layouts)
   Execução: node --test motor/kit-video-5.test.mjs
   ============================================================ */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compilarFilme, TRANSICOES } from "./compilar.mjs";
import { PECAS } from "../biblioteca/pecas/index.mjs";
import { aplicarLayoutCinema } from "../biblioteca/cenas/layouts-cinema.mjs";
import { presetCinema, PRESETS_CINEMA } from "../biblioteca/presets-cinema.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");

test("v5 registra as 5 novas peças, 4 transições e 7 presets de mundos visuais", () => {
  for (const p of [
    "spotlight-foto",
    "capitulo",
    "linha-historia",
    "notificacao-cinema",
    "medidor-cinema",
    "grafico-linha",
    "card-perfil",
  ]) {
    assert.ok(PECAS[p], `peça v5 "${p}" deve estar registrada`);
  }

  for (const t of ["zoom-corte", "flash-luz", "rasgo", "persiana"]) {
    assert.ok(TRANSICOES[t], `transição v5 "${t}" deve estar registrada`);
  }

  for (const m of ["documentario", "noir-tech", "kinetic-pop", "financas", "ciencia", "quadro-branco", "retro"]) {
    assert.ok(PRESETS_CINEMA[m], `preset "${m}" deve existir`);
  }
});

test("layouts automáticos (palco, split, mural, trio) calculam posições e escalonam `at` em 16:9 e 9:16", () => {
  const split16 = aplicarLayoutCinema("split", [
    { tipo: "notificacao-cinema", titulo: "A" },
    { tipo: "medidor-cinema", rotulo: "B" },
  ], { formato: "16:9" });

  assert.equal(split16[0].x, 110);
  assert.equal(split16[1].x, 1010);
  assert.equal(split16[0].at, 0.2);
  assert.equal(split16[1].at, 0.55);

  const split9 = aplicarLayoutCinema("split", [
    { tipo: "notificacao-cinema", titulo: "A" },
    { tipo: "medidor-cinema", rotulo: "B" },
  ], { formato: "9:16" });

  assert.equal(split9[0].y, 280);
  assert.equal(split9[1].y, 810);

  const trio = aplicarLayoutCinema("trio", [
    { tipo: "notificacao-cinema", titulo: "1" },
    { tipo: "notificacao-cinema", titulo: "2" },
    { tipo: "notificacao-cinema", titulo: "3", at: 1.8 },
  ], { formato: "16:9" });

  assert.equal(trio[0].w, 540);
  assert.equal(trio[1].x, 690);
  assert.equal(trio[2].at, 1.8, "deve preservar `at` explícito");
});

test("v5 compila montagem completa zero-x/y com novos mundos, layouts e transições", async () => {
  const film = {
    ...presetCinema("financas", "16:9"),
    titulo: "Teste Universal v5",
    slug: "teste-v5",
    formato: "16:9",
    fim: 0,
    cenas: [
      {
        id: "v1",
        bloco: "livre",
        dur: 3.5,
        valores: {
          layout: "palco",
          pecas: [{ tipo: "capitulo", numero: "01", titulo: "A VIRADA" }],
        },
      },
      {
        id: "v2",
        bloco: "livre",
        dur: 4.5,
        tema: "ciencia",
        transicao: "zoom-corte",
        valores: {
          layout: "split",
          pecas: [
            { tipo: "notificacao-cinema", app: "LAB", titulo: "Resultado", mensagem: "Estável." },
            { tipo: "medidor-cinema", de: 10, para: 92, rotulo: "PRECISÃO" },
          ],
        },
      },
      {
        id: "v3",
        bloco: "livre",
        dur: 4.5,
        tema: "retro",
        transicao: "flash-luz",
        valores: {
          layout: "palco",
          pecas: [{ tipo: "linha-historia", titulo: "LINHA DO TEMPO", marcos: [{ ano: "2024", titulo: "Início" }, { ano: "2026", titulo: "Hoje" }] }],
        },
      },
      {
        id: "v4",
        bloco: "livre",
        dur: 4.5,
        tema: "quadro-branco",
        transicao: "rasgo",
        valores: {
          layout: "palco",
          pecas: [{ tipo: "spotlight-foto", src: "assets/logomarca.png", rotulo: "Detalhe" }],
        },
      },
    ],
  };

  const res = await compilarFilme(film, { kitDir: KIT_DIR, medirDom: false });
  assert.equal(res.erros.length, 0, `não deve ter erros: ${JSON.stringify(res.erros)}`);
  assert.equal(res.mapa.transicoes.length, 3);
  assert.ok(res.composicoes.get("v2").includes('data-tema="ciencia"'));
  assert.ok(res.composicoes.get("v3").includes('data-tema="retro"'));
  assert.ok(res.composicoes.get("v4").includes('data-tema="quadro-branco"'));
});

test("módulos v5 são 100% determinísticos (sem Math.random nem backdrop-filter)", () => {
  const arquivos = [
    "biblioteca/cenas/layouts-cinema.mjs",
    "biblioteca/pecas/spotlight-foto.mjs",
    "biblioteca/pecas/capitulo.mjs",
    "biblioteca/pecas/linha-historia.mjs",
    "biblioteca/pecas/notificacao-cinema.mjs",
    "biblioteca/pecas/medidor-cinema.mjs",
    "biblioteca/pecas/grafico-linha.mjs",
    "biblioteca/pecas/card-perfil.mjs",
    "ferramentas/novo-video.mjs",
    "biblioteca/transicoes/zoom-corte.mjs",
    "biblioteca/transicoes/flash-luz.mjs",
    "biblioteca/transicoes/rasgo.mjs",
    "biblioteca/transicoes/persiana.mjs",
  ];

  for (const rel of arquivos) {
    const src = fs.readFileSync(path.join(KIT_DIR, rel), "utf8");
    assert.ok(!/Math\.random\s*\(/.test(src), `${rel} não pode usar Math.random()`);
    assert.ok(!/backdrop-filter\s*:/i.test(src), `${rel} não pode usar backdrop-filter`);
  }
});

test("grafico-linha, card-perfil, layout flex split e gerador novo-video funcionam end-to-end", async () => {
  const { gerarEsqueletoMontagem } = await import("../ferramentas/novo-video.mjs");
  const codigo = gerarEsqueletoMontagem({ slug: "teste-gerador", formato: "9:16", mundo: "financas" });
  assert.ok(codigo.includes('presetCinema("financas", "9:16")'));
  assert.ok(codigo.includes('tipo: "grafico-linha"'));
  assert.ok(codigo.includes('tipo: "card-perfil"'));

  const film = {
    ...presetCinema("financas", "16:9"),
    titulo: "Teste grafico e perfil",
    slug: "teste-gp",
    formato: "16:9",
    fim: 0,
    cenas: [
      {
        id: "gp1",
        bloco: "livre",
        dur: 4.5,
        valores: {
          layout: "split",
          pecas: [
            { tipo: "card-perfil", nome: "Thomas Edison", sub: "1847–1931" },
            { tipo: "grafico-linha", titulo: "CRESCIMENTO", variacao: "+340%", pontos: [{ rotulo: "T1", valor: 20 }, { rotulo: "T2", valor: 90 }] },
          ],
        },
      },
    ],
  };

  const res = await compilarFilme(film, { kitDir: KIT_DIR, medirDom: false });
  assert.equal(res.erros.length, 0, `não deve ter erros: ${JSON.stringify(res.erros)}`);
  const html = res.composicoes.get("gp1");
  assert.ok(html.includes("lv-flex-row"), "split em 16:9 deve centralizar verticalmente via .lv-flex-row");
  assert.ok(html.includes("gl-curve"), "deve incluir grafico-linha");
  assert.ok(html.includes("cpf-card"), "deve incluir card-perfil");
});
