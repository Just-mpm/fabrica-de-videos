/* ============================================================
   TRANSIÇÃO `fita-corte` — Ribbon Sweep em Curva Bézier v4
   Inspirada em 00:35–00:37 da referência: uma fita orgânica
   dupla cruza a tela em arco fluido costurando a troca de cena.
   ============================================================ */

export const contrato = {
  nome: "fita-corte",
  funcao: "fita fluida dupla em arco que atravessa a tela costurando o corte entre cenas",
  duracao: "0.5–0.75 s",
  obrigatorios: [],
  opcionais: ["cor", "cor2"],
  naoFaz: "não bloqueia texto permanente; sai 100% do quadro no fim",
};

export function montar({ id, dur = 0.62, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { cor = "#10b981", cor2 = "#6d28d9" } = valores;

  return {
    transparent: true,
    css: `
      .fc-svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <svg class="fc-svg" viewBox="0 0 1920 1080" preserveAspectRatio="none" data-layout-ignore>
      <path class="fc-p1" d="M-240 860 C 420 120, 1180 960, 2160 220" fill="none" stroke="${cor2}" stroke-width="520" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1.15"/>
      <path class="fc-p2" d="M-240 860 C 420 120, 1180 960, 2160 220" fill="none" stroke="${cor}" stroke-width="260" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1.2" stroke-dashoffset="1.15"/>
    </svg>
  </div>`,
    script: `
      const p1 = S.querySelector('.fc-p1');
      const p2 = S.querySelector('.fc-p2');
      if (p1 && p2) {
        tl.fromTo(p1, { strokeDashoffset: 1.15 }, { strokeDashoffset: -1.15, duration: dur, ease: 'power3.inOut' }, 0);
        tl.fromTo(p2, { strokeDashoffset: 1.15 }, { strokeDashoffset: -1.15, duration: dur * 0.92, ease: 'power3.inOut' }, dur * 0.05);
      }
    `,
  };
}
