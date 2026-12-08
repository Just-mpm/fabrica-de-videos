/* ============================================================
   OVERLAY `cinema-look` — Direção de Fotografia & Pós-Produção v4
   100% determinístico (seek-safe via GSAP):
     - Grão de película sutil em passos determinísticos
     - Vinheta cinematográfica
     - Letterbox opcional (barras 2.39:1)
     - Light leak (quente | frio)
     - Flashes / pulso cromático em instantes de impacto
   ============================================================ */

export const contrato = {
  nome: "cinema-look",
  funcao: "camada de direção de fotografia: grão de película determinístico, vinheta, letterbox, light leak e pulsos de impacto",
  duracao: "cena ou vídeo inteiro",
  obrigatorios: [],
  opcionais: ["grao", "vinheta", "letterbox", "vazamento", "impactos", "corVazamento"],
  naoFaz: "não cobre texto com opacidade sólida; pointer-events:none e data-layout-ignore",
  observacao: "pode ser usado como overlay manual ou ativado no topo da montagem via `look: { grao: 0.09, vinheta: 0.55 }`",
};

function esc(s) {
  return String(s ?? "").replace(/"/g, "&quot;");
}

export function montar({ id, dur = 10, valores = {}, formato = "16:9" }) {
  const vertical = formato === "9:16";
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;

  const {
    grao = 0.08,
    vinheta = 0.45,
    letterbox = false,
    vazamento = false,
    impactos = [],
    corVazamento = null,
  } = valores;

  const barraH = letterbox
    ? typeof letterbox === "number" && letterbox > 10
      ? Math.round(letterbox)
      : vertical
        ? 0
        : Math.round(H * 0.085)
    : 0;

  const leakColor =
    corVazamento ||
    (vazamento === "quente"
      ? "rgba(255, 166, 77, 0.16)"
      : vazamento === "frio"
        ? "rgba(0, 212, 255, 0.14)"
        : null);

  const filterId = `cl-grain-${esc(id)}`;

  const partes = [];

  if (vinheta > 0) {
    const vOp = Math.max(0, Math.min(0.9, Number(vinheta)));
    partes.push(
      `<div class="cl-vig" data-layout-ignore style="opacity:${vOp.toFixed(2)}"></div>`,
    );
  }

  if (leakColor) {
    partes.push(
      `<div class="cl-leak" data-layout-ignore style="background:radial-gradient(62% 78% at 8% 12%, ${leakColor} 0%, transparent 68%), radial-gradient(54% 64% at 94% 88%, ${leakColor} 0%, transparent 70%)"></div>`,
    );
  }

  if (grao > 0) {
    const gOp = Math.max(0, Math.min(0.35, Number(grao)));
    partes.push(`
    <svg class="cl-grain" data-layout-ignore width="${W + 160}" height="${H + 160}" viewBox="0 0 ${W + 160} ${H + 160}" style="opacity:${gOp.toFixed(3)}">
      <defs>
        <filter id="${filterId}" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.78" numOctaves="2" seed="7" stitchTiles="stitch"/>
          <feColorMatrix type="saturate" values="0"/>
        </filter>
      </defs>
      <rect width="100%" height="100%" filter="url(#${filterId})"/>
    </svg>`);
  }

  if (Array.isArray(impactos) && impactos.length > 0) {
    partes.push(`<div class="cl-flash" data-layout-ignore></div>`);
  }

  if (barraH > 0) {
    partes.push(
      `<div class="cl-bar cl-bar-top" data-layout-ignore style="height:${barraH}px"></div>`,
      `<div class="cl-bar cl-bar-bot" data-layout-ignore style="height:${barraH}px"></div>`,
    );
  }

  const impactosLimpos = (Array.isArray(impactos) ? impactos : [])
    .map((t) => Number(t))
    .filter((t) => Number.isFinite(t) && t >= 0);

  const scriptLinhas = [];
  if (grao > 0) {
    const passos = Math.max(12, Math.min(240, Math.round(dur * 12)));
    scriptLinhas.push(`
      const grain = S.querySelector('.cl-grain');
      if (grain) {
        const steps = ${passos};
        const stepDur = dur / steps;
        for (let i = 0; i < steps; i++) {
          const ox = -((i * 53) % 140);
          const oy = -((i * 89) % 140);
          tl.set(grain, { x: ox, y: oy }, i * stepDur);
        }
      }`);
  }

  if (leakColor) {
    scriptLinhas.push(`
      const leak = S.querySelector('.cl-leak');
      if (leak) {
        tl.fromTo(leak, { opacity: 0.55, scale: 1 }, { opacity: 0.95, scale: 1.06, duration: Math.max(2, dur * 0.5), yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0);
      }`);
  }

  if (impactosLimpos.length > 0) {
    scriptLinhas.push(`
      const flash = S.querySelector('.cl-flash');
      if (flash) {
        tl.set(flash, { opacity: 0 }, 0);
        ${impactosLimpos
          .map(
            (t) =>
              `tl.fromTo(flash, { opacity: 0.28 }, { opacity: 0, duration: 0.34, ease: 'power3.out' }, ${t.toFixed(3)});`,
          )
          .join("\n        ")}
      }`);
  }

  if (barraH > 0) {
    scriptLinhas.push(`
      const bTop = S.querySelector('.cl-bar-top');
      const bBot = S.querySelector('.cl-bar-bot');
      if (bTop && bBot) {
        tl.fromTo(bTop, { y: -${barraH} }, { y: 0, duration: 0.65, ease: 'power3.out' }, 0);
        tl.fromTo(bBot, { y: ${barraH} }, { y: 0, duration: 0.65, ease: 'power3.out' }, 0);
      }`);
  }

  return {
    transparent: true,
    css: `
      .cl-vig {
        position: absolute; inset: 0; pointer-events: none;
        background: radial-gradient(88% 82% at 50% 48%, transparent 50%, rgba(0, 0, 0, 0.84) 100%);
      }
      .cl-leak {
        position: absolute; inset: -40px; pointer-events: none;
        mix-blend-mode: screen;
      }
      .cl-grain {
        position: absolute; left: 0; top: 0; pointer-events: none;
        mix-blend-mode: overlay;
      }
      .cl-flash {
        position: absolute; inset: 0; pointer-events: none; opacity: 0;
        background: radial-gradient(circle at 50% 50%, rgba(255,255,255,0.65) 0%, rgba(0,212,255,0.22) 48%, transparent 80%);
        mix-blend-mode: screen;
      }
      .cl-bar {
        position: absolute; left: 0; right: 0; background: #030407; pointer-events: none;
      }
      .cl-bar-top { top: 0; }
      .cl-bar-bot { bottom: 0; }
    `,
    body: `
  <div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}" style="pointer-events:none;overflow:hidden">
    ${partes.join("\n    ")}
  </div>`,
    script: scriptLinhas.join("\n"),
  };
}
