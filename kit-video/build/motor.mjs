/* ============================================================
   MOTOR RUNTIME DO KIT-VIDEO (GSAP Seek-Safe)
   Fornece o runtime compartilhado (`assets/lib/kit-motor.js`)
   e o bloco inline enxuto por composição HTML (mantendo cada
   composição pequena e limpa para o `hyperframes lint`).
   Compatível com HyperFrames (16:9 e 9:16), sem conflitos entre
   CSS transform estático e propriedades animadas pelo GSAP.
   ============================================================ */

export function codigoMotorCompartilhado() {
  return `/* kit-motor.js — runtime seek-safe do kit-video (gerado pelo build) */
window.__kitMotor = function kitMotor(S, cfg, extraFn) {
  if (!S) return gsap.timeline({ paused: true });
  const dur = Number(cfg.dur) || 0;
  const W = Number(cfg.W) || 1920;
  const H = Number(cfg.H) || 1080;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.6 } });

  const num = (v) => (v === undefined || v === '' ? NaN : parseFloat(v));

  const kinds = {
    rise:      () => ({ from: { y: 34, opacity: 0 },  to: { y: 0, opacity: 1 } }),
    riseSlow:  () => ({ from: { y: 58, opacity: 0 },  to: { y: 0, opacity: 1, duration: 0.95 } }),
    fade:      () => ({ from: { opacity: 0 },          to: { opacity: 1, duration: 0.72 } }),
    pop:       () => ({ from: { scale: 0.6, opacity: 0 }, to: { scale: 1, opacity: 1, ease: 'back.out(1.6)' } }),
    slam:      () => ({ from: { scale: 2.15, opacity: 0 }, to: { scale: 1, opacity: 1, duration: 0.3, ease: 'power4.inOut' } }),
    slideL:    () => ({ from: { x: -95, opacity: 0 }, to: { x: 0, opacity: 1 } }),
    slideR:    () => ({ from: { x: 95, opacity: 0 },  to: { x: 0, opacity: 1 } }),
    drop:      () => ({ from: { y: -110, opacity: 0 }, to: { y: 0, opacity: 1, ease: 'power4.out' } }),
    draw:      () => ({ from: { strokeDashoffset: 1.1, opacity: 1 }, to: { strokeDashoffset: 0, duration: 0.9, ease: 'sine.inOut' } }),
    growX:     () => ({ from: { scaleX: 0, opacity: 1, transformOrigin: 'left center' }, to: { scaleX: 1 } }),
    growY:     () => ({ from: { scaleY: 0, opacity: 1, transformOrigin: 'center bottom' }, to: { scaleY: 1 } }),
    scanIn:    () => ({ from: { clipPath: 'inset(0 0 100% 0)', opacity: 1 }, to: { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'power3.inOut' } }),
    blurIn:    () => ({ from: { filter: 'blur(16px)', opacity: 0 }, to: { filter: 'blur(0px)', opacity: 1, duration: 0.9, ease: 'power2.out' } }),
    glitchIn:  () => ({ from: { x: -10, skewX: 9, opacity: 0 }, to: { x: 0, skewX: 0, opacity: 1, duration: 0.42, ease: 'steps(6)' } }),
    abre:      (el) => ({
      from: { scaleX: 1, opacity: 1, transformOrigin: el.dataset.origem || 'left center' },
      to: {
        scaleX: Number.isFinite(num(el.dataset.escala)) ? num(el.dataset.escala) : 0.2,
        duration: 1.1,
        ease: 'power2.inOut',
      },
    }),
    gira:      (el) => ({
      from: {
        rotation: Number.isFinite(num(el.dataset.de)) ? num(el.dataset.de) : 0,
        opacity: 1,
        transformOrigin: el.dataset.origem || 'center center',
      },
      to: {
        rotation: Number.isFinite(num(el.dataset.rot)) ? num(el.dataset.rot) : 0,
        duration: 1.1,
        ease: 'power2.out',
      },
    }),
    vira:      (el) => ({
      from: {
        rotationY: Number.isFinite(num(el.dataset.de)) ? num(el.dataset.de) : 78,
        opacity: 1,
        transformOrigin: el.dataset.origem || 'left center',
      },
      to: {
        rotationY: Number.isFinite(num(el.dataset.rot)) ? num(el.dataset.rot) : -78,
        duration: 1,
        ease: 'power2.inOut',
      },
    }),
    giraLoop:  (el) => ({
      from: { rotation: 0, opacity: 1, transformOrigin: 'center center' },
      to: { rotation: 360, duration: Number.isFinite(num(el.dataset.dur)) ? num(el.dataset.dur) : 24, ease: 'none' },
    }),
    words:     () => ({ from: { y: 26, opacity: 0 }, to: { y: 0, opacity: 1 }, stagger: 0.072 }),
    chars:     () => ({ from: { y: 42, opacity: 0, rotation: -8 }, to: { y: 0, opacity: 1, rotation: 0, duration: 0.52 }, stagger: 0.044 }),
    charsSlam: () => ({ from: { scale: 2.3, opacity: 0, rotation: -9 }, to: { scale: 1, opacity: 1, rotation: 0, duration: 0.34 }, stagger: 0.058 }),
    zoomIn:    () => ({ from: { scale: 1.14, opacity: 0 }, to: { scale: 1, opacity: 1, duration: 1.4, ease: 'sine.out' } }),
    drift:     () => ({ from: { y: 0 }, to: { y: -14, duration: 1.2, ease: 'sine.inOut' } }),
    flutua:    () => ({ from: { y: 0 }, to: { y: -18, duration: 1.8, ease: 'sine.inOut', repeat: 3, yoyo: true } }),
    blink:     () => ({ from: { opacity: 1 }, to: { opacity: 0, duration: 0.5, ease: 'none', repeat: 7, yoyo: true } }),
    tecla:     () => ({ from: { opacity: 0.22 }, to: { opacity: 1, duration: 0.34, ease: 'sine.inOut', repeat: 9, yoyo: true } }),
    sobe:      (el) => ({ from: { y: 0 }, to: { y: -(num(el.dataset.to) || 600), duration: 6, ease: 'none' } }),
    desce:     (el) => ({ from: { y: 0 }, to: { y: num(el.dataset.to) || Math.round(H + 16), duration: Number.isFinite(num(el.dataset.dur)) ? num(el.dataset.dur) : 3.6, ease: 'none' } }),
    varre:     (el) => ({
      from: {
        x: Number.isFinite(num(el.dataset.de)) ? num(el.dataset.de) : -200,
        y: Number.isFinite(num(el.dataset.yde)) ? num(el.dataset.yde) : 0,
        opacity: 1,
      },
      to: {
        x: Number.isFinite(num(el.dataset.to)) ? num(el.dataset.to) : 600,
        y: Number.isFinite(num(el.dataset.yto)) ? num(el.dataset.yto) : 0,
        duration: Number.isFinite(num(el.dataset.dur)) ? num(el.dataset.dur) : 2.4,
        ease: el.dataset.ease || 'sine.inOut',
      },
    }),
    shake:     () => ({ from: { rotation: 0 }, to: { rotation: 1.6, duration: 0.48, ease: 'sine.inOut' } }),
    unsquish:  () => ({ from: { scaleY: 0.55, opacity: 0 }, to: { scaleY: 1, opacity: 1, ease: 'power4.out' } }),
    wipeR:     (el) => {
      const d = Number.isFinite(num(el.dataset.to)) ? num(el.dataset.to) : Math.round(W * 1.35);
      return { from: { x: -d }, to: { x: d, ease: 'power2.inOut' } };
    },
    wipeD:     (el) => {
      const d = Number.isFinite(num(el.dataset.to)) ? num(el.dataset.to) : Math.round(H * 1.35);
      return { from: { y: -d }, to: { y: d, ease: 'power2.inOut' } };
    },
    marca:     () => ({ from: { backgroundSize: '0% 100%', opacity: 0 }, to: { backgroundSize: '100% 100%', opacity: 1, duration: 0.5, ease: 'power2.inOut' } }),
    mascara:   () => ({ from: { clipPath: 'inset(0 100% 0 0)' }, to: { clipPath: 'inset(0 0% 0 0)', duration: 0.75, ease: 'power3.inOut' } }),
    pulso:     () => ({ from: { scale: 1 }, to: { scale: 1.04, duration: 0.42, repeat: 3, yoyo: true, ease: 'sine.inOut' } }),
    circleIn:  () => ({ from: { scale: 0.02, opacity: 1 }, to: { scale: 1, opacity: 1, ease: 'power3.inOut' } }),
    onda:      () => ({ from: { scale: 1, opacity: 0.55 }, to: { scale: 1.19, opacity: 0, duration: 1.35, ease: 'power1.out' }, semPreRender: true }),
    ondaCampo: (el) => {
      const cor = el.dataset.cor || '255,255,255';
      const alfa = el.dataset.alfa || '0.5';
      const spread = Number.isFinite(num(el.dataset.spread)) ? num(el.dataset.spread) : 24;
      const blur = Number.isFinite(num(el.dataset.blur)) ? num(el.dataset.blur) : 0;
      return {
        from: { boxShadow: '0 0 0 0px rgba(' + cor + ',' + alfa + ')' },
        to: { boxShadow: '0 0 ' + blur + 'px ' + spread + 'px rgba(' + cor + ',0)', duration: 1.4, ease: 'power1.out' },
      };
    },
    fadeOut:   () => ({ from: { opacity: 1 }, to: { opacity: 0, ease: 'power1.in' } }),
    transparenta: (el) => ({
      from: { opacity: 1 },
      to: {
        opacity: Number.isFinite(num(el.dataset.to)) ? num(el.dataset.to) : 0.16,
        duration: 0.85,
        ease: 'power2.out',
      },
    }),
  };

  const targetsFor = (el, kind) => {
    if (kind === 'words') {
      const alvos = el.querySelectorAll('.wd');
      return alvos.length ? alvos : el;
    }
    if (kind === 'chars' || kind === 'charsSlam') {
      const alvos = el.querySelectorAll('.ch');
      return alvos.length ? alvos : el;
    }
    if (kind === 'equalizador') {
      const alvos = el.querySelectorAll('.eq');
      return alvos.length ? alvos : el;
    }
    return el;
  };

  const run = (el, atKey, animKey, durKey) => {
    const at = num(el.dataset[atKey]);
    if (!Number.isFinite(at) || at < 0) return;
    const kind = el.dataset[animKey] || 'rise';
    const durAttr = num(el.dataset[durKey]);

    if (kind === 'vira' && el.parentElement) {
      tl.set(el.parentElement, { perspective: 1200 }, 0);
    }

    if (kind === 'count') {
      const to = num(el.dataset.to) || 0;
      const de = Number.isFinite(num(el.dataset.from)) ? num(el.dataset.from) : 0;
      const obj = { v: de };
      const fmt = (n) => String(Math.round(n)).replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
      el.textContent = fmt(de);
      tl.set(el, { opacity: 0 }, 0);
      tl.to(el, { opacity: 1, duration: 0.18 }, at);
      tl.to(obj, {
        v: to,
        duration: Number.isFinite(durAttr) ? durAttr : 1.3,
        ease: 'power2.out',
        onUpdate: () => { el.textContent = fmt(obj.v); },
      }, at);
      return;
    }

    if (kind === 'trace') {
      const segs = el.querySelectorAll('[data-seg]');
      const total = Number.isFinite(durAttr) ? durAttr : 0.8;
      if (!segs.length) return;
      tl.fromTo(segs, { opacity: 0 }, {
        opacity: 1,
        duration: Math.max(0.08, total / (segs.length * 1.6)),
        stagger: total / segs.length,
        ease: 'none',
      }, at);
      return;
    }

    if (kind === 'arco') {
      const alvo = Math.max(0, Math.min(100, Number.isFinite(num(el.dataset.to)) ? num(el.dataset.to) : 75));
      tl.fromTo(el, { strokeDashoffset: 110 }, {
        strokeDashoffset: 100 - alvo,
        duration: Number.isFinite(durAttr) ? durAttr : 1.4,
        ease: 'power2.inOut',
      }, at);
      return;
    }

    if (kind === 'equalizador') {
      const alvos = targetsFor(el, kind);
      tl.fromTo(alvos, { scaleY: 0.18, opacity: 0.35 }, {
        scaleY: 1,
        opacity: 1,
        duration: 0.5,
        stagger: 0.035,
        ease: 'power2.out',
      }, at);
      return;
    }

    if (kind === 'sublinha') {
      const path = el.querySelector('path');
      tl.set(el, { opacity: 0 }, 0);
      tl.to(el, { opacity: 1, duration: 0.22 }, at);
      if (path) {
        tl.fromTo(path, { strokeDashoffset: 1.1 }, {
          strokeDashoffset: 0,
          duration: Number.isFinite(durAttr) ? durAttr : 0.7,
          ease: 'power1.inOut',
        }, at + 0.08);
      }
      return;
    }

    if (kind === 'embaralha' || kind === 'maquina') {
      const original = el.textContent;
      const total = Number.isFinite(durAttr)
        ? durAttr
        : kind === 'maquina'
          ? Math.min(2.4, 0.05 * original.length + 0.4)
          : Math.min(1.4, 0.045 * original.length + 0.5);
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*';
      const obj = { p: 0 };
      if (kind === 'maquina') el.textContent = '';
      tl.to(obj, {
        p: 1,
        duration: total,
        ease: 'none',
        onUpdate() {
          if (kind === 'maquina') {
            const n = Math.floor(obj.p * original.length);
            el.textContent = original.slice(0, n) + (obj.p < 0.999 ? '|' : '');
            return;
          }
          const reveal = Math.floor(obj.p * original.length);
          const tick = Math.floor(obj.p * 16);
          let out = '';
          for (let i = 0; i < original.length; i += 1) {
            const ch = original[i];
            if (i < reveal || ch === ' ') { out += ch; continue; }
            const seed = (i * 97 + tick * 31 + 7) % 997;
            out += alphabet[seed % alphabet.length];
          }
          el.textContent = out;
        },
      }, at);
      return;
    }

    if (kind === 'slamRot') {
      const r = num(el.dataset.rot);
      const ang = Number.isFinite(r) ? r : -4;
      tl.set(el, { opacity: 0 }, 0);
      tl.fromTo(el,
        { scale: 1.9, opacity: 0, rotation: ang * 3.2 },
        { scale: 1, opacity: 1, rotation: ang, duration: Number.isFinite(durAttr) ? durAttr : 0.42, ease: 'power4.out' },
        at);
      return;
    }

    const spec = (kinds[kind] || kinds.rise)(el);
    const target = targetsFor(el, kind);
    const from = Object.assign({}, spec.from);
    const to = Object.assign({}, spec.to);
    if (Number.isFinite(durAttr)) to.duration = durAttr;
    if (spec.stagger) to.stagger = spec.stagger;

    const rotBase = num(el.dataset.rot);
    if (Number.isFinite(rotBase) && kind !== 'gira' && kind !== 'vira' && kind !== 'giraLoop' && kind !== 'chars' && kind !== 'charsSlam') {
      if (from.rotation === undefined) from.rotation = rotBase;
      if (to.rotation === undefined) to.rotation = rotBase;
    }

    if (kind === 'pulso' && atKey === 'at') {
      tl.set(el, { opacity: 0 }, 0);
      tl.to(el, { opacity: 1, duration: 0.2 }, at);
    }

    if (from.opacity === 0) tl.set(target, { opacity: 0 }, 0);
    if (spec.semPreRender) to.immediateRender = false;

    tl.fromTo(target, from, to, at);
  };

  S.querySelectorAll('[data-at]').forEach((el) => run(el, 'at', 'anim', 'dur'));
  S.querySelectorAll('[data-at2]').forEach((el) => run(el, 'at2', 'anim2', 'dur2'));

  if (typeof extraFn === 'function') {
    extraFn(S, tl, { dur, W, H });
  }

  const clock = gsap.timeline({ paused: true });
  const drv = { p: 0 };
  clock.to(drv, {
    p: 1,
    duration: dur,
    ease: 'none',
    onUpdate() { tl.time(drv.p * dur, false); },
  }, 0);

  return clock;
};
`;
}

export function scriptDoMotor({ id, dur, W = 1920, H = 1080, scriptExtra = "" }) {
  const durNum = Number(dur);
  const safeId = String(id).replace(/'/g, "\\'");
  const hasExtra = Boolean(scriptExtra && scriptExtra.trim());

  if (!hasExtra) {
    return `(() => {
  const S = document.getElementById('root');
  window.__timelines['${safeId}'] = window.__kitMotor(S, { dur: ${durNum}, W: ${W}, H: ${H} });
})();`;
  }

  return `(() => {
  const S = document.getElementById('root');
  window.__timelines['${safeId}'] = window.__kitMotor(S, { dur: ${durNum}, W: ${W}, H: ${H} }, (S, tl) => {
${scriptExtra}
  });
})();`;
}
