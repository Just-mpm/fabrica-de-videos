/* ============================================================
   TRANSIÇÃO `rasgo` — Paper Rip Editorial v5
   Duas metades com bordas rasgadas em SVG fecham o quadro no
   corte e se rasgam para fora revelando a nova cena.
   ============================================================ */

export const contrato = {
  nome: "rasgo",
  funcao: "duas folhas com borda rasgada fecham sobre o corte e se abrem revelando a próxima cena",
  duracao: "0.5–0.75 s",
  obrigatorios: [],
  opcionais: ["cor"],
  naoFaz: "não bloqueia texto após concluir",
};

export function montar({ id, dur = 0.6, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { cor = "#efe3c8" } = valores;
  const m = +(dur * 0.46).toFixed(3);
  const r = +(dur - m).toFixed(3);

  return {
    transparent: true,
    css: `
      .rsg-half { position: absolute; left: 0; right: 0; height: 56%; pointer-events: none; filter: drop-shadow(0 12px 26px rgba(0,0,0,0.55)); }
      .rsg-top { top: 0; }
      .rsg-bot { bottom: 0; }
      .rsg-svg { width: 100%; height: 100%; display: block; }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="rsg-half rsg-top" data-layout-ignore>
      <svg class="rsg-svg" viewBox="0 0 1000 500" preserveAspectRatio="none">
        <path d="M0 0 L1000 0 L1000 460 L930 488 L860 452 L790 492 L710 458 L640 490 L560 450 L480 488 L400 456 L320 492 L240 454 L160 486 L80 458 L0 482 Z" fill="${cor}"/>
      </svg>
    </div>
    <div class="rsg-half rsg-bot" data-layout-ignore>
      <svg class="rsg-svg" viewBox="0 0 1000 500" preserveAspectRatio="none">
        <path d="M0 500 L1000 500 L1000 40 L930 12 L860 48 L790 8 L710 42 L640 10 L560 50 L480 12 L400 44 L320 8 L240 46 L160 14 L80 42 L0 18 Z" fill="${cor}"/>
      </svg>
    </div>
  </div>`,
    script: `
      const top = S.querySelector('.rsg-top');
      const bot = S.querySelector('.rsg-bot');
      if (top && bot) {
        tl.fromTo(top, { y: '-110%' }, { y: '0%', duration: ${m}, ease: 'power3.inOut' }, 0);
        tl.fromTo(bot, { y: '110%' }, { y: '0%', duration: ${m}, ease: 'power3.inOut' }, 0);
        tl.to(top, { y: '-110%', duration: ${r}, ease: 'power3.in' }, ${m});
        tl.to(bot, { y: '110%', duration: ${r}, ease: 'power3.in' }, ${m});
      }
    `,
  };
}
