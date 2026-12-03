export const contrato = {
  nome: "canto",
  funcao: "moldura de interface: quatro cantos de HUD e um rótulo pequeno, entrando e saindo",
  duracao: "2–4 s",
  obrigatorios: [],
  opcionais: ["rotulo"],
  naoFaz: "ficar o vídeo inteiro; é um acento de interface",
};

export function montar({ id, valores = {}, formato = "16:9" }) {
  const { rotulo = "SEU CANAL" } = valores;
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const insetX = vertical ? 44 : 58;
  const insetTop = vertical ? 96 : 58;
  const insetBottom = vertical ? 380 : 58;

  const cantos = ["tl", "tr", "bl", "br"]
    .map((c) => {
      const pos = {
        tl: `left:${insetX}px;top:${insetTop}px;border-left:2px solid rgba(var(--cyan-rgb),.55);border-top:2px solid rgba(var(--cyan-rgb),.55);border-top-left-radius:8px`,
        tr: `right:${insetX}px;top:${insetTop}px;border-right:2px solid rgba(var(--cyan-rgb),.55);border-top:2px solid rgba(var(--cyan-rgb),.55);border-top-right-radius:8px`,
        bl: `left:${insetX}px;bottom:${insetBottom}px;border-left:2px solid rgba(var(--cyan-rgb),.55);border-bottom:2px solid rgba(var(--cyan-rgb),.55);border-bottom-left-radius:8px`,
        br: `right:${insetX}px;bottom:${insetBottom}px;border-right:2px solid rgba(var(--cyan-rgb),.55);border-bottom:2px solid rgba(var(--cyan-rgb),.55);border-bottom-right-radius:8px`,
      }[c];
      return `<div style="position:absolute;width:34px;height:34px;${pos}"></div>`;
    })
    .join("");

  return {
    transparent: true,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
    <div style="position:absolute;inset:0" data-at="0.05" data-anim="fade" data-dur="0.4">
      ${cantos}
      <div data-layout-ignore style="position:absolute;left:${insetX + 46}px;top:${insetTop - 2}px;font-family:var(--body);font-weight:800;font-size:24px;letter-spacing:.16em;text-transform:uppercase;color:rgba(var(--ink-soft-rgb),.88)">${rotulo}</div>
    </div>
  </div>`,
  };
}
