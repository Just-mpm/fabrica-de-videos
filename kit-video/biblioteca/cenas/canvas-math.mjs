/* ============================================================
   MATEMÁTICA DO PALCO 2.5D / INFINITE CANVAS
   Funções puras e determinísticas para:
   - cálculo de poses de câmera 3D (translate3d fora de rotateX/rotateY)
   - enquadramento automático por alvo (estação ou "geral")
   - validação do orçamento de eixo Z (evita cruzar o plano da lente)
   - geometria de conectores SVG entre estações (reto, curva, ortogonal)
   ============================================================ */

export const QUADROS = {
  "16:9": { w: 1920, h: 1080 },
  "9:16": { w: 1080, h: 1920 },
};

export const PRESETS_CANVAS = {
  explicador: {
    perspectiva: 1120,
    tempoRelativo: true,
    sfxAuto: true,
    minimapa: true,
    drift: { ampX: 5, ampY: 3, ampRot: 0.3 },
    dof: { blur: 7, dim: 0.45 },
    fundo: "grade-infinita",
  },
  mapa: {
    layout: "hub",
    conectores: "auto",
    atmosfera: { tipo: "poeira", quantidade: 16 },
    minimapa: true,
    sfxAuto: true,
    tempoRelativo: true,
    perspectiva: 1120,
  },
  tunel: {
    layout: "corredor-z",
    autoFadePassadas: true,
    atmosfera: { tipo: "grid-3d", opacidade: 0.28 },
    sfxAuto: true,
    tempoRelativo: true,
    perspectiva: 1120,
  },
  shorts: {
    perspectiva: 980,
    minimapa: false,
    drift: { ampX: 3, ampY: 2, ampRot: 0.2 },
    tempoRelativo: true,
    sfxAuto: true,
  },
};

export function aplicarPresetCanvas(valores = {}) {
  if (!valores || typeof valores !== "object") return {};
  if (!valores.preset) return valores;
  const nome = String(valores.preset).trim();
  const base = PRESETS_CANVAS[nome];
  if (!base) {
    throw new Error(
      `canvas: preset "${nome}" inválido — use ${Object.keys(PRESETS_CANVAS).map((k) => `"${k}"`).join(", ")}`,
    );
  }
  const saida = { ...base };
  for (const [k, v] of Object.entries(valores)) {
    if (v !== undefined) saida[k] = v;
  }
  return saida;
}

const DEG = Math.PI / 180;

/**
 * Converte fator de zoom desejado (ex.: 1.25 = aproximar, 0.5 = afastar)
 * em deslocamento relativo no eixo Z para uma lente com perspectiva P.
 * Em perspectiva CSS: scale = P / (P - z)  =>  z = P * (1 - 1 / scale).
 */
export function zoomParaZ(zoom, perspectiva = 1100) {
  if (!Number.isFinite(zoom) || zoom <= 0) return 0;
  return perspectiva * (1 - 1 / zoom);
}

/**
 * Normaliza dimensões e centro de uma estação no espaço do mundo.
 */
export function caixaEstacao(est) {
  const x = Number(est.x ?? 0);
  const y = Number(est.y ?? 0);
  const z = Number(est.z ?? 0);
  const w = Number(est.w ?? 960);
  const h = Number(est.h ?? 560);
  return {
    id: est.id,
    x,
    y,
    z,
    w,
    h,
    cx: x + w / 2,
    cy: y + h / 2,
    rx: Number(est.rx ?? 0),
    ry: Number(est.ry ?? 0),
    rz: Number(est.rz ?? 0),
  };
}

/**
 * Aplica a rotação CSS `rotateX(rx) rotateY(ry) rotateZ(rz)` (direita para esquerda:
 * primeiro rotateZ, depois rotateY, depois rotateX) a um vetor (vx, vy, vz) relativo à
 * origem do mundo (W/2, H/2, 0).
 */
export function rotacionarVetor(vx, vy, vz, rxDeg = 0, ryDeg = 0, rzDeg = 0) {
  const rx = rxDeg * DEG;
  const ry = ryDeg * DEG;
  const rz = rzDeg * DEG;
  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);

  // 1. rotateZ(rz)
  const x0 = vx * cosZ - vy * sinZ;
  const y0 = vx * sinZ + vy * cosZ;
  const z0 = vz;

  // 2. rotateY(ry)
  const x1 = x0 * cosY + z0 * sinY;
  const y1 = y0;
  const z1 = -x0 * sinY + z0 * cosY;

  // 3. rotateX(rx)
  const x2 = x1;
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = y1 * sinX + z1 * cosX;

  return { x: x2, y: y2, z: z2 };
}

/**
 * Calcula caixa envolvente de todas as estações no plano XY + Z médio/máximo.
 */
export function limitesDoMundo(estacoes = []) {
  if (!estacoes.length) {
    return { minX: 0, minY: 0, maxX: 1920, maxY: 1080, spanW: 1920, spanH: 1080, midX: 960, midY: 540, maxZ: 0, avgZ: 0 };
  }
  const caixas = estacoes.map(caixaEstacao);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let somaZ = 0;

  for (const c of caixas) {
    if (c.x < minX) minX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.x + c.w > maxX) maxX = c.x + c.w;
    if (c.y + c.h > maxY) maxY = c.y + c.h;
    if (c.z > maxZ) maxZ = c.z;
    somaZ += c.z;
  }

  const spanW = Math.max(1, maxX - minX);
  const spanH = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    spanW,
    spanH,
    midX: minX + spanW / 2,
    midY: minY + spanH / 2,
    maxZ,
    avgZ: somaZ / caixas.length,
  };
}

/**
 * Extrai o ID base da estação de um alvo ("est-2#badge" -> "est-2").
 */
export function extrairIdEstacao(alvo) {
  if (typeof alvo !== "string") return null;
  const idx = alvo.indexOf("#");
  return idx >= 0 ? alvo.slice(0, idx) : alvo;
}

/**
 * Resolve uma perna de câmera (alvo nomeado, sub-alvo "est#peca", multi-alvo ["e1","e2"],
 * "geral", região interna `regiao: {x,y,w,h}`, ou coordenadas livres) para a pose exata do
 * container `.cv-world`:
 *   translate3d(x, y, z) rotateX(rx) rotateY(ry) rotateZ(rz)
 */
export function resolverPoseCamera(perna = {}, contexto = {}) {
  const {
    estacoes = [],
    W = 1920,
    H = 1080,
    perspectiva = 1100,
    pecasPorEstacao = null,
  } = contexto;

  let rx = Number(perna.rx ?? 0);
  let ry = Number(perna.ry ?? 0);
  let rz = Number(perna.rz ?? 0);
  const dx = Number(perna.dx ?? 0);
  const dy = Number(perna.dy ?? 0);

  let zRel = 0;
  if (Number.isFinite(perna.z)) {
    zRel = Number(perna.z);
  } else if (Number.isFinite(perna.zoom)) {
    zRel = zoomParaZ(Number(perna.zoom), perspectiva);
  }

  // Modo 1: plano panorâmico automático ("geral")
  if (perna.alvo === "geral") {
    const lim = limitesDoMundo(estacoes);
    const vertical = H > W;
    const margemW = Number.isFinite(perna.margem) ? Number(perna.margem) : 0.84;
    const margemH = Number.isFinite(perna.margem) ? Number(perna.margem) : vertical ? 0.7 : 0.84;
    const dyPadrao = Number.isFinite(perna.dy) ? 0 : vertical ? -60 : 0;
    const fatorTilt = Math.max(0.76, Math.cos(Math.abs(rx) * DEG * 0.65));
    const escalaAuto = Math.min((W * margemW) / lim.spanW, (H * margemH * fatorTilt) / lim.spanH, 1);
    const zAuto = zoomParaZ(escalaAuto, perspectiva);
    const zFinal = Number.isFinite(perna.z)
      ? Number(perna.z)
      : Number.isFinite(perna.zoom)
        ? zoomParaZ(Number(perna.zoom), perspectiva)
        : zAuto;

    const vx = lim.midX - W / 2;
    const vy = lim.midY - H / 2;
    const vz = lim.avgZ;
    const rot = rotacionarVetor(vx, vy, vz, rx, ry, rz);

    return {
      x: +(-rot.x + dx).toFixed(2),
      y: +(-rot.y + dy + dyPadrao).toFixed(2),
      z: +(-rot.z + zFinal).toFixed(2),
      rx: +rx.toFixed(3),
      ry: +ry.toFixed(3),
      rz: +rz.toFixed(3),
      zEfetivo: +zFinal.toFixed(2),
    };
  }

  // Modo 1B: enquadramento multi-estação (`alvo: ["est-1", "est-2"]`)
  if (Array.isArray(perna.alvo) && perna.alvo.length > 0) {
    const subEstacoes = perna.alvo.map((rawId) => {
      const idBase = extrairIdEstacao(String(rawId));
      const est = estacoes.find((e) => e.id === idBase);
      if (!est) {
        const ids = estacoes.map((e) => e.id).join(", ");
        throw new Error(`canvas: alvo de câmera "${rawId}" não existe. Estações válidas: ${ids}`);
      }
      return est;
    });
    const lim = limitesDoMundo(subEstacoes);
    const vertical = H > W;
    const margemW = Number.isFinite(perna.margem) ? Number(perna.margem) : 0.86;
    const margemH = Number.isFinite(perna.margem) ? Number(perna.margem) : vertical ? 0.74 : 0.86;
    const fatorTilt = Math.max(0.76, Math.cos(Math.abs(rx) * DEG * 0.65));
    const escalaAuto = Math.min((W * margemW) / lim.spanW, (H * margemH * fatorTilt) / lim.spanH, 1.02);
    const zAuto = zoomParaZ(escalaAuto, perspectiva);
    const zFinal = Number.isFinite(perna.z)
      ? Number(perna.z)
      : Number.isFinite(perna.zoom)
        ? zoomParaZ(Number(perna.zoom), perspectiva)
        : zAuto;

    const vx = lim.midX - W / 2;
    const vy = lim.midY - H / 2;
    const vz = lim.avgZ;
    const rot = rotacionarVetor(vx, vy, vz, rx, ry, rz);

    return {
      x: +(-rot.x + dx).toFixed(2),
      y: +(-rot.y + dy).toFixed(2),
      z: +(-rot.z + zFinal).toFixed(2),
      rx: +rx.toFixed(3),
      ry: +ry.toFixed(3),
      rz: +rz.toFixed(3),
      zEfetivo: +zFinal.toFixed(2),
    };
  }

  // Modo 2: mira em uma estação pelo id (com suporte a sub-alvo "est#peca", `regiao` e `alinhar`)
  if (typeof perna.alvo === "string" && perna.alvo.length > 0) {
    const hashIdx = perna.alvo.indexOf("#");
    const estId = hashIdx >= 0 ? perna.alvo.slice(0, hashIdx) : perna.alvo;
    const pecaId = hashIdx >= 0 ? perna.alvo.slice(hashIdx + 1) : null;

    const alvoEst = estacoes.find((e) => e.id === estId);
    if (!alvoEst) {
      const ids = estacoes.map((e) => e.id).join(", ");
      throw new Error(`canvas: alvo de câmera "${perna.alvo}" não existe. Estações válidas: ${ids}`);
    }
    const c = caixaEstacao(alvoEst);

    // Alinhamento automático paralelo a estações inclinadas em 3D (`alinhar: true`)
    if (perna.alinhar) {
      if (!Number.isFinite(perna.rx)) rx = -c.rx;
      if (!Number.isFinite(perna.ry)) ry = -c.ry;
      if (!Number.isFinite(perna.rz)) rz = -c.rz;
    }

    let alvoCx = c.cx;
    let alvoCy = c.cy;
    let alvoCz = c.z;
    let alvoW = c.w;
    let alvoH = c.h;
    let ehCloseUp = false;

    if (pecaId) {
      const mapaEst = pecasPorEstacao?.get(estId);
      const pb = mapaEst?.get(pecaId);
      if (!pb) {
        const disponiveis = mapaEst ? [...mapaEst.keys()].join(", ") : "(nenhuma peça com id)";
        throw new Error(
          `canvas: sub-alvo "${perna.alvo}" não encontrado na estação "${estId}". Peças com id: ${disponiveis}`,
        );
      }
      alvoCx = c.x + pb.x + pb.w / 2;
      alvoCy = c.y + pb.y + pb.h / 2;
      alvoCz = c.z + (pb.z ?? 0);
      alvoW = Math.max(120, pb.w);
      alvoH = Math.max(80, pb.h);
      ehCloseUp = true;
    } else if (perna.regiao && typeof perna.regiao === "object") {
      const rg = perna.regiao;
      const rgW = Math.max(100, Number(rg.w ?? c.w * 0.5));
      const rgH = Math.max(80, Number(rg.h ?? c.h * 0.5));
      const rgX = Number(rg.x ?? (c.w - rgW) / 2);
      const rgY = Number(rg.y ?? (c.h - rgH) / 2);
      alvoCx = c.x + rgX + rgW / 2;
      alvoCy = c.y + rgY + rgH / 2;
      alvoCz = c.z + Number(rg.z ?? 0);
      alvoW = rgW;
      alvoH = rgH;
      ehCloseUp = true;
    }

    let zAlvo = zRel;
    if (!Number.isFinite(perna.z) && !Number.isFinite(perna.zoom)) {
      const margem = Number.isFinite(perna.margem) ? Number(perna.margem) : ehCloseUp ? 0.78 : 0.88;
      const maxEscala = ehCloseUp ? 2.1 : 1;
      const fit = Math.min((W * margem) / alvoW, (H * margem) / alvoH, maxEscala);
      if (ehCloseUp || fit < 0.99) {
        zAlvo = Math.min(perspectiva * 0.56, zoomParaZ(fit, perspectiva));
      }
    }

    const vx = alvoCx - W / 2;
    const vy = alvoCy - H / 2;
    const vz = alvoCz;
    const rot = rotacionarVetor(vx, vy, vz, rx, ry, rz);

    return {
      x: +(-rot.x + dx).toFixed(2),
      y: +(-rot.y + dy).toFixed(2),
      z: +(-rot.z + zAlvo).toFixed(2),
      rx: +rx.toFixed(3),
      ry: +ry.toFixed(3),
      rz: +rz.toFixed(3),
      zEfetivo: +zAlvo.toFixed(2),
    };
  }

  // Modo 3: coordenadas manuais diretas no espaço do mundo (x, y = ponto do mundo a centralizar)
  const mundoX = Number.isFinite(perna.x) ? Number(perna.x) : W / 2;
  const mundoY = Number.isFinite(perna.y) ? Number(perna.y) : H / 2;
  const vx = mundoX - W / 2;
  const vy = mundoY - H / 2;
  const rot = rotacionarVetor(vx, vy, 0, rx, ry, rz);

  return {
    x: +(-rot.x + dx).toFixed(2),
    y: +(-rot.y + dy).toFixed(2),
    z: +(-rot.z + zRel).toFixed(2),
    rx: +rx.toFixed(3),
    ry: +ry.toFixed(3),
    rz: +rz.toFixed(3),
    zEfetivo: +zRel.toFixed(2),
  };
}

/**
 * Verifica se alguma perna da câmera ultrapassa o orçamento seguro do eixo Z
 * (evita elementos explodindo na tela ou invertendo atrás da lente).
 */
export function verificarOrcamentoZ(poses = [], perspectiva = 1100) {
  const limite = perspectiva * 0.62;
  const avisos = [];
  poses.forEach((p, i) => {
    if (p.zEfetivo > limite) {
      avisos.push(
        `perna ${i + 1}: z efetivo (${p.zEfetivo}px) excede 62% da perspectiva (${perspectiva}px) — risco de distorção extrema ou inversão`,
      );
    }
  });
  return avisos;
}

/**
 * Calcula ponto de ancoragem na borda de uma estação para conectores SVG.
 */
function pontoAncora(est, lado, afastamento = 20) {
  if (lado === "esq") return { x: est.x - afastamento, y: est.cy, dir: { x: -1, y: 0 } };
  if (lado === "dir") return { x: est.x + est.w + afastamento, y: est.cy, dir: { x: 1, y: 0 } };
  if (lado === "topo") return { x: est.cx, y: est.y - afastamento, dir: { x: 0, y: -1 } };
  if (lado === "base") return { x: est.cx, y: est.y + est.h + afastamento, dir: { x: 0, y: 1 } };
  return { x: est.cx, y: est.cy, dir: { x: 0, y: 0 } };
}

/**
 * Gera o path SVG (`d`) e pontos extremos de um conector entre duas estações.
 * Suporta estilos: "curva" (Bézier cúbica), "reto" e "ortogonal".
 */
export function gerarPathConector(conector, estacoes = []) {
  const estA = estacoes.find((e) => e.id === conector.de);
  const estB = estacoes.find((e) => e.id === conector.para);
  if (!estA) {
    throw new Error(`canvas conector: estação de origem "${conector.de}" não existe`);
  }
  if (!estB) {
    throw new Error(`canvas conector: estação de destino "${conector.para}" não existe`);
  }

  const a = caixaEstacao(estA);
  const b = caixaEstacao(estB);
  const gapPadrao = Number.isFinite(conector.afastamento) ? Number(conector.afastamento) : null;
  const gapA = gapPadrao ?? (estA.moldura ? 34 : 22);
  const gapB = gapPadrao ?? (estB.moldura ? 34 : 22);

  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;
  const horizontal = Math.abs(dx) >= Math.abs(dy);

  const ladoA =
    conector.ancoraDe ||
    (horizontal ? (dx >= 0 ? "dir" : "esq") : dy >= 0 ? "base" : "topo");
  const ladoB =
    conector.ancoraPara ||
    (horizontal ? (dx >= 0 ? "esq" : "dir") : dy >= 0 ? "topo" : "base");

  const p1 = pontoAncora(a, ladoA, gapA);
  const p2 = pontoAncora(b, ladoB, gapB);
  const estilo = conector.estilo || "curva";

  let d;
  let chegadaDx = p2.x - p1.x;
  let chegadaDy = p2.y - p1.y;
  let curva;

  if (estilo === "reto") {
    d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    curva = { tipo: "poly", pontos: [[p1.x, p1.y], [p2.x, p2.y]] };
  } else if (estilo === "ortogonal") {
    if (horizontal) {
      if (Math.abs(p2.y - p1.y) < 40) {
        const yMed = +((p1.y + p2.y) / 2).toFixed(1);
        d = `M ${p1.x.toFixed(1)} ${yMed} L ${p2.x.toFixed(1)} ${yMed}`;
        curva = { tipo: "poly", pontos: [[p1.x, yMed], [p2.x, yMed]] };
        chegadaDx = p2.x - p1.x;
        chegadaDy = 0;
      } else {
        const mx = (p1.x + p2.x) / 2;
        d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${mx.toFixed(1)} ${p1.y.toFixed(1)} L ${mx.toFixed(1)} ${p2.y.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
        curva = { tipo: "poly", pontos: [[p1.x, p1.y], [mx, p1.y], [mx, p2.y], [p2.x, p2.y]] };
        chegadaDx = p2.x - mx;
        chegadaDy = 0;
      }
    } else if (Math.abs(p2.x - p1.x) < 40) {
      const xMed = +((p1.x + p2.x) / 2).toFixed(1);
      d = `M ${xMed} ${p1.y.toFixed(1)} L ${xMed} ${p2.y.toFixed(1)}`;
      curva = { tipo: "poly", pontos: [[xMed, p1.y], [xMed, p2.y]] };
      chegadaDx = 0;
      chegadaDy = p2.y - p1.y;
    } else {
      const my = (p1.y + p2.y) / 2;
      d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} L ${p1.x.toFixed(1)} ${my.toFixed(1)} L ${p2.x.toFixed(1)} ${my.toFixed(1)} L ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
      curva = { tipo: "poly", pontos: [[p1.x, p1.y], [p1.x, my], [p2.x, my], [p2.x, p2.y]] };
      chegadaDx = 0;
      chegadaDy = p2.y - my;
    }
  } else {
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const alca = Math.max(80, Math.min(420, dist * 0.42));
    const c1x = p1.x + p1.dir.x * alca;
    const c1y = p1.y + p1.dir.y * alca;
    const c2x = p2.x + p2.dir.x * alca;
    const c2y = p2.y + p2.dir.y * alca;
    d = `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    curva = {
      tipo: "cubic",
      pontos: [
        [+p1.x.toFixed(1), +p1.y.toFixed(1)],
        [+c1x.toFixed(1), +c1y.toFixed(1)],
        [+c2x.toFixed(1), +c2y.toFixed(1)],
        [+p2.x.toFixed(1), +p2.y.toFixed(1)],
      ],
    };
    chegadaDx = p2.x - c2x;
    chegadaDy = p2.y - c2y;
  }

  const anguloFim = +((Math.atan2(chegadaDy, chegadaDx) * 180) / Math.PI).toFixed(2);

  return {
    de: conector.de,
    para: conector.para,
    d,
    p1,
    p2,
    curva,
    anguloFim,
    estilo,
    z: Math.round((a.z + b.z) / 2) - 8,
  };
}

/**
 * Avalia um ponto (x, y) exato ao longo de um conector para u ∈ [0, 1].
 * 100% determinístico e independente do DOM (para partículas/cometas e câmera `seguir` seek-safe).
 */
export function amostrarConector(curva, uBruto) {
  const u = Math.max(0, Math.min(1, Number(uBruto) || 0));
  if (!curva || !Array.isArray(curva.pontos) || curva.pontos.length < 2) {
    return { x: 0, y: 0 };
  }

  if (curva.tipo === "cubic" && curva.pontos.length === 4) {
    const [p0, p1, p2, p3] = curva.pontos;
    const inv = 1 - u;
    const inv2 = inv * inv;
    const u2 = u * u;
    const x = inv2 * inv * p0[0] + 3 * inv2 * u * p1[0] + 3 * inv * u2 * p2[0] + u2 * u * p3[0];
    const y = inv2 * inv * p0[1] + 3 * inv2 * u * p1[1] + 3 * inv * u2 * p2[1] + u2 * u * p3[1];
    return { x: +x.toFixed(2), y: +y.toFixed(2) };
  }

  const pts = curva.pontos;
  const lens = [];
  let total = 0;
  for (let i = 1; i < pts.length; i += 1) {
    const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    lens.push(seg);
    total += seg;
  }
  if (total <= 0) return { x: pts[0][0], y: pts[0][1] };
  const alvo = u * total;
  let acc = 0;
  for (let i = 0; i < lens.length; i += 1) {
    const seg = lens[i];
    if (acc + seg >= alvo || i === lens.length - 1) {
      const f = seg > 0 ? Math.max(0, Math.min(1, (alvo - acc) / seg)) : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return {
        x: +(a[0] + (b[0] - a[0]) * f).toFixed(2),
        y: +(a[1] + (b[1] - a[1]) * f).toFixed(2),
      };
    }
    acc += seg;
  }
  const fim = pts[pts.length - 1];
  return { x: fim[0], y: fim[1] };
}

/**
 * Calcula posições automáticas (x, y, z) para estações quando `layout` é declarado:
 * - "grade": grade serpentina limpa
 * - "trilha": linha narrativa horizontal (16:9) ou vertical (9:16) com onda suave
 * - "espiral": estação central + órbita expansiva em profundidade
 * - "hub": estação central + anéis radiais simétricos
 * - "arvore": árvore hierárquica sem sobreposição (usa `est.pai` ou binária automática)
 * - "corredor-z": túnel em profundidade no eixo Z com paralaxe alternada
 * Qualquer estação que já declare x, y ou z manualmente preserva seu valor exato.
 */
export function aplicarLayoutEstacoes(estacoes = [], layout = null, formato = "16:9") {
  if (!layout || !estacoes.length) return estacoes;

  const cfg = typeof layout === "string" ? { tipo: layout } : { tipo: "grade", ...layout };
  const tipo = cfg.tipo || "grade";
  const validos = ["grade", "trilha", "espiral", "hub", "arvore", "corredor-z"];
  if (!validos.includes(tipo)) {
    throw new Error(`canvas: layout "${tipo}" inválido — use ${validos.map((v) => `"${v}"`).join(", ")}`);
  }

  const vertical = formato === "9:16";
  const maxW = Math.max(...estacoes.map((e) => Number(e.w ?? 960)));
  const maxH = Math.max(...estacoes.map((e) => Number(e.h ?? 560)));
  const gapX = Number.isFinite(cfg.gapX) ? Number(cfg.gapX) : vertical ? 360 : 500;
  const gapY = Number.isFinite(cfg.gapY) ? Number(cfg.gapY) : vertical ? 440 : 380;
  const zOnda = Array.isArray(cfg.zCiclo) && cfg.zCiclo.length ? cfg.zCiclo : [0, -90, 60, -50];
  const passoX = maxW + gapX;
  const passoY = maxH + gapY;

  if (tipo === "grade") {
    const colunas =
      Number.isFinite(cfg.colunas) && cfg.colunas >= 1
        ? Math.round(cfg.colunas)
        : vertical
          ? Math.min(2, estacoes.length)
          : estacoes.length <= 4
            ? 2
            : Math.min(3, Math.ceil(Math.sqrt(estacoes.length)));
    const serpentina = cfg.serpentina !== false;

    return estacoes.map((est, i) => {
      const linha = Math.floor(i / colunas);
      const colBruta = i % colunas;
      const col = serpentina && linha % 2 === 1 ? colunas - 1 - colBruta : colBruta;
      const calcX = Math.round(120 + col * passoX);
      const calcY = Math.round(100 + linha * passoY);
      const calcZ = zOnda[i % zOnda.length];
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : calcX,
        y: Number.isFinite(est.y) ? est.y : calcY,
        z: Number.isFinite(est.z) ? est.z : calcZ,
      };
    });
  }

  if (tipo === "trilha") {
    const amplitude = Number.isFinite(cfg.amplitude) ? Number(cfg.amplitude) : vertical ? 260 : 240;
    return estacoes.map((est, i) => {
      const onda = Math.sin(i * 1.15) * amplitude;
      const calcX = vertical ? Math.round(60 + onda) : Math.round(120 + i * passoX);
      const calcY = vertical ? Math.round(160 + i * passoY) : Math.round(220 + onda);
      const calcZ = zOnda[i % zOnda.length];
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : calcX,
        y: Number.isFinite(est.y) ? est.y : calcY,
        z: Number.isFinite(est.z) ? est.z : calcZ,
      };
    });
  }

  if (tipo === "hub") {
    const raioX = Number.isFinite(cfg.raioX) ? Number(cfg.raioX) : passoX * 1.05;
    const raioY = Number.isFinite(cfg.raioY) ? Number(cfg.raioY) : passoY * 1.05;
    const porAnel = Number.isFinite(cfg.porAnel) && cfg.porAnel >= 2 ? Math.round(cfg.porAnel) : 6;
    const zAnel = Number.isFinite(cfg.zAnel) ? Number(cfg.zAnel) : -85;
    const anguloInicio = Number.isFinite(cfg.anguloInicio) ? Number(cfg.anguloInicio) * DEG : -Math.PI / 2;

    return estacoes.map((est, i) => {
      if (i === 0) {
        return {
          ...est,
          x: Number.isFinite(est.x) ? est.x : 120,
          y: Number.isFinite(est.y) ? est.y : 120,
          z: Number.isFinite(est.z) ? est.z : 0,
        };
      }
      const idx = i - 1;
      const anel = Math.floor(idx / porAnel);
      const restantes = estacoes.length - 1 - anel * porAnel;
      const totalNoAnel = Math.min(porAnel, restantes);
      const posNoAnel = idx % porAnel;
      const ang = anguloInicio + (posNoAnel * Math.PI * 2) / Math.max(1, totalNoAnel);
      const escalaAnel = 1 + anel * 0.9;
      const calcX = Math.round(120 + Math.cos(ang) * raioX * escalaAnel);
      const calcY = Math.round(120 + Math.sin(ang) * raioY * escalaAnel);
      const calcZ = Math.round((anel + 1) * zAnel);
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : calcX,
        y: Number.isFinite(est.y) ? est.y : calcY,
        z: Number.isFinite(est.z) ? est.z : calcZ,
      };
    });
  }

  if (tipo === "arvore") {
    const idsSet = new Set(estacoes.map((e) => e.id));
    const temPaiExplicito = estacoes.some((e) => e.pai && idsSet.has(e.pai));
    const filhos = new Map(estacoes.map((e) => [e.id, []]));
    const raizes = [];

    estacoes.forEach((est, i) => {
      let paiId = null;
      if (temPaiExplicito) {
        if (est.pai && idsSet.has(est.pai) && est.pai !== est.id) paiId = est.pai;
      } else if (i > 0) {
        paiId = estacoes[Math.floor((i - 1) / 2)].id;
      }
      if (paiId) filhos.get(paiId).push(est.id);
      else raizes.push(est.id);
    });
    if (!raizes.length) raizes.push(estacoes[0].id);

    const direcao = cfg.direcao || "vertical";
    const zNivel = Number.isFinite(cfg.zNivel) ? Number(cfg.zNivel) : -45;
    const pos = new Map();
    const visitados = new Set();
    let folhaCursor = 0;

    function posicionar(id, nivel) {
      if (visitados.has(id)) return { slot: folhaCursor, nivel };
      visitados.add(id);
      const lista = (filhos.get(id) || []).filter((cid) => !visitados.has(cid));
      let slot;
      if (!lista.length) {
        slot = folhaCursor;
        folhaCursor += 1;
      } else {
        const sub = lista.map((cid) => posicionar(cid, nivel + 1));
        slot = (sub[0].slot + sub[sub.length - 1].slot) / 2;
      }
      pos.set(id, { slot, nivel });
      return { slot, nivel };
    }

    for (const r of raizes) posicionar(r, 0);
    for (const est of estacoes) {
      if (!visitados.has(est.id)) posicionar(est.id, 0);
    }

    return estacoes.map((est) => {
      const p = pos.get(est.id) || { slot: 0, nivel: 0 };
      const calcX = direcao === "horizontal"
        ? Math.round(120 + p.nivel * passoX)
        : Math.round(120 + p.slot * passoX);
      const calcY = direcao === "horizontal"
        ? Math.round(100 + p.slot * passoY)
        : Math.round(100 + p.nivel * passoY);
      const calcZ = Math.round(p.nivel * zNivel);
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : calcX,
        y: Number.isFinite(est.y) ? est.y : calcY,
        z: Number.isFinite(est.z) ? est.z : calcZ,
      };
    });
  }

  if (tipo === "corredor-z") {
    const passoZ = Number.isFinite(cfg.passoZ) ? Number(cfg.passoZ) : -720;
    const offsetX = Number.isFinite(cfg.offsetX) ? Number(cfg.offsetX) : vertical ? 90 : 190;
    const offsetY = Number.isFinite(cfg.offsetY) ? Number(cfg.offsetY) : vertical ? 140 : 70;
    return estacoes.map((est, i) => {
      const sinal = i === 0 ? 0 : i % 2 === 1 ? 1 : -1;
      const calcX = Math.round(120 + sinal * offsetX);
      const calcY = Math.round(120 + (i === 0 ? 0 : ((i % 3) - 1) * offsetY));
      const calcZ = Math.round(i * passoZ);
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : calcX,
        y: Number.isFinite(est.y) ? est.y : calcY,
        z: Number.isFinite(est.z) ? est.z : calcZ,
      };
    });
  }

  // "espiral": estação 0 no centro, estações seguintes orbitando para fora com espaçamento garantido
  const raioBaseX = Number.isFinite(cfg.raioX) ? Number(cfg.raioX) : passoX * 0.96;
  const raioBaseY = Number.isFinite(cfg.raioY) ? Number(cfg.raioY) : passoY * 0.96;
  const angPasso = Number.isFinite(cfg.anguloPasso) ? Number(cfg.anguloPasso) * DEG : Math.PI * 0.56;
  const zPasso = Number.isFinite(cfg.zPasso) ? Number(cfg.zPasso) : -35;

  return estacoes.map((est, i) => {
    if (i === 0) {
      return {
        ...est,
        x: Number.isFinite(est.x) ? est.x : 120,
        y: Number.isFinite(est.y) ? est.y : 120,
        z: Number.isFinite(est.z) ? est.z : 0,
      };
    }
    const ang = (i - 1) * angPasso - Math.PI * 0.15;
    const fator = 1 + Math.floor((i - 1) / 4) * 0.85 + ((i - 1) % 4) * 0.14;
    const calcX = Math.round(120 + Math.cos(ang) * raioBaseX * fator);
    const calcY = Math.round(120 + Math.sin(ang) * raioBaseY * fator);
    const calcZ = Math.max(-220, Math.round(i * zPasso));
    return {
      ...est,
      x: Number.isFinite(est.x) ? est.x : calcX,
      y: Number.isFinite(est.y) ? est.y : calcY,
      z: Number.isFinite(est.z) ? est.z : calcZ,
    };
  });
}

/**
 * Gera conectores automáticos entre estações quando `conectores: "auto"`
 * (ou `{ modo: "auto", estilo?, cor?, dur?, pulso? }`), respeitando topologia
 * de `hub` (raios do centro) e `arvore` (pai → filho), sincronizando `at` com
 * a perna de câmera que viaja até a estação destino.
 */
export function gerarConectoresAuto(estacoes = [], conectoresCfg = [], pernasCamera = [], layout = null) {
  if (Array.isArray(conectoresCfg)) return conectoresCfg;
  const ehAuto =
    conectoresCfg === "auto" ||
    conectoresCfg === true ||
    (conectoresCfg && typeof conectoresCfg === "object" && conectoresCfg.modo === "auto");
  if (!ehAuto || estacoes.length < 2) return [];

  const opts = typeof conectoresCfg === "object" && conectoresCfg !== null ? conectoresCfg : {};
  const layoutTipo = typeof layout === "string" ? layout : layout?.tipo || null;
  const durPadrao = Number.isFinite(opts.dur) ? Number(opts.dur) : 0.95;

  const pares = [];
  if (layoutTipo === "hub") {
    for (let i = 1; i < estacoes.length; i += 1) {
      pares.push([estacoes[0], estacoes[i]]);
    }
  } else if (layoutTipo === "arvore") {
    const porId = new Map(estacoes.map((e) => [e.id, e]));
    const temPai = estacoes.some((e) => e.pai && porId.has(e.pai));
    estacoes.forEach((est, i) => {
      if (temPai) {
        if (est.pai && porId.has(est.pai) && est.pai !== est.id) {
          pares.push([porId.get(est.pai), est]);
        }
      } else if (i > 0) {
        pares.push([estacoes[Math.floor((i - 1) / 2)], est]);
      }
    });
  } else {
    for (let i = 0; i < estacoes.length - 1; i += 1) {
      pares.push([estacoes[i], estacoes[i + 1]]);
    }
  }

  return pares.map(([estA, estB], i) => {
    const a = caixaEstacao(estA);
    const b = caixaEstacao(estB);
    const pernaDestino = (pernasCamera || []).find((p, idx) => {
      if (idx <= 0 || !p) return false;
      if (Array.isArray(p.alvo)) return p.alvo.some((x) => extrairIdEstacao(String(x)) === b.id);
      return extrairIdEstacao(p.alvo) === b.id;
    });
    const atAuto =
      pernaDestino && Number.isFinite(pernaDestino.at)
        ? Math.max(0, +(Number(pernaDestino.at) - 0.1).toFixed(2))
        : +(1.2 + i * 3.2).toFixed(2);

    const quaseVertical = Math.abs(b.cx - a.cx) < 120 && Math.abs(b.cy - a.cy) > 200;
    const estiloAuto =
      opts.estilo ||
      (layoutTipo === "arvore"
        ? "ortogonal"
        : layoutTipo === "corredor-z"
          ? "reto"
          : layoutTipo === "grade" && quaseVertical
            ? "ortogonal"
            : "curva");

    return {
      de: a.id,
      para: b.id,
      estilo: estiloAuto,
      cor: opts.cor,
      grossura: opts.grossura,
      seta: opts.seta,
      trilha: opts.trilha,
      pulso: opts.pulso,
      at: atAuto,
      dur: durPadrao,
    };
  });
}

/**
 * Expande macros declarativos de câmera:
 * - "mergulho", "sobrevoo", "revelacao", "orbita" (v2.1)
 * - "salto" (arco parabólico em Z com recuo e mergulho)
 * - "trilha" (acompanha a curva do conector entre a estação anterior e o destino)
 */
export function expandirMacrosCamera(pernas = [], contexto = {}) {
  const { estacoes = [] } = contexto;
  const saida = [];

  const centroDe = (alvo) => {
    if (!alvo || alvo === "geral" || Array.isArray(alvo)) return null;
    const e = estacoes.find((item) => item.id === extrairIdEstacao(alvo));
    return e ? caixaEstacao(e) : null;
  };

  for (let i = 0; i < pernas.length; i += 1) {
    const p = pernas[i];
    if (!p || !p.estilo) {
      saida.push(p);
      continue;
    }

    const estilo = p.estilo;
    const at = Number.isFinite(p.at) ? Number(p.at) : i === 0 ? 0 : i * 3;
    const durTotal = Number.isFinite(p.dur) ? Math.max(0.3, Number(p.dur)) : 1.75;
    const fracaoVoo = Number.isFinite(p.fracaoVoo) ? Math.max(0.35, Math.min(0.8, Number(p.fracaoVoo))) : 0.62;
    const durVoo = +(durTotal * fracaoVoo).toFixed(2);
    const durPouso = +Math.max(0.2, durTotal - durVoo).toFixed(2);
    const zoomBase = Number.isFinite(p.zoom) ? Number(p.zoom) : undefined;
    const incl = Number.isFinite(p.inclinacao) ? Number(p.inclinacao) : 1;

    const {
      estilo: _e,
      inclinacao: _i,
      fracaoVoo: _f,
      anguloOrbita: _a,
      ...base
    } = p;

    if (estilo === "mergulho") {
      if (saida.length === 0) {
        const inicio = Math.max(0.12, at || 0.2);
        const rxIni = Number.isFinite(p.rx) ? Number(p.rx) : +(14 * incl).toFixed(2);
        const ryIni = Number.isFinite(p.ry) ? Number(p.ry) : +(-8 * incl).toFixed(2);
        const zoomIni = zoomBase ? +(zoomBase * 1.04).toFixed(3) : 1.04;
        saida.push({ ...base, rx: rxIni, ry: ryIni, zoom: zoomIni, at: 0, dur: 0, blur: false });
        saida.push({
          ...base,
          rx: 0,
          ry: 0,
          zoom: zoomBase ?? 1.01,
          at: inicio,
          dur: durTotal,
          ease: p.ease || "power4.out",
          blur: p.blur ?? false,
        });
      } else {
        const rxChegada = Number.isFinite(p.rx) ? Number(p.rx) : +(12 * incl).toFixed(2);
        const ryChegada = Number.isFinite(p.ry) ? Number(p.ry) : +(-6 * incl).toFixed(2);
        saida.push({
          ...base,
          rx: rxChegada,
          ry: ryChegada,
          zoom: zoomBase ? +(zoomBase * 1.03).toFixed(3) : 1.03,
          at,
          dur: durVoo,
          ease: p.ease || "power2.inOut",
          blur: p.blur ?? true,
        });
        saida.push({
          ...base,
          rx: 0,
          ry: 0,
          zoom: zoomBase ?? 1.0,
          at: +(at + durVoo + 0.04).toFixed(2),
          dur: durPouso,
          ease: "power2.out",
          blur: false,
        });
      }
      continue;
    }

    if (estilo === "sobrevoo") {
      const ant = saida.length > 0 ? centroDe(saida[saida.length - 1].alvo) : null;
      const prox = centroDe(p.alvo);
      const dirX = ant && prox ? Math.sign(prox.cx - ant.cx) : 1;
      const rxBanco = Number.isFinite(p.rx) ? Number(p.rx) : +(9 * incl).toFixed(2);
      const ryBanco = Number.isFinite(p.ry) ? Number(p.ry) : +((-6 * (dirX || 1)) * incl).toFixed(2);
      if (saida.length === 0) {
        const inicio = Math.max(0.12, at || 0.2);
        saida.push({ ...base, rx: rxBanco, ry: ryBanco, zoom: zoomBase ?? 1.0, at: 0, dur: 0, blur: false });
        saida.push({
          ...base,
          rx: 0,
          ry: 0,
          zoom: zoomBase ?? 1.0,
          at: inicio,
          dur: durTotal,
          ease: p.ease || "power2.out",
          blur: false,
        });
      } else {
        saida.push({
          ...base,
          rx: rxBanco,
          ry: ryBanco,
          zoom: zoomBase ?? 1.0,
          at,
          dur: durVoo,
          ease: p.ease || "power2.inOut",
          blur: p.blur ?? true,
        });
        saida.push({
          ...base,
          rx: 0,
          ry: 0,
          zoom: zoomBase ?? 1.0,
          at: +(at + durVoo + 0.04).toFixed(2),
          dur: durPouso,
          ease: "power2.out",
          blur: false,
        });
      }
      continue;
    }

    if (estilo === "revelacao") {
      const rxFim = Number.isFinite(p.rx) ? Number(p.rx) : p.alvo === "geral" ? +(14 * incl).toFixed(2) : 0;
      const ryFim = Number.isFinite(p.ry) ? Number(p.ry) : 0;
      if (saida.length === 0) {
        saida.push({
          ...base,
          rx: +(rxFim + 8 * incl).toFixed(2),
          ry: ryFim,
          zoom: zoomBase ? +(zoomBase * 1.24).toFixed(3) : 1.24,
          at: 0,
          dur: 0,
          blur: false,
        });
      }
      saida.push({
        ...base,
        rx: rxFim,
        ry: ryFim,
        zoom: zoomBase,
        foco: p.foco ?? (p.alvo === "geral" ? "todos" : undefined),
        at: saida.length === 1 && at === 0 ? 0.15 : at,
        dur: durTotal,
        ease: p.ease || "power2.inOut",
        blur: p.blur ?? true,
      });
      continue;
    }

    if (estilo === "orbita") {
      const ang = Number.isFinite(p.anguloOrbita) ? Number(p.anguloOrbita) : +(9 * incl).toFixed(2);
      const rxOrb = Number.isFinite(p.rx) ? Number(p.rx) : +(6 * incl).toFixed(2);
      const durChegada = saida.length === 0 ? 0 : +(durTotal * 0.48).toFixed(2);
      const durArco = +Math.max(0.4, durTotal - durChegada).toFixed(2);

      if (saida.length === 0) {
        saida.push({ ...base, rx: rxOrb, ry: -ang, zoom: zoomBase ?? 1.02, at: 0, dur: 0, blur: false });
        saida.push({
          ...base,
          rx: +(rxOrb * 0.4).toFixed(2),
          ry: ang,
          zoom: zoomBase ?? 1.02,
          at: Math.max(0.1, at),
          dur: durTotal,
          ease: p.ease || "sine.inOut",
          blur: false,
        });
      } else {
        saida.push({
          ...base,
          rx: rxOrb,
          ry: -ang,
          zoom: zoomBase ?? 1.02,
          at,
          dur: durChegada,
          ease: "power2.inOut",
          blur: p.blur ?? true,
        });
        saida.push({
          ...base,
          rx: 0,
          ry: 0,
          zoom: zoomBase ?? 1.02,
          at: +(at + durChegada + 0.04).toFixed(2),
          dur: durArco,
          ease: p.ease || "sine.inOut",
          blur: false,
        });
      }
      continue;
    }

    if (estilo === "salto") {
      const arco = Number.isFinite(p.arco) ? Number(p.arco) : Math.round(-340 * incl);
      saida.push({
        ...base,
        arco,
        at,
        dur: durTotal,
        ease: p.ease || "power2.inOut",
        blur: p.blur ?? true,
      });
      continue;
    }

    if (estilo === "trilha") {
      saida.push({
        ...base,
        seguir: p.seguir ?? "auto",
        at,
        dur: durTotal,
        ease: p.ease || "power2.inOut",
        blur: p.blur ?? true,
      });
      continue;
    }

    throw new Error(
      `canvas: estilo de câmera "${estilo}" inválido — use "mergulho", "sobrevoo", "revelacao", "orbita", "salto" ou "trilha"`,
    );
  }

  return saida;
}

/**
 * Gera um roteiro de câmera automático (`camera: "auto"` ou `{ modo: "auto", incluirGeral?, estilo? }`)
 * percorrendo todas as estações na ordem e fechando no plano panorâmico `"geral"`.
 */
export function gerarCameraAuto(estacoes = [], cameraCfg = [], durCena = 15) {
  if (Array.isArray(cameraCfg)) {
    return cameraCfg.length > 0
      ? cameraCfg
      : estacoes.length
        ? [{ alvo: estacoes[0].id, at: 0, dur: 0 }]
        : [];
  }
  const ehAuto =
    cameraCfg === "auto" ||
    cameraCfg === true ||
    (cameraCfg && typeof cameraCfg === "object" && cameraCfg.modo === "auto");
  if (!ehAuto || !estacoes.length) {
    return estacoes.length ? [{ alvo: estacoes[0].id, at: 0, dur: 0 }] : [];
  }

  const opts = typeof cameraCfg === "object" && cameraCfg !== null ? cameraCfg : {};
  const incluirGeral = opts.incluirGeral !== false && estacoes.length > 1;
  const totalSlots = estacoes.length + (incluirGeral ? 1 : 0);
  const durTotal = Number(durCena) > 0 ? Number(durCena) : totalSlots * 3.5;
  const passo = Math.max(1.8, durTotal / totalSlots);

  const pernas = estacoes.map((est, i) => {
    if (i === 0) {
      return {
        alvo: est.id,
        estilo: opts.estiloInicio || "mergulho",
        at: 0.25,
        dur: +Math.min(1.15, Math.max(0.55, passo * 0.36)).toFixed(2),
      };
    }
    const at = +(i * passo).toFixed(2);
    const durVoo = +Math.min(2.05, Math.max(1.0, passo * 0.54)).toFixed(2);
    const estiloAuto = opts.estilo || (i % 3 === 2 ? "orbita" : "sobrevoo");
    return { alvo: est.id, estilo: estiloAuto, at, dur: durVoo };
  });

  if (incluirGeral) {
    const ultimoAt = pernas[pernas.length - 1];
    const fimUltimo = (ultimoAt.at || 0) + (ultimoAt.dur || 1.5);
    const atGeral = +Math.max(fimUltimo + 0.6, durTotal - 2.6).toFixed(2);
    pernas.push({ alvo: "geral", estilo: "revelacao", at: atGeral, dur: 1.6 });
  }

  return pernas;
}

function pernaMiraEstacao(perna, estId) {
  if (!perna) return false;
  if (Array.isArray(perna.alvo)) {
    return perna.alvo.some((x) => extrairIdEstacao(String(x)) === estId);
  }
  return extrairIdEstacao(perna.alvo) === estId;
}

/**
 * Calcula instantes de chegada (`chegada`), pouso (`pouso`) e partida (`saida`) da câmera em cada estação.
 * Usado para resolver `tempoRelativo` e expressões `@chegada+0.3`, `@pouso+0.2`, `@saida-0.3` e `=abs`.
 */
export function mapearTemposEstacoes(estacoes = [], pernas = [], durCena = null) {
  const mapa = new Map();
  const durFallback = Number.isFinite(Number(durCena)) && Number(durCena) > 0 ? Number(durCena) : null;

  for (const est of estacoes) {
    let idxChegada = -1;
    let info = null;
    for (let i = 0; i < pernas.length; i += 1) {
      const p = pernas[i];
      if (!pernaMiraEstacao(p, est.id)) continue;
      const at = Number.isFinite(p._at) ? Number(p._at) : Number.isFinite(p.at) ? Number(p.at) : i === 0 ? 0 : i * 3;
      const dur = Number.isFinite(p.dur) ? Math.max(0, Number(p.dur)) : i === 0 ? 0 : 1.15;
      idxChegada = i;
      info = { chegada: +at.toFixed(2), pouso: +(at + dur).toFixed(2) };
      break;
    }

    if (!info) {
      mapa.set(est.id, {
        chegada: 0,
        pouso: 0,
        saida: durFallback != null ? +durFallback.toFixed(2) : 3,
      });
      continue;
    }

    let saida = null;
    for (let j = idxChegada + 1; j < pernas.length; j += 1) {
      const p = pernas[j];
      if (!p || pernaMiraEstacao(p, est.id)) continue;
      const atSai = Number.isFinite(p._at) ? Number(p._at) : Number.isFinite(p.at) ? Number(p.at) : j * 3;
      if (atSai >= info.chegada) {
        saida = +atSai.toFixed(2);
        break;
      }
    }

    if (saida == null) {
      saida =
        durFallback != null && durFallback >= info.pouso
          ? +durFallback.toFixed(2)
          : +(info.pouso + 3).toFixed(2);
    }

    mapa.set(est.id, { ...info, saida });
  }
  return mapa;
}

const CHAVES_TEMPO_REL = new Set(["at", "at2", "marcaAt"]);
const RE_RELATIVO = /^@(chegada|pouso|saida)([+-]\d+(?:\.\d+)?)?$/i;
const RE_ABS = /^=(\d+(?:\.\d+)?)$/;

function resolverValorRelativo(val, temposEst, modoNumerico) {
  if (typeof val === "string") {
    const s = val.trim();
    const mAbs = RE_ABS.exec(s);
    if (mAbs) {
      return Math.max(0, +Number(mAbs[1]).toFixed(2));
    }
    const m = RE_RELATIVO.exec(s);
    if (!m) return val;
    const chave = m[1].toLowerCase();
    const base =
      chave === "pouso"
        ? temposEst.pouso
        : chave === "saida"
          ? (temposEst.saida ?? temposEst.pouso)
          : temposEst.chegada;
    const delta = m[2] ? Number(m[2]) : 0;
    return Math.max(0, +(base + delta).toFixed(2));
  }
  if (typeof val === "number" && Number.isFinite(val) && modoNumerico) {
    const base = modoNumerico === "pouso" ? temposEst.pouso : temposEst.chegada;
    return Math.max(0, +(base + val).toFixed(2));
  }
  return val;
}

function resolverNoRelativo(no, temposEst, modoNumerico, dentroDeT = false) {
  if (Array.isArray(no)) {
    return no.map((item) => resolverNoRelativo(item, temposEst, modoNumerico, false));
  }
  if (!no || typeof no !== "object") return no;

  const copia = {};
  for (const [k, v] of Object.entries(no)) {
    const ehTempo = CHAVES_TEMPO_REL.has(k) || dentroDeT;
    if (ehTempo && (typeof v === "string" || typeof v === "number")) {
      copia[k] = resolverValorRelativo(v, temposEst, modoNumerico);
      continue;
    }
    const objT = k === "t" && v && typeof v === "object" && !Array.isArray(v);
    copia[k] = resolverNoRelativo(v, temposEst, modoNumerico, objT ? true : dentroDeT);
  }
  return copia;
}

/**
 * Resolve tempos relativos dentro das estações:
 * - Expressões explícitas `"@chegada+0.2"`, `"@pouso+0.3"`, `"@saida-0.3"` e `"=12.4"` funcionam em qualquer estação;
 * - Quando `est.tempoRelativo` (ou `tempoRelativoGlobal`) é `true | "chegada" | "pouso"`,
 *   também desloca valores numéricos `at`/`at2`/`marcaAt`/`passos[].at` relativos à chegada/pouso!
 */
export function resolverTemposRelativosEstacoes(
  estacoes = [],
  pernas = [],
  tempoRelativoGlobal = false,
  durCena = null,
) {
  const temposMapa = mapearTemposEstacoes(estacoes, pernas, durCena);
  return estacoes.map((est) => {
    const tEst = temposMapa.get(est.id) || { chegada: 0, pouso: 0, saida: durCena ?? 3 };
    const cfgEst = est.tempoRelativo !== undefined ? est.tempoRelativo : tempoRelativoGlobal;
    const modoNumerico =
      cfgEst === "pouso" ? "pouso" : cfgEst === true || cfgEst === "chegada" ? "chegada" : null;

    const pecasBase = Array.isArray(est.pecas)
      ? est.pecas.map((p, idx) => {
          if (
            modoNumerico &&
            tEst.chegada > 0 &&
            p &&
            typeof p === "object" &&
            p.at === undefined &&
            !["fundo", "regua"].includes(p.tipo)
          ) {
            const atraso = +(0.1 + idx * 0.14).toFixed(2);
            return { ...p, at: atraso };
          }
          return p;
        })
      : est.pecas;

    const pecas = Array.isArray(pecasBase)
      ? resolverNoRelativo(pecasBase, tEst, modoNumerico, false)
      : pecasBase;
    const aparecer =
      est.aparecer && typeof est.aparecer === "object"
        ? resolverNoRelativo(est.aparecer, tEst, modoNumerico, false)
        : est.aparecer;

    return {
      ...est,
      pecas,
      aparecer,
      _temposCamera: tEst,
    };
  });
}

/**
 * Calcula retângulos de zonas/regiões do mapa envolvendo subconjuntos de estações.
 */
export function calcularGeometriaZonas(zonas = [], estacoes = []) {
  if (!Array.isArray(zonas) || !zonas.length) return [];
  const porId = new Map(estacoes.map((e) => [e.id, e]));

  return zonas
    .map((z, idx) => {
      if (!z || typeof z !== "object") return null;
      const padRaw = Number.isFinite(z.pad) ? Number(z.pad) : Number.isFinite(z.padding) ? Number(z.padding) : 84;
      const pad = padRaw;
      const padTopo = Number.isFinite(z.padTopo) ? Number(z.padTopo) : z.rotulo ? pad + 44 : pad;
      let x = Number(z.x);
      let y = Number(z.y);
      let w = Number(z.w);
      let h = Number(z.h);
      let zPlane = Number.isFinite(z.z) ? Number(z.z) : -24;
      let baseZ = zPlane;
      let offsetZ = 0;
      let rx = Number.isFinite(z.rx) ? Number(z.rx) : 0;
      let ry = Number.isFinite(z.ry) ? Number(z.ry) : 0;
      let rz = Number.isFinite(z.rz) ? Number(z.rz) : 0;
      let originX = null;
      let originY = null;

      if (Array.isArray(z.estacoes) && z.estacoes.length > 0) {
        const sub = z.estacoes.map((id) => porId.get(id)).filter(Boolean);
        if (sub.length > 0) {
          const lim = limitesDoMundo(sub);
          if (!Number.isFinite(x)) x = Math.round(lim.minX - pad);
          if (!Number.isFinite(y)) y = Math.round(lim.minY - padTopo);
          if (!Number.isFinite(w)) w = Math.round(lim.spanW + pad * 2);
          if (!Number.isFinite(h)) h = Math.round(lim.spanH + padTopo + pad);
          baseZ = Math.round(lim.avgZ);
          offsetZ = Number.isFinite(z.z) ? Math.round(Number(z.z) - baseZ) : -26;
          if (!Number.isFinite(z.z)) zPlane = baseZ + offsetZ;
          originX = +(lim.midX - x).toFixed(2);
          originY = +(lim.midY - y).toFixed(2);

          if (z.herdarInclinacao !== false) {
            const caixas = sub.map(caixaEstacao);
            const mesmoAngulo = (chave) => {
              const primeiro = caixas[0][chave];
              return caixas.every((c) => Math.abs(c[chave] - primeiro) < 0.001) ? primeiro : 0;
            };
            if (!Number.isFinite(z.rx)) rx = mesmoAngulo("rx");
            if (!Number.isFinite(z.ry)) ry = mesmoAngulo("ry");
            if (!Number.isFinite(z.rz)) rz = mesmoAngulo("rz");
          }
        }
      }

      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(h)) {
        return null;
      }

      return {
        id: z.id || `zona-${idx + 1}`,
        rotulo: z.rotulo || "",
        cor: z.cor || "cyan",
        opacidade: Number.isFinite(z.opacidade) ? Number(z.opacidade) : 0.08,
        x,
        y,
        w,
        h,
        z: zPlane,
        baseZ,
        offsetZ,
        rx: +rx.toFixed(3),
        ry: +ry.toFixed(3),
        rz: +rz.toFixed(3),
        originX: originX ?? +(w / 2).toFixed(2),
        originY: originY ?? +(h / 2).toFixed(2),
      };
    })
    .filter(Boolean);
}

/**
 * PRNG determinístico Mulberry32 (100% seek-safe, sem Math.random()).
 */
function criarPrng(seed = 1337) {
  let a = (Number(seed) || 1337) >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Gera partículas ou planos de atmosfera 3D 100% determinísticos dentro dos limites do mundo.
 * Tipos: "poeira" | "estrelas" | "grid-3d".
 */
export function gerarAtmosfera3D(atmosferaCfg, lim, W = 1920, H = 1080) {
  if (!atmosferaCfg || atmosferaCfg === false) return null;
  const cfg = typeof atmosferaCfg === "string" ? { tipo: atmosferaCfg } : { tipo: "poeira", ...atmosferaCfg };
  const tipo = cfg.tipo || "poeira";
  if (!["poeira", "estrelas", "grid-3d"].includes(tipo)) {
    throw new Error(`canvas: atmosfera "${tipo}" inválida — use "poeira", "estrelas" ou "grid-3d"`);
  }

  const rand = criarPrng(cfg.seed ?? 4207);
  const cor = cfg.cor || "cyan";
  const opBase = Number.isFinite(cfg.opacidade) ? Number(cfg.opacidade) : tipo === "grid-3d" ? 0.22 : 0.52;

  if (tipo === "grid-3d") {
    return {
      tipo: "grid-3d",
      cor,
      opacidade: opBase,
      x: Math.round((lim?.minX ?? 0) - W * 0.6),
      y: Math.round((lim?.minY ?? 0) - H * 0.6),
      w: Math.round((lim?.spanW ?? W) + W * 1.2),
      h: Math.round((lim?.spanH ?? H) + H * 1.2),
      z: Number.isFinite(cfg.z) ? Number(cfg.z) : -140,
      itens: [],
    };
  }

  const qtd = Number.isFinite(cfg.quantidade)
    ? Math.max(4, Math.min(24, Math.round(cfg.quantidade)))
    : tipo === "estrelas"
      ? 18
      : 16;

  const minX = (lim?.minX ?? 0) - W * 0.45;
  const maxX = (lim?.maxX ?? W) + W * 0.45;
  const minY = (lim?.minY ?? 0) - H * 0.45;
  const maxY = (lim?.maxY ?? H) + H * 0.45;

  const itens = [];
  for (let i = 0; i < qtd; i += 1) {
    const x = +(minX + rand() * (maxX - minX)).toFixed(1);
    const y = +(minY + rand() * (maxY - minY)).toFixed(1);
    const z = tipo === "estrelas"
      ? Math.round(-620 + rand() * 520)
      : Math.round(-360 + rand() * 540);
    const r = tipo === "estrelas"
      ? +(1.8 + rand() * 3.2).toFixed(1)
      : +(3 + rand() * 7).toFixed(1);
    const op = +(opBase * (0.35 + rand() * 0.65)).toFixed(2);
    const fase = +(rand() * Math.PI * 2).toFixed(3);
    const amp = +(tipo === "estrelas" ? 6 + rand() * 10 : 14 + rand() * 26).toFixed(1);
    itens.push({ x, y, z, r, op, fase, amp });
  }

  return { tipo, cor, opacidade: opBase, itens };
}

/**
 * Calcula a projeção normalizada do Minimapa HUD (caixas de estações, trilhas e
 * transform linear de coordenadas do mundo → coordenadas internas do SVG do HUD).
 */
export function geometriaMinimapa(estacoes = [], conectoresGeo = [], caixaHud = { w: 224, h: 126, pad: 14 }) {
  const lim = limitesDoMundo(estacoes);
  const w = Number(caixaHud.w ?? 224);
  const h = Number(caixaHud.h ?? 126);
  const pad = Number(caixaHud.pad ?? 14);
  const utilW = Math.max(1, w - pad * 2);
  const utilH = Math.max(1, h - pad * 2);
  const escala = Math.min(utilW / lim.spanW, utilH / lim.spanH);
  const offX = pad + (utilW - lim.spanW * escala) / 2;
  const offY = pad + (utilH - lim.spanH * escala) / 2;

  const mapX = (wx) => +(offX + (wx - lim.minX) * escala).toFixed(2);
  const mapY = (wy) => +(offY + (wy - lim.minY) * escala).toFixed(2);

  const caixas = estacoes.map((est) => {
    const c = caixaEstacao(est);
    return {
      id: c.id,
      x: mapX(c.x),
      y: mapY(c.y),
      w: +Math.max(4, c.w * escala).toFixed(2),
      h: +Math.max(3, c.h * escala).toFixed(2),
    };
  });

  const linhas = conectoresGeo.map((geo) => ({
    x1: mapX(geo.p1.x),
    y1: mapY(geo.p1.y),
    x2: mapX(geo.p2.x),
    y2: mapY(geo.p2.y),
  }));

  return {
    w,
    h,
    escala: +escala.toFixed(6),
    offX: +offX.toFixed(2),
    offY: +offY.toFixed(2),
    minX: lim.minX,
    minY: lim.minY,
    caixas,
    linhas,
  };
}

