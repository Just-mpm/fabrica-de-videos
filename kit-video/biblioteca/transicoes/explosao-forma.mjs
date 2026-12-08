/* ============================================================
   TRANSIÇÃO `explosao-forma` — Shape Wipe Kinetic Pop v4
   Inspirada em 00:31–00:36 da referência: um círculo ou pílula
   explode de um ponto até preencher 100% da tela e retrai
   revelando a nova cena com energia elástica.
   ============================================================ */

export const contrato = {
  nome: "explosao-forma",
  funcao: "forma geométrica (círculo ou pílula) que explode preenchendo a tela e retrai revelando a nova cena",
  duracao: "0.5–0.75 s",
  obrigatorios: [],
  opcionais: ["cor", "cor2", "forma", "cx", "cy"],
  naoFaz: "não usar duas vezes seguidas com a mesma cor",
  observacao: "pico de cobertura em 45% da duração — posicione `em` ~0.28s antes do corte",
};

export function montar({ id, dur = 0.6, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const {
    cor = "#6d28d9",
    cor2 = "#00d4ff",
    forma = "circulo",
    cx = W / 2,
    cy = H / 2,
  } = valores;

  const diam = Math.ceil(Math.hypot(W, H) * 1.25);
  const r = Math.round(diam / 2);
  const meio = +(dur * 0.45).toFixed(3);
  const resto = +(dur - meio).toFixed(3);
  const radiusCss = forma === "pilula" ? "28%" : "50%";

  return {
    transparent: true,
    css: `
      .ef-shape {
        position: absolute;
        left: ${cx}px; top: ${cy}px;
        width: ${diam}px; height: ${diam}px;
        margin: -${r}px 0 0 -${r}px;
        border-radius: ${radiusCss};
        pointer-events: none;
      }
      .ef-s1 { background: ${cor2}; }
      .ef-s2 { background: ${cor}; }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden;pointer-events:none">
    <div class="ef-shape ef-s1" data-layout-ignore></div>
    <div class="ef-shape ef-s2" data-layout-ignore></div>
  </div>`,
    script: `
      const s1 = S.querySelector('.ef-s1');
      const s2 = S.querySelector('.ef-s2');
      if (s1 && s2) {
        tl.fromTo(s1, { scale: 0.01, opacity: 1 }, { scale: 1.05, opacity: 1, duration: ${meio}, ease: 'expo.inOut' }, 0);
        tl.fromTo(s2, { scale: 0.01, opacity: 1 }, { scale: 1.05, opacity: 1, duration: ${(meio * 0.92).toFixed(3)}, ease: 'expo.inOut' }, 0.04);
        tl.to(s2, { scale: 0.01, opacity: 0, duration: ${(resto * 0.9).toFixed(3)}, ease: 'expo.in' }, ${meio});
        tl.to(s1, { scale: 0.01, opacity: 0, duration: ${resto}, ease: 'expo.in' }, ${(meio + 0.04).toFixed(3)});
      }
    `,
  };
}
