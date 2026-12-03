import { tracos } from "../pecas/marcador.mjs";

export const contrato = {
  nome: "rabisco",
  funcao: "marca à mão sobre um ponto da cena (círculo, retângulo arredondado ou seta), desenhada por cima",
  duracao: "1,2–2 s",
  obrigatorios: ["caixa ou alvo"],
  opcionais: ["alvo", "padding", "forma", "cor", "grossura", "rot", "fatias", "at", "dur"],
  naoFaz: "contornar parágrafo inteiro; rabisco é para apontar um elemento ou fórmula",
  observacao:
    "informe `alvo` (ID de peça da cena, seletor CSS `#id`/`.classe`, ou `{ cena, seletor, pecaId, padding, at }`) para medição automática pelo build, ou `caixa: { left, top, width, height }` em px como fallback manual",
};

/* o traço é o mesmo da peça `marcador`; aqui ele vira um overlay numa faixa
   acima das cenas, para apontar algo que a montagem já desenhou */
export function montar({ id, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const {
    forma = "circulo",
    caixa = vertical
      ? { left: 160, top: 520, width: 520, height: 260 }
      : { left: 600, top: 400, width: 520, height: 300 },
    cor = "var(--cyan)",
    grossura = 8,
    rot = 0,
    fatias = 34,
    at = 0.05,
    dur = 0.9,
  } = valores;

  const left = Math.round(Number(caixa.left ?? 0));
  const top = Math.round(Number(caixa.top ?? 0));
  const w = Math.max(60, Math.round(Number(caixa.width ?? 240)));
  const h = Math.max(60, Math.round(Number(caixa.height ?? 120)));
  const desenho = tracos(forma, w, h, grossura, fatias);
  if (!desenho) throw new Error(`rabisco: forma "${forma}" não existe — use: circulo, caixa, seta`);

  const glowColor = String(cor).includes("amber")
    ? "rgba(var(--amber-rgb),.5)"
    : String(cor).includes("lime")
      ? "rgba(var(--lime-rgb),.5)"
      : String(cor).includes("violet")
        ? "rgba(var(--violet-rgb),.5)"
        : String(cor).includes("red")
          ? "rgba(var(--red-rgb),.5)"
          : "rgba(var(--cyan-rgb),.5)";

  return {
    transparent: true,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="pointer-events:none">
    <div style="position:absolute;left:${left}px;top:${top}px;width:${w}px;height:${h}px;transform:rotate(${rot}deg)">
      <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke="${cor}" stroke-linecap="round" stroke-linejoin="round" style="overflow:visible;filter:drop-shadow(0 0 14px ${glowColor})" data-at="${at}" data-anim="trace" data-dur="${dur}">
        ${desenho}
      </svg>
    </div>
  </div>`,
  };
}
