/* ============================================================
   CENA `canvas` v2.1 — 2.5D Motion Graphics / Infinite Canvas
   Um palco espacial contínuo em CSS 3D (perspective + preserve-3d)
   onde todas as 53 peças do kit vivem em estações com profundidade,
   conectadas por trilhas SVG animadas com partículas de energia,
   holofote de foco, minimapa HUD ao vivo, layouts automáticos e
   macros cinematográficos de câmera 100% seek-safe no HyperFrames.
   ============================================================ */

import { htmlDePecas } from "../pecas/index.mjs";
import { caixasDaCena, registrarCaixa } from "../medidas.mjs";
import {
  QUADROS,
  caixaEstacao,
  aplicarLayoutEstacoes,
  gerarConectoresAuto,
  gerarCameraAuto,
  expandirMacrosCamera,
  resolverPoseCamera,
  verificarOrcamentoZ,
  gerarPathConector,
  geometriaMinimapa,
} from "./canvas-math.mjs";

function jsonSeguroParaScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export const contrato = {
  nome: "canvas",
  funcao:
    "palco 2.5D / Infinite Canvas: layouts automáticos, conectores SVG com partículas, holofote de foco, minimapa HUD e câmera 3D com macros (mergulho, sobrevoo, revelacao, orbita)",
  duracao: "5–180 s (cena mista ou vídeo inteiro em plano-sequência)",
  durMax: 600,
  obrigatorios: ["estacoes"],
  opcionais: [
    "layout",
    "camera",
    "conectores",
    "props",
    "fundo",
    "perspectiva",
    "drift",
    "dof",
    "focoDestaque",
    "pulso",
    "minimapa",
    "motionBlur",
    "moldura",
  ],
  naoFaz: "estação sem id, alvo de câmera inexistente, texto para leitura sem pouso da câmera",
  observacao:
    "`layout`: 'grade'|'trilha'|'espiral' (calcula x,y,z). `conectores`: lista ou 'auto'. `camera`: lista, 'auto' ou pernas com `estilo: 'mergulho'|'sobrevoo'|'revelacao'|'orbita'`. `pulso` e `focoDestaque` ligados por padrão (`false` desliga). `minimapa: true` ativa radar HUD no canto inferior direito (some no 'geral').",
};

function normalizarOpcao(valor, defaults, padraoAtivo = true) {
  if (valor === false) return { ...defaults, ativo: false };
  if (valor === true) return { ...defaults, ativo: true };
  if (valor === undefined || valor === null) return { ...defaults, ativo: padraoAtivo };
  return { ...defaults, ...valor, ativo: valor.ativo !== false };
}

function fundoEspacialHtml(fundo) {
  const tipo = typeof fundo === "string" ? fundo : fundo?.qual ?? "grade-infinita";
  if (tipo === "vazio") return "";
  const opacidade = typeof fundo === "object" && Number.isFinite(fundo?.opacidade) ? fundo.opacidade : 0.85;

  if (tipo === "pontos") {
    return `
      <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
        <div class="cv-pontos cv-bg-tile"></div>
      </div>`;
  }

  if (tipo === "aurora") {
    return `
      <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
        <div class="cv-bg-orbs">
          <div class="glow-cyan" style="width:1100px;height:820px;left:14%;top:10%"></div>
          <div class="glow-blue" style="width:1280px;height:960px;left:46%;top:36%"></div>
          <div class="glow-cyan" style="width:900px;height:680px;left:28%;top:56%;opacity:.55"></div>
        </div>
      </div>`;
  }

  // Padrão: "grade-infinita" (grade arquitetônica infinita + halos sutis em paralaxe 2D, 1x GPU)
  return `
    <div class="cv-bg-parallax" data-layout-ignore style="opacity:${opacidade}">
      <div class="cv-grade cv-bg-tile"></div>
      <div class="cv-bg-orbs">
        <div class="glow-blue" style="width:1280px;height:940px;left:12%;top:16%;opacity:.48"></div>
        <div class="glow-cyan" style="width:1040px;height:780px;left:54%;top:42%;opacity:.34"></div>
      </div>
    </div>`;
}

function construirConectores(conectores, estacoes, pulsoGlobal) {
  if (!conectores.length) return { markup: "", geos: [], cometas: [] };

  const geos = [];
  const cometas = [];

  const markup = conectores
    .map((c, idx) => {
      const geo = gerarPathConector(c, estacoes);
      geos.push(geo);

      const cor = c.cor || "var(--cyan)";
      const grossura = Number.isFinite(c.grossura) ? c.grossura : 3.5;
      const at = Number.isFinite(c.at) ? c.at : 0.4;
      const dur = Number.isFinite(c.dur) ? c.dur : 0.9;
      const seta = c.seta !== false;
      const trilha = c.trilha !== false;
      const pontoFimAt = +(at + dur * 0.86).toFixed(2);

      // Cometa de energia por conector (herda pulsoGlobal, pode sobrescrever com pulso: false | {...})
      const pulsoSpec =
        c.pulso === false
          ? { ativo: false }
          : c.pulso === true || c.pulso === undefined
            ? { ...pulsoGlobal }
            : { ...pulsoGlobal, ...c.pulso, ativo: c.pulso.ativo !== false };

      let cometaMarkup = "";
      if (pulsoSpec.ativo) {
        const corPulso = pulsoSpec.cor || cor;
        const tam = Number.isFinite(pulsoSpec.tamanho) ? Number(pulsoSpec.tamanho) : 6;
        const pAt = Number.isFinite(pulsoSpec.at) ? Number(pulsoSpec.at) : +(at + 0.08).toFixed(2);
        const pDur = Number.isFinite(pulsoSpec.dur) ? Math.max(0.35, Number(pulsoSpec.dur)) : +Math.max(0.85, dur * 1.12).toFixed(2);
        const ciclos = Number.isFinite(pulsoSpec.ciclos) ? Math.max(1, Math.min(4, Math.round(pulsoSpec.ciclos))) : 1;

        cometas.push({
          idx,
          curva: geo.curva,
          at: pAt,
          dur: pDur,
          ciclos,
        });

        cometaMarkup = `
        <g class="cv-cometa" data-cometa="${idx}" opacity="0">
          <circle class="cv-cm-t3" cx="0" cy="0" r="${(tam * 0.48).toFixed(1)}" fill="${corPulso}" opacity="0.34" />
          <circle class="cv-cm-t2" cx="0" cy="0" r="${(tam * 0.72).toFixed(1)}" fill="${corPulso}" opacity="0.58" />
          <circle class="cv-cm-t1" cx="0" cy="0" r="${(tam * 0.92).toFixed(1)}" fill="${corPulso}" opacity="0.86" />
          <circle class="cv-cm-halo" cx="0" cy="0" r="${(tam * 2.15).toFixed(1)}" fill="${corPulso}" opacity="0.38" />
          <circle class="cv-cm-head" cx="0" cy="0" r="${(tam * 1.1).toFixed(1)}" fill="#ffffff" style="filter:drop-shadow(0 0 12px ${corPulso})" />
        </g>`;
      }

      const setaMarkup = seta
        ? `<g transform="translate(${geo.p2.x.toFixed(1)} ${geo.p2.y.toFixed(1)}) rotate(${geo.anguloFim})">
             <polygon points="-14,-8 4,0 -14,8" fill="${cor}" style="transform-origin:0 0;filter:drop-shadow(0 0 8px ${cor})" data-at="${pontoFimAt}" data-anim="pop" data-dur="0.28" />
           </g>`
        : `<circle cx="${geo.p2.x.toFixed(1)}" cy="${geo.p2.y.toFixed(1)}" r="7" fill="${cor}" style="filter:drop-shadow(0 0 10px ${cor})" data-at="${pontoFimAt}" data-anim="pop" data-dur="0.32" />`;

      return `
      <svg class="cv-conectores" data-layout-allow-overflow data-layout-ignore width="1" height="1" viewBox="0 0 1 1" style="overflow:visible;transform:translateZ(${geo.z}px)">
        ${trilha ? `<path d="${geo.d}" fill="none" stroke="${cor}" stroke-width="${Math.max(1.5, grossura - 1.5)}" stroke-dasharray="10 12" opacity="0.22" />` : ""}
        <path d="${geo.d}" fill="none" stroke="${cor}" stroke-width="${grossura}" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1.1" style="filter:drop-shadow(0 0 10px rgba(var(--cyan-rgb),0.55))" data-at="${at}" data-anim="draw" data-dur="${dur}" />
        <circle cx="${geo.p1.x.toFixed(1)}" cy="${geo.p1.y.toFixed(1)}" r="7" fill="${cor}" style="filter:drop-shadow(0 0 10px ${cor})" data-at="${Math.max(0, +(at - 0.1).toFixed(2))}" data-anim="pop" data-dur="0.32" />
        ${setaMarkup}
        ${cometaMarkup}
      </svg>`;
    })
    .join("\n");

  return { markup, geos, cometas };
}

function propsHtml(props = [], caixasAcumuladas = null) {
  if (!props.length) return "";
  return props
    .map((pr, idx) => {
      const x = Number(pr.x ?? 0);
      const y = Number(pr.y ?? 0);
      const z = Number(pr.z ?? 170);
      const rx = Number(pr.rx ?? 0);
      const ry = Number(pr.ry ?? 0);
      const blur = Number.isFinite(pr.blur) ? pr.blur : z > 80 ? 3 : 0;
      const op = Number.isFinite(pr.opacidade) ? pr.opacidade : z > 80 ? 0.55 : 0.7;

      let interno = "";
      if (pr.peca && typeof pr.peca === "object") {
        caixasDaCena();
        interno = htmlDePecas([{ ...pr.peca, x: 0, y: 0 }]);
        const caixasProp = caixasDaCena();
        if (caixasAcumuladas) {
          for (const cx of caixasProp) caixasAcumuladas.push({ ...cx, grupo: `prop-${idx + 1}` });
        }
      } else if (Array.isArray(pr.pecas)) {
        caixasDaCena();
        interno = htmlDePecas(pr.pecas);
        const caixasProp = caixasDaCena();
        if (caixasAcumuladas) {
          for (const cx of caixasProp) caixasAcumuladas.push({ ...cx, grupo: `prop-${idx + 1}` });
        }
      } else if (pr.forma === "anel") {
        const d = Number(pr.tamanho ?? 240);
        const cor = pr.cor || "var(--cyan)";
        interno = `<div style="width:${d}px;height:${d}px;border-radius:50%;border:2px solid ${cor};box-shadow:0 0 32px rgba(var(--cyan-rgb),0.22)"></div>`;
      } else if (pr.forma === "grade-hud") {
        const w = Number(pr.w ?? 220);
        const h = Number(pr.h ?? 140);
        interno = `<div style="width:${w}px;height:${h}px;border:1.5px solid rgba(var(--cyan-rgb),0.45);border-radius:18px;background:rgba(var(--panel-rgb),0.32)"></div>`;
      } else if (pr.texto) {
        const tam = Number(pr.tamanho ?? 160);
        const cor = pr.cor || "rgba(var(--cyan-rgb),0.18)";
        interno = `<div class="t-display" style="font-size:${tam}px;color:${cor};white-space:nowrap">${pr.texto}</div>`;
      }

      return `
      <div class="cv-prop" id="prop-${idx + 1}" data-layout-allow-overflow data-layout-ignore style="left:${x}px;top:${y}px;opacity:${op};filter:${blur > 0 ? `blur(${blur}px)` : "none"};transform:translateZ(${z}px) rotateX(${rx}deg) rotateY(${ry}deg)">
        ${interno}
      </div>`;
    })
    .join("\n");
}

function minimapaHtml(mmGeo, mmCfg, formato) {
  if (!mmCfg.ativo || !mmGeo) return "";
  const vertical = formato === "9:16";
  const pos = mmCfg.posicao || "inferior-dir";
  const rotulo = mmCfg.rotulo || "MAPA";
  const bottom = vertical ? 240 : 34;
  const side = vertical ? 28 : 38;
  const top = vertical ? 96 : 34;

  const posStyle =
    pos === "superior-dir"
      ? `top:${top}px;right:${side}px`
      : pos === "superior-esq"
        ? `top:${top}px;left:${side}px`
        : pos === "inferior-esq"
          ? `bottom:${bottom}px;left:${side}px`
          : `bottom:${bottom}px;right:${side}px`;

  const linhasSvg = mmGeo.linhas
    .map(
      (l) =>
        `<line x1="${l.x1}" y1="${l.y1}" x2="${l.x2}" y2="${l.y2}" stroke="rgba(var(--cyan-rgb),0.38)" stroke-width="1.4" stroke-dasharray="3 3" />`,
    )
    .join("");

  const caixasSvg = mmGeo.caixas
    .map(
      (c) =>
        `<rect class="cv-mm-est" data-mm-est="${c.id}" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="3" fill="rgba(var(--panel-2-rgb),0.72)" stroke="rgba(var(--cyan-rgb),0.42)" stroke-width="1.2" />`,
    )
    .join("");

  return `
    <div class="cv-minimapa" data-layout-ignore style="${posStyle}">
      <div class="cv-mm-hdr" data-layout-ignore>
        <span class="cv-mm-dot" data-layout-ignore></span>
        <span class="cv-mm-lbl" data-layout-ignore>${rotulo}</span>
      </div>
      <svg class="cv-mm-svg" data-layout-ignore width="${mmGeo.w}" height="${mmGeo.h}" viewBox="0 0 ${mmGeo.w} ${mmGeo.h}">
        ${linhasSvg}
        ${caixasSvg}
        <rect class="cv-mm-view" x="0" y="0" width="24" height="14" rx="2.5" fill="rgba(var(--cyan-rgb),0.14)" stroke="var(--cyan)" stroke-width="1.8" />
      </svg>
    </div>`;
}

function resolverFocos(perna, todasIds) {
  if (perna.foco === "todos") return todasIds;
  if (Array.isArray(perna.foco)) return perna.foco;
  if (typeof perna.foco === "string") return [perna.foco];
  if (perna.alvo === "geral" || !perna.alvo) return todasIds;
  return [perna.alvo];
}

function gerarScriptCamera({
  id,
  dur,
  W,
  H,
  perspectiva,
  poses,
  pernas,
  todasIds,
  driftCfg,
  dofCfg,
  focoDestaqueCfg,
  blurCfg,
  fatorParalaxe,
  cometas,
  minimapaData,
}) {
  const plano = pernas.map((p, i) => ({
    at: Number.isFinite(p.at) ? Number(p.at) : i === 0 ? 0 : i * 3,
    dur: Number.isFinite(p.dur) ? Number(p.dur) : i === 0 ? 0 : 1.15,
    ehGeral: p.alvo === "geral",
    ease:
      p.ease ||
      (i > 0 && Math.abs(poses[i].z - poses[i - 1].z) > 160 ? "power4.out" : "power2.inOut"),
    pose: {
      x: poses[i].x,
      y: poses[i].y,
      z: poses[i].z,
      rx: poses[i].rx,
      ry: poses[i].ry,
    },
    blur: p.blur !== undefined ? p.blur : blurCfg.ativo,
    picoBlur: Number.isFinite(p.picoBlur) ? Number(p.picoBlur) : blurCfg.pico,
    focos: resolverFocos(p, todasIds),
  }));

  const cfg = {
    id,
    dur,
    W,
    H,
    perspectiva,
    plano,
    todasIds,
    drift: driftCfg,
    dof: dofCfg,
    focoDestaque: focoDestaqueCfg,
    fatorParalaxe,
    cometas,
    minimapa: minimapaData,
  };

  return `
  (() => {
    const cfg = ${jsonSeguroParaScript(cfg)};
    const stage = S.querySelector('.cv-stage');
    const world = S.querySelector('.cv-world');
    const bgTile = S.querySelector('.cv-bg-tile');
    const bgOrbs = S.querySelector('.cv-bg-orbs');
    const blurNode = S.querySelector('#cv-blur-' + cfg.id);
    const mmEl = S.querySelector('.cv-minimapa');
    const mmView = S.querySelector('.cv-mm-view');
    if (!stage || !world || !cfg.plano.length) return;

    const p0 = cfg.plano[0].pose;
    const cam = { x: p0.x, y: p0.y, z: p0.z, rx: p0.rx, ry: p0.ry };
    const drift = { dx: 0, dy: 0, drx: 0, dry: 0 };

    function evalCurva(curva, uBruto) {
      const u = Math.max(0, Math.min(1, uBruto));
      const pts = curva.pontos;
      if (curva.tipo === 'cubic' && pts.length === 4) {
        const inv = 1 - u;
        const inv2 = inv * inv;
        const u2 = u * u;
        return {
          x: inv2 * inv * pts[0][0] + 3 * inv2 * u * pts[1][0] + 3 * inv * u2 * pts[2][0] + u2 * u * pts[3][0],
          y: inv2 * inv * pts[0][1] + 3 * inv2 * u * pts[1][1] + 3 * inv * u2 * pts[2][1] + u2 * u * pts[3][1],
        };
      }
      let total = 0;
      const lens = [];
      for (let i = 1; i < pts.length; i += 1) {
        const s = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        lens.push(s);
        total += s;
      }
      if (total <= 0) return { x: pts[0][0], y: pts[0][1] };
      const alvo = u * total;
      let acc = 0;
      for (let i = 0; i < lens.length; i += 1) {
        const s = lens[i];
        if (acc + s >= alvo || i === lens.length - 1) {
          const f = s > 0 ? Math.max(0, Math.min(1, (alvo - acc) / s)) : 0;
          return {
            x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
            y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f,
          };
        }
        acc += s;
      }
      const fim = pts[pts.length - 1];
      return { x: fim[0], y: fim[1] };
    }

    function applyCamera() {
      const x = cam.x + drift.dx;
      const y = cam.y + drift.dy;
      const z = cam.z;
      const rx = cam.rx + drift.drx;
      const ry = cam.ry + drift.dry;
      world.style.transform =
        'translate3d(' + x.toFixed(2) + 'px, ' + y.toFixed(2) + 'px, ' + z.toFixed(2) + 'px) ' +
        'rotateX(' + rx.toFixed(3) + 'deg) rotateY(' + ry.toFixed(3) + 'deg)';
      if (bgTile) {
        bgTile.style.backgroundPosition = (x * cfg.fatorParalaxe).toFixed(1) + 'px ' + (y * cfg.fatorParalaxe).toFixed(1) + 'px';
      }
      if (bgOrbs) {
        const ox = Math.max(-140, Math.min(140, x * 0.08));
        const oy = Math.max(-90, Math.min(90, y * 0.08));
        bgOrbs.style.transform = 'translate3d(' + ox.toFixed(1) + 'px, ' + oy.toFixed(1) + 'px, 0px)';
      }
      if (mmView && cfg.minimapa) {
        const mm = cfg.minimapa;
        const escalaCam = Math.max(0.18, cfg.perspectiva / Math.max(140, cfg.perspectiva - z));
        const vw = cfg.W / escalaCam;
        const vh = cfg.H / escalaCam;
        const cxMundo = cfg.W / 2 - x;
        const cyMundo = cfg.H / 2 - y;
        const rw = Math.max(10, Math.min(mm.w - 4, vw * mm.escala));
        const rh = Math.max(8, Math.min(mm.h - 4, vh * mm.escala));
        const rxMm = mm.offX + (cxMundo - vw / 2 - mm.minX) * mm.escala;
        const ryMm = mm.offY + (cyMundo - vh / 2 - mm.minY) * mm.escala;
        const clampedX = Math.max(2, Math.min(mm.w - rw - 2, rxMm));
        const clampedY = Math.max(2, Math.min(mm.h - rh - 2, ryMm));
        mmView.setAttribute('x', clampedX.toFixed(1));
        mmView.setAttribute('y', clampedY.toFixed(1));
        mmView.setAttribute('width', rw.toFixed(1));
        mmView.setAttribute('height', rh.toFixed(1));
      }
    }

    // Semeia o frame 0 imediatamente (seek-safe no t=0)
    applyCamera();

    // Motion blur direcional aplicado na LENTE (.cv-stage), nunca no .cv-world preserve-3d
    const blurProxy = { bx: 0, by: 0 };
    const filterRef = 'url(#cv-streak-' + cfg.id + ')';
    function writeBlur() {
      if (!blurNode) return;
      const bx = Math.max(0, blurProxy.bx);
      const by = Math.max(0, blurProxy.by);
      if (bx < 0.08 && by < 0.08) {
        stage.style.filter = 'none';
        blurNode.setAttribute('stdDeviation', '0 0');
      } else {
        stage.style.filter = filterRef;
        blurNode.setAttribute('stdDeviation', bx.toFixed(2) + ' ' + by.toFixed(2));
      }
    }
    writeBlur();

    // Partículas de energia (cometas) sobre os conectores
    const cometaStates = (cfg.cometas || []).map((c) => {
      const grp = S.querySelector('[data-cometa="' + c.idx + '"]');
      if (!grp) return null;
      return {
        curva: c.curva,
        at: c.at,
        dur: c.dur,
        ciclos: c.ciclos || 1,
        grp,
        head: grp.querySelector('.cv-cm-head'),
        halo: grp.querySelector('.cv-cm-halo'),
        t1: grp.querySelector('.cv-cm-t1'),
        t2: grp.querySelector('.cv-cm-t2'),
        t3: grp.querySelector('.cv-cm-t3'),
        drv: { u: 0 },
      };
    }).filter(Boolean);

    function setCircle(el, pt) {
      if (!el) return;
      el.setAttribute('cx', pt.x.toFixed(1));
      el.setAttribute('cy', pt.y.toFixed(1));
    }

    function writeCometas() {
      for (let i = 0; i < cometaStates.length; i += 1) {
        const st = cometaStates[i];
        const u = st.drv.u;
        if (u <= 0.002 || u >= 0.998) {
          st.grp.setAttribute('opacity', '0');
          continue;
        }
        const env = u < 0.1 ? u / 0.1 : u > 0.88 ? (1 - u) / 0.12 : 1;
        st.grp.setAttribute('opacity', Math.max(0, Math.min(1, env)).toFixed(3));
        const pHead = evalCurva(st.curva, u);
        setCircle(st.head, pHead);
        setCircle(st.halo, pHead);
        setCircle(st.t1, evalCurva(st.curva, Math.max(0, u - 0.042)));
        setCircle(st.t2, evalCurva(st.curva, Math.max(0, u - 0.088)));
        setCircle(st.t3, evalCurva(st.curva, Math.max(0, u - 0.138)));
      }
    }

    cometaStates.forEach((st) => {
      tl.set(st.drv, { u: 0 }, 0);
      for (let c = 0; c < st.ciclos; c += 1) {
        const inicio = st.at + c * (st.dur + 1.4);
        if (inicio >= cfg.dur) break;
        tl.fromTo(st.drv, { u: 0 }, { u: 1, duration: st.dur, ease: 'power1.inOut' }, inicio);
      }
    });
    writeCometas();

    // Depth of Field seletivo (--dof) + Holofote / borda viva (--foco) + Minimapa destaque/auto-hide
    const estMap = new Map();
    const mmEstMap = new Map();
    cfg.todasIds.forEach((eid) => {
      const el = S.querySelector('[data-estacao="' + eid + '"]');
      if (el) estMap.set(eid, el);
      const mmRect = S.querySelector('[data-mm-est="' + eid + '"]');
      if (mmRect) mmEstMap.set(eid, mmRect);
    });

    function aplicarFoco(focos, ehGeral, at, durLeg, easeLeg, imediato) {
      const ativos = new Set(focos);
      const todosAtivos = ativos.size >= cfg.todasIds.length && cfg.todasIds.length > 1;
      estMap.forEach((el, eid) => {
        const emFoco = ativos.has(eid);
        const zIdx = emFoco ? 2 : 1;
        const propsAnim = {};
        if (cfg.dof.ativo) {
          propsAnim['--dof'] = emFoco ? '0px' : cfg.dof.blur + 'px';
          propsAnim.opacity = emFoco ? 1 : cfg.dof.dim;
        }
        if (cfg.focoDestaque.ativo) {
          propsAnim['--foco'] = emFoco ? (todosAtivos ? 0.45 : cfg.focoDestaque.intensidade) : 0;
        }
        if (imediato || durLeg <= 0) {
          tl.set(el, { ...propsAnim, zIndex: zIdx }, at);
        } else {
          tl.set(el, { zIndex: zIdx }, at);
          if (Object.keys(propsAnim).length) {
            tl.to(el, { ...propsAnim, duration: durLeg, ease: easeLeg }, at);
          }
        }
      });

      if (mmEstMap.size) {
        mmEstMap.forEach((rect, eid) => {
          const emFoco = ativos.has(eid);
          const alvoFill = emFoco ? 'rgba(var(--cyan-rgb),0.45)' : 'rgba(var(--panel-2-rgb),0.72)';
          const alvoStroke = emFoco ? 'var(--cyan)' : 'rgba(var(--cyan-rgb),0.36)';
          if (imediato || durLeg <= 0) {
            tl.set(rect, { attr: { fill: alvoFill, stroke: alvoStroke } }, at);
          } else {
            tl.set(rect, { attr: { fill: alvoFill, stroke: alvoStroke } }, at + durLeg * 0.45);
          }
        });
      }

      if (mmEl && cfg.minimapa && cfg.minimapa.ocultarNoGeral) {
        const alvoMmOp = ehGeral ? 0 : 1;
        if (imediato || durLeg <= 0) {
          tl.set(mmEl, { opacity: alvoMmOp }, at);
        } else {
          tl.to(mmEl, { opacity: alvoMmOp, duration: Math.min(0.45, durLeg * 0.55), ease: 'power2.out' }, at);
        }
      }
    }

    // Estado inicial garantido em t=0 (inclusive ao dar seek reverso com drift:false)
    tl.set(cam, { x: p0.x, y: p0.y, z: p0.z, rx: p0.rx, ry: p0.ry }, 0);
    tl.set(blurProxy, { bx: 0, by: 0 }, 0);
    aplicarFoco(cfg.plano[0].focos, cfg.plano[0].ehGeral, 0, 0, 'none', true);

    // Pernas 1..N encadeiam sobre o estado único cam (dur === 0 vira corte instantâneo)
    for (let i = 1; i < cfg.plano.length; i += 1) {
      const prev = cfg.plano[i - 1];
      const leg = cfg.plano[i];
      const at = Math.max(0, leg.at);
      const durLeg = Math.max(0, leg.dur);

      if (durLeg === 0) {
        tl.set(
          cam,
          { x: leg.pose.x, y: leg.pose.y, z: leg.pose.z, rx: leg.pose.rx, ry: leg.pose.ry },
          at,
        );
        aplicarFoco(leg.focos, leg.ehGeral, at, 0, 'none', true);
        continue;
      }

      tl.to(
        cam,
        {
          x: leg.pose.x,
          y: leg.pose.y,
          z: leg.pose.z,
          rx: leg.pose.rx,
          ry: leg.pose.ry,
          duration: durLeg,
          ease: leg.ease,
        },
        at,
      );

      aplicarFoco(leg.focos, leg.ehGeral, at, durLeg, leg.ease, false);

      // Envelope de motion blur acoplado à velocidade da perna
      if (leg.blur && blurNode) {
        const dx = Math.abs(leg.pose.x - prev.pose.x);
        const dy = Math.abs(leg.pose.y - prev.pose.y);
        const dz = Math.abs(leg.pose.z - prev.pose.z);
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 40) {
          const pico = Math.min(18, leg.picoBlur);
          let px = 0;
          let py = 0;
          if (dx > dy * 1.4 && dx >= dz * 0.8) {
            px = pico;
          } else if (dy > dx * 1.4 && dy >= dz * 0.8) {
            py = pico;
          } else {
            px = pico * 0.72;
            py = pico * 0.72;
          }
          const ehOut = String(leg.ease).endsWith('.out');
          const subida = durLeg * (ehOut ? 0.22 : 0.42);
          const descida = durLeg - subida;
          tl.to(blurProxy, { bx: px, by: py, duration: subida, ease: 'power2.in' }, at);
          tl.to(blurProxy, { bx: 0, by: 0, duration: descida, ease: 'power3.out' }, at + subida);
        }
      }
    }

    // Micro-drift contínuo (Lissajous orgânico somado dentro do único escritor applyCamera)
    if (cfg.drift.ativo && cfg.dur > 0) {
      const ciclos = cfg.drift.ciclos || Math.max(1, Math.round(cfg.dur / 6));
      const drvDrift = { p: 0 };
      tl.to(
        drvDrift,
        {
          p: Math.PI * 2 * ciclos,
          duration: cfg.dur,
          ease: 'none',
          onUpdate() {
            drift.dx = Math.sin(drvDrift.p) * cfg.drift.ampX;
            drift.dy = Math.sin(drvDrift.p * 1.31) * cfg.drift.ampY;
            drift.drx = Math.sin(drvDrift.p * 0.77) * cfg.drift.ampRot;
            drift.dry = Math.cos(drvDrift.p * 0.63) * (cfg.drift.ampRot * 0.7);
          },
        },
        0,
      );
    } else if (cfg.dur > 0) {
      tl.to({}, { duration: cfg.dur, ease: 'none' }, 0);
    }

    // Sincroniza câmera + blur + cometas + minimapa a cada seek (100% determinístico)
    const prevUpdate = tl.eventCallback('onUpdate');
    tl.eventCallback('onUpdate', function () {
      if (prevUpdate) prevUpdate.apply(this, arguments);
      applyCamera();
      writeBlur();
      writeCometas();
    });
  })();`;
}

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const {
    estacoes: estacoesEntrada = [],
    layout = null,
    camera = [],
    conectores: conectoresEntrada = [],
    props = [],
    fundo = "grade-infinita",
    perspectiva = 1100,
    drift = true,
    dof = true,
    focoDestaque = true,
    pulso = true,
    minimapa = false,
    motionBlur = true,
    moldura = false,
  } = valores;

  const { w: W, h: H } = QUADROS[formato] ?? QUADROS["16:9"];

  if (!Array.isArray(estacoesEntrada) || estacoesEntrada.length === 0) {
    throw new Error(`canvas "${id}": estacoes vazia — informe ao menos uma estação`);
  }

  // Valida IDs únicos e seguros para seletores DOM/CSS
  const idsVistos = new Set();
  for (const est of estacoesEntrada) {
    if (!est || !est.id) {
      throw new Error(`canvas "${id}": toda estação precisa de um campo "id"`);
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(String(est.id))) {
      throw new Error(
        `canvas "${id}": id de estação "${est.id}" inválido — use apenas letras, números, "-" ou "_"`,
      );
    }
    if (idsVistos.has(est.id)) {
      throw new Error(`canvas "${id}": id de estação repetido "${est.id}"`);
    }
    idsVistos.add(est.id);
    if (!Array.isArray(est.pecas) || est.pecas.length === 0) {
      throw new Error(`canvas "${id}": estação "${est.id}" está sem peças`);
    }
  }

  // 1. Aplica layout espacial automático (preservando x/y/z manuais quando presentes)
  const estacoes = aplicarLayoutEstacoes(estacoesEntrada, layout, formato);
  const todasIds = estacoes.map((e) => e.id);

  // 2. Gera tour automático (`camera: "auto"`) e expande macros (mergulho, sobrevoo, revelacao, orbita)
  const pernasEntrada = gerarCameraAuto(estacoes, camera, dur);
  const pernasExpandidas = expandirMacrosCamera(pernasEntrada, { estacoes });

  // Ordena pernas por `at` e avisa sobre sobreposição ou perna inicial com dur > 0
  const pernas = pernasExpandidas
    .map((p, idx) => ({ ...p, _at: Number.isFinite(p.at) ? Number(p.at) : idx === 0 ? 0 : idx * 3, _idx: idx }))
    .sort((a, b) => a._at - b._at || a._idx - b._idx);

  if (pernas[0].dur > 0 || pernas[0]._at > 0) {
    console.log(
      `[canvas] ${id}: a primeira perna da câmera define a pose inicial em t=0 (at: 0, dur: 0); use a segunda perna para iniciar o movimento`,
    );
  }
  for (let i = 1; i < pernas.length; i += 1) {
    const prev = pernas[i - 1];
    const curr = pernas[i];
    const prevDur = Number.isFinite(prev.dur) ? Math.max(0, Number(prev.dur)) : i - 1 === 0 ? 0 : 1.15;
    if (prev._at + prevDur > curr._at + 0.01) {
      console.log(
        `[canvas] ${id}: pernas ${i} e ${i + 1} da câmera se sobrepõem (${(prev._at + prevDur).toFixed(2)}s > ${curr._at.toFixed(2)}s) — ajuste at/dur para evitar conflito de movimento`,
      );
    }
  }

  // 3. Resolve poses 3D da câmera e verifica orçamento Z
  const poses = pernas.map((p) =>
    resolverPoseCamera(p, { estacoes, W, H, perspectiva }),
  );
  for (const aviso of verificarOrcamentoZ(poses, perspectiva)) {
    console.log(`[canvas] ${id}: ${aviso}`);
  }

  // 4. Resolve conectores (manuais ou "auto" sincronizados com a câmera) + partículas de energia
  const conectoresResolvidos = gerarConectoresAuto(estacoes, conectoresEntrada, pernas, layout);
  const pulsoCfg = normalizarOpcao(pulso, { tamanho: 6, ciclos: 1 }, true);
  const { markup: conectoresMarkup, geos: conectoresGeo, cometas } = construirConectores(
    conectoresResolvidos,
    estacoes,
    pulsoCfg,
  );

  // 5. Monta estações e props isolando caixas de texto por grupo
  const caixasAcumuladas = [];
  const estacoesMarkup = estacoes
    .map((est) => {
      const c = caixaEstacao(est);
      caixasDaCena();
      const usarPilha = est.layout === "pilha" || est.pilha === true || (est.pilha && typeof est.pilha === "object");
      let interno = "";
      if (usarPilha) {
        const cfg = est.pilha && typeof est.pilha === "object" ? est.pilha : {};
        const pad = Number.isFinite(cfg.pad) ? cfg.pad : 44;
        const gap = Number.isFinite(cfg.gap) ? cfg.gap : 22;
        const alinhar = cfg.alinhar ?? "flex-start";
        const larguraEst = Math.max(200, c.w - pad * 2);
        const absolutas = [];
        const fluxo = [];
        for (const p of est.pecas) {
          if (["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null)) {
            absolutas.push(p);
          } else {
            fluxo.push(p);
          }
        }
        const htmlAbs = absolutas.length ? htmlDePecas(absolutas, { formato, larguraUtil: c.w - 48 }) : "";
        const htmlFluxo = fluxo.length
          ? `<div class="cv-est-pilha" style="position:absolute;inset:${pad}px;display:flex;flex-direction:column;gap:${gap}px;align-items:${alinhar}">${htmlDePecas(fluxo, { formato, larguraUtil: larguraEst })}</div>`
          : "";
        interno = `${htmlAbs}\n${htmlFluxo}`;
      } else {
        interno = htmlDePecas(est.pecas, { formato, larguraUtil: c.w - 48 });
      }
      const caixasEst = caixasDaCena();
      for (const cx of caixasEst) {
        caixasAcumuladas.push({ ...cx, grupo: est.id });
      }
      return `
      <div class="cv-estacao" id="est-${c.id}" data-estacao="${c.id}" data-layout-allow-overflow style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px;--ez:${c.z}px;--erx:${c.rx}deg;--ery:${c.ry}deg;--dof:0px;--foco:0;opacity:1">
        ${est.moldura ? '<div class="cv-est-moldura" data-layout-ignore></div>' : ""}
${interno}
      </div>`;
    })
    .join("\n");

  const propsMarkup = propsHtml(props, caixasAcumuladas);
  for (const cx of caixasAcumuladas) registrarCaixa(cx);

  // 6. Opções de câmera, foco, holofote e minimapa HUD
  const driftCfg = normalizarOpcao(drift, { ampX: 5, ampY: 3, ampRot: 0.35, ciclos: 0 }, true);
  const dofCfg = normalizarOpcao(dof, { blur: 8, dim: 0.45 }, true);
  const focoDestaqueCfg = normalizarOpcao(focoDestaque, { intensidade: 1 }, true);
  const blurCfg = normalizarOpcao(motionBlur, { pico: 11 }, true);
  const mmCfg = normalizarOpcao(
    minimapa,
    { posicao: "inferior-dir", ocultarNoGeral: true, rotulo: "MAPA" },
    false,
  );

  const mmCaixa = formato === "9:16" ? { w: 184, h: 108, pad: 12 } : { w: 224, h: 126, pad: 14 };
  const mmGeo = mmCfg.ativo ? geometriaMinimapa(estacoes, conectoresGeo, mmCaixa) : null;
  const mmRuntimeData = mmGeo
    ? {
        w: mmGeo.w,
        h: mmGeo.h,
        escala: mmGeo.escala,
        offX: mmGeo.offX,
        offY: mmGeo.offY,
        minX: mmGeo.minX,
        minY: mmGeo.minY,
        ocultarNoGeral: mmCfg.ocultarNoGeral !== false,
      }
    : null;

  // Converte fundo.z (ou fundo.paralaxe) no fator de paralaxe 2D da grade/pontos
  const fundoZ = typeof fundo === "object" && Number.isFinite(fundo?.z) ? Number(fundo.z) : -340;
  const fatorParalaxe =
    typeof fundo === "object" && Number.isFinite(fundo?.paralaxe)
      ? Math.max(0, Math.min(1, Number(fundo.paralaxe)))
      : +Math.max(0.15, Math.min(0.75, (perspectiva / (perspectiva + Math.abs(fundoZ))) * 0.55)).toFixed(3);

  const scriptExtra = gerarScriptCamera({
    id,
    dur,
    W,
    H,
    perspectiva,
    poses,
    pernas,
    todasIds,
    driftCfg,
    dofCfg,
    focoDestaqueCfg,
    blurCfg,
    fatorParalaxe,
    cometas,
    minimapaData: mmRuntimeData,
  });

  const css = `
    .cv-bg-parallax {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    .cv-bg-orbs {
      position: absolute;
      inset: -8%;
      pointer-events: none;
    }
    .cv-stage {
      position: absolute;
      inset: 0;
      perspective: ${perspectiva}px;
      perspective-origin: 50% 50%;
    }
    .cv-world {
      position: absolute;
      left: 0;
      top: 0;
      width: ${W}px;
      height: ${H}px;
      transform-style: preserve-3d;
      transform-origin: 50% 50%;
      will-change: transform;
    }
    .cv-grade {
      position: absolute;
      inset: 0;
      background-image:
        linear-gradient(rgba(var(--line-rgb), 0.11) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--line-rgb), 0.11) 1px, transparent 1px),
        linear-gradient(rgba(var(--cyan-rgb), 0.08) 1px, transparent 1px),
        linear-gradient(90deg, rgba(var(--cyan-rgb), 0.08) 1px, transparent 1px);
      background-size: 96px 96px, 96px 96px, 480px 480px, 480px 480px;
    }
    .cv-pontos {
      position: absolute;
      inset: 0;
      background-image: radial-gradient(rgba(var(--cyan-rgb), 0.34) 2px, transparent 2px);
      background-size: 64px 64px;
    }
    .cv-conectores {
      position: absolute;
      left: 0;
      top: 0;
      pointer-events: none;
    }
    .cv-estacao {
      position: absolute;
      transform-origin: center center;
      transform: translateZ(var(--ez, 0px)) rotateX(var(--erx, 0deg)) rotateY(var(--ery, 0deg));
      ${dofCfg.ativo ? "filter: blur(var(--dof, 0px));\n      will-change: filter, opacity;" : ""}
    }
    .cv-est-moldura {
      position: absolute;
      inset: -18px;
      border: 1.5px solid rgba(var(--cyan-rgb), calc(0.24 + var(--foco, 0) * 0.58));
      border-radius: var(--r-lg);
      background: rgba(var(--bg-2-rgb), 0.48);
      box-shadow:
        0 28px 64px rgba(var(--shadow-rgb), 0.45),
        0 0 calc(var(--foco, 0) * 44px) rgba(var(--cyan-rgb), calc(var(--foco, 0) * 0.34)),
        inset 0 0 calc(var(--foco, 0) * 26px) rgba(var(--cyan-rgb), calc(var(--foco, 0) * 0.12));
      pointer-events: none;
    }
    .cv-prop {
      position: absolute;
      pointer-events: none;
      transform-origin: center center;
    }
    .cv-minimapa {
      position: absolute;
      z-index: 40;
      padding: 10px 12px 10px;
      border-radius: 14px;
      background: rgba(var(--bg-2-rgb), 0.78);
      border: 1px solid rgba(var(--cyan-rgb), 0.38);
      box-shadow: 0 14px 36px rgba(var(--shadow-rgb), 0.55);
      pointer-events: none;
    }
    .cv-mm-hdr {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-bottom: 6px;
    }
    .cv-mm-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: var(--cyan);
      box-shadow: 0 0 8px var(--cyan);
    }
    .cv-mm-lbl {
      font-family: var(--mono);
      font-size: 11px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: var(--ink-soft);
    }
    .cv-mm-svg {
      display: block;
    }`;

  return {
    css,
    script: scriptExtra,
    body: `
  <div id="root" class="hf-scene" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <svg width="0" height="0" aria-hidden="true" style="position:absolute">
      <defs>
        <filter id="cv-streak-${id}" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur id="cv-blur-${id}" in="SourceGraphic" stdDeviation="0 0" />
        </filter>
      </defs>
    </svg>
    ${fundoEspacialHtml(fundo)}
    <div class="cv-stage">
      <div class="cv-world" data-layout-allow-overflow>
        ${conectoresMarkup}
        ${estacoesMarkup}
        ${propsMarkup}
      </div>
    </div>
    ${minimapaHtml(mmGeo, mmCfg, formato)}
    ${moldura ? '<div class="moldura" data-layout-ignore></div>' : ""}
  </div>`,
  };
}
