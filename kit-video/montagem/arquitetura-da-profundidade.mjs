/* ============================================================
   ARQUITETURA DA PROFUNDIDADE (16:9 · ~68.85s) — KIT-VIDEO v3
   Vitrine completa do template do 2D ao 2.5D:
     - Bloco `livre` (2D + passos multi-etapa + imagem gerada + cursor + toast)
     - Bloco `custom` (cenas-especiais/iluminacao-perspectiva.html: SVG + GSAP)
     - Bloco `canvas` v3: layouts `hub`, `arvore` e `corredor-z` (`tunel`)
     - Todas as 5 molduras (`hud`, `vidro`, `blueprint`, `cartao`, `flutuante`)
     - Todas as 4 entradas de estação (`emergirZ`, `desdobrar`, `flip3D`, `no-foco`)
     - Todas as 3 atmosferas 3D (`poeira`, `estrelas`, `grid-3d`)
     - Todas as 5 transições (`scan`, `tinta`, `faixa`, `cortina`, `circulo`)
     - Todos os 7 overlays (`canto`, `barra-progresso`, `marca`, `carimbo`,
       `rabisco`, `faisca`, `legenda` nos 3 modos: `karaoke`, `bloco`, `minimal`)
     - Peça final `fim` + narração Gemini TTS alinhada + trilha em -25 LUFS com ducking
   ============================================================ */

import { efeito } from "../biblioteca/som.mjs";

export default {
  titulo: "Do 2D ao 2.5D: Como Sua Tela Cria Profundidade Do Nada",
  slug: "arquitetura-da-profundidade",
  formato: "16:9",
  fps: 30,
  fim: 10,
  watermark: null,

  fala: [{ json: "assets/audio/narracao-arq.fala.json", em: 0 }],

  audio: [
    {
      id: "voz-principal",
      src: "assets/audio/narracao-arq.mp3",
      start: 0,
      dur: 65.2,
      vol: 1.05,
      lane: 2,
    },
  ],

  trilha: {
    src: "Maravilha Descoberta/Além do Horizonte (Versão 3).mp3",
    inicioFaixa: 3,
    alvoLufs: -25,
    fadeIn: 1.2,
    fadeOut: 2.4,
    ducking: { reducaoDb: -6, ataque: 0.2, liberacao: 0.5 },
  },

  sfx: [
    efeito("assets/sfx/pop.wav", 2.51, { alvo: -18 }),
    efeito("assets/sfx/clique.wav", 6.22, { alvo: -17 }),
    efeito("assets/sfx/acerto.wav", 10.74, { alvo: -17 }),
    efeito("assets/sfx/leve.wav", 11.72, { alvo: -16 }),
    efeito("assets/sfx/leve.wav", 20.14, { alvo: -16 }),
    efeito("assets/sfx/ding.wav", 36.2, { alvo: -18 }),
    efeito("assets/sfx/leve.wav", 46.34, { alvo: -16 }),
    efeito("assets/sfx/leve.wav", 53.52, { alvo: -16 }),
    efeito("assets/sfx/leve.wav", 58.58, { alvo: -16 }),
    efeito("assets/sfx/conquista.wav", 65.3, { alvo: -16 }),
  ],

  cenas: [
    /* ------------------------------------------------------------
       ATO 1 (0.00s → 12.00s · dur 12.0s)
       Bloco `livre` (2D): peças, passos multi-etapa, imagem 3D gerada, cursor, toast
       ------------------------------------------------------------ */
    {
      id: "s01-abertura",
      bloco: "livre",
      dur: 12.0,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "ondas" },
          {
            tipo: "tag",
            texto: "ato 01 · o limite do plano 2d",
            x: 130,
            y: 110,
            at: 0.1,
            ease: "power4.out",
          },
          {
            tipo: "titulo",
            linhas: ["PLANO 2D", "NO PAPEL"],
            tamanho: 106,
            glow: true,
            x: 130,
            y: 168,
            at: 0.2,
            anim: "charsSlam",
            ease: "back.out(1.6)",
          },
          {
            tipo: "selo",
            texto: "ZERO EIXO Z",
            rot: -6,
            tamanho: 30,
            x: 840,
            y: 190,
            at: "plano.",
            anim: "carimbo",
            at2: 10.7,
            anim2: "blurOut",
          },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Largura e altura, sem nenhum milímetro de profundidade real.",
            tamanho: 34,
            cor: "var(--ink-soft)",
            x: 130,
            y: 422,
            w: 960,
            at: "Largura",
            passos: [
              { at: "profundidade", anim: "destacar", dur: 0.7 },
              { at: "cartões", anim: "flutuarSuave", dur: 1.2 },
            ],
          },
          {
            tipo: "cartao",
            tom: "azul",
            hud: true,
            x: 130,
            y: 515,
            w: 465,
            h: 220,
            pad: "24px 28px",
            at: "cartões",
            anim: "rise",
            ease: "power3.out",
            passos: [
              { at: "dimensões?", anim: "pulsarForte", dur: 0.6 },
              { at: 10.8, anim: "slideOutL", dur: 0.5 },
            ],
            pecas: [
              { tipo: "tag", texto: "eixos X e Y", at: null },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Tela presa em dois eixos.",
                tamanho: 28,
                at: null,
              },
              {
                tipo: "linha",
                gap: 12,
                at: null,
                pecas: [
                  { tipo: "chip", texto: "Largura X", estilo: "cyan", tamanho: 28, at: null },
                  { tipo: "chip", texto: "Altura Y", estilo: "dashed", tamanho: 28, at: null },
                ],
              },
            ],
          },
          {
            tipo: "cartao",
            tom: "destaque",
            hud: true,
            x: 625,
            y: 515,
            w: 465,
            h: 220,
            pad: "24px 28px",
            at: "texto",
            anim: "pop",
            passos: [
              { at: "três", anim: "balancar", dur: 0.55 },
              { at: 10.8, anim: "dropOut", dur: 0.5 },
            ],
            pecas: [
              { tipo: "tag", texto: "eixo z", at: null },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Cartões + texto viram espaço.",
                tamanho: 28,
                at: null,
              },
              {
                tipo: "linha",
                gap: 12,
                at: null,
                pecas: [
                  { tipo: "chip", texto: "2D", estilo: "cyan", tamanho: 28, at: null },
                  { tipo: "chip", texto: "2.5D", estilo: "amber", tamanho: 28, at: null },
                ],
              },
            ],
          },
          {
            tipo: "imagem",
            src: "assets/desenhos/prisma-profundidade.png",
            w: 610,
            h: 610,
            raio: 28,
            borda: 2,
            sombra: true,
            ajustar: "cover",
            x: 1170,
            y: 185,
            at: "profundidade",
            anim: "rise",
            ease: "back.out(1.3)",
            at2: 10.95,
            anim2: "shrinkOut",
          },
          {
            tipo: "cursor",
            x: 840,
            y: 620,
            at: "profundidade",
            clicar: true,
          },
          {
            tipo: "toast",
            titulo: "Camada Z desbloqueada",
            texto: "Pronto para o palco espacial.",
            icone: "spark",
            cor: "var(--lime)",
            x: 130,
            y: 775,
            w: 465,
            at: "cartões",
            at2: 11.1,
            anim2: "wipeOut",
          },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 2 (12.00s → 20.40s · dur 8.4s)
       Bloco `custom`: cenas-especiais/iluminacao-perspectiva.html
       ------------------------------------------------------------ */
    {
      id: "s02-formula",
      bloco: "custom",
      dur: 8.4,
      valores: {
        src: "cenas-especiais/iluminacao-perspectiva.html",
        dados: {
          tag: "ATO 2 · CENA CUSTOM SVG + GSAP",
          titulo: "TRÊS TRUQUES DE GEOMETRIA",
        },
      },
    },

    /* ------------------------------------------------------------
       ATO 3 (20.40s → 46.60s · dur 26.2s)
       Bloco `canvas` v3: layout `hub`, `zonas`, diorama Z, sub-alvo, região,
       salto + alinhar + rz, trilha + rótulo, estação custom embutida,
       multi-alvo, revelação geral, atmosfera `poeira` e `sfxAuto`
       ------------------------------------------------------------ */
    {
      id: "s03-canvas-hub",
      bloco: "canvas",
      dur: 26.2,
      valores: {
        perspectiva: 1120,
        layout: "hub",
        tempoRelativo: true,
        atmosfera: { tipo: "poeira", quantidade: 18, seed: 42 },
        sfxAuto: true,
        minimapa: true,
        fundo: { qual: "grade-infinita", opacidade: 0.9, z: -340 },
        drift: { ampX: 5, ampY: 3, ampRot: 0.3 },
        dof: { blur: 7, dim: 0.45 },
        motionBlur: { pico: 11 },

        zonas: [
          {
            id: "zona-nucleo",
            rotulo: "HUB CENTRAL",
            estacoes: ["est-hub"],
            cor: "var(--cyan)",
            padding: 80,
          },
          {
            id: "zona-satelites",
            rotulo: "PAINEL DE VIDRO",
            estacoes: ["est-vidro"],
            cor: "var(--amber)",
            padding: 75,
          },
        ],

        estacoes: [
          {
            id: "est-hub",
            w: 1120,
            h: 640,
            moldura: "hud",
            pecas: [
              { tipo: "tag", texto: "01 · layout hub + diorama z", x: 48, y: 42, at: 0.1 },
              {
                tipo: "titulo",
                linhas: ["MAPA ESPACIAL", "EM CAMADAS"],
                tamanho: 76,
                glow: true,
                x: 48,
                y: 96,
                z: 42,
                at: 0.25,
              },
              {
                id: "diorama",
                tipo: "cartao",
                tom: "destaque",
                hud: true,
                x: 48,
                y: 350,
                w: 1020,
                h: 220,
                z: 78,
                pad: "26px 34px",
                at: "@pouso+0.2",
                passos: [{ at: 9.4, anim: "destacar", dur: 0.7 }],
                pecas: [
                  {
                    tipo: "texto",
                    tom: "lead",
                    texto: "Cada peça flutua no eixo Z e aceita close cirúrgico por ID ou região.",
                    tamanho: 30,
                    at: null,
                  },
                ],
              },
            ],
          },

          {
            id: "est-vidro",
            w: 1080,
            h: 620,
            ry: 14,
            moldura: "vidro",
            aparecer: { anim: "emergirZ", dur: 0.65 },
            pecas: [
              { tipo: "tag", texto: "02 · salto + alinhar + vidro", x: 48, y: 36, at: "@chegada+0.1" },
              {
                tipo: "titulo",
                texto: "VIDRO INCLINADO",
                tamanho: 64,
                x: 48,
                y: 100,
                at: "@chegada+0.35",
              },
              {
                tipo: "ranking",
                titulo: "Escala de paralaxe",
                x: 48,
                y: 210,
                w: 970,
                max: 100,
                unidade: "%",
                destaque: 0,
                at: "@chegada+0.55",
                linhas: [
                  { nome: "Fundo estelar", valor: 25, cor: "var(--blue-l)" },
                  { nome: "Estação principal", valor: 65, cor: "var(--cyan)" },
                  { nome: "Camada em destaque", valor: 96, cor: "var(--amber)" },
                ],
              },
            ],
          },

          {
            id: "est-blueprint",
            w: 1080,
            h: 610,
            moldura: "blueprint",
            aparecer: { anim: "desdobrar", dur: 0.65 },
            pecas: [
              { tipo: "tag", texto: "03 · trilha luminosa + blueprint", x: 48, y: 44, at: "@chegada+0.1" },
              {
                tipo: "titulo",
                texto: "CURVA EM BLUEPRINT",
                tamanho: 64,
                x: 48,
                y: 104,
                at: "@chegada+0.35",
              },
              {
                tipo: "medidor",
                x: 56,
                y: 235,
                tamanho: 255,
                valor: 98,
                rotulo: "precisão",
                at: "@chegada+0.5",
              },
              {
                tipo: "grafico",
                x: 375,
                y: 230,
                w: 640,
                h: 295,
                valores: [22, 41, 59, 78, 91, 98],
                rotulos: ["2D", "CSS", "Z", "DOF", "HUB", "2.5D"],
                area: true,
                sufixo: "%",
                at: "@chegada+0.6",
              },
            ],
          },

          {
            id: "est-custom",
            tipo: "custom",
            w: 1000,
            h: 590,
            moldura: "cartao",
            aparecer: { anim: "flip3D", dur: 0.7 },
            html: `
              <div class="arq-orb-wrap">
                <div class="arq-orb-tag">04 · ESTAÇÃO CUSTOM EM SVG</div>
                <svg class="arq-orb-svg" viewBox="0 0 420 260" fill="none">
                  <circle cx="210" cy="130" r="96" stroke="rgba(var(--violet-rgb),0.55)" stroke-width="2.5" stroke-dasharray="10 8" />
                  <circle class="arq-orb-ring" cx="210" cy="130" r="58" stroke="var(--cyan)" stroke-width="3.5" />
                  <circle class="arq-orb-core" cx="210" cy="130" r="20" fill="var(--lime)" />
                </svg>
                <div class="arq-orb-title">SVG + GSAP dentro do palco 2.5D</div>
              </div>`,
            css: `
              .arq-orb-wrap { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:36px; }
              .arq-orb-tag { font-family:var(--mono); font-size:28px; letter-spacing:.12em; color:var(--cyan); }
              .arq-orb-svg { width:420px; height:260px; }
              .arq-orb-title { font-family:var(--display); font-size:36px; font-weight:800; color:var(--ink); text-align:center; }`,
            script: `
              const ring = S.querySelector('.arq-orb-ring');
              const core = S.querySelector('.arq-orb-core');
              if (ring) tl.to(ring, { scale: 1.2, opacity: 0.65, transformOrigin: '210px 130px', duration: 2.2, repeat: 8, yoyo: true, ease: 'sine.inOut' }, 0);
              if (core) tl.to(core, { scale: 1.38, transformOrigin: '210px 130px', duration: 1.5, repeat: 12, yoyo: true, ease: 'sine.inOut' }, 0);`,
          },
        ],

        conectores: [
          { de: "est-hub", para: "est-vidro", at: 12.6, dur: 1.3, rotulo: "SALTO 3D" },
          { de: "est-vidro", para: "est-blueprint", at: 16.5, dur: 1.3, rotulo: "TRILHA + SFX" },
          { de: "est-blueprint", para: "est-custom", at: 19.9, dur: 1.2, rotulo: "CUSTOM SVG" },
        ],

        props: [
          { x: 1180, y: 120, z: 185, forma: "anel", tamanho: 220, blur: 4, opacidade: 0.42, flutuar: true, girar: 200 },
          { x: -1080, y: -220, z: 165, forma: "anel", tamanho: 240, cor: "var(--lime)", blur: 4, opacidade: 0.34, flutuar: true },
        ],

        camera: [
          { alvo: "est-hub", estilo: "mergulho", acento: "cyan", at: 0.15, dur: 1.0, zoom: 1.0 },
          { alvo: "est-hub#diorama", zoom: 1.24, acento: "cyan", at: 9.2, dur: 1.0, ease: "expo.inOut" },
          { alvo: "est-hub", regiao: { x: 40, y: 80, w: 760, h: 230 }, acento: "cyan", at: 11.2, dur: 1.0, ease: "power3.inOut" },
          { alvo: "est-vidro", estilo: "salto", alinhar: true, rz: -2.2, acento: "amber", at: 12.9, dur: 1.6 },
          { alvo: "est-blueprint", estilo: "trilha", acento: "lime", at: 16.8, dur: 1.6 },
          { alvo: "est-custom", estilo: "orbita", acento: "violet", at: 20.2, dur: 1.4 },
          { alvo: ["est-hub", "est-vidro"], acento: "cyan", at: 22.6, dur: 1.1 },
          { alvo: "geral", estilo: "revelacao", margem: 0.85, acento: "cyan", at: 24.0, dur: 1.5 },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 4A (46.60s → 53.80s · dur 7.2s)
       Canvas 2.5D Layout `arvore` + moldura `flutuante` +
       `aparecer: "no-foco"` + atmosfera `estrelas`
       ------------------------------------------------------------ */
    {
      id: "s04-canvas-arvore",
      bloco: "canvas",
      dur: 7.2,
      valores: {
        perspectiva: 1120,
        layout: "arvore",
        tempoRelativo: true,
        conectores: "auto",
        atmosfera: { tipo: "estrelas", quantidade: 18, seed: 77 },
        sfxAuto: true,
        minimapa: true,
        fundo: { qual: "grade-infinita", opacidade: 0.72, z: -360 },
        drift: { ampX: 4, ampY: 3, ampRot: 0.25 },
        dof: { blur: 6, dim: 0.45 },

        estacoes: [
          {
            id: "raiz",
            w: 1020,
            h: 480,
            moldura: "hud",
            pecas: [
              { tipo: "tag", texto: "layout árvore · hierarquia 2.5d", x: 48, y: 42, at: 0.08 },
              {
                tipo: "titulo",
                linhas: ["IDEIAS EM", "ÁRVORE 2.5D"],
                tamanho: 72,
                glow: true,
                x: 48,
                y: 104,
                at: 0.18,
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Hierarquia automática.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 335,
                w: 900,
                at: 0.35,
              },
            ],
          },
          {
            id: "ramo-a",
            pai: "raiz",
            w: 960,
            h: 460,
            moldura: "flutuante",
            aparecer: "no-foco",
            pecas: [
              { tipo: "tag", texto: "ramo 01 · flutuante", x: 48, y: 44, at: "@chegada+0.1" },
              {
                tipo: "titulo",
                texto: "SEM CAIXA FIXA",
                tamanho: 68,
                glow: true,
                x: 48,
                y: 112,
                at: "@chegada+0.25",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Halo sobre estrelas.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 240,
                w: 850,
                at: "@chegada+0.35",
              },
            ],
          },
          {
            id: "ramo-b",
            pai: "raiz",
            w: 960,
            h: 460,
            moldura: "flutuante",
            aparecer: "no-foco",
            pecas: [
              { tipo: "tag", texto: "ramo 02 · bloco", x: 48, y: 44, at: "@chegada+0.1" },
              {
                tipo: "titulo",
                texto: "CONECTOR AUTO",
                tamanho: 68,
                glow: true,
                x: 48,
                y: 112,
                at: "@chegada+0.25",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Modo bloco ativo.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 240,
                w: 850,
                at: "@chegada+0.35",
              },
            ],
          },
        ],

        camera: [
          { alvo: "raiz", estilo: "mergulho", acento: "cyan", at: 0.1, dur: 0.8 },
          { alvo: "ramo-a", estilo: "sobrevoo", acento: "lime", at: 1.6, dur: 0.9 },
          { alvo: "ramo-b", estilo: "salto", acento: "amber", at: 3.3, dur: 0.9 },
          { alvo: "geral", estilo: "revelacao", margem: 0.86, acento: "cyan", at: 5.5, dur: 1.3 },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 4B (53.80s → 58.85s · dur 5.05s)
       Canvas 2.5D Layout `corredor-z` (`preset: "tunel"`) + atmosfera `grid-3d`
       ------------------------------------------------------------ */
    {
      id: "s05-corredor-z",
      bloco: "canvas",
      dur: 5.05,
      valores: {
        preset: "tunel",
        minimapa: true,
        fundo: { qual: "grade-infinita", opacidade: 0.65, z: -420 },
        drift: { ampX: 4, ampY: 3, ampRot: 0.25 },
        dof: { blur: 7, dim: 0.45 },

        estacoes: [
          {
            id: "portal-1",
            w: 1040,
            h: 520,
            moldura: "hud",
            pecas: [
              { tipo: "tag", texto: "portal 01", x: 48, y: 44, at: 0.08, at2: "@saida-0.05", anim2: "blurOut", dur2: 0.3 },
              {
                tipo: "titulo",
                linhas: ["TÚNEL Z"],
                tamanho: 80,
                glow: true,
                x: 48,
                y: 118,
                at: 0.15,
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Grade 3D.",
                tamanho: 34,
                cor: "var(--ink-soft)",
                x: 48,
                y: 250,
                w: 920,
                at: 0.3,
              },
            ],
          },
          {
            id: "portal-2",
            w: 1040,
            h: 520,
            moldura: "vidro",
            pecas: [
              { tipo: "tag", texto: "portal 02 · legenda minimal", x: 48, y: 44, at: "@chegada+0.12" },
              {
                tipo: "titulo",
                texto: "PRECISÃO ABSOLUTA",
                tamanho: 66,
                glow: true,
                x: 48,
                y: 114,
                at: "@pouso+0.05",
              },
              {
                tipo: "linha",
                x: 48,
                y: 265,
                gap: 18,
                at: "@pouso+0.2",
                pecas: [
                  { tipo: "chip", texto: "Grid 3D", estilo: "cyan", tamanho: 28, at: null },
                  { tipo: "chip", texto: "Seek-Safe", estilo: "amber", tamanho: 28, at: null },
                  { tipo: "chip", texto: "30 FPS", estilo: "violet", tamanho: 28, at: null },
                ],
              },
            ],
          },
        ],

        camera: [
          { alvo: "portal-1", estilo: "mergulho", acento: "violet", at: 0.1, dur: 0.9 },
          { alvo: "portal-2", estilo: "mergulho", acento: "lime", at: 2.1, dur: 1.3 },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 5 (58.85s → 68.85s · dur 10.0s)
       Bloco `livre` + peça `fim` (cartão final oficial do kit)
       ------------------------------------------------------------ */
    {
      id: "s06-fechamento",
      bloco: "livre",
      dur: 10.0,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "aurora" },
          {
            tipo: "fim",
            x: 0,
            y: 0,
            at: 0.2,
            titulo: "KIT STUDIO",
            sub: "Do 2D ao 2.5D em código",
            promessa: ["camada por camada", "pronta no próximo episódio"],
            rec: { rotulo: "em seguida", nota: "100% determinístico" },
            inscrever: "Inscreva-se",
          },
        ],
      },
    },
  ],

  transicoes: [
    { nome: "scan", em: 11.72, dur: 0.55 },
    { nome: "tinta", em: 20.14, dur: 0.52 },
    { nome: "faixa", em: 46.34, dur: 0.52 },
    { nome: "cortina", em: 53.52, dur: 0.55 },
    { nome: "circulo", em: 58.58, dur: 0.52 },
  ],

  overlays: [
    { nome: "marca", em: 0.0, dur: 58.6, valores: { canto: "tr", opacidade: 0.34, tamanho: 60 } },
    { nome: "canto", em: 0.15, dur: 3.5, valores: { rotulo: "ato 01 · do 2d ao 2.5d" } },
    { nome: "faisca", em: 10.5, dur: 1.0, valores: { x: 1135, y: 195, tamanho: 90 } },
    {
      nome: "rabisco",
      em: 14.8,
      dur: 1.9,
      valores: {
        forma: "caixa",
        alvo: { cena: "s02-formula", seletor: "#g-formula", padding: 14, at: 3.55 },
        cor: "var(--cyan)",
        grossura: 7,
      },
    },
    { nome: "carimbo", em: 36.2, dur: 1.6, valores: { texto: "2.5D REAL", tom: "amber", canto: "tr", rot: -6 } },
    { nome: "barra-progresso", em: 20.4, dur: 2.7, valores: { atual: 2, total: 4, rotulo: "palco 2.5D · layout hub" } },
    { nome: "barra-progresso", em: 46.6, dur: 2.5, valores: { atual: 3, total: 4, rotulo: "árvore + modo bloco" } },
    { nome: "barra-progresso", em: 53.8, dur: 2.4, valores: { atual: 4, total: 4, rotulo: "corredor-z + minimal" } },
    {
      nome: "legenda",
      em: 0,
      dur: 46.6,
      valores: { estilo: "karaoke", palavrasPorLinha: 6 },
    },
    {
      nome: "legenda",
      em: 46.6,
      dur: 7.2,
      valores: { estilo: "bloco", palavrasPorLinha: 5 },
    },
    {
      nome: "legenda",
      em: 53.8,
      dur: 11.7,
      valores: { estilo: "minimal", palavrasPorLinha: 6 },
    },
  ],
};
