export const contrato = {
  nome: "cortina",
  funcao: "persianas horizontais cobrem a tela em faixas e dissolvem",
  duracao: "0.5–0.7 s",
  obrigatorios: [],
  opcionais: ["cor", "faixas"],
  naoFaz: "usar duas vezes seguidas",
};

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const { cor = "var(--panel)", faixas = 6 } = valores;
  const W = formato === "9:16" ? 1080 : 1920;
  const H = formato === "9:16" ? 1920 : 1080;
  const entra = +(dur * 0.45).toFixed(2);
  const alcance = Math.round(W * 1.35);
  const bandas = Array.from({ length: faixas }, (_, i) => {
    const h = H / faixas;
    return `<div style="position:absolute;left:-100px;width:${W + 200}px;height:${h.toFixed(2)}px;top:${(i * h).toFixed(2)}px;background:${cor};border-top:1px solid rgba(var(--cyan-rgb),.35)" data-at="${(i * 0.03).toFixed(2)}" data-anim="wipeR" data-to="${alcance}" data-dur="${entra}"></div>`;
  }).join("");

  return {
    transparent: true,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    <div data-at2="${entra}" data-anim2="fadeOut" data-dur2="${+(dur - entra).toFixed(2)}">${bandas}</div>
  </div>`,
  };
}
