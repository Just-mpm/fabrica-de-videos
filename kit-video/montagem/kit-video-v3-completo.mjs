/* ============================================================
   DEMO COMPLETA NARRADA (16:9 · 65s) — KIT-VIDEO v3
   Demonstra TODAS as melhorias da v3 em um vídeo real com:
     - Narração real Gemini TTS (`Sadaltager`) + alinhamento por palavra
       (`narracao-v3.fala.json`) alimentando âncoras e 3 estilos de legenda
     - Trilha real (`/Trilhas Sonoras/Pulso Leve - Versão 7.mp3`) nivelada
       em -25 LUFS com `inicioFaixa`, fade in/out e `ducking` na voz
     - Motor multi-passo (`passos`), `ease` customizado e todos os verbos
       novos (`destacar`, `pulsarForte`, `balancar`, `flutuarSuave`,
       `carimbo`, `blurOut`, `slideOutL`, `dropOut`, `shrinkOut`, `wipeOut`)
     - Canvas 2.5D v3 completo:
       · 3 layouts novos: `hub`, `arvore` e `corredor-z`
       · `zonas`, `tempoRelativo` (`@chegada`/`@pouso`), diorama `z` interno
       · Câmera: sub-alvo (`est-hub#destaque`), `regiao`, `salto` + `alinhar` + `rz`,
         `trilha` sobre conector com `rotulo`, `orbita`, multi-alvo `["e1","e2"]`, `geral`
       · Todas as 5 molduras: `hud`, `vidro`, `blueprint`, `cartao`, `flutuante`
       · Todas as 4 entradas de estação: `no-foco` (`brotar`), `emergirZ`, `desdobrar`, `flip3D`
       · Estação `custom` embutida (SVG + GSAP)
       · Todas as 3 atmosferas 3D: `poeira`, `estrelas` e `grid-3d`
       · Climas dinâmicos (`cyan`, `amber`, `lime`, `violet`) + `props` + `sfxAuto`
     - Todos os 3 estilos do overlay `legenda`: `karaoke`, `bloco` e `minimal`
   ============================================================ */

import { efeito } from "../biblioteca/som.mjs";

export default {
  titulo: "Um Vídeo Inteiro Sem Editor: Tudo do Kit-Video v3 na Prática",
  slug: "kit-video-v3-completo",
  formato: "16:9",
  fps: 30,
  fim: 0,
  watermark: null,

  fala: [{ json: "assets/audio/narracao-v3.fala.json", em: 0 }],

  audio: [
    {
      id: "voz-principal",
      src: "assets/audio/narracao-v3.mp3",
      start: 0,
      dur: 65.0,
      vol: 1.05,
      lane: 2,
    },
  ],

  trilha: {
    src: "Pulso Leve/Pulso Leve - Versão 7.mp3",
    inicioFaixa: 4,
    alvoLufs: -25,
    fadeIn: 1.2,
    fadeOut: 2.2,
    ducking: { reducaoDb: -6, ataque: 0.2, liberacao: 0.5 },
  },

  sfx: [
    efeito("assets/sfx/acerto.wav", 4.35, { alvo: -17 }),
    efeito("assets/sfx/pop.wav", 6.8, { alvo: -18 }),
    efeito("assets/sfx/pop.wav", 10.0, { alvo: -18 }),
    efeito("assets/sfx/pop.wav", 12.6, { alvo: -18 }),
    efeito("assets/sfx/leve.wav", 15.5, { alvo: -16 }),
    efeito("assets/sfx/leve.wav", 44.2, { alvo: -16 }),
    efeito("assets/sfx/conquista.wav", 62.2, { alvo: -16 }),
  ],

  cenas: [
    /* ------------------------------------------------------------
       ATO 1 (0.00s → 15.80s · dur 15.8s)
       Cena `livre`: motor multi-passo, easing e novos verbos
       ------------------------------------------------------------ */
    {
      id: "s01-abertura",
      bloco: "livre",
      dur: 15.8,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "ondas" },
          {
            tipo: "tag",
            texto: "kit-video v3 · demonstração completa",
            x: 140,
            y: 120,
            at: 0.1,
            ease: "power4.out",
          },
          {
            tipo: "titulo",
            linhas: ["VÍDEO EM CÓDIGO", "SEM EDITOR"],
            tamanho: 120,
            glow: true,
            x: 140,
            y: 185,
            at: 0.25,
            anim: "charsSlam",
            ease: "back.out(1.6)",
          },
          {
            tipo: "selo",
            texto: "V3 LIVE",
            rot: -6,
            tamanho: 32,
            x: 1470,
            y: 195,
            at: "timeline",
            anim: "carimbo",
            at2: 14.3,
            anim2: "blurOut",
          },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Voz alinhada palavra por palavra, trilha com ducking automático e animações multi-passo.",
            tamanho: 34,
            cor: "var(--ink-soft)",
            x: 140,
            y: 485,
            w: 1460,
            at: "Kit-Video",
            passos: [
              { at: "alinhada", anim: "destacar", dur: 0.7 },
              { at: "voz", anim: "flutuarSuave", dur: 1.5 },
            ],
          },
          {
            tipo: "cartao",
            tom: "destaque",
            hud: true,
            x: 140,
            y: 565,
            w: 500,
            h: 200,
            pad: "24px 28px",
            at: "palavra",
            anim: "rise",
            ease: "back.out(1.4)",
            passos: [
              { at: "alinhada", anim: "pulsarForte", dur: 0.55 },
              { at: "direcional", anim: "slideOutL", dur: 0.55 },
            ],
            pecas: [
              { tipo: "tag", texto: "01 · voz real", at: null },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Gemini TTS + timestamps por palavra.",
                tamanho: 28,
                at: null,
              },
            ],
          },
          {
            tipo: "cartao",
            tom: "azul",
            hud: true,
            x: 690,
            y: 565,
            w: 500,
            h: 200,
            pad: "24px 28px",
            at: "trilha",
            anim: "rise",
            ease: "power3.out",
            passos: [
              { at: "abaixa", anim: "balancar", dur: 0.55 },
              { at: "direcional", anim: "dropOut", dur: 0.55 },
            ],
            pecas: [
              { tipo: "tag", texto: "02 · áudio lufs", at: null },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Trilha nivelada com ducking na fala.",
                tamanho: 28,
                at: null,
              },
            ],
          },
          {
            tipo: "cartao",
            tom: "escuro",
            hud: true,
            x: 1240,
            y: 565,
            w: 500,
            h: 200,
            pad: "24px 28px",
            at: "passos",
            anim: "pop",
            passos: [
              { at: "múltiplos", anim: "destacar", dur: 0.55 },
              { at: "direcional", anim: "shrinkOut", dur: 0.5 },
            ],
            pecas: [
              { tipo: "tag", texto: "03 · motor v3", at: null },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Múltiplos passos, easing e saídas.",
                tamanho: 28,
                at: null,
              },
            ],
          },
          {
            tipo: "chip",
            texto: "100% Determinístico",
            estilo: "cyan",
            tamanho: 28,
            x: 140,
            y: 795,
            at: 2.2,
            anim: "slideL",
            at2: "direcional",
            anim2: "wipeOut",
          },
          {
            tipo: "chip",
            texto: "Auto-SFX + 2.5D",
            estilo: "amber",
            tamanho: 28,
            x: 520,
            y: 795,
            at: 3.1,
            anim: "slideR",
            at2: "direcional",
            anim2: "slideOutR",
          },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 2 (15.80s → 44.50s · dur 28.7s)
       Canvas 2.5D Layout `hub`: zonas, diorama Z, sub-alvo, região,
       salto + alinhar + rz, trilha + rótulo, estação custom,
       multi-alvo, revelação geral, atmosfera `poeira` e `sfxAuto`
       ------------------------------------------------------------ */
    {
      id: "s02-canvas-hub",
      bloco: "canvas",
      dur: 28.7,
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
            rotulo: "NÚCLEO HUB",
            estacoes: ["est-hub"],
            cor: "var(--cyan)",
            padding: 80,
          },
          {
            id: "zona-satelites",
            rotulo: "SATÉLITES 2.5D",
            estacoes: ["est-vidro", "est-blueprint", "est-custom"],
            cor: "var(--amber)",
            padding: 85,
          },
        ],

        estacoes: [
          {
            id: "est-hub",
            w: 1120,
            h: 640,
            moldura: "hud",
            pecas: [
              { tipo: "tag", texto: "01 · layout hub + diorama", x: 48, y: 42, at: 0.1 },
              {
                tipo: "titulo",
                linhas: ["PROFUNDIDADE", "EM CAMADAS"],
                tamanho: 76,
                glow: true,
                x: 48,
                y: 96,
                z: 42,
                at: 0.25,
              },
              {
                id: "destaque",
                tipo: "cartao",
                tom: "destaque",
                hud: true,
                x: 48,
                y: 350,
                w: 1020,
                h: 220,
                z: 76,
                pad: "26px 34px",
                at: "@pouso+0.2",
                passos: [{ at: 8.8, anim: "destacar", dur: 0.7 }],
                pecas: [
                  {
                    tipo: "texto",
                    tom: "lead",
                    texto: "Camadas com z próprio criam paralaxe real e aceitam close em sub-alvo ou região.",
                    tamanho: 30,
                    at: null,
                  },
                ],
              },
            ],
          },

          {
            id: "est-vidro",
            w: 1060,
            h: 600,
            ry: 14,
            moldura: "vidro",
            aparecer: { anim: "emergirZ", dur: 0.65 },
            pecas: [
              { tipo: "tag", texto: "02 · salto + alinhar + vidro", x: 48, y: 36, at: "@chegada+0.2" },
              {
                tipo: "titulo",
                texto: "CÂMERA ALINHADA",
                tamanho: 68,
                x: 48,
                y: 128,
                at: "@pouso+0.05",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "A estação nasce inclinada em 14 graus e a lente compensa a rotação no pouso.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 252,
                w: 940,
                at: "@pouso+0.3",
              },
              {
                tipo: "linha",
                x: 48,
                y: 430,
                gap: 18,
                at: "@pouso+0.55",
                pecas: [
                  { tipo: "chip", texto: "Macro Salto", estilo: "amber", tamanho: 28, at: null },
                  { tipo: "chip", texto: "Alinhar 3D", estilo: "cyan", tamanho: 28, at: null },
                  { tipo: "chip", texto: "Clima Amber", estilo: "amber", tamanho: 28, at: null },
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
              { tipo: "tag", texto: "03 · trilha na curva + blueprint", x: 48, y: 44, at: "@chegada+0.2" },
              {
                tipo: "titulo",
                texto: "SEGUINDO A CURVA",
                tamanho: 66,
                x: 48,
                y: 104,
                at: "@pouso+0.05",
              },
              {
                tipo: "medidor",
                x: 56,
                y: 235,
                tamanho: 255,
                valor: 99,
                rotulo: "precisão",
                at: "@pouso+0.25",
              },
              {
                tipo: "grafico",
                x: 375,
                y: 230,
                w: 640,
                h: 295,
                valores: [28, 45, 63, 79, 92, 99],
                rotulos: ["v1", "v1.5", "v2", "v2.1", "v2.5", "v3"],
                area: true,
                sufixo: "%",
                at: "@pouso+0.4",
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
              <div class="v3-orb-wrap">
                <div class="v3-orb-tag">04 · ESTAÇÃO CUSTOM SVG</div>
                <svg class="v3-orb-svg" viewBox="0 0 420 260" fill="none">
                  <circle cx="210" cy="130" r="96" stroke="rgba(var(--violet-rgb),0.5)" stroke-width="2.5" stroke-dasharray="10 8" />
                  <circle class="v3-orb-ring" cx="210" cy="130" r="58" stroke="var(--cyan)" stroke-width="3.5" />
                  <circle class="v3-orb-core" cx="210" cy="130" r="20" fill="var(--lime)" />
                </svg>
                <div class="v3-orb-title">SVG + GSAP acoplado ao 2.5D</div>
              </div>`,
            css: `
              .v3-orb-wrap { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; padding:36px; }
              .v3-orb-tag { font-family:var(--mono); font-size:28px; letter-spacing:.12em; color:var(--cyan); }
              .v3-orb-svg { width:420px; height:260px; }
              .v3-orb-title { font-family:var(--display); font-size:36px; font-weight:800; color:var(--ink); text-align:center; }`,
            script: `
              const ring = S.querySelector('.v3-orb-ring');
              const core = S.querySelector('.v3-orb-core');
              if (ring) tl.to(ring, { scale: 1.2, opacity: 0.6, transformOrigin: '210px 130px', duration: 2.2, repeat: 8, yoyo: true, ease: 'sine.inOut' }, 0);
              if (core) tl.to(core, { scale: 1.38, transformOrigin: '210px 130px', duration: 1.5, repeat: 12, yoyo: true, ease: 'sine.inOut' }, 0);`,
          },
        ],

        conectores: [
          { de: "est-hub", para: "est-vidro", at: 12.2, dur: 1.3, rotulo: "SALTO 3D" },
          { de: "est-vidro", para: "est-blueprint", at: 16.9, dur: 1.3, rotulo: "TRILHA + SFX" },
          { de: "est-blueprint", para: "est-custom", at: 21.6, dur: 1.2, rotulo: "CUSTOM SVG" },
        ],

        props: [
          { x: 1180, y: 120, z: 185, forma: "anel", tamanho: 220, blur: 4, opacidade: 0.42, flutuar: true, girar: 200 },
          { x: -1080, y: -220, z: 165, forma: "anel", tamanho: 240, cor: "var(--lime)", blur: 4, opacidade: 0.34, flutuar: true },
        ],

        camera: [
          { alvo: "est-hub", estilo: "mergulho", acento: "cyan", at: 0.15, dur: 1.1, zoom: 1.0 },
          { alvo: "est-hub#destaque", zoom: 1.24, acento: "cyan", at: 8.5, dur: 1.0, ease: "expo.inOut" },
          { alvo: "est-hub", regiao: { x: 40, y: 80, w: 740, h: 220 }, acento: "cyan", at: 10.5, dur: 1.0, ease: "power3.inOut" },
          { alvo: "est-vidro", estilo: "salto", alinhar: true, rz: -2.2, acento: "amber", at: 12.6, dur: 1.6 },
          { alvo: "est-blueprint", estilo: "trilha", acento: "lime", at: 17.2, dur: 1.7 },
          { alvo: "est-custom", estilo: "orbita", acento: "violet", at: 22.0, dur: 1.5 },
          { alvo: ["est-hub", "est-vidro"], acento: "cyan", at: 25.1, dur: 1.2 },
          { alvo: "geral", estilo: "revelacao", margem: 0.85, acento: "cyan", at: 26.8, dur: 1.5 },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 3 (44.50s → 53.70s · dur 9.2s)
       Canvas 2.5D Layout `arvore` + moldura `flutuante` +
       `aparecer: "no-foco"` + atmosfera `estrelas` + legenda `bloco`
       ------------------------------------------------------------ */
    {
      id: "s03-canvas-arvore",
      bloco: "canvas",
      dur: 9.2,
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
              { tipo: "tag", texto: "layout arvore · hierarquia automática", x: 48, y: 42, at: 0.08 },
              {
                tipo: "titulo",
                linhas: ["ESTRUTURA EM", "ÁRVORE 2.5D"],
                tamanho: 72,
                glow: true,
                x: 48,
                y: 104,
                at: 0.2,
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Cada ramo herda posição e conector sem cálculo manual.",
                tamanho: 30,
                cor: "var(--ink-soft)",
                x: 48,
                y: 335,
                w: 900,
                at: 0.45,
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
              { tipo: "tag", texto: "ramo 01 · moldura flutuante", x: 48, y: 44, at: "@chegada+0.15" },
              {
                tipo: "titulo",
                texto: "FOCO SEM CAIXA",
                tamanho: 68,
                glow: true,
                x: 48,
                y: 112,
                at: "@pouso+0.05",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Halo suave de luz destaca o conteúdo livre sobre estrelas em 3D.",
                tamanho: 30,
                cor: "var(--ink-soft)",
                x: 48,
                y: 240,
                w: 850,
                at: "@pouso+0.25",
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
              { tipo: "tag", texto: "ramo 02 · legenda estilo shorts", x: 48, y: 44, at: "@chegada+0.15" },
              {
                tipo: "titulo",
                texto: "MODO BLOCO",
                tamanho: 68,
                glow: true,
                x: 48,
                y: 112,
                at: "@pouso+0.05",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Palavra ativa destacada em pílula de alto contraste.",
                tamanho: 30,
                cor: "var(--ink-soft)",
                x: 48,
                y: 240,
                w: 850,
                at: "@pouso+0.25",
              },
            ],
          },
        ],

        camera: [
          { alvo: "raiz", estilo: "mergulho", acento: "cyan", at: 0.15, dur: 1.0 },
          { alvo: "ramo-a", estilo: "sobrevoo", acento: "lime", at: 2.3, dur: 1.3 },
          { alvo: "ramo-b", estilo: "salto", acento: "amber", at: 4.8, dur: 1.3 },
          { alvo: "geral", estilo: "revelacao", margem: 0.86, acento: "cyan", at: 7.2, dur: 1.4 },
        ],
      },
    },

    /* ------------------------------------------------------------
       ATO 4 (53.70s → 65.00s · dur 11.3s)
       Canvas 2.5D Layout `corredor-z` + atmosfera `grid-3d` +
       overlay legenda `minimal` + encerramento
       ------------------------------------------------------------ */
    {
      id: "s04-corredor-z",
      bloco: "canvas",
      dur: 11.3,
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
              { tipo: "tag", texto: "preset tunel · portal 01", x: 48, y: 44, at: 0.1, at2: "@saida-0.1", anim2: "blurOut", dur2: 0.35 },
              {
                tipo: "titulo",
                linhas: ["TÚNEL EM", "PROFUNDIDADE"],
                tamanho: 76,
                glow: true,
                x: 48,
                y: 108,
                at: 0.25,
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "A câmera avança pelo eixo Z sobre uma grade tridimensional.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 350,
                w: 920,
                at: 0.55,
              },
            ],
          },
          {
            id: "portal-2",
            w: 1040,
            h: 520,
            moldura: "vidro",
            pecas: [
              { tipo: "tag", texto: "portal 02 · legenda minimal", x: 48, y: 44, at: "@chegada+0.2" },
              {
                tipo: "titulo",
                texto: "ZERO RUÍDO VISUAL",
                tamanho: 68,
                glow: true,
                x: 48,
                y: 114,
                at: "@pouso+0.05",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "Tipografia limpa sincronizada em tempo real com cada sílaba da narração.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 255,
                w: 920,
                at: "@pouso+0.3",
              },
            ],
          },
          {
            id: "portal-3",
            w: 1120,
            h: 560,
            moldura: "cartao",
            pecas: [
              { tipo: "tag", texto: "kit-video v3 · pronto para produção", x: 48, y: 44, at: "@chegada+0.15" },
              {
                tipo: "titulo",
                linhas: ["PREVISÍVEL.", "DETERMINÍSTICO."],
                tamanho: 74,
                glow: true,
                x: 48,
                y: 108,
                at: "@pouso+0.05",
              },
              {
                tipo: "linha",
                x: 48,
                y: 365,
                gap: 18,
                at: "@pouso+0.35",
                pecas: [
                  { tipo: "chip", texto: "TTS Alinhado", estilo: "cyan", tamanho: 28, at: null },
                  { tipo: "chip", texto: "LUFS + Ducking", estilo: "amber", tamanho: 28, at: null },
                  { tipo: "chip", texto: "Canvas 2.5D v3", estilo: "violet", tamanho: 28, at: null },
                ],
              },
            ],
          },
        ],

        camera: [
          { alvo: "portal-1", estilo: "mergulho", acento: "violet", at: 0.15, dur: 1.1 },
          { alvo: "portal-2", estilo: "mergulho", acento: "cyan", at: 3.1, dur: 1.4 },
          { alvo: "portal-3", estilo: "mergulho", acento: "lime", at: 6.1, dur: 1.5 },
        ],
      },
    },
  ],

  transicoes: [
    { nome: "scan", em: 15.5, dur: 0.55 },
    { nome: "faixa", em: 44.2, dur: 0.55 },
    { nome: "circulo", em: 53.42, dur: 0.52 },
  ],

  overlays: [
    { nome: "canto", em: 0.15, dur: 3.8, valores: { rotulo: "kit-video v3 · showcase real" } },
    { nome: "barra-progresso", em: 15.8, dur: 2.8, valores: { atual: 2, total: 4, rotulo: "palco 2.5D · layout hub" } },
    { nome: "barra-progresso", em: 44.5, dur: 2.6, valores: { atual: 3, total: 4, rotulo: "layout árvore + bloco" } },
    { nome: "barra-progresso", em: 53.7, dur: 2.6, valores: { atual: 4, total: 4, rotulo: "corredor-z + minimal" } },
    {
      nome: "legenda",
      em: 0,
      dur: 44.5,
      valores: { estilo: "karaoke", palavrasPorLinha: 6 },
    },
    {
      nome: "legenda",
      em: 44.5,
      dur: 9.2,
      valores: { estilo: "bloco", palavrasPorLinha: 5 },
    },
    {
      nome: "legenda",
      em: 53.7,
      dur: 11.3,
      valores: { estilo: "minimal", palavrasPorLinha: 6 },
    },
  ],
};
