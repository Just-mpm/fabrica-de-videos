/* ============================================================
   DEMO 16:9 — KIT-VIDEO 2.1 (`livre` + `canvas` 2.5D + `custom`)

   Demonstra os três blocos de cena trabalhando juntos e os 5 recursos
   da v2.1 no `canvas`:
     1. `livre`  — abertura rápida no quadro fixo
     2. `canvas` — plano-sequência 2.5D / Infinite Canvas com:
                   - layout automático (`layout: "grade"`) sem x/y/z manuais
                   - conectores automáticos (`conectores: "auto"`)
                   - partículas de energia (cometas) nos conectores (padrão)
                   - holofote / borda viva na estação em foco (padrão)
                   - macros de câmera (`mergulho`, `sobrevoo`, `orbita`, `revelacao`)
                   - minimapa HUD ao vivo no canto inferior direito (some no "geral")
     3. `custom` — composição HTML/GSAP artesanal (`orbita-dados.html`)
     4. `livre`  — fechamento editorial

   Build:
     node build/build.mjs montagem/demo-canvas.mjs
   ============================================================ */

import { efeito } from "../biblioteca/som.mjs";

export default {
  titulo: "Demo Kit-Video 2.1 — Canvas 2.5D Cinematográfico",
  slug: "demo-canvas",
  formato: "16:9",
  fim: 0,
  watermark: null,

  cenas: [
    // 1 · Abertura ágil em `livre`
    {
      bloco: "livre",
      dur: 4.5,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "ondas" },
          { tipo: "tag", texto: "kit-video 2.1 · motor cinematográfico", x: 140, y: 165, at: 0.05 },
          {
            tipo: "titulo",
            linhas: ["CINEMA 2.5D", "NO SEU KIT"],
            tamanho: 132,
            glow: true,
            x: 140,
            y: 235,
            at: 0.25,
            anim: "charsSlam",
          },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Layout automático, macros de câmera, cometas, holofote e minimapa ao vivo.",
            tamanho: 34,
            cor: "var(--ink-soft)",
            x: 140,
            y: 560,
            w: 1180,
            at: 0.9,
          },
          {
            tipo: "linha",
            x: 140,
            y: 695,
            gap: 18,
            at: 1.5,
            pecas: [
              { tipo: "chip", texto: "bloco livre", at: null },
              { tipo: "chip", texto: "canvas 2.5D v2.1", estilo: "cyan", at: null },
              { tipo: "chip", texto: "custom HTML/GSAP", estilo: "violet", at: null },
            ],
          },
          { tipo: "regua", largura: 420, x: 140, y: 810, at: 2.1 },
          { tipo: "selo", texto: "SEEK-SAFE", rot: -6, tamanho: 32, x: 1440, y: 250, at: 2.4 },
        ],
      },
    },

    // 2 · Plano-sequência 2.5D / Infinite Canvas v2.1 (layout grade + conectores auto + macros + minimapa)
    {
      bloco: "canvas",
      dur: 17.5,
      valores: {
        perspectiva: 1100,
        layout: "grade",
        conectores: "auto",
        minimapa: true,
        fundo: { qual: "grade-infinita", opacidade: 0.9, z: -340 },
        drift: { ampX: 5.5, ampY: 3.2, ampRot: 0.35 },
        dof: { blur: 8, dim: 0.44 },
        motionBlur: { pico: 12 },

        estacoes: [
          {
            id: "est-1",
            w: 1240,
            h: 660,
            moldura: true,
            pecas: [
              { tipo: "tag", texto: "01 · layout automático + holofote", x: 48, y: 44, at: 0.02 },
              {
                tipo: "titulo",
                linhas: ["MAPA SEM", "CONTAS MANUAIS"],
                tamanho: 86,
                glow: true,
                x: 48,
                y: 102,
                at: 0.08,
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Grade serpentina, profundidade Z e borda viva na estação ativa.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 312,
                w: 1120,
                at: 0.45,
              },
              {
                tipo: "cartao",
                tom: "destaque",
                hud: true,
                x: 48,
                y: 445,
                w: 1140,
                h: 165,
                pad: "28px 38px",
                alinhar: "center",
                at: 0.85,
                pecas: [
                  {
                    tipo: "linha",
                    gap: 16,
                    at: null,
                    pecas: [
                      { tipo: "chip", texto: "Layout Grade", estilo: "cyan", at: null },
                      { tipo: "chip", texto: "Cometas", estilo: "violet", at: null },
                      { tipo: "chip", texto: "Holofote", estilo: "cyan", at: null },
                      { tipo: "chip", texto: "Macros 3D", estilo: "violet", at: null },
                      { tipo: "chip", texto: "Minimapa", estilo: "amber", at: null },
                    ],
                  },
                ],
              },
            ],
          },

          {
            id: "est-2",
            w: 1260,
            h: 660,
            moldura: true,
            pecas: [
              { tipo: "tag", texto: "02 · partículas nos conectores", x: 48, y: 44, at: 3.4 },
              {
                tipo: "titulo",
                texto: "FLUXO DE ENERGIA",
                tamanho: 72,
                x: 48,
                y: 102,
                at: 3.7,
              },
              {
                tipo: "fluxo",
                x: 48,
                y: 235,
                w: 1164,
                destaque: 1,
                at: 4.05,
                nos: [
                  { titulo: "Layout Auto", texto: "Grade, trilha, espiral", icone: "code" },
                  { titulo: "Cometa SVG", texto: "Pulso na curva", icone: "spark" },
                  { titulo: "Minimapa", texto: "Radar ao vivo", icone: "bot" },
                ],
              },
              {
                tipo: "texto",
                texto: "Cometas luminosos acompanham cada viagem entre estações.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 540,
                w: 1120,
                at: 4.5,
              },
            ],
          },

          {
            id: "est-3",
            w: 1260,
            h: 680,
            moldura: true,
            pecas: [
              { tipo: "tag", texto: "03 · macro órbita + rack focus", x: 48, y: 44, at: 7.3 },
              {
                tipo: "titulo",
                texto: "CÂMERA EM UMA LINHA",
                tamanho: 70,
                x: 48,
                y: 102,
                at: 7.65,
              },
              {
                tipo: "medidor",
                x: 64,
                y: 250,
                tamanho: 270,
                valor: 100,
                rotulo: "determinismo",
                at: 8.1,
              },
              {
                tipo: "grafico",
                x: 410,
                y: 235,
                w: 790,
                h: 320,
                valores: [44, 58, 70, 82, 90, 96],
                rotulos: ["0s", "4s", "8s", "12s", "16s", "20s"],
                area: true,
                sufixo: "%",
                at: 8.0,
              },
              {
                tipo: "texto",
                texto: "Mergulho, sobrevoo, órbita e revelação declarativos.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 590,
                w: 1140,
                at: 8.35,
              },
            ],
          },

          {
            id: "est-4",
            w: 1260,
            h: 660,
            moldura: true,
            pecas: [
              { tipo: "tag", texto: "04 · radar hud inteligente", x: 48, y: 44, at: 11.0 },
              {
                tipo: "titulo",
                texto: "SEMPRE ORIENTADO",
                tamanho: 72,
                x: 48,
                y: 102,
                at: 11.35,
              },
              {
                tipo: "comparar",
                x: 48,
                y: 225,
                w: 1164,
                h: 365,
                destaque: "direita",
                at: 11.75,
                esquerda: {
                  rotulo: "Sem mapa",
                  pecas: [
                    { tipo: "titulo", texto: "Perdido", tamanho: 48, cor: "var(--ink-soft)", at: null },
                    { tipo: "texto", texto: "Em vídeos longos o público perde a noção do todo.", tamanho: 28, at: null },
                  ],
                },
                direita: {
                  rotulo: "Minimapa v2.1",
                  pecas: [
                    { tipo: "titulo", texto: "Radar HUD", tamanho: 48, at: null },
                    { tipo: "texto", texto: "Acompanha o voo ao vivo e some no plano geral.", tamanho: 28, at: null },
                  ],
                },
              },
            ],
          },
        ],

        props: [
          { x: 1480, y: 240, z: 185, forma: "anel", tamanho: 230, blur: 4, opacidade: 0.42 },
          { x: 1510, y: 1260, z: 205, forma: "anel", tamanho: 260, cor: "var(--lime)", blur: 5, opacidade: 0.34 },
          { x: 1260, y: 760, z: -220, texto: "2.5D", tamanho: 280, cor: "rgba(var(--cyan-rgb),0.10)", blur: 2, opacidade: 0.85 },
        ],

        camera: [
          { alvo: "est-1", estilo: "mergulho", at: 0.25, dur: 1.15, zoom: 1.02 },
          { alvo: "est-2", estilo: "sobrevoo", at: 3.2, dur: 2.0 },
          { alvo: "est-3", estilo: "orbita", at: 6.9, dur: 2.05, zoom: 1.02 },
          { alvo: "est-4", estilo: "sobrevoo", at: 10.6, dur: 2.0 },
          { alvo: "geral", estilo: "revelacao", margem: 0.86, at: 14.3, dur: 1.7 },
        ],
      },
    },

    // 3 · Escape Hatch: cena artesanal em `custom` (arquivo HTML/GSAP externo)
    {
      bloco: "custom",
      dur: 5.5,
      valores: {
        src: "cenas-especiais/orbita-dados.html",
        dados: {
          tag: "BLOCO CUSTOM · ESCAPE HATCH",
          titulo: "LIBERDADE TOTAL",
          sub: "HTML, SVG, Canvas ou WebGL sob medida acoplados à mesma timeline do kit",
        },
      },
    },

    // 4 · Fechamento ágil em `livre`
    {
      bloco: "livre",
      dur: 4.5,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "aurora", opacidade: 0.92 },
          { tipo: "tag", texto: "kit-video 2.1", x: 130, y: 205, at: 0.05 },
          {
            tipo: "titulo",
            linhas: ["TRÊS MODOS,", "UM ESTÚDIO"],
            tamanho: 112,
            glow: true,
            x: 130,
            y: 275,
            at: 0.25,
          },
          { tipo: "regua", largura: 420, x: 130, y: 555, at: 0.9 },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Combine blocos no mesmo filme com 100% de compatibilidade.",
            tamanho: 32,
            cor: "var(--ink-soft)",
            x: 130,
            y: 605,
            w: 840,
            at: 1.15,
          },
          {
            tipo: "texto",
            tom: "mono",
            texto: "NODE BUILD/BUILD.MJS MONTAGEM/DEMO-CANVAS.MJS",
            tamanho: 28,
            cor: "var(--cyan)",
            x: 130,
            y: 760,
            at: 1.75,
          },
          {
            tipo: "checklist",
            titulo: "NOVIDADES v2.1",
            x: 1060,
            y: 235,
            w: 730,
            at: 0.75,
            itens: [
              { texto: "Cometas + Holofote", nota: "Ligados por padrão", ok: true },
              { texto: "Macros de câmera", nota: "Mergulho, sobrevoo, órbita", ok: true },
              { texto: "Minimapa + Layouts", nota: "Grade, trilha e espiral", ok: true },
            ],
          },
        ],
      },
    },
  ],

  transicoes: [
    { nome: "scan", em: 4.2, dur: 0.6 },
    { nome: "faixa", em: 21.7, dur: 0.6 },
    { nome: "circulo", em: 27.2, dur: 0.6 },
  ],

  overlays: [
    { nome: "canto", em: 0.2, dur: 3.6, valores: { rotulo: "kit-video 2.1 · demo 2.5D" } },
  ],

  sfx: [
    efeito("assets/sfx/acervo/transicao_swipe-esq-dir_01.wav", 4.22, { alvo: -18 }),
    efeito("assets/sfx/acervo/transicao_whoosh-medio_01.wav", 7.72, { alvo: -20 }),
    efeito("assets/sfx/acervo/transicao_whoosh-medio_01.wav", 11.42, { alvo: -20 }),
    efeito("assets/sfx/acervo/transicao_whoosh-medio_01.wav", 15.12, { alvo: -20 }),
    efeito("assets/sfx/acervo/transicao_downer_01.wav", 18.82, { alvo: -19 }),
    efeito("assets/sfx/acervo/transicao_swipe-esq-dir_01.wav", 21.72, { alvo: -18 }),
    efeito("assets/sfx/conquista.wav", 22.4, { alvo: -20 }),
    efeito("assets/sfx/acervo/transicao_tecido_01.wav", 27.22, { alvo: -18 }),
    efeito("assets/sfx/acerto.wav", 28.4, { alvo: -19 }),
  ],
};
