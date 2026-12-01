export const contrato = {
  nome: "circulo",
  funcao: "pulso de luz cresce do centro, cobre o corte e dissolve",
  duracao: "0.45–0.6 s",
  obrigatorios: [],
  opcionais: ["cor"],
  naoFaz: "usar duas vezes seguidas",
  observacao: "cobre em 42% da duração (ponha `em` ~0.25 s antes do corte) e dissolve no resto",
};

export function montar({ id, dur, valores = {}, formato = "16:9" }) {
  const { cor = "var(--cyan)" } = valores;
  const W = formato === "9:16" ? 1080 : 1920;
  const H = formato === "9:16" ? 1920 : 1080;
  const diam = Math.ceil(Math.hypot(W, H) * 1.28);
  const raio = Math.round(diam / 2);
  const meio = +(dur * 0.42).toFixed(2);
  return {
    transparent: true,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="overflow:hidden">
    <div style="position:absolute;left:${W / 2}px;top:${H / 2}px;width:${diam}px;height:${diam}px;margin:-${raio}px 0 0 -${raio}px;border-radius:50%;background:radial-gradient(circle, ${cor} 0%, var(--bg-2) 62%)" data-at="0" data-anim="circleIn" data-dur="${meio}" data-at2="${meio}" data-anim2="fadeOut" data-dur2="${+(dur - meio).toFixed(2)}"></div>
  </div>`,
  };
}
