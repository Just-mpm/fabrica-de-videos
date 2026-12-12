/* Base das peças: posição em px e atributos de animação.

   Toda peça recebe as mesmas chaves de entrada:
     x, y, w, h (ou left/top/right/bottom)  → posição no quadro 1920×1080
     at, anim, dur                          → primeira entrada
     at2, anim2, dur2                       → segunda animação no mesmo elemento
     extras                                 → atributos crus (ex. data-layout-ignore)

   Sem x/y, a peça sai no fluxo do container onde foi colocada. É isso que
   permite usar a mesma peça solta na cena e dentro de um cartão.
*/

export const px = (v) => {
  if (typeof v === "number") return `${v}px`;
  const s = String(v).trim();
  if (/^-?\d+(?:\.\d+)?(?:\s+-?\d+(?:\.\d+)?){0,3}$/.test(s)) {
    return s
      .split(/\s+/)
      .map((n) => (n === "0" ? "0px" : `${n}px`))
      .join(" ");
  }
  return s;
};

function escapeAttr(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function idAttr(p = {}) {
  return p && p.id != null && String(p.id).trim()
    ? ` data-peca-id="${escapeAttr(String(p.id).trim())}"`
    : "";
}

function ehPassoAnim(item) {
  return Boolean(item && typeof item === "object" && (item.at !== undefined || item.anim !== undefined));
}

function limparPassosAnim(lista) {
  return lista.map((s) => {
    const out = {};
    for (const k of [
      "at", "anim", "dur", "ease", "to", "from", "rot", "rot0",
      "origem", "escala", "cor", "alfa", "spread", "blur", "yde", "yto",
    ]) {
      if (s[k] !== undefined && s[k] !== null) out[k] = s[k];
    }
    return out;
  });
}

export function attrs(p = {}) {
  const out = [];
  if (p.id != null && String(p.id).trim()) out.push(`data-peca-id="${escapeAttr(String(p.id).trim())}"`);
  if (p.at != null) out.push(`data-at="${p.at}"`);
  if (p.anim) out.push(`data-anim="${escapeAttr(p.anim)}"`);
  if (p.dur != null) out.push(`data-dur="${p.dur}"`);
  if (p.ease) out.push(`data-ease="${escapeAttr(p.ease)}"`);
  if (p.at2 != null) out.push(`data-at2="${p.at2}"`);
  if (p.anim2) out.push(`data-anim2="${escapeAttr(p.anim2)}"`);
  if (p.dur2 != null) out.push(`data-dur2="${p.dur2}"`);
  if (p.ease2) out.push(`data-ease2="${escapeAttr(p.ease2)}"`);
  if (p.to != null) out.push(`data-to="${p.to}"`);
  if (p.rot != null) out.push(`data-rot="${p.rot}"`);
  if (p.rot0 != null) out.push(`data-de="${p.rot0}"`);
  if (p.origem) out.push(`data-origem="${escapeAttr(p.origem)}"`);
  if (p.escala != null) out.push(`data-escala="${p.escala}"`);

  const passosRaw = Array.isArray(p.passosAnim) && p.passosAnim.length > 0
    ? p.passosAnim
    : Array.isArray(p.passos) && p.passos.length > 0 && p.passos.every(ehPassoAnim)
      ? p.passos
      : null;
  if (passosRaw) {
    out.push(`data-passos="${escapeAttr(JSON.stringify(limparPassosAnim(passosRaw)))}"`);
  }

  if (p.extras) out.push(String(p.extras));
  return out.join(" ");
}

/* junta a entrada da peça com os defaults do tipo, respeitando `at: null`
   (null significa "não anima", undefined significa "usa o default") */
export function entrada(p = {}, defaults = {}) {
  const out = { ...p };
  for (const k of [
    "at", "anim", "dur", "ease",
    "at2", "anim2", "dur2", "ease2",
    "to", "rot", "rot0", "origem", "escala",
    "passos", "passosAnim", "id",
  ]) {
    if (out[k] === undefined && defaults[k] !== undefined) out[k] = defaults[k];
  }
  return attrs(out);
}

export function caixa(p = {}) {
  const s = [];
  const querCentro = p.x === "centro" || p.left === "centro" || p.centralizar === true;
  if (querCentro) {
    const W = p.formato === "9:16" ? 1080 : 1920;
    const wNum = Number(p.w);
    if (Number.isFinite(wNum) && wNum > 0) {
      s.push(`left:${Math.round((W - wNum) / 2)}px`);
    } else {
      s.push("left:0px", "right:0px", "margin-left:auto", "margin-right:auto");
    }
  } else if (p.left != null) {
    s.push(`left:${px(p.left)}`);
  } else if (p.x != null) {
    s.push(`left:${px(p.x)}`);
  }
  if (p.top != null) s.push(`top:${px(p.top)}`);
  else if (p.y != null) s.push(`top:${px(p.y)}`);
  if (p.right != null && !querCentro) s.push(`right:${px(p.right)}`);
  if (p.bottom != null) s.push(`bottom:${px(p.bottom)}`);
  if (p.w != null) s.push(`width:${px(p.w)}`);
  if (p.h != null) s.push(`height:${px(p.h)}`);
  return s.join(";");
}

export function posicionada(p = {}) {
  return p.centralizar === true || ["x", "y", "left", "top", "right", "bottom"].some((k) => p[k] != null);
}

/* embrulha a peça num div absoluto só quando há posição;
   sem posição, devolve o HTML como está para fluir no container */
export function envolver(p, html, { cls = "", style = "", extra = "" } = {}) {
  if (!posicionada(p)) return html;
  const partes = [caixa(p), style].filter(Boolean).join(";");
  return `<div${cls ? ` class="${cls}"` : ""} style="position:absolute;${partes}"${extra ? ` ${extra}` : ""}>${html}</div>`;
}

/* pinta palavras dentro de um texto com uma classe do sistema visual.
   Aceita a palavra em minúscula e com a inicial maiúscula: a regra de caixa
   (biblioteca/prosa.mjs) sobe a primeira letra da frase antes de pintar, então
   "ia" no começo da frase vira "Ia" e continua sendo destacada. */
export function pintar(texto, palavras = [], classe = "hl-cyan") {
  if (!texto) return texto;
  const lista = (Array.isArray(palavras) ? palavras : [palavras]).filter(Boolean);
  const formas = lista.flatMap((alvo) => {
    const s = String(alvo);
    const cap = s.charAt(0).toLocaleUpperCase("pt-BR") + s.slice(1);
    return cap === s ? [s] : [s, cap];
  });
  return formas.reduce(
    (acc, alvo) => acc.split(alvo).join(`<span class="${classe}">${alvo}</span>`),
    String(texto),
  );
}

/* texto com marca-texto de luz estático (o animado é o verbo `marca`) */
export const comMarcador = (texto) => `<span class="marca">${texto}</span>`;
