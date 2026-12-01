/* ============================================================
   DEMO 9:16 (SHORTS) — KIT-VIDEO ROBUSTO
   Demonstra paridade vertical (1080×1920), empilhamento opt-in
   (`layout: "pilha"`), auto-ajuste de título (`ajustar: true`),
   transições/overlays verticais com zona segura de legendas e
   cartão final 9:16.
   ============================================================ */

import { efeito } from "../biblioteca/som.mjs";

export default {
  titulo: "Demo Shorts 9:16 — Paridade Vertical",
  slug: "demo-shorts",
  formato: "9:16",
  watermark: null,

  cenas: [
    // 1 · Abertura vertical com empilhamento automático (`layout: "pilha"`)
    {
      bloco: "livre",
      dur: 4.2,
      valores: {
        layout: "pilha",
        pilha: { gap: 34 },
        pecas: [
          { tipo: "fundo", qual: "ondas" },
          { tipo: "tag", texto: "kit-video · shorts 9:16", at: 0.05 },
          {
            tipo: "titulo",
            linhas: ["LAYOUT LIMPO", "SEM CÁLCULO", "NO VERTICAL"],
            tamanho: 108,
            ajustar: true,
            glow: true,
            at: 0.25,
            anim: "charsSlam",
          },
          {
            tipo: "texto",
            tom: "lead",
            texto: "Empilhamento opt-in, zona segura de legendas e checagem real no navegador.",
            tamanho: 34,
            cor: "var(--ink-soft)",
            at: 0.9,
          },
          {
            tipo: "linha",
            gap: 14,
            at: 1.5,
            pecas: [
              { tipo: "chip", texto: "9:16 nativo", estilo: "cyan", tamanho: 28, at: null },
              { tipo: "chip", texto: "pilha opt-in", estilo: "violet", tamanho: 28, at: null },
            ],
          },
          { tipo: "selo", texto: "SHORTS OK", rot: -6, tamanho: 30, at: 2.1 },
        ],
      },
    },

    // 2 · Checklist vertical em pilha
    {
      bloco: "livre",
      dur: 4.8,
      valores: {
        layout: "pilha",
        pilha: { gap: 36 },
        pecas: [
          { tipo: "fundo", qual: "aurora", opacidade: 0.9 },
          { tipo: "tag", texto: "blindagem automática", at: 0.08 },
          {
            tipo: "titulo",
            linhas: ["ZERO TEXTO", "FORA DO LUGAR"],
            tamanho: 92,
            ajustar: true,
            at: 0.25,
          },
          {
            tipo: "checklist",
            titulo: "GARANTIAS",
            w: 792,
            at: 0.75,
            itens: [
              { texto: "Âncoras recursivas", nota: "Erro imediato se faltar palavra", ok: true },
              { texto: "Sem conflito GSAP", nota: "Rotação limpa via data-rot", ok: true },
              { texto: "Zona segura Shorts", nota: "Margem livre para legendas", ok: true },
            ],
          },
        ],
      },
    },

    // 3 · Cartão final vertical 9:16
    {
      bloco: "livre",
      dur: 10,
      valores: {
        pecas: [
          { tipo: "fundo", qual: "grade", opacidade: 0.65 },
          {
            tipo: "fim",
            titulo: "SEU CANAL",
            sub: "Vídeos em 16:9 e 9:16 com a mesma consistência",
            promessa: ["assista também", "o próximo episódio"],
            at: 0.2,
          },
        ],
      },
    },
  ],

  transicoes: [
    { nome: "scan", em: 3.9, dur: 0.6 },
    { nome: "circulo", em: 8.7, dur: 0.6 },
  ],

  overlays: [
    { nome: "canto", em: 0.2, dur: 3.4, valores: { rotulo: "kit-video · shorts" } },
    { nome: "carimbo", em: 5.8, dur: 1.8, valores: { texto: "APROVADO", tom: "cyan", canto: "br" } },
  ],

  sfx: [
    efeito("assets/sfx/acervo/transicao_swipe-esq-dir_01.wav", 3.92, { alvo: -18 }),
    efeito("assets/sfx/acerto.wav", 5.85, { alvo: -19 }),
  ],
};
