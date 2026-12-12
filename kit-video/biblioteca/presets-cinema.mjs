/* ============================================================
   PRESETS CINEMATOGRÁFICOS — KIT-VIDEO v4.2
   Configura tema, pós-produção (`look`) e `sfxAuto` em 1 linha:

     import { presetCinema } from "../biblioteca/presets-cinema.mjs";
     export default {
       ...presetCinema("documentario", "9:16"),
       titulo: "...",
       cenas: [ ... ],
     };
   ============================================================ */

export const PRESETS_CINEMA = {
  documentario: (formato = "16:9") => ({
    tema: "editorial",
    sfxAuto: true,
    look: {
      grao: 0.085,
      vinheta: 0.45,
      letterbox: formato === "16:9",
      vazamento: "quente",
    },
  }),
  "noir-tech": (formato = "16:9") => ({
    tema: "noir-luz",
    sfxAuto: true,
    look: {
      grao: 0.075,
      vinheta: 0.44,
      letterbox: formato === "16:9",
      vazamento: "frio",
    },
  }),
  "kinetic-pop": (formato = "16:9") => ({
    tema: "kinetic",
    sfxAuto: true,
    look: {
      grao: 0.02,
      vinheta: 0,
      letterbox: formato === "16:9",
      vazamento: false,
    },
  }),
  financas: (formato = "16:9") => ({
    tema: "financas",
    sfxAuto: true,
    look: {
      grao: 0.07,
      vinheta: 0.44,
      letterbox: formato === "16:9",
      vazamento: "quente",
    },
  }),
  ciencia: (formato = "16:9") => ({
    tema: "ciencia",
    sfxAuto: true,
    look: {
      grao: 0.06,
      vinheta: 0.38,
      letterbox: formato === "16:9",
      vazamento: "frio",
    },
  }),
  "quadro-branco": (formato = "16:9") => ({
    tema: "quadro-branco",
    sfxAuto: true,
    look: {
      grao: 0.025,
      vinheta: 0,
      letterbox: formato === "16:9",
      vazamento: false,
    },
  }),
  retro: (formato = "16:9") => ({
    tema: "retro",
    sfxAuto: true,
    look: {
      grao: 0.11,
      vinheta: 0.5,
      letterbox: formato === "16:9",
      vazamento: "quente",
    },
  }),
  "claro-tech": (formato = "16:9") => ({
    tema: "claro-tech",
    sfxAuto: true,
    look: {
      grao: 0.025,
      vinheta: 0.12,
      letterbox: false,
      vazamento: false,
    },
  }),
};

export function presetCinema(nome = "documentario", formato = "16:9", overrides = {}) {
  const fn = PRESETS_CINEMA[nome];
  if (!fn) {
    throw new Error(
      `presetCinema: "${nome}" não existe — use: ${Object.keys(PRESETS_CINEMA).join(", ")}`,
    );
  }
  const base = fn(formato);
  return {
    ...base,
    ...overrides,
    look: overrides.look === false ? null : { ...base.look, ...(overrides.look || {}) },
  };
}
