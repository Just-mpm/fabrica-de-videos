/* ============================================================
   CENA `custom` — Escape Hatch HTML/CSS/GSAP Sob Medida
   Acopla qualquer composição artesanal (arquivo HTML externo ou
   bloco inline de html + css + script) diretamente na timeline
   do kit-video, mantendo áudio, SFX, transições e marca d'água.
   ============================================================ */

import { existsSync, readFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { QUADROS } from "./canvas-math.mjs";

export const contrato = {
  nome: "custom",
  funcao:
    "composição sob medida em HTML/CSS/GSAP (ou Canvas/WebGL) acoplada à timeline oficial do filme",
  duracao: "2–180 s",
  durMax: 600,
  obrigatorios: [],
  opcionais: ["src", "html", "css", "script", "transparent", "herdarEstilos", "dados"],
  naoFaz:
    "misturar src e html juntos; depender de requestAnimationFrame fora da timeline GSAP",
  observacao:
    "use `src` para carregar uma composição pronta (ex.: 'cenas-especiais/orbita-dados.html') ou passe `html`, `css` e `script` inline. No `script` inline, `S` (#root), `tl` (timeline pausada), `dur`, `W`, `H` e `dados` já estão prontos.",
};

function jsonSeguroParaScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

function adaptarTemplateExterno(bruto, { id, dur, W, H, dados }) {
  let out = bruto
    .replace(/\{\{ID\}\}/g, () => id)
    .replace(/\{\{DUR\}\}/g, () => String(dur))
    .replace(/\{\{W\}\}/g, () => String(W))
    .replace(/\{\{H\}\}/g, () => String(H));

  // Auto-corrige template externo que esqueceu data-composition-id no #root (evita subcomposição congelada no HyperFrames)
  if (!/data-composition-id\s*=/.test(out)) {
    console.warn(
      `[custom] ${id}: template externo sem data-composition-id — injetado automaticamente no #root`,
    );
    out = out.replace(
      /<div\b([^>]*\bid=["']root["'][^>]*)>/i,
      `<div$1 data-composition-id="${id}" data-width="${W}" data-height="${H}">`,
    );
  }

  // Alinha data-composition-id e dimensões do quadro ativo (16:9 ou 9:16)
  out = out.replace(/data-composition-id="[^"]*"/, () => `data-composition-id="${id}"`);
  out = out.replace(/data-width="\d+"/, () => `data-width="${W}"`);
  out = out.replace(/data-height="\d+"/, () => `data-height="${H}"`);

  // Alinha registro de timeline se o arquivo usou chave genérica 'custom' ou outro id
  if (!/window\.__timelines\[/.test(out)) {
    throw new Error(
      `custom "${id}": template externo precisa registrar sua timeline em window.__timelines['{{ID}}']`,
    );
  }
  out = out.replace(
    /window\.__timelines\[(['"])([^'"]+)\1\]/g,
    () => `window.__timelines['${id}']`,
  );

  // Injeta `dados` parametrizados antes do primeiro <script...> (seguro contra $1/$& e </script>)
  if (dados !== undefined) {
    const payload = `<script>window.__sceneData = ${jsonSeguroParaScript(dados)};</script>\n  `;
    if (/<script\b[^>]*>/i.test(out)) {
      out = out.replace(/<script\b[^>]*>/i, (match) => `${payload}${match}`);
    } else {
      out = out.replace(/<\/template>/i, (match) => `  ${payload}${match}`);
    }
  }

  return out;
}

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const {
    src = null,
    html = null,
    css = "",
    script = "",
    transparent = false,
    herdarEstilos = true,
    dados = undefined,
  } = valores;

  const { w: W, h: H } = QUADROS[formato] ?? QUADROS["16:9"];

  if (src && html) {
    throw new Error(`custom "${id}": informe "src" OU "html" inline, não os dois`);
  }
  if (!src && !html) {
    throw new Error(`custom "${id}": informe "src" (arquivo HTML) ou "html" inline`);
  }

  // Modo A: arquivo externo
  if (src) {
    const raiz = resolve(process.cwd());
    const alvo = resolve(raiz, src);
    const rel = relative(raiz, alvo);
    if (rel.startsWith("..") || rel.includes("..\\")) {
      throw new Error(`custom "${id}": caminho "${src}" sai da pasta do kit-video`);
    }
    if (!existsSync(alvo)) {
      throw new Error(`custom "${id}": arquivo "${src}" não encontrado`);
    }
    const conteudo = readFileSync(alvo, "utf8");

    // Se já é um <template> HyperFrames completo, adapta e entrega direto ao motor
    if (/<template[\s>]/i.test(conteudo)) {
      return {
        rawTemplate: adaptarTemplateExterno(conteudo, { id, dur, W, H, dados }),
        transparent: !!transparent,
        herdarEstilos: !!herdarEstilos,
        body: "",
      };
    }

    // Caso seja apenas um fragmento HTML, envolve na casca padrão do motor
    const scriptEnvolvido = script
      ? `((S, tl, dur, W, H, dados) => {\n${script}\n})(S, tl, dur, W, H, ${jsonSeguroParaScript(dados ?? {})});`
      : "";
    return {
      transparent: !!transparent,
      herdarEstilos: !!herdarEstilos,
      css,
      script: scriptEnvolvido,
      body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
${conteudo}
  </div>`,
    };
  }

  // Modo B: inline (html + css + script na própria montagem)
  const scriptEnvolvido = script
    ? `((S, tl, dur, W, H, dados) => {\n${script}\n})(S, tl, dur, W, H, ${jsonSeguroParaScript(dados ?? {})});`
    : "";

  return {
    transparent: !!transparent,
    herdarEstilos: !!herdarEstilos,
    css,
    script: scriptEnvolvido,
    body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
${html}
  </div>`,
  };
}
