/* ============================================================
   TRANSIÇÃO `flash-tema` — Inversão Rápida Escuro <-> Claro
   Flash horizontal rápido de luz (0.35s) parametrizado pelos
   tokens do canal para trocar polaridade de tema sem perder ritmo.
   ============================================================ */

export const contrato = {
  nome: "flash-tema",
  funcao: "flash horizontal rápido de luz para alternar polaridade de tema (escuro ↔ claro)",
  duracao: "0.32–0.45 s",
  obrigatorios: [],
  opcionais: ["tom", "cor"],
  naoFaz: "não segura tela escura por muito tempo; pensado para cortes ágeis de virada",
};

export function montar({ id, dur = 0.36, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { tom = "claro", cor = null } = valores;

  const corBase =
    cor ||
    (tom === "escuro"
      ? "var(--bg)"
      : tom === "ciano"
        ? "var(--cyan)"
        : "var(--ice, #f2f8ff)");
  const corBorda = "rgba(var(--cyan-rgb), 0.92)";

  return {
    transparent: true,
    css: `
      .ftm-veu {
        position: absolute; inset: 0; opacity: 0; pointer-events: none;
        background: ${corBase};
      }
      .ftm-feixe {
        position: absolute; top: -10%; bottom: -10%; width: 22%;
        left: -25%; opacity: 0; pointer-events: none;
        background: linear-gradient(90deg, transparent, ${corBorda}, #ffffff, ${corBorda}, transparent);
        filter: blur(18px);
        transform: skewX(-12deg);
      }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="ftm-veu" data-layout-ignore></div>
    <div class="ftm-feixe" data-layout-ignore></div>
  </div>`,
    script: `
      const veu = S.querySelector('.ftm-veu');
      const feixe = S.querySelector('.ftm-feixe');
      const meio = dur * 0.45;
      if (veu) {
        tl.fromTo(veu, { opacity: 0 }, { opacity: 0.94, duration: meio, ease: 'power2.in' }, 0);
        tl.to(veu, { opacity: 0, duration: Math.max(0.1, dur - meio), ease: 'power2.out' }, meio);
      }
      if (feixe) {
        tl.fromTo(
          feixe,
          { x: 0, opacity: 0 },
          { x: W * 1.48, opacity: 0.92, duration: dur, ease: 'power3.inOut' },
          0
        );
        tl.to(feixe, { opacity: 0, duration: dur * 0.25, ease: 'power1.out' }, dur * 0.72);
      }
    `,
  };
}
