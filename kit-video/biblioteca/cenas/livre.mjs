/* A cena do kit.
   Não existe cena pronta: toda cena é uma lista de peças posicionadas.
   O desenho mora em biblioteca/pecas/; aqui só se decide o que aparece,
   onde e em que segundo. */

import { htmlDePecas } from "../pecas/index.mjs";
import { LAYOUTS_CINEMA, aplicarLayoutCinema } from "./layouts-cinema.mjs";
import { sugerirMaisProximo, criarDiagnostico } from "../../motor/validar.mjs";

export const contrato = {
  nome: "livre",
  funcao: "a cena: peças soltas ou organizadas em layouts automáticos (palco|split|mural|trio|pilha), com tema e câmera viva",
  duracao: "2,4–15 s",
  obrigatorios: ["pecas"],
  opcionais: ["moldura", "layout", "pilha", "tema", "camera"],
  naoFaz: "HTML solto, peça que não existe, peça de texto sem x/y (exceto quando usa layout automático)",
  observacao:
    "cada peça: { tipo, ...props }. Aceita `layout: 'palco'|'split'|'mural'|'trio'|'pilha'` (calcula x/y/w e escalona `at` automaticamente), `tema` e `camera: { zoomDe, zoomPara, panX, panY, respiracao }`.",
};

/* peças que se posicionam sozinhas a partir da margem quando não recebem x/y */
const PADRAO = { titulo: 140, texto: 140, tag: 140, nota: 140, numero: 140, regua: 140, figura: null };

/* margem segura por formato: 16:9 tem 1920 de largura, 9:16 tem 1080 */
const MARGEM = { "16:9": 140, "9:16": 48 };
const QUADRO = {
  "16:9": { w: 1920, h: 1080, top: 120, bottom: 100, right: 140 },
  // 9:16 segue a faixa útil que o player não cobre: x 48..888 · y 288..1248
  "9:16": { w: 1080, h: 1920, top: 288, bottom: 672, right: 192 },
};

const SEMPRE_ABSOLUTO = new Set(["fundo", "figura", "marcador", "fim"]);

function temPosicaoExplicita(p) {
  return ["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null);
}

const PECAS_FUNDO_PROPRIO = new Set(["fundo", "camada-profunda", "feixe-luz", "aurora-liquida", "palco-conto", "vinheta-conto", "fim"]);

const PRESETS_CAMERA = {
  aproximar: { zoomDe: 1.0, zoomPara: 1.038, respiracao: 0.16 },
  afastar:   { zoomDe: 1.04, zoomPara: 1.0, respiracao: 0.14 },
  "pan-dir": { zoomDe: 1.032, zoomPara: 1.032, panXDe: -12, panX: 12, respiracao: 0.12 },
  "pan-esq": { zoomDe: 1.032, zoomPara: 1.032, panXDe: 12, panX: -12, respiracao: 0.12 },
  flutuar:   { zoomDe: 1.015, zoomPara: 1.03, respiracao: 0.28 },
};
const ROTACAO_CAMERA = ["aproximar", "flutuar", "pan-dir", "afastar", "pan-esq"];

export function montar({ id, dur = 6, valores, formato = "16:9", indiceCena = 0, modoCinema = true }) {
  const {
    pecas = [],
    moldura = false,
    layout = null,
    pilha = null,
    tema = null,
    camera = null,
    ambiente = null,
  } = valores;
  const margem = MARGEM[formato] ?? 140;
  const q = QUADRO[formato] ?? QUADRO["16:9"];
  const { w: W, h: H } = q;
  const larguraUtil = W - margem - q.right;
  const temaAttr = tema && tema !== "padrao" ? ` data-tema="${tema}"` : "";

  if (!Array.isArray(pecas) || pecas.length === 0) {
    throw new Error(`livre "${id}": peças vazia — informe ao menos uma peça`);
  }

  const temFim = pecas.some((p) => p && p.tipo === "fim");
  const temFundoProprio = pecas.some((p) => p && PECAS_FUNDO_PROPRIO.has(p.tipo));
  const usarAmbiente = modoCinema && ambiente !== false && !temFundoProprio;
  const htmlAmbiente = usarAmbiente ? '<div class="lv-ambiente" data-layout-ignore></div>' : "";

  const avisos = [];
  let camCfg = null;
  if (camera === false || temFim) {
    camCfg = null;
  } else if (typeof camera === "string") {
    if (PRESETS_CAMERA[camera]) {
      camCfg = PRESETS_CAMERA[camera];
    } else {
      const validas = Object.keys(PRESETS_CAMERA);
      const sug = sugerirMaisProximo(camera, validas, 3);
      avisos.push(
        criarDiagnostico({
          codigo: "CAMERA_DESCONHECIDA",
          onde: id,
          campo: "camera",
          mensagem: `preset de câmera "${camera}" não existe (usando "aproximar")${sug ? ` — você quis dizer "${sug}"?` : ""}`,
          fix: `Use um dos presets válidos: ${validas.join(", ")}`,
        }),
      );
      camCfg = PRESETS_CAMERA.aproximar;
    }
  } else if (camera && typeof camera === "object") {
    camCfg = camera;
  } else if (modoCinema && camera == null) {
    camCfg = PRESETS_CAMERA[ROTACAO_CAMERA[indiceCena % ROTACAO_CAMERA.length]];
  }

  let camScript = "";
  const usarCam = Boolean(camCfg);
  if (usarCam) {
    const kfs = Array.isArray(camCfg.keyframes) && camCfg.keyframes.length > 0 ? camCfg.keyframes : null;
    if (kfs) {
      const baseScale = Number.isFinite(Number(camCfg.zoomDe)) ? Number(camCfg.zoomDe) : 1;
      const baseX = Number.isFinite(Number(camCfg.panXDe)) ? Number(camCfg.panXDe) : 0;
      const baseY = Number.isFinite(Number(camCfg.panYDe)) ? Number(camCfg.panYDe) : 0;
      const passosJson = JSON.stringify(
        kfs.map((k) => ({
          at: Number.isFinite(Number(k.at)) ? Number(k.at) : 0,
          dur: Number.isFinite(Number(k.dur)) ? Number(k.dur) : 0.65,
          scale: Number.isFinite(Number(k.scale)) ? Number(k.scale) : baseScale,
          x: Number.isFinite(Number(k.x)) ? Number(k.x) : 0,
          y: Number.isFinite(Number(k.y)) ? Number(k.y) : 0,
          ox: k.ox != null ? String(k.ox) : "50%",
          oy: k.oy != null ? String(k.oy) : "50%",
          ease: String(k.ease || "power2.inOut"),
        })),
      );
      camScript = `
      const camEl = S.querySelector('.lv-cam');
      if (camEl) {
        gsap.set(camEl, { x: ${baseX}, y: ${baseY}, scale: ${baseScale}, transformOrigin: '50% 50%' });
        const kfs = ${passosJson};
        kfs.forEach((k) => {
          tl.to(camEl, {
            scale: k.scale,
            x: k.x,
            y: k.y,
            transformOrigin: k.ox + ' ' + k.oy,
            duration: k.dur,
            ease: k.ease,
          }, k.at);
        });
      }`;
    } else {
      const z0 = Number.isFinite(Number(camCfg.zoomDe)) ? Number(camCfg.zoomDe) : 1;
      const z1 = Number.isFinite(Number(camCfg.zoomPara)) ? Number(camCfg.zoomPara) : 1.04;
      const px0 = Number.isFinite(Number(camCfg.panXDe)) ? Number(camCfg.panXDe) : 0;
      const px1 = Number.isFinite(Number(camCfg.panX)) ? Number(camCfg.panX) : 0;
      const py0 = Number.isFinite(Number(camCfg.panYDe)) ? Number(camCfg.panYDe) : 0;
      const py1 = Number.isFinite(Number(camCfg.panY)) ? Number(camCfg.panY) : 0;
      const resp = Number.isFinite(Number(camCfg.respiracao)) ? Number(camCfg.respiracao) : 0;
      const ease = camCfg.ease || "sine.inOut";
      camScript = `
      const camEl = S.querySelector('.lv-cam');
      if (camEl) {
        const st = { t: 0 };
        tl.to(st, {
          t: 1,
          duration: dur,
          ease: 'none',
          onUpdate() {
            const p = st.t;
            const ep = gsap.parseEase('${ease}')(p);
            const sc = ${z0} + (${z1} - ${z0}) * ep;
            const bx = ${resp} ? Math.sin(p * Math.PI * 2 * Math.max(1, Math.round(dur / 3))) * ${(resp * 8).toFixed(2)} : 0;
            const by = ${resp} ? Math.cos(p * Math.PI * 2 * Math.max(1, Math.round(dur / 3.5))) * ${(resp * 5).toFixed(2)} : 0;
            const br = ${resp} ? Math.sin(p * Math.PI * 2 * Math.max(1, Math.round(dur / 4))) * ${(resp * 0.45).toFixed(3)} : 0;
            const tx = ${px0} + (${px1} - ${px0}) * ep + bx;
            const ty = ${py0} + (${py1} - ${py0}) * ep + by;
            gsap.set(camEl, { x: tx, y: ty, scale: sc, rotation: br, transformOrigin: '50% 50%' });
          },
        }, 0);
      }`;
    }
  }

  const embrulharConteudo = (inner) =>
    usarCam ? `<div class="lv-cam" data-layout-allow-overflow style="position:absolute;inset:0;transform-origin:50% 50%">${htmlAmbiente}${inner}</div>` : `${htmlAmbiente}${inner}`;

  const usarPilha = layout === "pilha" || pilha === true || (pilha && typeof pilha === "object");

  if (usarPilha) {
    const cfg = pilha && typeof pilha === "object" ? pilha : {};
    const sx = cfg.x ?? margem;
    const sy = cfg.y ?? q.top;
    const sw = cfg.w ?? (W - sx - q.right);
    const gap = cfg.gap ?? (formato === "9:16" ? 32 : 24);
    const alinhar = cfg.alinhar ?? "flex-start";
    const justificar = cfg.justificar ?? "flex-start";

    const absolutas = [];
    const fluxo = [];
    for (const p of pecas) {
      if (SEMPRE_ABSOLUTO.has(p.tipo) || temPosicaoExplicita(p)) {
        absolutas.push(p);
      } else {
        fluxo.push(p);
      }
    }

    const htmlAbs = htmlDePecas(absolutas, { formato, larguraUtil });
    const htmlFluxo = fluxo.length
      ? `<div class="lv-pilha" style="position:absolute;left:${sx}px;top:${sy}px;width:${sw}px;display:flex;flex-direction:column;gap:${gap}px;align-items:${alinhar};justify-content:${justificar}">\n${htmlDePecas(fluxo, { formato, larguraUtil: sw })}\n</div>`
      : "";

    return {
      body: `
  <div id="root" class="hf-scene"${temaAttr} data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    ${embrulharConteudo(`${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}\n${htmlAbs}\n${htmlFluxo}`)}
  </div>`,
      script: camScript,
      avisos,
    };
  }

  // Layouts flex centralizados verticalmente em 16:9 (`split` e `trio`) para peças de alturas diferentes
  if ((layout === "split" || layout === "trio") && formato !== "9:16") {
    const absolutas = [];
    const fluxo = [];
    for (const p of pecas) {
      if (SEMPRE_ABSOLUTO.has(p.tipo) || p.tipo === "camada-profunda" || temPosicaoExplicita(p)) {
        absolutas.push(p);
      } else {
        fluxo.push(p);
      }
    }
    if (fluxo.length > 0) {
      const gap = layout === "split" ? 72 : 44;
      const wSlot = layout === "split" ? 820 : 540;
      const fluxoComAt = fluxo.map((p, idx) => ({
        ...p,
        w: p.w ?? wSlot,
        at: p.at === undefined ? +(0.2 + idx * 0.35).toFixed(2) : p.at,
      }));
      const htmlAbs = htmlDePecas(absolutas, { formato, larguraUtil });
      const htmlFlex = `<div class="lv-flex-row" style="position:absolute;left:100px;right:100px;top:96px;bottom:96px;display:flex;align-items:center;justify-content:center;gap:${gap}px">\n${htmlDePecas(fluxoComAt, { formato, larguraUtil: wSlot })}\n</div>`;
      return {
        body: `
  <div id="root" class="hf-scene"${temaAttr} data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    ${embrulharConteudo(`${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}\n${htmlAbs}\n${htmlFlex}`)}
  </div>`,
        script: camScript,
        avisos,
      };
    }
  }

  const pecasResolvidas = LAYOUTS_CINEMA.has(layout)
    ? aplicarLayoutCinema(layout, pecas, { formato })
    : pecas;

  const comMargem = pecasResolvidas.map((p) => {
    const mod = PADRAO[p.tipo];
    if (mod != null && p.x == null && p.left == null && p.right == null && !p.centralizar) {
      return { ...p, x: margem };
    }
    return p;
  });

  for (const p of comMargem) {
    if (!p || PECAS_FUNDO_PROPRIO.has(p.tipo)) continue;
    const xNum = typeof p.x === "number" && Number.isFinite(p.x) ? p.x : null;
    const yNum = typeof p.y === "number" && Number.isFinite(p.y) ? p.y : null;
    const wNum = typeof p.w === "number" && Number.isFinite(p.w) ? p.w : null;

    if (xNum != null && (xNum < -200 || xNum > W)) {
      avisos.push(
        criarDiagnostico({
          codigo: "PECA_FORA_DA_TELA",
          onde: id,
          campo: `${p.tipo}.x`,
          mensagem: `peça "${p.tipo}" com x=${xNum} fora do quadro (${W}px)`,
          fix: `Use layout automático (palco/split/mural/trio/pilha), x: "centro" ou 0 <= x < ${W}.`,
        }),
      );
    } else if (xNum != null && wNum != null && xNum + wNum > W + 40) {
      avisos.push(
        criarDiagnostico({
          codigo: "PECA_FORA_DA_TELA",
          onde: id,
          campo: `${p.tipo}.w`,
          mensagem: `peça "${p.tipo}" estoura a borda direita (x=${xNum} + w=${wNum} = ${xNum + wNum} > ${W}px)`,
          fix: `Reduza w para <= ${Math.max(200, W - xNum - 60)} ou use layout automático.`,
        }),
      );
    }

    if (yNum != null && (yNum < -200 || yNum > H)) {
      avisos.push(
        criarDiagnostico({
          codigo: "PECA_FORA_DA_TELA",
          onde: id,
          campo: `${p.tipo}.y`,
          mensagem: `peça "${p.tipo}" com y=${yNum} fora do quadro (${H}px)`,
          fix: `Ajuste y para dentro da altura útil (0..${H}) ou use layout automático.`,
        }),
      );
    } else if (formato === "9:16" && yNum != null && p.tipo !== "figura" && (yNum < 288 || yNum > H - 672)) {
      avisos.push(
        criarDiagnostico({
          codigo: "PECA_FORA_SAFE_ZONE",
          onde: id,
          campo: `${p.tipo}.y`,
          mensagem: `peça "${p.tipo}" com y=${yNum} invade a área de UI/legenda do Shorts 9:16 (recomendado 288..${H - 672})`,
          fix: `Use layout: "palco" | "pilha" | "split" ou mantenha y entre 288 e ${H - 672}.`,
        }),
      );
    }
  }

  return {
    body: `
  <div id="root" class="hf-scene"${temaAttr} data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    ${embrulharConteudo(`${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}\n${htmlDePecas(comMargem, { formato, larguraUtil })}`)}
  </div>`,
    script: camScript,
    avisos,
  };
}
