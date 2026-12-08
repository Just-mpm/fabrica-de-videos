/* ============================================================
   TRANSIÇÃO `persiana` — Cinema Shutter / Trailer Blades v5
   6 lâminas paralelas escalonadas fecham e abrem o quadro
   com ritmo de trailer de cinema.
   ============================================================ */

export const contrato = {
  nome: "persiana",
  funcao: "lâminas cinematográficas paralelas estilo trailer que fecham e abrem revelando a próxima cena",
  duracao: "0.5–0.75 s",
  obrigatorios: [],
  opcionais: ["cor", "corBorda", "laminas"],
  naoFaz: "não usar mais de 10 lâminas (mantém leitura limpa)",
};

export function montar({ id, dur = 0.62, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const { cor = "#070a12", corBorda = "var(--cyan)", laminas = 6 } = valores;
  const n = Math.max(3, Math.min(10, Math.round(Number(laminas) || 6)));
  const m = +(dur * 0.45).toFixed(3);
  const r = +(dur - m).toFixed(3);

  const blades = Array.from({ length: n }, () => `<div class="ps-blade" style="background:${cor};border-right:2px solid ${corBorda}"></div>`).join("");

  return {
    transparent: true,
    css: `
      .ps-grid { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(${n}, 1fr); pointer-events: none; }
      .ps-blade { width: 100%; height: 100%; transform-origin: left center; }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="ps-grid" data-layout-ignore>${blades}</div>
  </div>`,
    script: `
      const blades = S.querySelectorAll('.ps-blade');
      if (blades.length) {
        tl.fromTo(blades, { scaleX: 0 }, { scaleX: 1.02, duration: ${(m * 0.78).toFixed(3)}, stagger: 0.025, ease: 'expo.inOut' }, 0);
        tl.to(blades, { scaleX: 0, transformOrigin: 'right center', duration: ${(r * 0.82).toFixed(3)}, stagger: 0.025, ease: 'expo.inOut' }, ${m});
      }
    `,
  };
}
