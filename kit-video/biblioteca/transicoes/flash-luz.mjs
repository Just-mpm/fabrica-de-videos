/* ============================================================
   TRANSIÇÃO `flash-luz` — Light Leak Burn de Película v5
   Queimado orgânico quente (âmbar/ouro) ou frio (ciano/branco)
   que cresce suavemente, banha o ponto de corte e dissolve.
   ============================================================ */

export const contrato = {
  nome: "flash-luz",
  funcao: "queimado orgânico de película (light leak) quente ou frio que dissolve o corte",
  duracao: "0.55–0.85 s",
  obrigatorios: [],
  opcionais: ["tom", "cor1", "cor2"],
  naoFaz: "não gera corte seco; ideal para passagens emocionais e documentário",
};

export function montar({ id, dur = 0.7, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { tom = "quente", cor1 = null, cor2 = null } = valores;

  const c1 = cor1 || (tom === "frio" ? "rgba(0, 212, 255, 0.92)" : "rgba(255, 168, 60, 0.94)");
  const c2 = cor2 || (tom === "frio" ? "rgba(224, 247, 255, 0.96)" : "rgba(255, 236, 185, 0.96)");

  return {
    transparent: true,
    css: `
      .flz-layer {
        position: absolute; inset: -100px; pointer-events: none; opacity: 0;
        mix-blend-mode: screen;
      }
      .flz-a {
        background: radial-gradient(65% 75% at 22% 45%, ${c1} 0%, transparent 70%);
        filter: blur(28px);
      }
      .flz-b {
        background: radial-gradient(60% 70% at 78% 55%, ${c2} 0%, ${c1} 35%, transparent 74%);
        filter: blur(20px);
      }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="flz-layer flz-a" data-layout-ignore></div>
    <div class="flz-layer flz-b" data-layout-ignore></div>
  </div>`,
    script: `
      const a = S.querySelector('.flz-a');
      const b = S.querySelector('.flz-b');
      const m = dur * 0.45;
      if (a) {
        tl.fromTo(a, { x: -120, opacity: 0, scale: 0.85 }, { x: 40, opacity: 0.98, scale: 1.15, duration: m, ease: 'sine.in' }, 0);
        tl.to(a, { x: 180, opacity: 0, scale: 1.3, duration: dur - m, ease: 'sine.out' }, m);
      }
      if (b) {
        tl.fromTo(b, { x: 120, opacity: 0, scale: 0.8 }, { x: -20, opacity: 0.95, scale: 1.2, duration: m, ease: 'sine.in' }, dur * 0.06);
        tl.to(b, { x: -160, opacity: 0, scale: 1.35, duration: Math.max(0.15, dur - m - 0.06), ease: 'sine.out' }, m + 0.06);
      }
    `,
  };
}
