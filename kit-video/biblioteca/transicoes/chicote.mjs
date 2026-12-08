/* ============================================================
   TRANSIÇÃO `chicote` — Whip Pan com Motion Blur & Flash v4
   Inspirada nos cortes energéticos do bloco editorial (01:04 / 01:17):
   um rastro veloz de blur direcional + filete de luz cruza a tela
   cobrindo exatamente o ponto de corte.
   ============================================================ */

export const contrato = {
  nome: "chicote",
  funcao: "whip pan direcional veloz com rastro de motion blur e flash sutil no ponto de corte",
  duracao: "0.38–0.55 s",
  obrigatorios: [],
  opcionais: ["direcao", "cor", "brilho"],
  naoFaz: "não usar muito longa (>0.7s perde o impacto de chicote)",
  observacao: "posicione `em` ~0.22s antes do corte entre duas cenas",
};

export function montar({ id, dur = 0.46, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const {
    direcao = "esquerda",
    cor = "#0b0d14",
    brilho = "rgba(255, 224, 178, 0.55)",
  } = valores;

  const horizontal = direcao === "esquerda" || direcao === "direita";
  const sinal = direcao === "direita" || direcao === "baixo" ? 1 : -1;
  const dist = horizontal ? Math.round(W * 1.45) : Math.round(H * 1.45);
  const fromProp = horizontal ? `{ x: ${-sinal * dist} }` : `{ y: ${-sinal * dist} }`;
  const toProp = horizontal ? `{ x: ${sinal * dist} }` : `{ y: ${sinal * dist} }`;
  const gradDir = horizontal ? "90deg" : "180deg";

  return {
    transparent: true,
    css: `
      .ch-band {
        position: absolute; inset: -120px; pointer-events: none;
        background: linear-gradient(${gradDir},
          transparent 0%,
          ${cor} 24%,
          ${cor} 50%,
          ${brilho} 54%,
          ${cor} 62%,
          transparent 100%);
        filter: blur(22px);
      }
      .ch-streak {
        position: absolute; inset: 0; pointer-events: none;
        background: linear-gradient(${gradDir}, transparent 35%, ${brilho} 50%, transparent 65%);
        mix-blend-mode: screen;
        opacity: 0;
      }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="ch-band" data-layout-ignore></div>
    <div class="ch-streak" data-layout-ignore></div>
  </div>`,
    script: `
      const band = S.querySelector('.ch-band');
      const streak = S.querySelector('.ch-streak');
      if (band) {
        tl.fromTo(band, ${fromProp}, { ...${toProp}, duration: dur, ease: 'power3.inOut' }, 0);
      }
      if (streak) {
        tl.fromTo(streak, { opacity: 0 }, { opacity: 0.85, duration: dur * 0.45, ease: 'power2.in' }, 0);
        tl.to(streak, { opacity: 0, duration: dur * 0.55, ease: 'power2.out' }, dur * 0.45);
      }
    `,
  };
}
