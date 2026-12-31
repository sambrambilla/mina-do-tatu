/* Som da Mina do Tatu. Tudo é sintetizado aqui: madeira, sininhos, clima da mina e uma música que se compõe sozinha.
   Todas as notas saem da mesma escala de cinco sons do mundo atual, então nada desafina, mesmo tudo junto. */
var Sound = (() => {
  const STEPS = [0, 2, 4, 7, 9];                       // pentatônica
  const ROOT = [196, 174.61, 220, 164.81, 185];        // nota de base de cada mundo
  const CHORDS = [[0, 2, 4], [3, 5, 7], [1, 3, 5], [2, 4, 6]];
  let ctx, out, fx, music, room, noise, world = 0, set = { fx: true, music: true }, next = 0, bar = 0, last = {}, climb = 0, climbT = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const note = (i, oct = 0) => ROOT[world] * 2 ** ((STEPS[((i % 5) + 5) % 5] + 12 * (Math.floor(i / 5) + oct)) / 12);

  function build(c) {
    ctx = c; const n = ctx.sampleRate;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .25;
    out = ctx.createGain(); out.gain.value = .8; out.connect(comp).connect(ctx.destination);
    fx = ctx.createGain(); music = ctx.createGain(); levels(0); const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 5200;
    fx.connect(soft).connect(out); music.connect(out);
    // eco de galeria: ruído que some em 2,4 s
    const ir = ctx.createBuffer(2, n * 2.4, n); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let low = 0; for (let i = 0; i < d.length; i++) { low += (Math.random() * 2 - 1 - low) * .25; d[i] = low * (1 - i / d.length) ** 3; } }
    room = ctx.createConvolver(); room.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .55; room.connect(wet).connect(out);
    const send = ctx.createGain(); send.gain.value = .35; soft.connect(send).connect(room); const send2 = ctx.createGain(); send2.gain.value = .6; music.connect(send2).connect(room);
    noise = ctx.createBuffer(1, n * 2, n); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function levels(t = .3) { if (!ctx) return; const now = ctx.currentTime; for (const [g, on, v] of [[fx, set.fx, .9], [music, set.music, .8]]) { g.gain.cancelScheduledValues(now); if (t) g.gain.setTargetAtTime(on ? v : 0, now, t / 3); else g.gain.value = on ? v : 0; } }

  /* uma voz: onda, frequência, volume, ataque e queda */
  function tone(bus, type, f, t, vol, atk, len, to) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len * .7);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + atk + len); o.connect(g).connect(bus); o.start(t); o.stop(t + atk + len + .05);
  }
  function hiss(bus, type, f, q, t, vol, atk, len, to) {
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; if (to) b.frequency.linearRampToValueAtTime(to, t + atk + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + atk + len); s.connect(b).connect(g).connect(bus); s.start(t, Math.random()); s.stop(t + atk + len + .05);
  }
  // timbres
  const wood = (f, t, v) => { tone(fx, 'sine', f, t, v, .003, .16, f * .55); hiss(fx, 'lowpass', 900, .5, t, v * .35, .002, .05); };
  const marimba = (f, t, v, bus = fx) => { tone(bus, 'sine', f, t, v, .004, .5); tone(bus, 'sine', f * 3.93, t, v * .16, .002, .09); };
  const bell = (f, t, v, bus = fx) => { tone(bus, 'sine', f, t, v, .005, 1.5); tone(bus, 'sine', f * 2.76, t, v * .22, .003, .6); tone(bus, 'sine', f * 5.4, t, v * .07, .002, .25); };
  const run = (list, t, gap, v, f = bell) => list.forEach((i, k) => f(note(i, 1), t + k * gap, v));
  // evita metralhadora: cada som tem um intervalo mínimo
  const ok = (k, gap) => { const t = ctx.currentTime; if (t - (last[k] || -9) < gap) return false; last[k] = t; return true; };

  const PLAY = {
    drop: t => ok('drop', .22) && wood(rnd(300, 360), t, .07),
    thud: t => ok('thud', .16) && wood(rnd(215, 265), t, .09),
    bite: t => ok('bite', .17) && wood(rnd(165, 205), t, .17),
    tap: t => ok('tap', .06) && wood(rnd(420, 520), t, .13),
    lever: t => { tone(fx, 'triangle', 150, t, .12, .02, .22, 240); wood(210, t + .13, .12); },
    auto: t => ok('auto', .4) && wood(260, t, .06),
    puxou: (t, e) => { // cada contrapeso tem a sua voz
      tone(fx, 'triangle', 190, t, .12, .02, .3, 330);
      if (e.tipo === 3) { bell(note(5, 0), t + .1, .2); bell(note(7, 0), t + .1, .08); } else if (e.tipo === 4) run([7, 9, 10], t + .08, .06, .11); else if (e.tipo === 2) { tone(fx, 'sine', 620, t + .12, .1, .002, .5); tone(fx, 'sine', 1710, t + .12, .04, .002, .3); } else wood(e.tipo ? 230 : 180, t + .14, .2);
    },
    ready: t => marimba(note(4), t, .07),
    up: (t, e, s) => { if (s && s.lv[e.k] % 5 === 0) return run([2, 4, 5, 7, 9], t, .08, .13); marimba(note(2, 1), t, .16); marimba(note(4, 1), t + .09, .16); },
    sell: (t, e) => { // entregas seguidas sobem a escala, como um xilofone
      if (e.gem) return ok('gem', .12) && run([5, 7, 9], t, .07, .12);
      if (!ok('sell', .11)) return; climb = t - climbT < 1.6 ? (climb + 1) % 10 : 0; climbT = t; marimba(note(climb, 0), t, .11);
    },
    bonus: t => run([4, 6, 8, 9], t, .06, .12),
    museu: t => run([0, 2, 4, 5, 7, 9], t, .11, .13),
    desafio: t => run([5, 4, 7, 9], t, .12, .13),
    sequencia: t => run([5, 6, 7], t, .08, .1, marimba),
    chegou: t => { tone(fx, 'sine', 140, t, .22, .05, 1.1, 92); hiss(fx, 'lowpass', 180, .5, t, .22, .08, .9); },
    gigante: t => { tone(fx, 'sine', 190, t, .32, .004, .8, 70); hiss(fx, 'lowpass', 700, .5, t, .3, .004, .5, 120); run([5, 7, 8, 9, 10], t + .12, .07, .1); },
    arremesso: t => { if (!ok('arr', .2)) return; hiss(fx, 'bandpass', 600, 1.2, t, .1, .08, .14, 1700); wood(150, t + .16, .16); },
    raspa: t => { hiss(fx, 'lowpass', 700, .7, t, .1, .04, .3, 260); wood(130, t + .05, .08); },
    balao: (t, e) => { bell(note(9, 1), t, .1); bell(note(9, 1), t + .16, .08); hiss(fx, 'lowpass', 420, .8, t + .1, .1, .1, .7, 800); run(e.full ? [2, 4, 6, 9] : [2, 5], t + .3, .08, .11); },
    pousou: t => wood(120, t, .12),
    agua: t => hiss(fx, 'highpass', 1800, .7, t, .12, .01, .5, 700),
    bomba: t => { wood(180, t, .12); hiss(fx, 'lowpass', 600, .7, t + .05, .16, .02, .25, 300); },
    ferveu: t => hiss(fx, 'bandpass', 2400, .8, t, .09, .05, .9, 900),
    enchente: t => { hiss(fx, 'lowpass', 420, .6, t, .28, .3, 1.8, 200); tone(fx, 'sine', 150, t, .12, .2, 1.2, 90); },
    secou: t => run([0, 2, 4, 7, 9], t, .1, .13),
    mistura: t => ok('mis', .3) && run([6, 8], t, .1, .07, marimba),
    lab: t => run([5, 7, 9, 11], t, .07, .11),
    comprou: t => run([2, 4, 6, 9], t, .08, .15),
    equipou: t => bell(note(5), t, .1),
    raio: t => { hiss(fx, 'highpass', 2200, .8, t, .16, .005, .22, 500); tone(fx, 'sine', 90, t, .22, .01, .5, 40); },
    lamp: t => { hiss(fx, 'bandpass', 1400, 1, t, .12, .01, .25, 600); bell(note(4), t + .08, .08); },
    cadeia: (t, e) => bell(note(4 + e.n, 1), t, .11),
    quente: t => ok('quente', .2) && hiss(fx, 'lowpass', 900, .6, t, .2, .02, .35, 250),
    parte: (t, e) => run([e.n, e.n + 2], t, .1, .13, marimba),
    reliquia: t => run([0, 2, 4, 7, 9, 11], t, .12, .14),
    acordou: t => { tone(fx, 'sine', 120, t, .3, .1, 1.6, 70); hiss(fx, 'lowpass', 160, .6, t, .4, .2, 1.6); },
    venceu: t => run([4, 5, 7, 9, 10, 12], t + .3, .13, .14),
    done: t => run([0, 2, 4, 5, 7, 9, 10], t, .15, .15),
    evento: (t, e) => {
      if (e.k === 'tremor') return hiss(fx, 'lowpass', 260, .7, t, .6, .5, 3.2);
      if (e.k === 'vento') return hiss(fx, 'bandpass', 320, 1.2, t, .22, 2.5, 5.5, 720);
      if (e.k === 'desaba') { for (let i = 0; i < 7; i++) wood(rnd(110, 240), t + i * .09 + rnd(0, .04), .14); return; }
      if (e.k === 'trava') return [note(3), note(1)].forEach((f, i) => marimba(f, t + i * .16, .14));
      run({ ouro: [4, 7, 9], cristal: [7, 9, 11], carvao: [0, 2, 4], filao: [5, 7, 9] }[e.k] || [4], t, .1, .12);
    }
  };
  function handle(s) {
    if (!ctx || ctx.state === 'suspended' || !set.fx) return; const t = ctx.currentTime + .01; let n = 0;
    for (const e of s.events) if (PLAY[e.e] && n < 6) { PLAY[e.e](t, e, s); n++; }
  }

  /* música: um acorde lento a cada 7 s, algumas notas soltas por cima e o clima do mundo */
  function phrase(t) {
    const c = CHORDS[bar % 4]; bar++;
    c.forEach((i, k) => { for (const d of [-1.5, 1.5]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = k ? 'sine' : 'triangle'; o.frequency.value = note(i, -1) + d * .25; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(k ? .06 : .045, t + 2.8); g.gain.linearRampToValueAtTime(.0001, t + 9); o.connect(g).connect(music); o.start(t); o.stop(t + 9.1); } });
    let at = t + rnd(.4, 1.2); for (let i = 0; i < 4 + bar % 3; i++) { if (Math.random() < .78) (Math.random() < .7 ? marimba : bell)(note(c[Math.floor(rnd(0, 3))] + (Math.random() < .35 ? 5 : 0), 0), at, rnd(.05, .1), music); at += [.45, .9, .9, 1.35][Math.floor(rnd(0, 4))]; }
    if (world === 1) for (let i = 0; i < 3; i++) { const q = t + rnd(0, 7), f = rnd(900, 1500); tone(music, 'sine', f, q, .05, .002, .12, f * 1.7); }          // pingos
    if (world === 2) bell(note(9 + Math.floor(rnd(0, 4)), 1), t + rnd(1, 6), .03, music);                                                                  // brilho
    if (world === 3) hiss(music, 'lowpass', 150, .6, t, .22, 3, 4.5);                                                                                      // lava ao longe
    if (world === 4) hiss(music, 'bandpass', 420, 2, t + 1, .05, 3, 4, 560);                                                                               // vento nas ruínas
    if (world === 0 && Math.random() < .6) { const q = t + rnd(1, 6), f = rnd(1500, 1900); for (let i = 0; i < 3; i++) tone(music, 'sine', f, q + i * .13, .018, .01, .07, f * 1.18); } // passarinho
  }
  function tick(w) { world = w; if (!ctx || ctx.state !== 'running' || !set.music) return; if (next < ctx.currentTime) next = ctx.currentTime + .3; if (next < ctx.currentTime + 1) { phrase(next); next += 7; } }

  function unlock() { try { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; build(new A()); } if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}); } catch (e) {} }
  const sleep = off => { if (ctx) (off ? ctx.suspend() : ctx.resume()).catch(() => {}); };
  return { handle, tick, unlock, sleep, set, levels, test: { build, phrase, PLAY, setWorld: w => { world = w; } } };
})();
