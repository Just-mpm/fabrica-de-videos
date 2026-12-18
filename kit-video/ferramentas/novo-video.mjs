#!/usr/bin/env node
/* ============================================================
   GERADOR DE ESQUELETO DE VÍDEO — KIT-VIDEO v5
   Uso (dentro de `kit-video/`):
     node ferramentas/novo-video.mjs <slug> [--formato 16:9|9:16] [--mundo documentario|financas|ciencia|noir-tech|kinetic-pop|quadro-branco|retro|claro-tech]

   Cria:
     - `../videos/<slug>/` (pasta de entrega do vídeo)
     - `montagem/<slug>.mjs` pronto no padrão v5 (zero x/y)
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PRESETS_CINEMA } from "../biblioteca/presets-cinema.mjs";
import { sugerirMaisProximo } from "../motor/validar.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const KIT_DIR = path.resolve(__dirname, "..");
const FORMATOS = ["16:9", "9:16"];

function normalizarSlug(valor) {
  return String(valor || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function gerarEsqueletoMontagem({ slug, formato = "16:9", mundo = "documentario", titulo = null }) {
  const slugLimpo = normalizarSlug(slug);
  if (!slugLimpo) throw new Error("novo-video: informe um slug válido (ex: meu-video)");

  if (!FORMATOS.includes(formato)) {
    throw new Error(`novo-video: formato "${formato}" inválido — use: ${FORMATOS.join(" ou ")}`);
  }
  const fmt = formato;
  const mundosValidos = Object.keys(PRESETS_CINEMA);
  if (!PRESETS_CINEMA[mundo]) {
    const sug = sugerirMaisProximo(mundo, mundosValidos);
    const dica = sug ? ` — você quis dizer "${sug}"?` : "";
    throw new Error(
      `novo-video: mundo "${mundo}" inválido${dica}. Mundos válidos: ${mundosValidos.join(", ")}`,
    );
  }
  const preset = mundo;
  const tit = titulo || slugLimpo.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());

  const blocoLegenda =
    fmt === "9:16"
      ? `
  // Quando tiver narração transcrita, descomente abaixo:
  // fala: [{ json: "montagem/fala-${slugLimpo}.json", em: 0 }],
  // overlays: [{ nome: "legenda", em: 0, dur: 15, valores: { estilo: "karaoke" } }],`
      : "";

  return `/* ============================================================
   VÍDEO (${fmt}) — ${tit}
   Gerado por \`ferramentas/novo-video.mjs\` no padrão Kit-Video v5 (zero x/y).

   Build:
     node motor/build.mjs montagem/${slugLimpo}.mjs --strict
   Check:
     node motor/hf.mjs check
   Render:
     node motor/hf.mjs render --quality delivery -o renders/${slugLimpo}.mp4
   ============================================================ */

import { presetCinema } from "../biblioteca/presets-cinema.mjs";

export default {
  ...presetCinema("${preset}", "${fmt}"),
  titulo: "${tit}",
  slug: "${slugLimpo}",
  formato: "${fmt}",
  fim: 0,
  watermark: null,${blocoLegenda}

  // audio: [{ id: "vo-01", src: "assets/audio/${slugLimpo}-vo.wav", start: 0, vol: 1.25, lane: 2 }],
  // trilha: { src: "assets/audio/trilha-quiet-tempest.mp3", alvoLufs: -26, fadeIn: 1.0, fadeOut: 2.0, ducking: true },

  cenas: [
    {
      id: "c01-gancho",
      bloco: "livre",
      dur: 4.5,
      valores: {
        layout: "palco",
        camera: { zoomDe: 1.0, zoomPara: 1.05, respiracao: 0.25 },
        pecas: [
          {
            tipo: "capitulo",
            numero: "01",
            rotulo: "HISTÓRIA",
            titulo: "${tit.toUpperCase()}",
            sub: "Subtítulo curto de gancho",
            at: 0,
            dur: 2.2,
          },
        ],
      },
    },
    {
      id: "c02-desenvolvimento",
      bloco: "livre",
      dur: 5.5,
      transicao: "chicote",
      valores: {
        layout: "split",
        camera: { zoomDe: 1.0, zoomPara: 1.03 },
        pecas: [
          {
            tipo: "card-perfil",
            nome: "Assunto Principal",
            sub: "Contexto rápido",
            fatos: ["Fato marcante 1", "Fato marcante 2", "Fato marcante 3"],
          },
          {
            tipo: "grafico-linha",
            titulo: "IMPACTO",
            variacao: "+240%",
            pontos: [
              { rotulo: "Antes", valor: 25 },
              { rotulo: "Meio", valor: 58 },
              { rotulo: "Depois", valor: 92 },
            ],
          },
        ],
      },
    },
    {
      id: "c03-fecho",
      bloco: "livre",
      dur: 4.5,
      transicao: "flash-luz",
      valores: {
        layout: "palco",
        camera: { zoomDe: 1.0, zoomPara: 1.05 },
        pecas: [
          {
            tipo: "citacao-cinema",
            frase: "Frase final memorável que paga o gancho inicial.",
            autor: "SEU CANAL",
          },
        ],
      },
    },
  ],
};
`;
}

export function criarNovoVideo({ slug, formato = "16:9", mundo = "documentario", kitDir = KIT_DIR, forcar = false }) {
  const codigo = gerarEsqueletoMontagem({ slug, formato, mundo });
  const slugLimpo = normalizarSlug(slug);
  const montagemPath = path.join(kitDir, "montagem", `${slugLimpo}.mjs`);
  const entregaDir = path.resolve(kitDir, "..", "videos", slugLimpo);

  if (fs.existsSync(montagemPath) && !forcar) {
    throw new Error(`novo-video: "${montagemPath}" já existe (passe --forcar para sobrescrever)`);
  }

  fs.mkdirSync(path.dirname(montagemPath), { recursive: true });
  fs.mkdirSync(entregaDir, { recursive: true });
  fs.writeFileSync(montagemPath, codigo, "utf8");
  return { slug: slugLimpo, montagemPath, entregaDir };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let slug = null;
  let formato = "16:9";
  let mundo = "documentario";
  let forcar = false;

  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === "--formato" && args[i + 1]) formato = args[++i];
    else if (a.startsWith("--formato=")) formato = a.slice("--formato=".length);
    else if (a === "--mundo" && args[i + 1]) mundo = args[++i];
    else if (a.startsWith("--mundo=")) mundo = a.slice("--mundo=".length);
    else if (a === "--forcar" || a === "--force") forcar = true;
    else if (!a.startsWith("-") && !slug) slug = a;
  }

  if (!slug) {
    console.error(`Uso: node ferramentas/novo-video.mjs <slug> [--formato 16:9|9:16] [--mundo ${Object.keys(PRESETS_CINEMA).join("|")}] [--forcar]`);
    process.exit(1);
  }

  try {
    const res = criarNovoVideo({ slug, formato, mundo, forcar });
    console.log(`[novo-video] Criado:\n  montagem: ${res.montagemPath}\n  entrega:  ${res.entregaDir}`);
  } catch (err) {
    console.error(`[novo-video] ERRO: ${err.message}`);
    process.exit(1);
  }
}
