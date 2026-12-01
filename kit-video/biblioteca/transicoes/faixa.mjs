export const contrato = {
  nome: "faixa",
  funcao: "faixa diagonal de luz atravessa a tela cobrindo o corte",
  duracao: "0.45–0.6 s",
  obrigatorios: [],
  opcionais: ["cor"],
  naoFaz: "usar em corte comum",
};

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const { cor = "var(--cyan)" } = valores;
  const W = formato === "9:16" ? 1080 : 1920;
  const H = formato === "9:16" ? 1920 : 1080;
  const largura = Math.round(W * 1.45);
  const alcance = Math.round(W * 1.5);
  return {
    transparent: true,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    <div style="position:absolute;top:-700px;bottom:-700px;left:${-Math.round(W * 0.45)}px;width:${largura}px;background:linear-gradient(90deg, rgba(var(--cyan-rgb),0) 0%, ${cor} 26%, var(--bg-2) 62%, var(--bg-2) 100%);box-shadow:0 0 90px rgba(var(--cyan-rgb),.45)" data-at="0" data-anim="wipeR" data-rot="14" data-to="${alcance}" data-dur="${dur}"></div>
  </div>`,
  };
}
