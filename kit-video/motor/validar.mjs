/* ============================================================
   UTILITÁRIOS DE VALIDAÇÃO — KIT-VIDEO v5.2 (`motor/validar.mjs`)
   Compartilhado por `motor/compilar.mjs`, `biblioteca/pecas/index.mjs`
   e `ferramentas/novo-video.mjs`.
   ============================================================ */

export const TEMAS_VALIDOS = [
  "padrao",
  "ciencia",
  "claro-tech",
  "editorial",
  "financas",
  "kinetic",
  "noir-luz",
  "quadro-branco",
  "retro",
];

export const ANIMS_VALIDOS = [
  "rise",
  "riseSlow",
  "fade",
  "pop",
  "slam",
  "slideL",
  "slideR",
  "drop",
  "draw",
  "growX",
  "growY",
  "scanIn",
  "blurIn",
  "glitchIn",
  "abre",
  "gira",
  "vira",
  "giraLoop",
  "words",
  "chars",
  "charsSlam",
  "zoomIn",
  "drift",
  "flutua",
  "blink",
  "tecla",
  "sobe",
  "desce",
  "varre",
  "shake",
  "unsquish",
  "wipeR",
  "wipeD",
  "marca",
  "mascara",
  "pulso",
  "circleIn",
  "onda",
  "ondaCampo",
  "fadeOut",
  "transparenta",
  "destacar",
  "pulsarForte",
  "balancar",
  "flutuarSuave",
  "slideOutL",
  "slideOutR",
  "dropOut",
  "shrinkOut",
  "blurOut",
  "wipeOut",
  "elastico",
  "focoIn",
  "fitaIn",
  "respiracao",
  "luzVarre",
  "count",
  "trace",
  "arco",
  "equalizador",
  "sublinha",
  "embaralha",
  "maquina",
  "marcaTexto",
  "odometro",
  "slamRot",
  "carimbo",
  "tachar",
];

function normalizarComparacao(s) {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Distância de Levenshtein entre duas strings (case-insensitive e sem acentos por padrão).
 */
export function distanciaLevenshtein(a, b, { normalizar = true } = {}) {
  const s = normalizar ? normalizarComparacao(a) : String(a ?? "");
  const t = normalizar ? normalizarComparacao(b) : String(b ?? "");
  if (s === t) return 0;
  if (!s.length) return t.length;
  if (!t.length) return s.length;

  const prev = new Array(t.length + 1);
  const curr = new Array(t.length + 1);
  for (let j = 0; j <= t.length; j += 1) prev[j] = j;

  for (let i = 1; i <= s.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= t.length; j += 1) {
      const custo = s[i - 1] === t[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + custo);
    }
    for (let j = 0; j <= t.length; j += 1) prev[j] = curr[j];
  }
  return prev[t.length];
}

/**
 * Retorna a string mais próxima de `input` em `lista` com distância de Levenshtein <= maxDist.
 * Também considera correspondência de prefixo/substring quando `input` >= 3 caracteres.
 */
export function sugerirMaisProximo(input, lista = [], maxDist = 3) {
  const res = sugerirMaisProximos(input, lista, { maxDist, limite: 1 });
  return res.length ? res[0] : null;
}

/**
 * Retorna até `limite` sugestões mais próximas de `input` em `lista` (Levenshtein <= maxDist).
 */
export function sugerirMaisProximos(input, lista = [], { maxDist = 3, limite = 3 } = {}) {
  const alvo = normalizarComparacao(input);
  if (!alvo || !Array.isArray(lista) || lista.length === 0) return [];

  const vistos = new Set();
  const candidatos = [];

  for (const raw of lista) {
    const item = String(raw ?? "").trim();
    if (!item) continue;
    const norm = normalizarComparacao(item);
    if (!norm || vistos.has(norm)) continue;
    vistos.add(norm);

    const dist = distanciaLevenshtein(alvo, norm, { normalizar: false });
    const ehPrefixo = alvo.length >= 3 && (norm.startsWith(alvo) || alvo.startsWith(norm));
    const ehSubstring = !ehPrefixo && alvo.length >= 3 && (norm.includes(alvo) || alvo.includes(norm));

    if (ehPrefixo) {
      candidatos.push({ item, score: Math.min(dist, 1.2 + Math.abs(norm.length - alvo.length) * 0.05), dist });
    } else if (dist <= maxDist) {
      candidatos.push({ item, score: dist - (ehSubstring ? 0.5 : 0), dist });
    } else if (ehSubstring && dist <= maxDist + 3) {
      candidatos.push({ item, score: 2.2 + Math.abs(norm.length - alvo.length) * 0.05, dist });
    }
  }

  candidatos.sort((a, b) => a.score - b.score || a.dist - b.dist || a.item.localeCompare(b.item));
  return candidatos.slice(0, limite).map((c) => c.item);
}

/**
 * Cria um objeto de erro ou aviso estruturado e acionável (`{ codigo, cena, onde, campo, mensagem, fix }`).
 */
export function criarDiagnostico({
  codigo = "ERRO",
  cena = null,
  onde = null,
  campo = null,
  mensagem = "",
  fix = null,
} = {}) {
  const out = {
    codigo,
    cena: cena || onde || null,
    onde: onde || cena || null,
    campo: campo || null,
    mensagem,
  };
  if (fix) out.fix = fix;
  return out;
}

/**
 * Formata uma lista de diagnósticos em texto legível com `Fix:` acionável por item.
 */
export function formatarDiagnosticos(lista = [], prefixo = "✖") {
  return lista
    .map((d) => {
      const local = [d.cena || d.onde, d.campo].filter(Boolean).join(".");
      const cab = `  ${prefixo} [${d.codigo || "ERRO"}]${local ? ` ${local}:` : ""} ${d.mensagem}`;
      return d.fix ? `${cab}\n      Fix: ${d.fix}` : cab;
    })
    .join("\n");
}
