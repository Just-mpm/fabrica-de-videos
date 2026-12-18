/* kit-motor.js — runtime seek-safe do kit-video v3 (gerado pelo build) */
window.__kitErrors = window.__kitErrors || [];
window.__kitMotor = function kitMotor(S, cfg, extraFn) {
  if (!S) return gsap.timeline({ paused: true });
  const cenaId = cfg && cfg.id ? cfg.id : null;
  const logKitError = (origem, err) => {
    window.__kitErrors = window.__kitErrors || [];
    window.__kitErrors.push({
      origem,
      cena: cenaId,
      mensagem: err && err.message ? err.message : String(err),
    });
  };
  const dur = Number(cfg.dur) || 0;
  const W = Number(cfg.W) || 1920;
  const H = Number(cfg.H) || 1080;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out', duration: 0.6 } });

  const num = (v) => (v === undefined || v === null || v === '' ? NaN : parseFloat(v));

  const kinds = {
    rise:       () => ({ from: { y: 30, scale: 0.975, opacity: 0 }, to: { y: 0, scale: 1, opacity: 1, duration: 0.68, ease: 'power3.out' } }),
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
    abre:      (el, o) => ({
      from: { scaleX: 1, opacity: 1, transformOrigin: o.origem || el.dataset.origem || 'left center' },
      to: {
        scaleX: Number.isFinite(num(o.escala ?? el.dataset.escala)) ? num(o.escala ?? el.dataset.escala) : 0.2,
        duration: 1.1,
        ease: 'power2.inOut',
      },
    }),
    gira:      (el, o) => ({
      from: {
        rotation: Number.isFinite(num(o.rot0 ?? el.dataset.de)) ? num(o.rot0 ?? el.dataset.de) : 0,
        opacity: 1,
        transformOrigin: o.origem || el.dataset.origem || 'center center',
      },
      to: {
        rotation: Number.isFinite(num(o.rot ?? el.dataset.rot)) ? num(o.rot ?? el.dataset.rot) : 0,
        duration: 1.1,
        ease: 'power2.out',
      },
    }),
    vira:      (el, o) => ({
      from: {
        rotationY: Number.isFinite(num(o.rot0 ?? el.dataset.de)) ? num(o.rot0 ?? el.dataset.de) : 78,
        opacity: 1,
        transformOrigin: o.origem || el.dataset.origem || 'left center',
      },
      to: {
        rotationY: Number.isFinite(num(o.rot ?? el.dataset.rot)) ? num(o.rot ?? el.dataset.rot) : -78,
        duration: 1,
        ease: 'power2.inOut',
      },
    }),
    giraLoop:  (el, o) => ({
      from: { rotation: 0, opacity: 1, transformOrigin: 'center center' },
      to: { rotation: 360, duration: Number.isFinite(num(o.dur ?? el.dataset.dur)) ? num(o.dur ?? el.dataset.dur) : 24, ease: 'none' },
    }),
    words:     () => ({ from: { y: 26, opacity: 0 }, to: { y: 0, opacity: 1 }, stagger: 0.072 }),
    chars:     () => ({ from: { y: 42, opacity: 0, rotation: -8 }, to: { y: 0, opacity: 1, rotation: 0, duration: 0.52 }, stagger: 0.044 }),
    charsSlam: () => ({ from: { scale: 2.3, opacity: 0, rotation: -9 }, to: { scale: 1, opacity: 1, rotation: 0, duration: 0.34 }, stagger: 0.058 }),
    zoomIn:    () => ({ from: { scale: 1.14, opacity: 0 }, to: { scale: 1, opacity: 1, duration: 1.4, ease: 'sine.out' } }),
    drift:     () => ({ from: { y: 0 }, to: { y: -14, duration: 1.2, ease: 'sine.inOut' } }),
    flutua:    () => ({ from: { y: 0 }, to: { y: -18, duration: 1.8, ease: 'sine.inOut', repeat: 3, yoyo: true } }),
    blink:     () => ({ from: { opacity: 1 }, to: { opacity: 0, duration: 0.5, ease: 'none', repeat: 7, yoyo: true } }),
    tecla:     () => ({ from: { opacity: 0.22 }, to: { opacity: 1, duration: 0.34, ease: 'sine.inOut', repeat: 9, yoyo: true } }),
    sobe:      (el, o) => ({ from: { y: 0 }, to: { y: -(num(o.to ?? el.dataset.to) || 600), duration: 6, ease: 'none' } }),
    desce:     (el, o) => ({ from: { y: 0 }, to: { y: num(o.to ?? el.dataset.to) || Math.round(H + 16), duration: Number.isFinite(num(o.dur ?? el.dataset.dur)) ? num(o.dur ?? el.dataset.dur) : 3.6, ease: 'none' } }),
    varre:     (el, o) => ({
      from: {
        x: Number.isFinite(num(o.rot0 ?? el.dataset.de)) ? num(o.rot0 ?? el.dataset.de) : -200,
        y: Number.isFinite(num(o.yde ?? el.dataset.yde)) ? num(o.yde ?? el.dataset.yde) : 0,
        opacity: 1,
      },
      to: {
        x: Number.isFinite(num(o.to ?? el.dataset.to)) ? num(o.to ?? el.dataset.to) : 600,
        y: Number.isFinite(num(o.yto ?? el.dataset.yto)) ? num(o.yto ?? el.dataset.yto) : 0,
        duration: Number.isFinite(num(o.dur ?? el.dataset.dur)) ? num(o.dur ?? el.dataset.dur) : 2.4,
        ease: o.ease || el.dataset.ease || 'sine.inOut',
      },
    }),
    shake:     () => ({ from: { rotation: 0 }, to: { rotation: 1.6, duration: 0.48, ease: 'sine.inOut' } }),
    unsquish:  () => ({ from: { scaleY: 0.55, opacity: 0 }, to: { scaleY: 1, opacity: 1, ease: 'power4.out' } }),
    wipeR:     (el, o) => {
      const d = Number.isFinite(num(o.to ?? el.dataset.to)) ? num(o.to ?? el.dataset.to) : Math.round(W * 1.35);
      return { from: { x: -d }, to: { x: d, ease: 'power2.inOut' } };
    },
    wipeD:     (el, o) => {
      const d = Number.isFinite(num(o.to ?? el.dataset.to)) ? num(o.to ?? el.dataset.to) : Math.round(H * 1.35);
      return { from: { y: -d }, to: { y: d, ease: 'power2.inOut' } };
    },
    marca:     () => ({ from: { backgroundSize: '0% 100%', opacity: 0 }, to: { backgroundSize: '100% 100%', opacity: 1, duration: 0.5, ease: 'power2.inOut' } }),
    mascara:   () => ({ from: { clipPath: 'inset(0 100% 0 0)' }, to: { clipPath: 'inset(0 0% 0 0)', duration: 0.75, ease: 'power3.inOut' } }),
    pulso:     () => ({ from: { scale: 1 }, to: { scale: 1.04, duration: 0.42, repeat: 3, yoyo: true, ease: 'sine.inOut' }, semPreRender: true }),
    circleIn:  () => ({ from: { scale: 0.02, opacity: 1 }, to: { scale: 1, opacity: 1, ease: 'power3.inOut' } }),
    onda:      () => ({ from: { scale: 1, opacity: 0.55 }, to: { scale: 1.19, opacity: 0, duration: 1.35, ease: 'power1.out' }, semPreRender: true }),
    ondaCampo: (el, o) => {
      const cor = o.cor || el.dataset.cor || '255,255,255';
      const alfa = o.alfa || el.dataset.alfa || '0.5';
      const spread = Number.isFinite(num(o.spread ?? el.dataset.spread)) ? num(o.spread ?? el.dataset.spread) : 24;
      const blur = Number.isFinite(num(o.blur ?? el.dataset.blur)) ? num(o.blur ?? el.dataset.blur) : 0;
      return {
        from: { boxShadow: '0 0 0 0px rgba(' + cor + ',' + alfa + ')' },
        to: { boxShadow: '0 0 ' + blur + 'px ' + spread + 'px rgba(' + cor + ',0)', duration: 1.4, ease: 'power1.out' },
      };
    },
    fadeOut:   () => ({ from: { opacity: 1 }, to: { opacity: 0, ease: 'power1.in' }, semPreRender: true }),
    transparenta: (el, o) => ({
      from: { opacity: 1 },
      to: {
        opacity: Number.isFinite(num(o.to ?? el.dataset.to)) ? num(o.to ?? el.dataset.to) : 0.16,
        duration: 0.85,
        ease: 'power2.out',
      },
      semPreRender: true,
    }),

    /* --- Novos verbos v3: ênfase --- */
    destacar: (el, o) => ({
      from: { scale: 1, filter: 'brightness(1)' },
      to: {
        scale: Number.isFinite(num(o.escala)) ? num(o.escala) : 1.055,
        filter: 'brightness(1.24)',
        duration: 0.34,
        repeat: 1,
        yoyo: true,
        ease: 'sine.inOut',
      },
      semPreRender: true,
    }),
    pulsarForte: (el, o) => ({
      from: { scale: 1 },
      to: {
        scale: Number.isFinite(num(o.escala)) ? num(o.escala) : 1.11,
        duration: 0.24,
        repeat: 3,
        yoyo: true,
        ease: 'power2.inOut',
      },
      semPreRender: true,
    }),
    balancar: (el, o) => {
      const ang = Number.isFinite(num(o.rot)) ? num(o.rot) : 3.5;
      return {
        from: { rotation: -ang },
        to: { rotation: ang, duration: 0.32, repeat: 3, yoyo: true, ease: 'sine.inOut' },
        semPreRender: true,
      };
    },
    flutuarSuave: (el, o) => ({
      from: { y: 0 },
      to: {
        y: Number.isFinite(num(o.to)) ? -Math.abs(num(o.to)) : -12,
        duration: 1.35,
        repeat: 3,
        yoyo: true,
        ease: 'sine.inOut',
      },
      semPreRender: true,
    }),

    /* --- Novos verbos v3: saídas direcionais --- */
    slideOutL: () => ({ from: { x: 0, opacity: 1 }, to: { x: -110, opacity: 0, duration: 0.48, ease: 'power3.in' }, semPreRender: true }),
    slideOutR: () => ({ from: { x: 0, opacity: 1 }, to: { x: 110, opacity: 0, duration: 0.48, ease: 'power3.in' }, semPreRender: true }),
    dropOut:   () => ({ from: { y: 0, opacity: 1 }, to: { y: 120, opacity: 0, duration: 0.5, ease: 'power3.in' }, semPreRender: true }),
    shrinkOut: () => ({ from: { scale: 1, opacity: 1 }, to: { scale: 0.55, opacity: 0, duration: 0.42, ease: 'back.in(1.4)' }, semPreRender: true }),
    blurOut:   () => ({ from: { filter: 'blur(0px)', opacity: 1 }, to: { filter: 'blur(18px)', opacity: 0, duration: 0.52, ease: 'power2.in' }, semPreRender: true }),
    wipeOut:   () => ({ from: { clipPath: 'inset(0 0% 0 0)', opacity: 1 }, to: { clipPath: 'inset(0 0 0 100%)', opacity: 0, duration: 0.55, ease: 'power3.inOut' }, semPreRender: true }),

    /* --- Novos verbos v4: física elástica & cinema --- */
    elastico:   () => ({ from: { scaleX: 0.72, scaleY: 1.28, y: 42, opacity: 0 }, to: { scaleX: 1, scaleY: 1, y: 0, opacity: 1, duration: 0.82, ease: 'elastic.out(1, 0.52)' } }),
    focoIn:     () => ({ from: { scale: 1.08, filter: 'blur(14px)', opacity: 0 }, to: { scale: 1, filter: 'blur(0px)', opacity: 1, duration: 0.88, ease: 'power3.out' } }),
    fitaIn:     () => ({ from: { clipPath: 'inset(0 100% 0 0)', x: -24, opacity: 0.2 }, to: { clipPath: 'inset(0 0% 0 0)', x: 0, opacity: 1, duration: 0.7, ease: 'expo.inOut' } }),
    respiracao: (el, o) => ({
      from: { y: 0, scale: 1 },
      to: {
        y: Number.isFinite(num(o.to)) ? -Math.abs(num(o.to)) : -6,
        scale: 1.012,
        duration: 2.2,
        repeat: 5,
        yoyo: true,
        ease: 'sine.inOut',
      },
      semPreRender: true,
    }),
    luzVarre:   () => ({
      from: { filter: 'brightness(1)' },
      to: { filter: 'brightness(1.34)', duration: 0.36, repeat: 1, yoyo: true, ease: 'sine.inOut' },
      semPreRender: true,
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

  const applyStep = (el, step, isSecondary) => {
    const at = num(step.at);
    if (!Number.isFinite(at) || at < 0) return;
    const kind = step.anim || 'rise';
    const durAttr = num(step.dur);
    const easeAttr = step.ease || '';

    if (kind === 'vira' && el.parentElement) {
      tl.set(el.parentElement, { perspective: 1200 }, 0);
    }

    if (kind === 'count') {
      const to = num(step.to ?? el.dataset.to) || 0;
      const de = Number.isFinite(num(step.from ?? el.dataset.from)) ? num(step.from ?? el.dataset.from) : 0;
      const obj = { v: de };
      const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      el.textContent = fmt(de);
      if (!isSecondary) {
        tl.set(el, { opacity: 0 }, 0);
        tl.to(el, { opacity: 1, duration: 0.18 }, at);
      }
      tl.to(obj, {
        v: to,
        duration: Number.isFinite(durAttr) ? durAttr : 1.3,
        ease: easeAttr || 'power2.out',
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
        ease: easeAttr || 'none',
      }, at);
      return;
    }

    if (kind === 'arco') {
      const alvo = Math.max(0, Math.min(100, Number.isFinite(num(step.to ?? el.dataset.to)) ? num(step.to ?? el.dataset.to) : 75));
      tl.fromTo(el, { strokeDashoffset: 110 }, {
        strokeDashoffset: 100 - alvo,
        duration: Number.isFinite(durAttr) ? durAttr : 1.4,
        ease: easeAttr || 'power2.inOut',
      }, at);
      return;
    }

    if (kind === 'equalizador') {
      const alvos = targetsFor(el, kind);
      tl.fromTo(alvos, { scaleY: 0.18, opacity: 0.35 }, {
        scaleY: 1,
        opacity: 1,
        duration: Number.isFinite(durAttr) ? durAttr : 0.5,
        stagger: 0.035,
        ease: easeAttr || 'power2.out',
      }, at);
      return;
    }

    if (kind === 'sublinha') {
      const path = el.querySelector('path');
      if (!isSecondary) {
        tl.set(el, { opacity: 0 }, 0);
        tl.to(el, { opacity: 1, duration: 0.22 }, at);
      }
      if (path) {
        tl.fromTo(path, { strokeDashoffset: 1.1 }, {
          strokeDashoffset: 0,
          duration: Number.isFinite(durAttr) ? durAttr : 0.7,
          ease: easeAttr || 'power1.inOut',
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
      const renderTexto = (p) => {
        if (kind === 'maquina') {
          if (p <= 0) { el.textContent = ''; return; }
          if (p >= 0.999) { el.textContent = original; return; }
          const n = Math.floor(p * original.length);
          el.textContent = original.slice(0, n) + '|';
          return;
        }
        if (p <= 0 && !isSecondary) {
          el.textContent = '';
          return;
        }
        const reveal = Math.floor(p * original.length);
        const tick = Math.floor(p * 16);
        let out = '';
        for (let i = 0; i < original.length; i += 1) {
          const ch = original[i];
          if (i < reveal || ch === ' ') { out += ch; continue; }
          const seed = (i * 97 + tick * 31 + 7) % 997;
          out += alphabet[seed % alphabet.length];
        }
        el.textContent = out;
      };
      renderTexto(0);
      if (!isSecondary) {
        tl.set(el, { opacity: 0 }, 0);
        tl.to(el, { opacity: 1, duration: 0.12 }, at);
      }
      tl.fromTo(
        obj,
        { p: 0 },
        {
          p: 1,
          duration: total,
          ease: 'none',
          immediateRender: true,
          onUpdate() { renderTexto(obj.p); },
        },
        at,
      );
      return;
    }

    if (kind === 'marcaTexto') {
      const bg = el.querySelector('.marca-texto-bg') || el;
      tl.fromTo(bg, { scaleX: 0 }, {
        scaleX: 1,
        duration: Number.isFinite(durAttr) ? durAttr : 0.55,
        ease: easeAttr || 'power2.inOut',
      }, at);
      return;
    }

    if (kind === 'odometro') {
      const strips = el.querySelectorAll('.odo-strip');
      const total = Number.isFinite(durAttr) ? durAttr : 1.15;
      if (!isSecondary) {
        tl.set(el, { opacity: 0 }, 0);
        tl.to(el, { opacity: 1, duration: 0.2 }, at);
      }
      strips.forEach((st, idx) => {
        const yTo = num(st.dataset.offsetY) || 0;
        const yFrom = num(st.dataset.startY) || 0;
        tl.fromTo(st, { y: yFrom }, {
          y: yTo,
          duration: Math.max(0.45, total - idx * 0.08),
          ease: easeAttr || 'expo.out',
        }, at + idx * 0.07);
      });
      return;
    }

    if (kind === 'slamRot' || kind === 'carimbo') {
      const r = num(step.rot ?? el.dataset.rot);
      const ang = Number.isFinite(r) ? r : -4;
      if (!isSecondary) tl.set(el, { opacity: 0 }, 0);
      tl.fromTo(el,
        { scale: kind === 'carimbo' ? 2.15 : 1.9, opacity: 0, rotation: ang * 3.2 },
        { scale: 1, opacity: 1, rotation: ang, duration: Number.isFinite(durAttr) ? durAttr : 0.42, ease: easeAttr || 'power4.out', immediateRender: !isSecondary },
        at);
      return;
    }

    if (kind === 'tachar') {
      const cor = step.cor || el.dataset.cor || 'var(--red, #ff4d6d)';
      const grossura = Number.isFinite(num(step.escala ?? el.dataset.escala)) ? num(step.escala ?? el.dataset.escala) : 6;
      const rot = Number.isFinite(num(step.rot ?? el.dataset.rot)) ? num(step.rot ?? el.dataset.rot) : -1.2;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      let linha = el.querySelector(':scope > .kit-tachar-linha');
      if (!linha) {
        linha = document.createElement('span');
        linha.className = 'kit-tachar-linha';
        linha.setAttribute('data-layout-ignore', '');
        linha.style.background = cor;
        linha.style.height = grossura + 'px';
        linha.style.boxShadow = '0 0 18px ' + cor;
        el.appendChild(linha);
      }
      gsap.set(linha, { scaleX: 0, opacity: 0, rotation: rot, transformOrigin: 'left center' });
      tl.fromTo(
        linha,
        { scaleX: 0, opacity: 0.95, rotation: rot },
        {
          scaleX: 1,
          opacity: 1,
          rotation: rot,
          duration: Number.isFinite(durAttr) ? durAttr : 0.36,
          ease: easeAttr || 'power3.out',
          immediateRender: false,
        },
        at
      );
      if (el.dataset.apagar !== 'false') {
        tl.to(el, { opacity: 0.62, duration: 0.28, ease: 'power1.out', immediateRender: false }, at + 0.12);
      }
      return;
    }

    const kindFn = kinds[kind];
    if (!kindFn) {
      logKitError('anim', new Error('animação "' + kind + '" não existe no kit-motor — usando "rise"'));
    }
    const spec = (kindFn || kinds.rise)(el, step);
    const target = targetsFor(el, kind);
    const from = Object.assign({}, spec.from);
    const to = Object.assign({}, spec.to);
    if (Number.isFinite(durAttr)) to.duration = durAttr;
    if (easeAttr) to.ease = easeAttr;
    if (spec.stagger) to.stagger = spec.stagger;

    const rotBase = num(step.rot ?? el.dataset.rot);
    if (Number.isFinite(rotBase) && kind !== 'gira' && kind !== 'vira' && kind !== 'giraLoop' && kind !== 'chars' && kind !== 'charsSlam' && kind !== 'balancar') {
      if (from.rotation === undefined) from.rotation = rotBase;
      if (to.rotation === undefined) to.rotation = rotBase;
    }

    if (kind === 'pulso' && !isSecondary) {
      tl.set(el, { opacity: 0 }, 0);
      tl.to(el, { opacity: 1, duration: 0.2 }, at);
    }

    if (!isSecondary && from.opacity === 0) tl.set(target, { opacity: 0 }, 0);
    if (isSecondary || spec.semPreRender) to.immediateRender = false;

    tl.fromTo(target, from, to, at);
  };

  S.querySelectorAll('[data-at]').forEach((el) => {
    applyStep(el, {
      at: el.dataset.at,
      anim: el.dataset.anim || 'rise',
      dur: el.dataset.dur,
      ease: el.dataset.ease,
    }, false);
  });

  S.querySelectorAll('[data-at2]').forEach((el) => {
    applyStep(el, {
      at: el.dataset.at2,
      anim: el.dataset.anim2 || 'fadeOut',
      dur: el.dataset.dur2,
      ease: el.dataset.ease2,
    }, true);
  });

  S.querySelectorAll('[data-passos]').forEach((el) => {
    try {
      const lista = JSON.parse(el.dataset.passos || '[]');
      if (Array.isArray(lista)) {
        lista.forEach((passo) => applyStep(el, passo, true));
      }
    } catch (err) {
      logKitError('data-passos', err);
    }
  });

  if (typeof extraFn === 'function') {
    try {
      extraFn(S, tl, { dur, W, H });
    } catch (err) {
      logKitError('extraFn', err);
    }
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
