/* ============================================================
   DEMO 16:9 — KIT-VIDEO v3 (VITRINE COMPLETA)

   Exercita todos os recursos da versão v3 mantendo 100% de
   retrocompatibilidade e determinismo seek-safe:
     - Motor multi-passo (`passos: [...]`), `ease` customizado e
       novos verbos de ênfase (`destacar`, `pulsarForte`) e saída (`blurOut`)
     - Canvas 2.5D v3:
         · layout `hub` + `zonas` agrupando estações
         · `tempoRelativo: true` + expressões `@pouso` / `@chegada`
         · camadas `z` internas (paralaxe diorama dentro da estação)
         · close-up em sub-alvo (`alvo: "est-hub#destaque"`)
         · enquadramento multi-estação (`alvo: ["est-hub", "est-vidro"]`)
         · macro `salto` (arco parabólico Z), `alinhar: true` + roll `rz`
         · macro `trilha` (câmera acompanha a curva do conector)
         · conectores com `rotulo` e cometas luminosos
         · molduras estilizadas (`hud`, `vidro`, `blueprint`, `cartao`)
         · ciclo de vida (`aparecer: "no-foco"`)
         · estação `custom` embutida (SVG/GSAP acoplado ao `tl`)
         · climas dinâmicos de `acento` (`cyan` → `amber` → `lime` → `violet`)
         · `atmosfera: "poeira"` determinística em 3D + `props` animados
         · `sfxAuto: true` (whoosh de câmera + pulso de cometa automáticos)
     - Mixagem LUFS automática via `trilha` (`assets/audio/trilha-onde.mp3`)
     - Overlay `legenda` dinâmico sincronizado via `palavras`

   Build:
     node motor/build.mjs montagem/demo-canvas-v3.mjs
   ============================================================ */

export default {
  titulo: "Demo Kit-Video v3 — Canvas 2.5D Cinematográfico",
  slug: "demo-canvas-v3",
  formato: "16:9",
  fim: 0,
  watermark: null,

  // Palavras alinhadas que alimentam tanto âncoras quanto o overlay `legenda`
  palavras: [
    { word: "Kit-Video", start: 0.25, end: 0.85 },
    { word: "v3:", start: 0.9, end: 1.25 },
    { word: "animações", start: 1.35, end: 1.95 },
    { word: "multi-passo,", start: 2.0, end: 2.75 },
    { word: "diorama", start: 4.1, end: 4.65 },
    { word: "em", start: 4.7, end: 4.9 },
    { word: "profundidade", start: 4.95, end: 5.75 },
    { word: "e", start: 5.8, end: 5.95 },
    { word: "close-up", start: 6.4, end: 7.05 },
    { word: "por", start: 7.1, end: 7.35 },
    { word: "peça.", start: 7.4, end: 8.05 },
    { word: "Salto", start: 9.2, end: 9.75 },
    { word: "com", start: 9.8, end: 10.05 },
    { word: "alinhamento", start: 10.1, end: 10.95 },
    { word: "3D,", start: 11.0, end: 11.55 },
    { word: "trilha", start: 12.9, end: 13.45 },
    { word: "sobre", start: 13.5, end: 13.9 },
    { word: "conectores,", start: 13.95, end: 14.85 },
    { word: "estação", start: 16.3, end: 16.9 },
    { word: "custom", start: 16.95, end: 17.55 },
    { word: "embutida", start: 17.6, end: 18.35 },
    { word: "e", start: 18.4, end: 18.55 },
    { word: "plano", start: 19.6, end: 20.1 },
    { word: "duplo", start: 20.15, end: 20.65 },
    { word: "antes", start: 21.8, end: 22.25 },
    { word: "da", start: 22.3, end: 22.5 },
    { word: "revelação", start: 22.55, end: 23.3 },
    { word: "final.", start: 23.35, end: 24.1 },
  ],

  trilha: {
    src: "assets/audio/trilha-onde.mp3",
    alvoLufs: -26,
    fadeIn: 1.2,
    fadeOut: 2.0,
    ducking: false,
  },

  cenas: [
    // 1 · Abertura em `livre` demonstrando motor multi-passo + easing + novos verbos
    {
      bloco: "livre",
      dur: 3.5,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "ondas" },
          {
            tipo: "tag",
            texto: "kit-video v3 · vitrine completa",
            x: 140,
            y: 160,
            at: 0.05,
            ease: "power4.out",
          },
          {
            tipo: "titulo",
            linhas: ["CANVAS 2.5D", "VERSÃO 3.0"],
            tamanho: 130,
            glow: true,
            x: 140,
            y: 230,
            at: 0.2,
            anim: "charsSlam",
            ease: "back.out(1.6)",
          },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Multi-passo, sub-alvos, climas dinâmicos, auto-SFX e legenda sincronizada.",
            tamanho: 34,
            cor: "var(--ink-soft)",
            x: 140,
            y: 550,
            w: 1220,
            at: 0.85,
            passos: [{ at: 1.7, anim: "destacar", dur: 0.65 }],
          },
          {
            tipo: "selo",
            texto: "V3 READY",
            rot: -6,
            tamanho: 32,
            x: 1430,
            y: 230,
            at: 0.6,
            anim: "carimbo",
            at2: 2.75,
            anim2: "blurOut",
          },
        ],
      },
    },

    // 2 · Plano-sequência Canvas 2.5D v3
    {
      bloco: "canvas",
      dur: 21.5,
      valores: {
        perspectiva: 1120,
        layout: "hub",
        tempoRelativo: true,
        atmosfera: { tipo: "poeira", quantidade: 30, seed: 42 },
        sfxAuto: true,
        minimapa: true,
        fundo: { qual: "grade-infinita", opacidade: 0.9, z: -340 },
        drift: { ampX: 5, ampY: 3, ampRot: 0.3 },
        dof: { blur: 7, dim: 0.45 },
        motionBlur: { pico: 11 },

        zonas: [
          {
            id: "zona-core",
            rotulo: "NÚCLEO 2.5D",
            estacoes: ["est-hub"],
            cor: "var(--cyan)",
            padding: 75,
          },
          {
            id: "zona-satelites",
            rotulo: "MÓDULOS SATÉLITE",
            estacoes: ["est-vidro", "est-blueprint", "est-custom"],
            cor: "var(--amber)",
            padding: 80,
          },
        ],

        estacoes: [
          {
            id: "est-hub",
            w: 1120,
            h: 620,
            moldura: "hud",
            pecas: [
              { tipo: "tag", texto: "01 · diorama interno + sub-alvo", x: 48, y: 44, at: 0.05 },
              {
                tipo: "titulo",
                linhas: ["PROFUNDIDADE", "EM CAMADAS"],
                tamanho: 78,
                glow: true,
                x: 48,
                y: 96,
                z: 42,
                at: 0.15,
              },
              {
                id: "destaque",
                tipo: "cartao",
                tom: "destaque",
                hud: true,
                x: 48,
                y: 330,
                w: 1020,
                h: 220,
                z: 78,
                pad: "26px 34px",
                at: "@pouso+0.15",
                passos: [{ at: "@pouso+2.4", anim: "destacar", dur: 0.7 }],
                pecas: [
                  {
                    tipo: "texto",
                    tom: "lead",
                    texto: "Camadas com z próprio criam paralaxe real e aceitam close-up em est-hub#destaque.",
                    tamanho: 30,
                    at: null,
                  },
                ],
              },
            ],
          },

          {
            id: "est-vidro",
            w: 1040,
            h: 600,
            ry: 14,
            moldura: "vidro",
            aparecer: "no-foco",
            pecas: [
              { tipo: "tag", texto: "02 · salto + alinhar + vidro", x: 48, y: 44, at: "@chegada+0.25" },
              {
                tipo: "titulo",
                texto: "CÂMERA ALINHADA",
                tamanho: 68,
                x: 48,
                y: 102,
                at: "@pouso+0.05",
              },
              {
                tipo: "texto",
                tom: "lead",
                texto: "A estação nasce inclinada em 14° e a câmera compensa a rotação no pouso.",
                tamanho: 32,
                cor: "var(--ink-soft)",
                x: 48,
                y: 235,
                w: 930,
                at: "@pouso+0.35",
              },
              {
                tipo: "linha",
                x: 48,
                y: 420,
                gap: 16,
                at: "@pouso+0.65",
                pecas: [
                  { tipo: "chip", texto: "Estilo Salto", estilo: "amber", at: null },
                  { tipo: "chip", texto: "Alinhar 3D", estilo: "cyan", at: null },
                  { tipo: "chip", texto: "Clima Amber", estilo: "amber", at: null },
                ],
              },
            ],
          },

          {
            id: "est-blueprint",
            w: 1060,
            h: 600,
            moldura: "blueprint",
            pecas: [
              { tipo: "tag", texto: "03 · trilha na curva + blueprint", x: 48, y: 44, at: "@chegada+0.2" },
              {
                tipo: "titulo",
                texto: "SEGUINDO A CURVA",
                tamanho: 66,
                x: 48,
                y: 100,
                at: "@pouso+0.05",
              },
              {
                tipo: "medidor",
                x: 60,
                y: 230,
                tamanho: 250,
                valor: 98,
                rotulo: "precisão",
                at: "@pouso+0.3",
              },
              {
                tipo: "grafico",
                x: 370,
                y: 225,
                w: 630,
                h: 290,
                valores: [32, 48, 65, 81, 94, 98],
                rotulos: ["v1", "v1.5", "v2", "v2.1", "v2.5", "v3"],
                area: true,
                sufixo: "%",
                at: "@pouso+0.45",
              },
            ],
          },

          {
            id: "est-custom",
            tipo: "custom",
            w: 980,
            h: 580,
            moldura: "cartao",
            html: `
              <div class="v3-orb-wrap">
                <div class="v3-orb-tag">04 · ESTAÇÃO CUSTOM EMBUTIDA</div>
                <svg class="v3-orb-svg" viewBox="0 0 420 260" fill="none">
                  <circle cx="210" cy="130" r="92" stroke="rgba(var(--violet-rgb),0.45)" stroke-width="2" stroke-dasharray="8 8" />
                  <circle class="v3-orb-ring" cx="210" cy="130" r="56" stroke="var(--cyan)" stroke-width="3" />
                  <circle class="v3-orb-core" cx="210" cy="130" r="18" fill="var(--lime)" />
                </svg>
                <div class="v3-orb-title">SVG + GSAP direto dentro do espaço 2.5D</div>
              </div>`,
            css: `
              .v3-orb-wrap { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:14px; padding:36px; }
              .v3-orb-tag { font-family:var(--mono); font-size:22px; letter-spacing:.14em; color:var(--cyan); }
              .v3-orb-svg { width:420px; height:260px; }
              .v3-orb-title { font-family:var(--display); font-size:34px; font-weight:800; color:var(--ink); text-align:center; }`,
            script: `
              const ring = S.querySelector('.v3-orb-ring');
              const core = S.querySelector('.v3-orb-core');
              if (ring) tl.to(ring, { scale: 1.18, opacity: 0.55, transformOrigin: '210px 130px', duration: 2.4, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 0);
              if (core) tl.to(core, { scale: 1.35, transformOrigin: '210px 130px', duration: 1.6, repeat: 8, yoyo: true, ease: 'sine.inOut' }, 0);`,
          },
        ],

        conectores: [
          { de: "est-hub", para: "est-vidro", at: 5.1, dur: 1.2, rotulo: "SALTO 3D" },
          { de: "est-vidro", para: "est-blueprint", at: 8.8, dur: 1.2, rotulo: "TRILHA CURVA" },
          { de: "est-blueprint", para: "est-custom", at: 12.2, dur: 1.2, rotulo: "CUSTOM 2.5D" },
        ],

        props: [
          { x: 1120, y: 120, z: 185, forma: "anel", tamanho: 220, blur: 4, opacidade: 0.42, flutuar: true, girar: 180 },
          { x: -1020, y: -220, z: 165, forma: "anel", tamanho: 240, cor: "var(--lime)", blur: 4, opacidade: 0.34, flutuar: true },
        ],

        camera: [
          { alvo: "est-hub", estilo: "mergulho", acento: "cyan", at: 0.15, dur: 1.0, zoom: 1.0 },
          { alvo: "est-hub#destaque", zoom: 1.26, acento: "cyan", at: 2.9, dur: 1.0, ease: "expo.inOut" },
          { alvo: "est-vidro", estilo: "salto", alinhar: true, rz: -2.0, acento: "amber", at: 5.2, dur: 1.7 },
          { alvo: "est-blueprint", estilo: "trilha", acento: "lime", at: 8.9, dur: 1.7 },
          { alvo: "est-custom", estilo: "orbita", acento: "violet", at: 12.4, dur: 1.7 },
          { alvo: ["est-hub", "est-vidro"], acento: "cyan", at: 15.8, dur: 1.5 },
          { alvo: "geral", estilo: "revelacao", margem: 0.85, acento: "cyan", at: 18.4, dur: 1.6 },
        ],
      },
    },
  ],

  transicoes: [{ nome: "scan", em: 3.25, dur: 0.55 }],

  overlays: [
    { nome: "canto", em: 0.15, dur: 3.0, valores: { rotulo: "kit-video v3 · demo 2.5D" } },
    {
      nome: "legenda",
      em: 0,
      dur: 25.0,
      valores: { estilo: "karaoke", palavrasPorLinha: 5 },
    },
  ],
};
