import { entrada, envolver, px } from "./base.mjs";

export const contrato = {
  nome: "barra",
  funcao: "barra de comparação com rótulo e valor: quanto cada opção ocupa",
  usa: "rotulo, valor, max, sufixo, w, h, cor, x, y, at, anim",
  naoFaz: "valor sem escala; barra decorativa",
};

export function montar(p = {}) {
  const {
    rotulo = "",
    valor = 0,
    max = 100,
    sufixo = "%",
    w = null,
    h = 16,
    cor = "var(--cyan)",
    at = 0.4,
    anim = "fade",
  } = p;

  const pct = Math.max(0, Math.min(100, (valor / max) * 100));
  const largura = w != null ? px(w) : p.x != null || p.left != null ? "780px" : "100%";
  const temRotulo = Boolean(rotulo);
  const cols = temRotulo
    ? "minmax(120px, 0.34fr) minmax(80px, 1fr) auto"
    : "minmax(80px, 1fr) auto";

  return {
    html: envolver(
      p,
      `<div style="width:${largura};max-width:100%;display:grid;grid-template-columns:${cols};align-items:center;gap:18px" ${entrada(p, { anim, at })}>
        ${temRotulo ? `<div style="min-width:0;font-family:var(--body);font-weight:600;font-size:28px;line-height:1.15;color:var(--ink)">${rotulo}</div>` : ""}
        <div style="min-width:0;height:${px(h)};border-radius:999px;background:rgba(var(--line-rgb),.12);overflow:hidden">
          <div style="width:${pct}%;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--blue),${cor});box-shadow:0 0 20px rgba(var(--cyan-rgb),.5);transform-origin:left center" data-at="${typeof at === "number" ? (at + 0.1).toFixed(2) : at}" data-anim="growX" data-dur="0.9"></div>
        </div>
        <div style="display:flex;align-items:baseline;justify-content:flex-end;gap:4px;white-space:nowrap">
          <span style="font-family:var(--mono);font-weight:600;font-size:30px;color:${cor}" data-at="${typeof at === "number" ? (at + 0.1).toFixed(2) : at}" data-anim="count" data-to="${valor}" data-dur="0.9">0</span>
          ${sufixo ? `<span style="font-family:var(--mono);font-size:28px;color:var(--ink-dim)">${sufixo}</span>` : ""}
        </div>
      </div>`,
    ),
  };
}
