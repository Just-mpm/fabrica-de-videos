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
  };
}

/**
 * Aplica a rotação CSS `rotateX(rx) rotateY(ry)` (direita para esquerda:
 * primeiro rotateY, depois rotateX) a um vetor (vx, vy, vz) relativo à
 * origem do mundo (W/2, H/2, 0).
 */
export function rotacionarVetor(vx, vy, vz, rxDeg = 0, ryDeg = 0) {
  const rx = rxDeg * DEG;
  const ry = ryDeg * DEG;
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);

  // 1. rotateY(ry)
  const x1 = vx * cosY + vz * sinY;
  const y1 = vy;
  const z1 = -vx * sinY + vz * cosY;

  // 2. rotateX(rx)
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
 * Resolve uma perna de câmera (alvo nomeado, "geral" ou coordenadas livres)
 * para a pose exata do container `.cv-world`:
 *   translate3d(x, y, z) rotateX(rx) rotateY(ry)
 *
 * Com translate3d FORA das rotações, compensamos o deslocamento do vetor
 * rotacionado para que a estação alvo pouse rigorosamente centralizada no
 * quadro (W×H) em qualquer ângulo rx/ry.
 */
export function resolverPoseCamera(perna = {}, contexto = {}) {
  const {
    estacoes = [],
    W = 1920,
    H = 1080,
    perspectiva = 1100,
  } = contexto;

  const rx = Number(perna.rx ?? 0);
  const ry = Number(perna.ry ?? 0);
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
    // Ao inclinar no plano panorâmico, o encurtamento de perspectiva pede um pouco mais de respiro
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
    const rot = rotacionarVetor(vx, vy, vz, rx, ry);

    return {
      x: +(-rot.x + dx).toFixed(2),
      y: +(-rot.y + dy + dyPadrao).toFixed(2),
      z: +(-rot.z + zFinal).toFixed(2),
      rx: +rx.toFixed(3),
      ry: +ry.toFixed(3),
      zEfetivo: +zFinal.toFixed(2),
    };
  }

  // Modo 2: mira em uma estação pelo id
  if (typeof perna.alvo === "string" && perna.alvo.length > 0) {
    const alvoEst = estacoes.find((e) => e.id === perna.alvo);
    if (!alvoEst) {
      const ids = estacoes.map((e) => e.id).join(", ");
      throw new Error(`canvas: alvo de câmera "${perna.alvo}" não existe. Estações válidas: ${ids}`);
    }
    const c = caixaEstacao(alvoEst);

    // Se o autor não especificou z/zoom e a estação for maior que ~86% do quadro
    // (comum ao migrar 16:9 → 9:16), recua suavemente para caber com respiro
    let zAlvo = zRel;
    if (!Number.isFinite(perna.z) && !Number.isFinite(perna.zoom)) {
      const fit = Math.min((W * 0.88) / c.w, (H * 0.88) / c.h, 1);
      if (fit < 0.99) {
        zAlvo = zoomParaZ(fit, perspectiva);
      }
    }

    const vx = c.cx - W / 2;
    const vy = c.cy - H / 2;
    const vz = c.z;
    const rot = rotacionarVetor(vx, vy, vz, rx, ry);

    return {
      x: +(-rot.x + dx).toFixed(2),
      y: +(-rot.y + dy).toFixed(2),
      z: +(-rot.z + zAlvo).toFixed(2),
      rx: +rx.toFixed(3),
      ry: +ry.toFixed(3),
      zEfetivo: +zAlvo.toFixed(2),
    };
  }

  // Modo 3: coordenadas manuais diretas no espaço do mundo (x, y = ponto do mundo a centralizar)
  const mundoX = Number.isFinite(perna.x) ? Number(perna.x) : W / 2;
  const mundoY = Number.isFinite(perna.y) ? Number(perna.y) : H / 2;
  const vx = mundoX - W / 2;
  const vy = mundoY - H / 2;
  const rot = rotacionarVetor(vx, vy, 0, rx, ry);

  return {
    x: +(-rot.x + dx).toFixed(2),
    y: +(-rot.y + dy).toFixed(2),
    z: +(-rot.z + zRel).toFixed(2),
    rx: +rx.toFixed(3),
    ry: +ry.toFixed(3),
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
    // "curva" — Bézier cúbica suave alinhada com as tangentes de saída/chegada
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
 * 100% determinístico e independente do DOM (para partículas/cometas seek-safe).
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

  // Polilinha parametrizada por comprimento de arco real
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
 * - "grade": grade serpentina limpa (ordem de leitura natural sem cruzamento de trilhas)
 * - "trilha": linha narrativa horizontal (16:9) ou vertical (9:16) com onda suave
 * - "espiral": estação central + órbita arquitetônica expansiva em profundidade
 * Qualquer estação que já declare x, y ou z manualmente preserva seu valor exato.
 */
export function aplicarLayoutEstacoes(estacoes = [], layout = null, formato = "16:9") {
  if (!layout || !estacoes.length) return estacoes;

  const cfg = typeof layout === "string" ? { tipo: layout } : { tipo: "grade", ...layout };
  const tipo = cfg.tipo || "grade";
  if (!["grade", "trilha", "espiral"].includes(tipo)) {
    throw new Error(`canvas: layout "${tipo}" inválido — use "grade", "trilha" ou "espiral"`);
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
 * Gera conectores sequenciais automáticos entre estações quando `conectores: "auto"`
 * (ou `{ modo: "auto", estilo?, cor?, dur?, pulso? }`), sincronizando `at` com a
 * perna de câmera que viaja até a estação destino.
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

  const resultado = [];
  for (let i = 0; i < estacoes.length - 1; i += 1) {
    const a = caixaEstacao(estacoes[i]);
    const b = caixaEstacao(estacoes[i + 1]);
    // Encontra a primeira perna da câmera mirando a estação destino para disparar a trilha junto com o voo
    const pernaDestino = (pernasCamera || []).find((p, idx) => idx > 0 && p && p.alvo === b.id);
    const atAuto =
      pernaDestino && Number.isFinite(pernaDestino.at)
        ? Math.max(0, +(Number(pernaDestino.at) - 0.1).toFixed(2))
        : +(1.2 + i * 3.2).toFixed(2);

    const quaseVertical = Math.abs(b.cx - a.cx) < 120 && Math.abs(b.cy - a.cy) > 200;
    const estiloAuto =
      opts.estilo ||
      (layoutTipo === "grade" && quaseVertical ? "ortogonal" : "curva");

    resultado.push({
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
    });
  }
  return resultado;
}

/**
 * Expande macros declarativos de câmera (`estilo: "mergulho" | "sobrevoo" | "revelacao" | "orbita"`)
 * em pernas padronizadas antes da resolução de poses 3D.
 * Pernas sem `estilo` passam intactas (100% retrocompatível).
 */
export function expandirMacrosCamera(pernas = [], contexto = {}) {
  const { estacoes = [] } = contexto;
  const saida = [];

  const centroDe = (alvo) => {
    if (!alvo || alvo === "geral") return null;
    const e = estacoes.find((item) => item.id === alvo);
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

    // Remove chaves exclusivas de macro para não poluir pernas expandidas
    const {
      estilo: _e,
      inclinacao: _i,
      fracaoVoo: _f,
      anguloOrbita: _a,
      ...base
    } = p;

    if (estilo === "mergulho") {
      // Se é a primeira perna (at === 0): semeia pose inclinada em t=0 e assenta plano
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
      // Abertura/recuo dramático (muito expressivo em alvo: "geral" ou estação hero)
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
      // Chega suavemente e faz um arco de paralaxe 3D em torno do alvo (ideal para inspeção)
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

    throw new Error(
      `canvas: estilo de câmera "${estilo}" inválido — use "mergulho", "sobrevoo", "revelacao" ou "orbita"`,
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

