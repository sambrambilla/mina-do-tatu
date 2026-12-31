/* Mina Dourada: as peças novas. Mesma dinâmica e mesmos níveis das fases 1 a 25, com outras máquinas:
   funil = escavadeira, comporta = comporta de íris, esteira = vagões, varredor = ventilador, rolos = broca,
   preciosas = laboratório, robos = toupeiras, coletor = elevador. */
var Volta = (() => {
  const T = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FLOOR = 750, RAMP = [180, 344, 368, 324], POST = [176, 170, 176, 344], X0 = 58, X1 = 226, RAIL = 479;
  const SHAFT = { x0: 269, x1: 340, y0: 480, y1: 592 }, TABLE = [258, 588, 338, 603], HOLE = 150, BASKET = [68, 716], PUMP = { x: 216, y: 700 }, FAN = { x: 24, y: 424 }, DRILL = { x: 305, y: 470 }, BALL = { x: 68, y: 648 };
  const NAMES = { funil: 'Escavadeira', comporta: 'Comporta', esteira: 'Vagões', varredor: 'Ventilador', rolos: 'Broca', preciosas: 'Laboratório', robos: 'Toupeiras', coletor: 'Elevador' };
  const AT = { preciosas: [24, 138, 98], funil: [182, 138, 92], comporta: [284, 380, 84], varredor: [170, 388, 90], esteira: [24, 540, 88], rolos: [142, 540, 82], coletor: [122, 590, 72], robos: [178, 804, 88] };
  const SPECIAL = {
    comporta: ['Comporta dupla', 'Solta o dobro, e a escavadeira volta na hora.', 'Demora mais para recarregar.'],
    tatu: ['Toupeira capataz', 'Todas as toupeiras andam 30% mais rápido.', 'Ocupa a vaga de uma toupeira e não carrega.'],
    pilao: ['Broca de trovão', 'A cada 7 segundos, um raio quebra tudo na broca, e esses pedaços valem o triplo.', 'Entre os raios, fura mais devagar.'],
    esteira: ['Vagão ímã', 'As gemas voam da rampa direto para a broca e valem 50% a mais.', 'Os vagões andam um pouco mais devagar.'],
    coletor: ['Elevador guloso', 'Entregas seguidas enchem a barra: paga até 35% a mais.', 'Barra vazia paga 15% a menos. Parou, ela zera.']
  };
  const PERKS = {
    funil: ['Escavadeira cheia', n => `${n * 20}% de chance de uma pedra a mais`], pilao: ['Broca pesada', n => `Broca ${n * 12}% mais forte`],
    tatu: ['Toupeira ligeira', n => `Toupeiras ${n * 6}% mais rápidas`], coletor: ['Elevador rico', n => `Entregas valem ${n * 5}% a mais`]
  };
  const MATTER = ['de madeira', 'de ferro', 'de bronze', 'de aço', 'de ouro'];
  const IRIS = { x: 170, y: 313, r: 29 }, SLIDE = [180, 347, 90, 405]; // comporta de íris e a calha até o vagão
  const ease = q => q * q * (3 - 2 * q), mix = (a, b, q) => a + (b - a) * q;
  /* escavadeira: posição da caçamba, inclinação e cabine ao longo do ciclo u (0 a 1) */
  function digger(u) {
    const K = [[0, 262, 222, 0, 316], [.2, 346, 196, .5, 344], [.29, 360, 226, 1.05, 346], [.36, 346, 236, 0, 346], [.5, 262, 222, 0, 316], [.6, 258, 218, -2.05, 316], [.7, 258, 218, -2.05, 316], [.84, 262, 222, 0, 316], [1, 262, 222, 0, 316]];
    let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], q = ease(clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); return { x: mix(a[1], b[1], q), y: mix(a[2], b[2], q) - (i === 0 || i === 3 ? Math.sin(q * Math.PI) * 14 : 0), tilt: mix(a[3], b[3], q), cab: mix(a[4], b[4], q) };
  }
  const SLOT = [[-10, -23], [10, -23], [0, -34], [-15, -33], [15, -33], [-6, -44], [7, -44], [0, -53]];

  function make(K) {
    const { X, STEP, addRock, split, value, earn, stat, GEMS, pick, RAD } = K, H = STEP / 4;
    const lv = (s, k) => s.lv[k];
    const st = {
      dig: s => Math.max(2.1, 5.6 * .95 ** (lv(s, 'funil') - 1)), scoop: s => 3 + Math.floor(lv(s, 'funil') / 3), cap: s => Math.min(15, 11 + lv(s, 'comporta')),
      wagons: s => Math.min(4, 2 + Math.floor(lv(s, 'esteira') / 5)), load: s => 3 + Math.floor(lv(s, 'esteira') / 4), speed: s => 45 * 1.08 ** (lv(s, 'esteira') - 1) / (X1 - X0) * (X.using(s, 'esteira') ? .9 : 1),
      gust: s => Math.max(1.2, 4.5 * .93 ** (lv(s, 'varredor') - 1)),
      drill: (s, r) => .8 * 1.13 ** (lv(s, 'rolos') - 1) * (1 + .12 * X.perk(s, 'pilao')) * (X.using(s, 'pilao') ? .85 : 1) * (X.on(s, 'carvao') ? 2 : 1) * 3.1 / stat.hard(s, r.kind),
      carry: s => 3 + Math.min(3, Math.floor(lv(s, 'robos') / 5)), walk: s => (70 + 5 * lv(s, 'robos')) * (1 + .06 * X.perk(s, 'tatu')) * (X.using(s, 'tatu') ? 1.3 : 1),
      full: s => 8 + 2 * lv(s, 'coletor'), brew: s => Math.max(1.2, 6 * .9 ** (lv(s, 'preciosas') - 1))
    };
    const fresh = () => ({ dig: 0, dug: null, rush: 0, iris: 0, fire: 0, fireT: 0, dbl: 0, fly: [], wagons: [], gust: 0, gustT: 2, fanCd: 0, fan: 0, bit: 500, heat: 0, hot: false, water: 0, flood: 'seco', floodT: rnd(25, 35), wet: 0, pump: 0, moles: [], bal: { v: 0, n: 0, up: 0, st: 'chao', idle: 0 }, lab: { a: 0, b: 0, t: 0 }, magT: 0, cool: 0 });
    const onRamp = r => !r.held && !r.slide && r.x > 170 && r.y < 356;
    const room = s => { const w = s.m.wagons.find(q => q.st === 'carrega'); return w ? st.load(s) - w.load.length - w.inc : 0; };
    const fly = (s, r, x1, y1, d, h, fn) => { r.held = 'voo'; s.m.fly.push({ r, t: 0, d, x0: r.x, y0: r.y, x1, y1, h, fn }); };
    const drop = (s, r) => { const i = s.rocks.indexOf(r); if (i >= 0) s.rocks.splice(i, 1); };

    // comporta: o toque abre a íris e solta um lote; as pedras rolam pela calha até o vagão que está carregando
    function fire(s) {
      const m = s.m; if (!m) return 'espera';
      if (m.fire > 0) return 'aberta'; if (s.gateT > 0) return 'espera'; if (!s.inBin) return 'vazia';
      if (!m.wagons.some(w => w.st === 'carrega' || !w.load.length)) return 'vagões cheios';
      m.fire = stat.batch(s); m.dbl = 6; s.gateT = stat.wait(s); if (X.using(s, 'comporta')) m.rush = 1.2;
      s.events.push({ e: 'lever' }); return 'abriu';
    }
    function gate(s) {
      const m = s.m; for (const w of m.wagons) w.inc = 0; let near = false;
      for (const q of s.rocks) if (q.slide) { q.slide.inc++; if (q.x > 146) near = true; }
      m.fireT -= STEP; if (m.fire > 0 && (m.dbl -= STEP) <= 0) m.fire = 0;
      const w = m.wagons.find(q => q.st === 'carrega');
      if (m.fire > 0 && m.fireT <= 0 && m.iris > .6 && w && room(s) > 0) {
        let g = null, far = null; for (const q of s.rocks) if (onRamp(q)) { q.quiet = 0; if (q.x < 226 && (!g || q.y > g.y)) g = q; if (!far || q.x - q.y * .5 < far.x - far.y * .5) far = q; } // a mais baixa junto da boca sai primeiro
        m.stuck = g ? 0 : (m.stuck || 0) + STEP; // rede de segurança: aberta há 1 s sem ninguém na boca, puxa a mais próxima
        if (!g && far && m.stuck > 1) { m.stuck = 0; far.slide = w; far.slideT = 0; far.past = 1; w.inc++; m.fire--; fly(s, far, IRIS.x + 8, IRIS.y, .25, 0, () => { far.held = null; far.vx = -130; far.vy = 0; far.quiet = 0; }); }
        else if (g) { g.slide = w; g.slideT = 0; g.past = 1; g.vx = Math.min(g.vx, -130); w.inc++; m.fire--; m.fireT = .075; } else if (far) far.vx -= 30;
      }
      m.iris += clamp((m.fire > 0 && (w || near) || near ? 1 : 0) - m.iris, -STEP * 5, STEP * 7);
      for (const q of s.rocks) if (q.slide && !q.held) { // chegou no fim da calha, ou demorou demais: entra no vagão
        q.quiet = 0; q.slideT += STEP; if (q.x > 96) q.vx = Math.min(q.vx, -60);
        if ((q.x < 98 && q.y > 380) || q.slideT > 2.2) { const v = q.slide; fly(s, q, X0 + rnd(-9, 9), 438, .2, 10, () => { q.slide = null; if (!m.wagons.includes(v) || v.st !== 'carrega') { q.held = null; return; } q.held = v; v.load.push(q); v.idle = 0; s.events.push({ e: 'thud', x: q.x, y: 440 }); }); }
      }
    }

    function pay(s, full) {
      const b = s.m.bal; if (b.st !== 'chao' || !b.n) return false; const v = b.v * (full ? 1.25 : 1);
      earn(s, v); s.events.push({ e: 'balao', v, full }); b.st = 'sobe'; b.sino = 1.1; b.v = 0; b.n = 0; b.idle = 0; return true;
    }
    function deliver(s, r) {
      const b = s.m.bal, L = s.m.lab, v = value(s, r) * (X.on(s, 'ouro') ? 3 : X.on(s, 'filao') ? 2 : 1), gem = r.kind > 3 && r.kind < 9; drop(s, r);
      s.avg += (Math.min(v, s.avg * 6) - s.avg) * .05; b.v += v; b.n++; b.idle = 0; b.k = [...(b.k || []), r.kind].slice(-10);
      X.find(s, X.KIND[r.kind]); if (r.perfect) X.find(s, 'm-perfeita'); X.count1(s, 'entrega'); if (gem) X.count1(s, 'gema');
      s.streak++; s.streakT = 4; X.count1(s, 'seguidas', s.streak); if (X.using(s, 'coletor')) s.gula = Math.min(1, s.gula + 1 / 40);
      if (s.streak % 50 === 0) { const q = s.avg * 2; earn(s, q); s.events.push({ e: 'sequencia', n: s.streak, v: q }); }
      if (gem && !L.t) { if (!L.a) L.a = r.kind; else if (L.a === r.kind) { L.b = r.kind; L.t = st.brew(s); s.events.push({ e: 'mistura' }); } else if (Math.random() < .35) L.a = r.kind; }
    }

    /* física das pedras soltas: círculos, rampa, poço da broca e chão */
    function hit(r, px, py, pr, svx, mu) {
      let dx = r.x - px, dy = r.y - py, d = Math.hypot(dx, dy); const g = r.r + pr; if (d >= g) return; if (d < 1e-4) { dy = -1; dx = 0; d = 1; }
      const nx = dx / d, ny = dy / d, vn = r.vx * nx + r.vy * ny; r.x = px + nx * g; r.y = py + ny * g; const sl = (r.x - r.px - svx * H) * -ny + (r.y - r.py) * nx; r.x += ny * sl * mu; r.y -= nx * sl * mu; r.touch = true;
      if (vn < -160 && -vn > r.hitN) { r.hitN = -vn; r.hx = nx; r.hy = ny; }
    }
    function seg(r, q, pr, svx, mu) { const ax = q[2] - q[0], ay = q[3] - q[1], k = clamp(((r.x - q[0]) * ax + (r.y - q[1]) * ay) / (ax * ax + ay * ay), 0, 1); hit(r, q[0] + ax * k, q[1] + ay * k, pr, svx, mu); }
    function solve(s) {
      const R = s.rocks.filter(r => !r.held).sort((a, b) => a.x - b.x), wy = FLOOR - 310 * s.m.water;
      for (const r of R) { r.px = r.x; r.py = r.y; r.hitN = 0; r.touch = false; const sub = s.m.water > 0 && r.y > wy; r.vy = Math.min(800, r.vy + 1800 * H * (sub ? .35 : 1)); if (sub) r.vy *= .992; r.x += r.vx * H; r.y += r.vy * H; }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) {
          const a = R[i], b = R[j], dx = b.x - a.x, g = a.r + b.r; if (dx > 40) break; if (dx > g || dx < -g) continue; const dy = b.y - a.y, q = dx * dx + dy * dy; if (q >= g * g || q < 1e-6) continue;
          const d = Math.sqrt(q), p = Math.min(g - d, 1.2), nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, ia = mb / (ma + mb), ib = 1 - ia; a.x -= nx * p * ia; a.y -= ny * p * ia; b.x += nx * p * ib; b.y += ny * p * ib; a.touch = b.touch = true;
        }
        for (const r of R) {
          if (r.y < 420) { const ry = 336 - (r.x - 180) * 20 / 188 - r.r; if (r.x > 176 && r.y > ry && r.y < ry + 44) { r.y = ry; r.touch = true; } // ninguém atravessa a rampa
            if (r.slide && r.x > 84 && r.x < 180) { const sy = 341 + (180 - r.x) * 58 / 90 - r.r * 1.1; if (r.y > sy && r.y < sy + 44) { r.y = sy; r.touch = true; } }
            seg(r, RAMP, 8, 0, .004); if (!r.slide) seg(r, POST, 4, 0, .01); if (r.y > 200 && r.x < 160 && r.y < 400) r.x = Math.max(r.x, 20 + r.r); }
          else if (r.y < 625) {
            if (r.deep) r.x = clamp(r.x, SHAFT.x0 + r.r, SHAFT.x1 - r.r); // pedra no poço nunca sai pelos lados
            seg(r, TABLE, 5, r.size > 1 ? 0 : 70, r.size > 1 ? .02 : .09);
          }
          if (r.x > 374 - r.r) r.x = 374 - r.r; if (r.x < 16 + r.r) r.x = 16 + r.r;
          if (r.y > FLOOR - r.r) { r.y = FLOOR - r.r; r.touch = true; r.x -= (r.x - r.px) * .25; if (r.x < 244) r.x += .3; }
          if (r.y < 180 + r.r) r.y = 180 + r.r;
        }
      }
      for (const r of R) {
        const dx = r.x - r.px, dy = r.y - r.py; if (r.touch && dx * dx + dy * dy < .0016) { if (++r.quiet > 12) { r.x = r.px; r.y = r.py; } } else r.quiet = 0;
        r.vx = (r.x - r.px) / H; r.vy = (r.y - r.py) / H; if (r.hitN) { r.vx += r.hx * r.hitN * .25; r.vy += r.hy * r.hitN * .25; }
        const v = Math.hypot(r.vx, r.vy); if (v > 800) { r.vx *= 800 / v; r.vy *= 800 / v; } if (r.quiet < 12) r.a += (r.touch ? r.vx / r.r : r.spin) * H;
      }
    }

    function dig(s) { // escavadeira: raspa a parede da direita, gira e despeja na rampa quando cabe
      const m = s.m; if (!m.dug) { m.dug = []; for (let i = st.scoop(s) + (Math.random() < .2 * X.perk(s, 'funil') ? 1 : 0); i--;) m.dug.push(pick(s)); m.full = m.dug.length; }
      m.rush -= STEP; const next = m.dig + STEP / st.dig(s) * (m.rush > 0 && m.dig < .5 ? 2.4 : 1);
      if (m.dig < .5 && next >= .5 && s.inBin + m.dug.length > st.cap(s) && s.inBin > 2) { m.dig = .4999; return; } // espera carregada
      if (m.dig < .27 && next >= .27) s.events.push({ e: 'raspa', x: 366, y: 232 });
      m.dig = next; while (m.dug.length && m.dig > .53 + .13 * (1 - m.dug.length / m.full)) {
        const kind = m.dug.pop(); X.mark(s, addRock(s, rnd(226, 262), 236 + rnd(-10, 4), kind > 3 ? 1 : 2, { kind, vx: rnd(-70, 10), vy: 70 })); s.events.push({ e: 'drop' });
      }
      if (m.dig >= 1) { m.dig = 0; m.dug = null; }
    }
    function wagons(s) {
      const m = s.m, W = m.wagons, n = st.wagons(s), cap = st.load(s), wet = m.water > .8 ? .35 : 1;
      while (W.length < n) { const used = W.map(w => w.p); let p = 1.9; while (used.some(q => Math.abs(q - p) < .37)) p -= .02; W.push({ p, st: 'volta', load: [], inc: 0, idle: 0 }); }
      const blocked = w => W.some(q => { if (q === w) return false; const d = (q.p - w.p + 2) % 2; return d > 0 && d < .35; });
      for (const w of W) {
        if (w.st === 'carrega') { w.idle += STEP; if (!w.inc && (w.load.length >= cap || (w.load.length && w.idle > 1.2))) w.st = 'vai'; }
        else if (w.st === 'descarrega') {
          if ((w.idle += STEP) > .09 && w.load.length && s.shaft + m.fly.filter(f => f.shaft).length < 6) { w.idle = 0; const r = w.load.pop(); fly(s, r, rnd(286, 324), 502, .34, 46, () => { r.held = null; r.deep = 1; r.vx = 0; r.vy = 60; r.quiet = 0; }); m.fly[m.fly.length - 1].shaft = true; }
          if (!w.load.length) w.st = 'volta';
        } else if ((w.st === 'vai' && w.p > .93) || !blocked(w)) {
          const v = st.speed(s) * STEP * wet * (w.st === 'volta' ? 1.7 : m.gust > 0 ? 2.3 : 1), q = w.p + v; w.roll = (w.roll || 0) + v * 20;
          if (w.st === 'vai' && q >= 1) { w.p = 1; w.st = 'descarrega'; w.idle = 0; } else if (w.st === 'volta' && q >= 2) { w.p = 0; w.st = 'carrega'; w.idle = 0; } else w.p = q;
        }
        const x = w.p <= 1 ? X0 + (X1 - X0) * w.p : X1 - (X1 - X0) * (w.p - 1); w.x = x; w.load.forEach((r, i) => { const q = SLOT[i % 8]; r.x = x + q[0]; r.y = 462 + q[1]; r.vx = r.vy = 0; });
      }
    }
    function drill(s) {
      const m = s.m; let g = null; m.boring = false;
      for (const r of s.rocks) if (!r.held && r.size > 1 && r.x > 262 && r.x < 348 && r.y > 478 && r.y < 612 && (!g || r.y < g.y)) g = r;
      const crowd = s.rocks.reduce((n, r) => n + (r.size < 2 && !r.held && r.y > 640), 0) > 60; let to = 500;
      if (m.hot) { m.heat -= STEP * .2 * (1 + .05 * lv(s, 'rolos')); if (m.heat < .25) m.hot = false; }
      else if (g && !crowd) {
        to = clamp(g.y - 4, 500, 590); g.vx += (305 - g.x) * .5; g.quiet = 0;
        if (Math.abs(m.bit - to) < 14) { m.boring = true; const was = g.dmg || 0; g.dmg = was + st.drill(s, g) * STEP; g.shrink = .05; if (Math.floor(g.dmg * 4) > Math.floor(was * 4)) s.events.push({ e: 'bite', x: g.x, y: g.y - g.r * .6 }); if (g.dmg >= 1) split(s, g, 2); if (m.water < .5) m.heat += STEP * .11; }
      } else m.heat = Math.max(0, m.heat - STEP * .2);
      if (m.heat >= 1) { m.heat = 1; m.hot = true; s.events.push({ e: 'quente', x: 305, y: 520 }, { e: 'ferveu' }); }
      m.bit += clamp(to - m.bit, -260 * STEP, 260 * STEP);
      s.bolt -= STEP; s.flash -= STEP; if (X.using(s, 'pilao') && s.bolt <= 0) { const L = s.rocks.filter(r => !r.held && r.size > 1 && r.x > 262 && r.x < 348 && r.y > 470 && r.y < 612); if (L.length) { const id = s.ids; s.bolt = 7; s.flash = .35; s.events.push({ e: 'raio', x: 305, y: 550 }); for (const r of L) split(s, r, 2); for (const r of s.rocks) if (r.id > id && r.size < 2) r.volt = true; } }
    }
    function moles(s) {
      const m = s.m, n = Math.max(1, Math.min(20, lv(s, 'robos')) - (X.using(s, 'tatu') && lv(s, 'robos') > 3 ? 1 : 0)), v = st.walk(s) * STEP * (m.water > .12 ? .55 : 1);
      while (m.moles.length > n) { const w = m.moles.pop(); for (const r of w.bag) r.tag = r.held = null; if (w.goal) w.goal.tag = null; }
      while (m.moles.length < n) m.moles.push({ i: m.moles.length, x: HOLE + 10 + m.moles.length * 4, dir: 1, st: 'busca', h: 0, bag: [], goal: null, step: 0 });
      const free = r => !r.held && !r.tag && r.size < 2 && r.y > FLOOR - 75 && Math.abs(r.vy) < 90;
      const go = (w, x) => { const d = x - w.x; if (Math.abs(d) <= v) { w.x = x; return true; } w.dir = Math.sign(d); w.x += w.dir * v; w.step += v; return false; };
      for (const w of m.moles) {
        if (w.st === 'busca') { w.h = Math.max(0, w.h - STEP * 6); let b = null, bd = 1e9; for (const r of s.rocks) if (free(r)) { const d = Math.abs(r.x - w.x) - (r.kind > 3 ? 60 : 0); if (d < bd) { bd = d; b = r; } } if (b) { b.tag = w; w.goal = b; w.st = 'ir'; } else go(w, 200 + w.i * 6); }
        else if (w.st === 'ir') { w.h = Math.max(0, w.h - STEP * 6); if (!s.rocks.includes(w.goal) || w.goal.held) { w.goal = null; w.st = 'busca'; } else if (go(w, clamp(w.goal.x, 180, 366))) w.st = 'pega'; }
        else if (w.st === 'pega') {
          w.h = Math.min(1, w.h + STEP * 5); if (w.h >= 1) {
            const c = st.carry(s), L = s.rocks.filter(r => r === w.goal || (free(r) && Math.abs(r.x - w.x) < 44)).sort((a, b) => (b === w.goal) - (a === w.goal) || b.kind - a.kind).slice(0, c); w.goal = null;
            for (const r of L) { r.tag = r.held = w; w.bag.push(r); } w.st = 'leva';
          }
        } else if (w.st === 'leva') { w.h = Math.max(0, w.h - STEP * 6); if (go(w, HOLE + (w.i % 3 - 1) * 9)) w.st = 'joga'; }
        else if (w.st === 'joga') {
          w.h = Math.min(1, w.h + STEP * 5); w.dir = -1; if (w.h >= 1 && m.bal.st === 'chao') {
            for (const [i, r] of w.bag.entries()) { r.x = w.x; r.y = FLOOR - 40 - i * 5; fly(s, r, BASKET[0] + rnd(-10, 10), BASKET[1], .32 + i * .05, 34, () => deliver(s, r)); } w.bag = []; w.st = 'busca';
          }
        }
        w.bag.forEach((r, i) => { r.x = w.x + w.dir * (6 + (i % 3) * 5); r.y = w.h > .5 ? FLOOR - 40 - i * 6 : 772 - (i > 2 ? 6 : 0); r.vx = r.vy = 0; });
      }
    }
    function balloon(s) {
      const b = s.m.bal; b.sino = (b.sino || 0) - STEP; b.land = (b.land || 0) - STEP; if (b.st === 'chao') { b.idle += STEP; if (b.n >= st.full(s)) pay(s, true); else if (b.n && b.idle > 6) pay(s, false); }
      else if (b.st === 'sobe') { b.up += STEP / .85; if (b.up >= 1) { b.up = 1; b.st = 'desce'; b.k = []; } } else { b.up -= STEP / .7; if (b.up <= 0) { b.up = 0; b.st = 'chao'; b.land = .3; s.events.push({ e: 'pousou' }); } }
    }
    function lab(s) {
      const L = s.m.lab; if (!L.t || (L.t -= STEP) > 0) return; const k = L.a, r = { size: 1, kind: Math.min(8, k + 1), perfect: k === 8 }, v = value(s, r) * 3;
      L.t = L.a = L.b = 0; L.done = 1; L.out = r.kind; s.m.bal.v += v; s.m.bal.n = Math.max(1, s.m.bal.n); X.find(s, r.perfect ? 'm-perfeita' : X.KIND[r.kind]); s.events.push({ e: 'lab', v, name: r.perfect ? 'Gema perfeita' : GEMS[r.kind - 4].name });
    }
    // enchente: a água sobe aos poucos; a bomba baixa. Sem ninguém bombear, ela vai embora sozinha
    function flood(s) {
      const m = s.m; m.pump -= STEP;
      if (m.flood === 'seco') { if ((m.floodT -= STEP) <= 0) { m.flood = 'sobe'; m.wet = 0; m.taps = 0; s.events.push({ e: 'enchente' }); } }
      else if (m.flood === 'sobe') { m.wet += STEP; m.water = Math.min(1, m.water + STEP / 13); if (m.water <= 0) { const v = s.avg * 15; m.flood = 'seco'; m.floodT = rnd(40, 60); s.events.push({ e: 'secou', v }); earn(s, v); X.count1(s, 'bonus'); } else if (m.wet > 32) m.flood = 'baixa'; }
      else { m.water -= STEP / 6; if (m.water <= 0) { m.water = 0; m.flood = 'seco'; m.floodT = rnd(40, 60); } }
    }

    function tick(s) {
      if (!s.m) s.m = fresh(); const m = s.m; s.t += STEP; X.tick(s, STEP, { world: 0, rock: (x, y, z, o) => addRock(s, x, y, z, o), split: r => split(s, r, 2) });
      if ((s.comboT -= STEP) <= 0) { s.combo = 0; s.comboId = 0; }
      let a = 0, b = 0; for (const r of s.rocks) { r.shrink -= STEP; if (r.held) continue; if (onRamp(r)) a++; else if (r.size > 1 && r.x > 262 && r.y > 470 && r.y < 620) b++; } s.inBin = a; s.shaft = b;
      if (s.gateT > 0 && (s.gateT -= STEP) <= 0) s.events.push({ e: 'ready' });
      if (lv(s, 'comporta') >= 10) { s.auto2 = Math.max(0, s.auto2 - STEP); if (!s.auto2 && m.fire <= 0 && a) { s.auto2 = stat.auto(s); m.fire = stat.autoBatch(s); m.dbl = 6; s.events.push({ e: 'auto' }); } }
      gate(s);
      m.fanCd -= STEP; m.gust -= STEP; if ((m.gustT -= STEP) <= 0) { m.gustT = st.gust(s); m.gust = Math.max(m.gust, .8); } m.fan += STEP * (m.gust > 0 ? 26 : 5);
      m.cool -= STEP;
      if (X.using(s, 'esteira') && (m.magT -= STEP) <= 0) { const g = s.rocks.find(r => onRamp(r) && r.size < 2 && r.kind > 3 && r.y > 270); if (g && b < 6) { m.magT = .5; g.fly = 1; fly(s, g, rnd(290, 320), 500, .8, -30, () => { g.held = null; g.deep = 1; g.fly = 0; g.vy = 60; }); } }
      if (X.using(s, 'coletor')) { if (s.streakT < 1.5) s.gula = 0; } else s.gula = 0;
      dig(s); wagons(s); drill(s); moles(s); balloon(s); lab(s); flood(s); if (m.lab.done > 0) m.lab.done -= STEP;
      // pedaço e gema não ficam no poço: escorregam pela calha e caem no chão
      for (const r of s.rocks) if (!r.held && r.size < 2 && r.y > 462 && r.y < 612 && r.x > 250 && r.x < 350) fly(s, r, rnd(340, 360), 644, rnd(.3, .56), rnd(4, 22), () => { r.held = null; r.deep = 0; r.vx = rnd(-60, 30); r.vy = 90; r.quiet = 0; });
      // pedra inteira fora do lugar volta para a broca, para nunca ficar esquecida
      for (const r of s.rocks) if (!r.held && !r.slide && !r.deep && s.shaft < 6 && ((r.size > 1 && r.y > 372) || (r.x < 164 && r.y > 300 && r.y < 470))) fly(s, r, rnd(286, 324), 502, .7, 60, () => { r.held = null; r.deep = 1; r.vx = 0; r.vy = 60; r.quiet = 0; });
      for (const f of m.fly.slice()) { f.t += STEP / f.d; const k = Math.min(1, f.t); f.r.x = f.x0 + (f.x1 - f.x0) * k; f.r.y = f.y0 + (f.y1 - f.y0) * k - f.h * 4 * k * (1 - k); f.r.a += STEP * 5; if (k >= 1) { m.fly.splice(m.fly.indexOf(f), 1); f.fn(); } }
      for (let i = 0; i < 4; i++) solve(s);
      for (const r of s.rocks) if (!r.held && r.size < 2 && r.y > 440 && r.y < 640) { r.idle = Math.abs(r.vx) + Math.abs(r.vy) < 14 ? (r.idle || 0) + STEP : 0; if (r.idle > 1.5) { r.idle = 0; r.vx = 150; r.vy = -90; r.quiet = 0; } }
      bonus(s);
      if (s.rocks.length > 150) for (const r of s.rocks.filter(q => !q.tag && !q.held && q.y > 700 && q.kind < 4).slice(0, s.rocks.length - 150)) { drop(s, r); s.ghosts.push({ r, l: 1 }); }
      s.ghosts = s.ghosts.filter(g => (g.l -= STEP * 4) > 0);
    }
    function bonus(s) { if (s.bonus) { const b = s.bonus; b.l -= STEP; b.x += b.vx * STEP; b.y = b.y0 + Math.sin(s.t * 2.2) * 10; if (b.x < 50 || b.x > 340) b.vx *= -1; if (b.l <= 0) s.bonus = null; } else if ((s.bonusT -= STEP) <= 0) { s.bonus = { x: rnd(70, 320), y0: rnd(240, 660), y: 0, vx: rnd(14, 24), l: 6, type: 1 }; s.bonus.y = s.bonus.y0; s.bonusT = rnd(45, 90); } }

    // toques das máquinas; sem alvo, o toque é da comporta
    function tap(s, x, y) {
      const m = s.m; if (!m) return; const near = (a, b, r) => (a - x) ** 2 + (b - y) ** 2 < r * r;
      if (m.flood !== 'seco' && near(PUMP.x, PUMP.y, 40)) { if (m.flood === 'sobe') m.water = Math.max(0, m.water - .11); else m.water -= .1; m.pump = .16; s.events.push({ e: 'bomba', x: PUMP.x + 22, y: PUMP.y }); return 'bomba'; }
      if (x > 250 && x < 380 && y > 446 && y < 600 && (m.heat > .3 || m.hot)) { if (m.cool > 0) return 'esfriando'; m.cool = .5; m.heat = Math.max(0, m.heat - .35); if (m.hot && m.heat < .25) m.hot = false; s.events.push({ e: 'agua', x: 305, y: 500 }); return 'água na broca'; }
      if (near(FAN.x, FAN.y, 32)) { if (m.fanCd > 0) return 'ventilador voltando'; m.fanCd = 5; m.gust = 1.8; s.events.push({ e: 'vento' }); return 'ventania'; }
      if (x < 118 && y > 585 && y < 748 && m.bal.n >= 3 && m.bal.st === 'chao') { pay(s, false); return 'subindo'; }
    }
    return { tick, tap, fire, st, room };
  }

  /* desenho. h traz as ferramentas do draw.js */
  const COLOR = ['#8A5630', '#5B6670', '#B0733C', '#8FA3AD', '#E8B93A'], GOLD = '#E8B93A', RED = '#D8344A', BLUE = '#50BEEB', FIRE = '#FF6B35', STEEL = '#8FA3AD', IRON = '#5B6670', WOOD = '#8A5630';
  function kit(h, g) {
    const { INK, PAPER, BODY, DIM } = h.cols(), { box, line, poly, ring, dot, solid } = h;
    const pen = (f = BODY, w = 1.7) => { g.fillStyle = f; g.strokeStyle = INK; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const at = (x, y, f, z = 1, r = 0) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (z !== 1) g.scale(z, z); f(); g.restore(); };
    const curve = f => { g.beginPath(); f(); g.closePath(); g.fill(); g.stroke(); };
    const text = (t, x, y, s, col = INK, al = 'left', b = 700) => { g.fillStyle = col; g.font = `${b} ${s}px ${h.FONT}`; g.textAlign = al; g.fillText(t, x, y); };
    const mole = (rank = 0, lamp = true) => {
      pen('#7A675A'); curve(() => { g.moveTo(-15, 0); g.bezierCurveTo(-18, -34, 14, -36, 15, 0); }); pen('#F0A7A0', 1.4); curve(() => g.ellipse(17, -11, 6, 4.5, 0, 0, T));
      g.fillStyle = '#fff'; dot(g, 7, -17, 3.6); g.fillStyle = '#1B1916'; dot(g, 8, -17, 1.8);
      pen([GOLD, IRON, '#B0733C', STEEL, GOLD][rank]); curve(() => g.arc(1, -22, 12, Math.PI, 0)); box(g, -13, -23, 28, 4, 1); if (rank === 4) { g.fillStyle = RED; dot(g, -3, -28, 2); dot(g, 4, -30, 2); } if (lamp) { pen('#FFF3C0', 1.3); ring(g, 10, -29, 3.6); }
      pen('#F0A7A0', 1.3); for (const q of [-10, 6]) curve(() => g.ellipse(q, -2, 6, 4, 0, 0, T));
    };
    const wagon = (col, roll = 0) => { pen(col); poly(g, -24, -17, 24, -17, 18, 4, -18, 4); box(g, -27, -20, 54, 5, 1); g.fillStyle = INK; for (const q of [-15, 0, 15]) dot(g, q, -8, 1.3); for (const q of [-12, 12]) at(q, 8, () => { pen(STEEL); ring(g, 0, 0, 6); line(g, -6, 0, 6, 0); }, 1, roll); };
    const iris = (ringCol, col, q, twin) => { // q: 0 fechada, 1 aberta. As lâminas giram e recuam para o anel
      if (twin) { pen(GOLD); g.beginPath(); g.arc(0, 0, 35, 0, T); g.moveTo(30, 0); g.arc(0, 0, 30, 0, T, true); g.fill('evenodd'); g.stroke(); }
      pen(ringCol); g.beginPath(); g.arc(0, 0, 30, 0, T); g.moveTo(22.5, 0); g.arc(0, 0, 22.5, 0, T, true); g.fill('evenodd'); g.stroke(); g.save(); g.beginPath(); g.arc(0, 0, 22.5, 0, T); g.clip();
      const n = 7, hole = 21 * q; if (q < .98) for (let k = 0; k < n; k++) at(0, 0, () => { pen(col, 1.4); if (k % 2) g.globalAlpha = .82; g.beginPath(); g.moveTo(hole, 0); g.lineTo(Math.cos(T / n) * hole * 1.02 + 1, Math.sin(T / n) * hole * 1.02 + 1); g.lineTo(Math.cos(T / n + .7) * 26, Math.sin(T / n + .7) * 26); g.arc(0, 0, 26, T / n + .7, -.1 + .5 * (1 - q), true); g.closePath(); g.fill(); g.globalAlpha = 1; g.stroke(); }, 1, k * T / n + q * 1.5);
      if (q < .05) { pen(RED, 1.4); ring(g, 0, 0, 3.6); } g.restore(); pen(); g.fillStyle = 'rgba(0,0,0,0)'; g.beginPath(); g.arc(0, 0, 22.5, 0, T); g.stroke();
      pen(GOLD, 1.1); for (let k = 0; k < 8; k++) ring(g, Math.cos(k * T / 8 + .2) * 26.2, Math.sin(k * T / 8 + .2) * 26.2, 1.9);
    };
    const bitShape = (col, spin) => { pen(col); poly(g, -17, -58, 17, -58, 13, -30, 9, -20, 4, -8, 0, 0, -4, -8, -9, -20, -13, -30); g.lineWidth = 2; for (let i = 0; i < 4; i++) { const u = ((i + spin) % 4) / 4, y = -54 + u * 48, w = 16 * (1 - u * .85); g.beginPath(); g.moveTo(-w, y - 3); g.quadraticCurveTo(0, y + 6, w, y + 1); g.stroke(); } };
    // gaiola do elevador; a origem é o meio do piso
    const cage = (col, kinds, greedy, gula) => {
      pen(BODY); box(g, -33, -58, 66, 52, 1); const P9 = [[-22, -15], [-2, -15], [19, -15], [-13, -28], [9, -28], [-23, -36], [22, -34], [-2, -41], [13, -45], [-15, -47]];
      kinds.forEach((kd, i) => at(P9[i][0], P9[i][1], () => kd > 3 && kd < 9 ? h.gem(g, 8, kd - 4) : h.rock(g, 9.5, kd, i % 4)));
      pen(); g.lineWidth = 1.8; for (const x of [-33, -16.5, 0, 16.5, 33]) line(g, x, -58, x, -6); pen(WOOD); box(g, -36, -7, 72, 7, 2); pen(col); box(g, -36, -65, 72, 8, 2); poly(g, -11, -65, 11, -65, 5, -73, -5, -73);
      if (greedy) { pen('#fff', 1.2); for (let i = 0; i < 6; i++) poly(g, -30 + i * 10, -57, -20 + i * 10, -57, -25 + i * 10, -48); for (const x of [-17, 17]) { pen('#fff', 1.4); ring(g, x, -69, 7); g.fillStyle = '#1B1916'; dot(g, x + 1, -68 - gula * 2, 3); } }
    };
    const bell = (x, y, a) => at(x, y, () => { pen(GOLD, 1.5); curve(() => { g.moveTo(-8, 9); g.quadraticCurveTo(-6, -7, 0, -7); g.quadraticCurveTo(6, -7, 8, 9); }); ring(g, 0, 11, 2.2); }, 1, a);
    const magnet = z => at(0, 0, () => { g.lineCap = 'butt'; for (const [c, w] of [[INK, 11], [RED, 8]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(-10, 9); g.lineTo(-10, -3); g.arc(0, -3, 10, Math.PI, 0); g.lineTo(10, 9); g.stroke(); } pen(STEEL, 1.4); box(g, -15, 8, 10, 6, 1); box(g, 5, 8, 10, 6, 1); }, z);
    return { pen, at, curve, text, mole, wagon, iris, bitShape, cage, bell, magnet, INK, PAPER, BODY, DIM };
  }

  function paint(h, s, roll, calm) {
    const g = h.ctx(), { box, line, poly, ring, dot, solid } = h, P = kit(h, g), { pen, at, curve, text, INK, PAPER, BODY, DIM } = P, m = s.m, X = h.X, f = k => Math.min(4, Math.floor(s.lv[k] / 5)), col = k => COLOR[f(k)], small = (r, z) => { g.save(); g.translate(r.x, r.y); g.scale(z, z); g.translate(-r.x, -r.y); h.stone(r); g.restore(); };
    // laboratório
    { const L = m.lab, fl = (x, kind) => { pen('rgba(80,190,235,.35)'); curve(() => { g.moveTo(x - 7, 178); g.lineTo(x - 7, 186); g.lineTo(x - 17, 206); g.lineTo(x + 17, 206); g.lineTo(x + 7, 186); g.lineTo(x + 7, 178); }); box(g, x - 10, 175, 20, 4, 1); if (kind) at(x, 197, () => h.gem(g, 6.5, kind - 4)); };
      pen(col('preciosas')); box(g, 22, 207, 150, 6, 1); fl(41, L.a); fl(79, L.b); text('=', 106, 200, 13, DIM, 'center'); pen('rgba(232,185,58,.32)'); curve(() => { g.arc(142, 190, 16, -1.12, T - 2.02); g.lineTo(135, 170); g.lineTo(149, 170); }); box(g, 131, 167, 22, 4, 1);
      if (L.t > 0) { if (!calm) { g.fillStyle = BLUE; for (let i = 0; i < 4; i++) { const u = (roll * 1.3 + i / 4) % 1; dot(g, 136 + i * 4, 202 - u * 22, 1.8); } } g.strokeStyle = GOLD; g.lineWidth = 2.4; g.beginPath(); g.arc(142, 190, 20, -T / 4, -T / 4 + T * (1 - L.t / h.V.st.brew(s))); g.stroke(); } else if (L.done > 0) at(142, 191, () => h.gem(g, 10, L.out - 4)); }
    // escavadeira: braço de duas partes que alcança a parede e volta para a rampa
    { const u = m.dig, D = digger(u), wait = u > .49 && u < .5, bob = wait && !calm ? Math.sin(roll * 2.4) * 2 : 0, shake = u > .24 && u < .36 && !calm ? Math.sin(roll * 55) * 1.3 : 0, bx = D.x + shake, by = D.y + bob, c2 = D.cab;
      g.fillStyle = PAPER === '#0B0B0B' ? '#1A1612' : '#DCD2BC'; g.strokeStyle = INK; g.lineWidth = 1.7; g.lineJoin = 'round'; g.beginPath(); [[392, 164], [378, 168], [382, 184], [370, 194], [377, 210], [366, 222], [373, 238], [368, 252], [380, 264], [392, 268]].forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.fill(); g.stroke();
      for (const [x, y, k, z] of [[384, 182, 1, 7], [386, 206, 2, 8], [381, 228, 0, 7], [386, 248, 1, 6]]) at(x, y, () => h.rock(g, z, k, 1));
      pen(IRON); box(g, 288, 128, 106, 6, 1);
      const sx = c2 - 8, sy = 162, px = bx, py = by - 4, L1 = 46, L2 = 46, dx = px - sx, dy = py - sy, d = Math.min(L1 + L2 - 1, Math.hypot(dx, dy)), base = Math.atan2(dy, dx), al = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), an = base + al, ex = sx + Math.cos(an) * L1, ey = sy + Math.sin(an) * L1;
      const limb = (x0, y0, x1, y1, w0, w1) => { const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); poly(g, x0 + ca * w0, y0 + sa * w0, x1 + ca * w1, y1 + sa * w1, x1 - ca * w1, y1 - sa * w1, x0 - ca * w0, y0 - sa * w0); };
      pen(STEEL, 1.4); limb(sx + 4, sy - 10, (sx + ex) / 2, (sy + ey) / 2 - 3, 2.6, 2.6); pen(col('funil')); limb(sx, sy, ex, ey, 7, 5.5);
      at(px, py, () => { // caçamba
        const left = m.dug ? m.dug.length : 0, show = u > .3 ? left : 0; for (let i = 0; i < Math.min(7, show); i++) { const kd = m.dug[i]; at(-16 + (i % 4) * 11, 7 - Math.floor(i / 4) * 9, () => kd > 3 ? h.gem(g, 7, kd - 4) : h.rock(g, 8.5, kd, i % 4)); }
        pen(col('funil')); curve(() => { g.moveTo(-25, 8); g.lineTo(27, 8); g.quadraticCurveTo(25, 34, 0, 34); g.quadraticCurveTo(-23, 32, -25, 8); }); g.lineWidth = 1.4; line(g, -20, 17, 21, 17); pen(STEEL); for (let i = 0; i < 3; i++) poly(g, 26 - i * 3, 9 + i * 7, 36 - i * 4, 9 + i * 7, 25 - i * 3, 15 + i * 7);
        pen(IRON); g.lineWidth = 1.6; line(g, -22, 9, 0, 0); line(g, 22, 9, 0, 0); }, 1, D.tilt);
      pen(col('funil')); limb(ex, ey, px, py, 5.5, 4); pen(STEEL); ring(g, ex, ey, 6); ring(g, px, py, 5);
      pen(GOLD); box(g, c2 - 16, 134, 44, 32, 4); pen(BLUE, 1.5); box(g, c2 - 11, 139, 16, 14, 2); pen(IRON); for (const x of [c2 - 8, c2 + 20]) at(x, 134, () => { ring(g, 0, 0, 5); line(g, -5, 0, 5, 0); }, 1, c2 * .2); pen(STEEL); ring(g, sx, sy, 6.5); }
    // rampa e batente
    pen(BODY); poly(g, 180, 346, 180, 358, 96, 412, 87, 401); g.lineWidth = 1.4; for (let i = 0; i < 5; i++) line(g, 100 + i * 16, 402 - i * 10.3, 107 + i * 16, 402 - i * 10.3); pen(IRON); poly(g, 176, 356, 183, 356, 138, 392, 132, 387);
    pen(BODY); poly(g, 172, 345, 372, 324, 372, 340, 172, 361); g.lineWidth = 1.5; for (let i = 0; i < 4; i++) line(g, 188 + i * 14, 356 - i * 1.4, 195 + i * 14, 348 - i * 1.4); text(`${Math.min(s.inBin || 0, 99)}/${h.V.st.cap(s)}`, 186, 246, 13, DIM);
    // trilho e vagões que voltam por baixo
    const rail = () => { pen(WOOD); for (let x = 30; x < 262; x += 20) box(g, x, 481, 12, 7, 1); pen(col('esteira')); box(g, 20, 476, 240, 5, 1); };
    const turn = p => p <= 1 ? 0 : Math.PI * Math.min(1, (p - 1) / .13, 1) + (p > 1.87 ? Math.PI * (p - 1.87) / .13 : 0);
    const cart = w => at(w.x, RAIL, () => at(0, -17, () => P.wagon(col('esteira'), w.roll || 0)), 1, turn(w.p));
    for (const w of m.wagons) if (w.p > 1.01) cart(w); rail(); pen(BODY); for (const x of [40, 236]) { box(g, x, 488, 8, 22); box(g, x - 5, 508, 18, 5, 1); }
    for (const w of m.wagons) if (w.p <= 1.01) { for (const r of w.load) small(r, .7); cart(w); }
    // ventilador
    pen(IRON); box(g, -4, 404, 16, 40, 2); pen(BODY); ring(g, FAN.x, FAN.y, 21); for (let i = 0; i < 4; i++) at(FAN.x, FAN.y, () => { pen(col('varredor'), 1.5); curve(() => { g.moveTo(0, 0); g.quadraticCurveTo(12, -13, 17, -2); g.quadraticCurveTo(12, 4, 0, 0); }); }, 1, i * T / 4 + (calm ? .4 : m.fan)); pen(GOLD); ring(g, FAN.x, FAN.y, 4.5);
    if (m.fanCd > 0) { g.strokeStyle = DIM; g.lineWidth = 2; g.beginPath(); g.arc(FAN.x, FAN.y, 25, -T / 4, -T / 4 + T * (1 - m.fanCd / 5)); g.stroke(); }
    if (m.gust > 0) { g.strokeStyle = BLUE; g.lineWidth = 2; for (const [y, l, o] of [[408, 34, 0], [420, 48, .3], [434, 30, .6]]) { const x = 49 + (calm ? 0 : ((roll * 2 + o) % 1) * 60); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } }
    if (X.using(s, 'esteira')) at(148, 398 + (calm ? 0 : Math.sin(roll * 2)), () => { pen(); line(g, 0, -30, 0, -14); P.magnet(1); });
    // chão e túnel
    g.fillStyle = PAPER === '#0B0B0B' ? '#1A1612' : '#DCD2BC'; g.fillRect(0, FLOOR, 390, 46); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(128, 762, 250, 24, 12); g.fill(); g.stroke();
    const under = m.moles.filter(w => w.h < .5), upm = m.moles.filter(w => w.h > 0), rank = f('robos');
    for (const w of under) { for (const r of w.bag) small(r, .6); at(w.x, 784, () => { g.scale(w.dir, 1); P.mole(rank); }, .56); }
    // poço da broca
    for (const r of s.rocks) if (!r.held) h.stone(r); h.links(s);
    // comporta de íris na frente das pedras, com o anel da recarga
    { const ready = s.gateT <= 0, x = IRIS.x, y = IRIS.y, twin = X.using(s, 'comporta'), R = twin ? 39 : 34; pen(col('comporta')); box(g, x - 9, y + 28, 18, 9, 1); box(g, x - 4, y - 84, 9, 54, 1); g.lineWidth = 1.3; for (let q = y - 76; q < y - 34; q += 12) line(g, x - 3, q + 5, x + 4, q);
      at(x, y, () => P.iris(col('comporta'), COLOR[f('comporta') === 3 ? 1 : 3], m.iris, twin)); if (twin) { pen(GOLD, 1.4); box(g, x - 12, y - 52, 24, 14, 2); text('2×', x, y - 41, 11, '#1B1916', 'center'); }
      g.strokeStyle = ready ? GOLD : DIM; g.lineWidth = 3; g.globalAlpha = ready && s.inBin && !calm ? .5 + .5 * Math.sin(roll * 6) : 1; g.beginPath(); g.arc(x, y, R, -T / 4, -T / 4 + T * (ready ? 1 : 1 - Math.max(0, s.gateT) / h.stat.wait(s))); g.stroke(); g.globalAlpha = 1;
      if (s.lv.comporta >= 10) { const q = 1 - s.auto2 / h.stat.auto(s); g.strokeStyle = BLUE; g.lineWidth = 2; g.beginPath(); g.arc(x, y, R + 4.5, -T / 4, -T / 4 + T * q); g.stroke(); } }
    { const x = DRILL.x, j = m.boring && !calm ? Math.sin(roll * 70) * 1.2 : 0, volt = X.using(s, 'pilao'); pen(col('rolos')); box(g, 262, 476, 7, 108); box(g, 340, 476, 7, 84);
      at(x + j, m.bit, () => { pen(STEEL); box(g, -6, -58 - (m.bit - 486) - 6, 12, m.bit - 480, 1); P.bitShape(m.hot ? FIRE : volt ? BLUE : COLOR[Math.max(1, f('rolos'))], m.boring ? (roll * 9) % 4 : 0); });
      pen(col('rolos')); box(g, 256, 466, 98, 13, 2); pen(IRON); box(g, x - 21, 450, 42, 34, 4); pen(m.hot ? RED : FIRE, 1.5); for (let i = 0; i < 3; i++) box(g, x - 15 + i * 11, 457, 7, 14, 1);
      pen(BODY); poly(g, 256, 583, 340, 598, 340, 608, 256, 593);
      pen(PAPER); box(g, 360, 470, 10, 84, 4); g.fillStyle = m.heat > .7 || m.hot ? RED : FIRE; const q = 78 * m.heat; solid(g, 362.5, 552 - q, 5, q, 2); pen(m.heat > .7 ? RED : FIRE); ring(g, 365, 560, 7);
      if (m.hot || m.heat > .7) { g.globalAlpha = calm ? 1 : .6 + .4 * Math.sin(roll * 8); text(m.hot ? 'toque: água' : 'quente', 384, 584, 12, FIRE, 'right'); g.globalAlpha = 1; }
      if (m.hot && !calm) { g.strokeStyle = DIM; g.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const u = (roll * .8 + i / 4) % 1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(285 + i * 13 + Math.sin(u * 6) * 3, 448 - u * 22, 2 + u * 5, 0, T); g.stroke(); } g.globalAlpha = 1; }
      if (s.flash > 0) { g.save(); g.globalAlpha = Math.min(1, s.flash * 4); g.fillStyle = 'rgba(80,190,235,.3)'; solid(g, 270, 482, 69, 108, 2); for (const x of [285, 322]) { const p = [x, 486]; for (let i = 1; i < 6; i++) p.push(x + (i % 2 ? 9 : -8), 486 + i * 18); g.strokeStyle = INK; g.lineWidth = 5.5; line(g, ...p); g.strokeStyle = '#FFD84A'; g.lineWidth = 3; line(g, ...p); } g.restore(); } }
    pen(); line(g, 0, FLOOR, 390, FLOOR); g.fillStyle = PAPER; g.fillRect(HOLE - 20, FLOOR - 1, 40, 14); line(g, HOLE - 20, FLOOR, HOLE - 20, 763); line(g, HOLE + 20, FLOOR, HOLE + 20, 763);
    // toupeiras de fora, com a parte de baixo escondida pela terra
    if (upm.length) { g.save(); g.beginPath(); g.rect(0, 600, 390, FLOOR - 600 + 3); g.clip(); for (const w of upm) at(w.x, FLOOR + 34 * (1 - w.h) + 2, () => { g.scale(w.dir, 1); P.mole(rank); }, .92); g.restore(); for (const w of upm) { if (Math.abs(w.x - HOLE) > 24) { pen(WOOD, 1.4); curve(() => { g.moveTo(w.x - 17, FLOOR + 3); g.quadraticCurveTo(w.x - 8, FLOOR - 7, w.x, FLOOR - 1); g.quadraticCurveTo(w.x + 8, FLOOR - 7, w.x + 17, FLOOR + 3); }); } if (w.h >= .5) for (const r of w.bag) small(r, .8); } }
    if (X.using(s, 'tatu')) at(188, FLOOR, () => { pen(); line(g, -14, -8, -14, -46); pen(GOLD); poly(g, -14, -46, -30, -41, -14, -35); P.mole(4, false); pen(RED); poly(g, 21, -13, 33, -19, 33, -5, 21, -9); }, 1.3);
    // bomba da enchente
    { const on = m.flood !== 'seco'; at(PUMP.x, 0, () => { pen(IRON); box(g, -7, 700, 14, 50, 2); box(g, -13, 744, 26, 6, 1); poly(g, 7, 708, 22, 708, 22, 722, 16, 722, 16, 714, 7, 714); at(0, 700, () => { pen(on ? RED : IRON); box(g, -30, -4, 34, 7, 2); pen(on ? GOLD : STEEL); ring(g, -30, 0, 5); }, 1, m.pump > 0 ? -.45 : .3); if (on) { g.strokeStyle = INK; g.lineWidth = 1.8; g.setLineDash([4, 4]); g.beginPath(); g.arc(0, 700, 38, calm ? 0 : roll, (calm ? 0 : roll) + T); g.stroke(); g.setLineDash([]); } }); }
    // elevador: sobe com o contrapeso descendo, some na superfície e volta vazio
    { const b = m.bal, full = h.V.st.full(s), rise = 158 * ease(b.up), jolt = b.land > 0 && !calm ? Math.abs(Math.sin(b.land * 21)) * 9 * b.land : 0, greedy = X.using(s, 'coletor'), y = 746 - rise - jolt, top = 592, mc = col('coletor'), ringing = b.sino > 0;
      pen(BODY); g.fillStyle = PAPER === '#0B0B0B' ? '#141414' : '#EAE4D6'; box(g, 33, top, 70, FLOOR - top, 0);
      pen(); g.lineWidth = 1.5; line(g, 14, top + 6, 14, 614 + rise * .75); pen(IRON); box(g, 8, 614 + rise * .75, 12, 30, 2); pen(); g.lineWidth = 1.3; line(g, 8, 624 + rise * .75, 20, 624 + rise * .75);
      g.save(); g.beginPath(); g.rect(0, top, 130, FLOOR - top); g.clip(); pen(); g.lineWidth = 1.6; line(g, 64, top + 8, 64, y - 72); line(g, 72, top + 8, 72, y - 72); at(68, y, () => P.cage(mc, b.k || [], greedy, s.gula)); g.restore();
      pen(mc); box(g, 26, top, 7, FLOOR - top, 1); box(g, 103, top, 7, FLOOR - top, 1); pen(); g.lineWidth = 1.2; for (let q = top + 12; q < FLOOR - 6; q += 14) { line(g, 26, q, 33, q + 6); line(g, 103, q + 6, 110, q); }
      pen(WOOD); box(g, 6, top - 8, 110, 9, 2); at(68, top + 6, () => { pen(STEEL); ring(g, 0, 0, 10); line(g, -10, 0, 10, 0); line(g, 0, -10, 0, 10); }, 1, b.up * 9); pen(STEEL); ring(g, 14, top + 4, 4);
      const n = Math.min(5, b.st === 'chao' ? Math.floor(b.n / full * 5 + .001) : 0); for (let i = 0; i < 5; i++) { g.fillStyle = i < n ? '#2FA866' : PAPER; g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.rect(113, 732 - i * 14, 8, 11); g.fill(); g.stroke(); }
      P.bell(120, 636, ringing && !calm ? Math.sin(roll * 34) * .5 : 0); if (ringing) { g.strokeStyle = GOLD; g.lineWidth = 1.8; for (const q of [14, 19]) { g.beginPath(); g.arc(120, 636, q, -.5, .5); g.stroke(); } }
      if (greedy) { pen(PAPER, 1.4); box(g, 124, 674, 7, 69, 2); g.fillStyle = s.gula > .7 ? RED : GOLD; solid(g, 126, 741 - 65 * s.gula, 3, 65 * s.gula, 0); } }
    for (const v of m.fly) v.r.size > 1 ? small(v.r, .85) : h.stone(v.r);
    // água
    if (m.water > 0) { const y = FLOOR - 310 * m.water; g.fillStyle = 'rgba(60,160,215,.3)'; g.strokeStyle = BLUE; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, y); for (let i = 0; i < 14; i++) g.quadraticCurveTo(i * 30 + (calm ? 0 : Math.sin(roll * 2) * 8), y - 8, i * 30 + 20, y); g.stroke(); g.lineTo(420, 797); g.lineTo(-10, 797); g.closePath(); g.fill(); }
  }
  /* vitrine da loja com as peças novas */
  function goods(h, g, id) {
    const P = kit(h, g), { pen, at, text, INK } = P, { line, poly, ring, box } = h, bolt = (x, y, z) => at(x, y, () => { pen(GOLD, 1.5); poly(g, 3, -14, -8, 3, -1, 3, -4, 14, 8, -4, 1, -4); }, z), st = (x, y, r, k) => at(x, y, () => h.rock(g, r, k, 1)), gm = (x, y, r, i) => at(x, y, () => h.gem(g, r, i));
    if (id === 'comporta') { at(-4, 4, () => P.iris('#B0733C', STEEL, .62, true), 1.45); pen(GOLD); box(g, 40, -50, 30, 20, 2); text('2×', 55, -35, 14, '#1B1916', 'center'); st(-52, 34, 12, 1); st(-36, 48, 11, 2); gm(-60, 52, 9, 1); }
    if (id === 'tatu') { at(-2, 46, () => { pen(); line(g, -16, -8, -16, -50); pen(GOLD); poly(g, -16, -50, -34, -44, -16, -37); P.mole(4, false); pen(RED); poly(g, 21, -13, 34, -20, 34, -4, 21, -9); }, 1.75); }
    if (id === 'pilao') { pen(IRON); box(g, -24, -58, 48, 26, 4); at(0, 34, () => P.bitShape(BLUE, 0), 1.25); st(0, 44, 13, 1); bolt(-36, 14, 1.2); bolt(36, 10, 1.2); }
    if (id === 'esteira') { st(-10, 12, 9, 1); st(10, 12, 9, 2); at(0, 36, () => P.wagon('#B0733C'), 1.35); pen(); line(g, 0, -58, 0, -44); at(0, -30, () => P.magnet(1.25)); gm(-34, -8, 8, 1); gm(36, -10, 8, 3); gm(0, -2, 8, 4); }
    if (id === 'coletor') { pen(IRON); box(g, -46, -62, 7, 120, 1); box(g, 39, -62, 7, 120, 1); pen(WOOD); box(g, -54, -68, 108, 9, 2); pen(); line(g, -4, -58, -4, -30); line(g, 4, -58, 4, -30); at(0, 50, () => P.cage('#B0733C', [1, 2, 0, 5, 7, 2, 8], true, .8), 1.05); }
  }
  return { make, paint, goods, NAMES, AT, SPECIAL, PERKS, MATTER, FLOOR };
})();
if (typeof module !== 'undefined') module.exports = Volta;
