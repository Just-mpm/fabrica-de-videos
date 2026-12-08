/* ============================================================
   DEMO 16:9 — KIT-VIDEO v5 (ESTÚDIO UNIVERSAL · ZERO x/y)
   Escrita 100% SEM coordenadas manuais `x`/`y`, exercitando:
     - Layouts automáticos: `palco`, `split`, `trio`
     - 4 novos mundos visuais: `financas`, `ciencia`, `quadro-branco`, `retro`
     - 4 novas transições: `zoom-corte`, `flash-luz`, `rasgo`, `persiana`
     - 5 novas peças: `capitulo`, `notificacao-cinema`, `medidor-cinema`,
       `linha-historia`, `spotlight-foto`

   Build:
     node motor/build.mjs montagem/demo-v5-universal.mjs
   ============================================================ */

import { presetCinema } from "../biblioteca/presets-cinema.mjs";

export default {
  ...presetCinema("financas", "16:9"),
  titulo: "Demo Kit-Video v5 — Estúdio Universal Zero x/y",
  slug: "demo-v5-universal",
  formato: "16:9",
  fim: 0,
  watermark: null,

  cenas: [
    // 1 · Mundo FINANÇAS · Layout `palco` + `capitulo`
    {
      id: "u01-financas-cap",
      bloco: "livre",
      dur: 3.6,
      tema: "financas",
      valores: {
        layout: "palco",
        camera: { zoomDe: 1.0, zoomPara: 1.04, respiracao: 0.2 },
        pecas: [
          {
            tipo: "capitulo",
            numero: "05",
            rotulo: "KIT-VIDEO",
            titulo: "ESTÚDIO UNIVERSAL",
            sub: "Zero x/y manual · 8 mundos · 72 peças",
            at: 0,
            dur: 2.2,
          },
        ],
      },
    },

    // 2 · Mundo FINANÇAS · Layout `split` + `notificacao-cinema` + `medidor-cinema`
    {
      id: "u02-financas-split",
      bloco: "livre",
      dur: 4.6,
      tema: "financas",
      transicao: "zoom-corte",
      valores: {
        layout: "split",
        camera: { zoomDe: 1.0, zoomPara: 1.03 },
        pecas: [
          {
            tipo: "notificacao-cinema",
            app: "MERCADO · AGORA",
            hora: "09:30",
            titulo: "Decisão em segundos",
            mensagem: "Layouts automáticos posicionam tudo sem uma única coordenada manual.",
          },
          {
            tipo: "medidor-cinema",
            de: 15,
            para: 94,
            valorTexto: "94%",
            rotulo: "VELOCIDADE DE PRODUÇÃO",
            sub: "Até uma IA simples monta sem errar",
          },
        ],
      },
    },

    // 3 · Mundo CIÊNCIA · Layout `palco` + `linha-historia`
    {
      id: "u03-ciencia-linha",
      bloco: "livre",
      dur: 4.8,
      tema: "ciencia",
      transicao: "persiana",
      valores: {
        layout: "palco",
        camera: { zoomDe: 1.0, zoomPara: 1.03 },
        pecas: [
          {
            tipo: "linha-historia",
            titulo: "EVOLUÇÃO DO ESTÚDIO · TEMA CIÊNCIA",
            dur: 2.4,
            marcos: [
              { ano: "V2", titulo: "Peças 2D + Voz" },
              { ano: "V3", titulo: "Canvas 2.5D 3D" },
              { ano: "V4", titulo: "Motor Cinema" },
              { ano: "V5", titulo: "Zero x/y Universal", destaque: true },
            ],
          },
        ],
      },
    },

    // 4 · Mundo QUADRO-BRANCO · Layout `trio` + 3 `notificacao-cinema`
    {
      id: "u04-quadro-trio",
      bloco: "livre",
      dur: 4.6,
      tema: "quadro-branco",
      transicao: "rasgo",
      valores: {
        layout: "trio",
        camera: { zoomDe: 1.03, zoomPara: 1.0 },
        pecas: [
          {
            tipo: "notificacao-cinema",
            app: "PASSO 01",
            hora: "",
            titulo: "Escolha o mundo",
            mensagem: "Finanças, ciência, editorial ou quadro-branco.",
          },
          {
            tipo: "notificacao-cinema",
            app: "PASSO 02",
            hora: "",
            titulo: "Escolha o layout",
            mensagem: "Palco, split, mural ou trio sem calcular pixels.",
          },
          {
            tipo: "notificacao-cinema",
            app: "PASSO 03",
            hora: "",
            titulo: "Renderize",
            mensagem: "Som, transições e safe zone resolvidos no build.",
          },
        ],
      },
    },

    // 5 · Mundo RETRO · Layout `split` + `card-perfil` + `grafico-linha` (100% autocontido!)
    {
      id: "u05-retro-split",
      bloco: "livre",
      dur: 4.8,
      tema: "retro",
      transicao: "flash-luz",
      valores: {
        layout: "split",
        camera: { zoomDe: 1.0, zoomPara: 1.03 },
        pecas: [
          {
            tipo: "card-perfil",
            nome: "Kit-Video v5",
            sub: "74 peças · 8 mundos · 12 transições",
            fatos: [
              "100% determinístico e seek-safe",
              "Layouts automáticos sem calcular x/y",
              "Pronto para vídeos 16:9 e Shorts 9:16",
            ],
          },
          {
            tipo: "grafico-linha",
            titulo: "PRODUTIVIDADE",
            variacao: "+340%",
          },
        ],
      },
    },
  ],
};
