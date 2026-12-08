/* ============================================================
   TRANSIÇÃO `zoom-corte` — Crash Zoom / Zoom-Through v5
   Anéis luminosos radiais + flash central aceleram para fora
   cobrindo o corte com sensação de mergulho de câmera.
   ============================================================ */

export const contrato = {
  nome: "zoom-corte",
  funcao: "mergulho radial veloz com anéis de luz e flash central cobrindo o corte",
  duracao: "0.42–0.6 s",
  obrigatorios: [],
  opcionais: ["cor", "corFundo"],
  naoFaz: "não usar muito lenta (>0.75s perde o impacto de crash zoom)",
};

export function montar({ id, dur = 0.5, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { cor = "var(--cyan)", corFundo = "#05070d" } = valores;
  const diam = Math.ceil(Math.hypot(W, H) * 1.15);
  const r = Math.round(diam / 2);

  return {
    transparent: true,
    css: `
      .zc-veil {
        position: absolute; inset: 0; pointer-events: none; opacity: 0;
        background: radial-gradient(circle at 50% 50%, ${cor} 0%, ${corFundo} 62%);
      }
      .zc-ring {
        position: absolute; left: 50%; top: 50%;
        width: ${diam}px; height: ${diam}px; margin: -${r}px 0 0 -${r}px;
        border-radius: 50%; border: 18px solid ${cor};
        filter: blur(8px); mix-blend-mode: screen; pointer-events: none; opacity: 0;
      }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="zc-veil" data-layout-ignore></div>
    <div class="zc-ring zc-r1" data-layout-ignore></div>
    <div class="zc-ring zc-r2" data-layout-ignore></div>
  </div>`,
    script: `
      const veil = S.querySelector('.zc-veil');
      const r1 = S.querySelector('.zc-r1');
      const r2 = S.querySelector('.zc-r2');
      const m = dur * 0.46;
      if (veil) {
        tl.fromTo(veil, { scale: 0.25, opacity: 0 }, { scale: 1.2, opacity: 0.96, duration: m, ease: 'expo.in' }, 0);
        tl.to(veil, { scale: 1.8, opacity: 0, duration: dur - m, ease: 'expo.out' }, m);
      }
      if (r1) {
        tl.fromTo(r1, { scale: 0.08, opacity: 0.9 }, { scale: 1.45, opacity: 0, duration: dur * 0.9, ease: 'power3.out' }, 0);
      }
      if (r2) {
        tl.fromTo(r2, { scale: 0.05, opacity: 0.85 }, { scale: 1.35, opacity: 0, duration: dur * 0.85, ease: 'power3.out' }, dur * 0.14);
      }
    `,
  };
}
