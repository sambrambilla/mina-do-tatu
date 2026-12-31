/* Desenho da Mina do Tatu, no traço do documento de design: fundo #0B0B0B, tinta #F1EFE8, hachura a 45 graus.
   Só lê o estado da simulação. */
var Draw = (() => {
  const T = Math.PI * 2, HATCH = 'rgba(0,0,0,.42)';
  // dois temas: papel preto com traço branco, e papel claro com traço de lápis
  const THEMES = {
    escuro: { INK: '#F1EFE8', PAPER: '#0B0B0B', BODY: '#141414', DIM: '#8A8781', AMBER: '#C08238', COAL: '#7A6E60', PALE: '#E7DECE', GRAIN: 'rgba(241,239,232,.025)',
      GROUND: ['#0B0B0B', '#07110F', '#0B0D18', '#150A07', '#130F08'], ACCENT: ['#8E9C62', '#7FD6C2', '#A9B6F2', '#FF6B35', '#C9A86A'] },
    claro: { INK: '#1B1916', PAPER: '#F4F1E8', BODY: '#FFFDF7', DIM: '#6A665D', AMBER: '#DE9A42', COAL: '#94877A', PALE: '#EDE5D4', GRAIN: 'rgba(27,25,22,.045)',
      GROUND: ['#F4F1E8', '#E3F0EA', '#E7EAF8', '#FAE7DC', '#F4EAD3'], ACCENT: ['#6B7A3A', '#2F8F7C', '#5B6BC4', '#C9491A', '#94712F'] }
  };
  let INK, PAPER, BODY, DIM, AMBER, COAL, PALE, GRAIN, GROUND, ACCENT;
  function setTheme(name) { ({ INK, PAPER, BODY, DIM, AMBER, COAL, PALE, GRAIN, GROUND, ACCENT } = THEMES[name]); }
  setTheme('escuro');
  const FONT = '"JetBrains Mono",ui-monospace,Menlo,monospace', S = Sim;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const RARE = ['#E3C07A', '#E3C07A', '#A9B6F2', '#FF6B35', '#F0D9A0'];
  let world = -1, phase = 0, lap = 0, cv, c, k = 1, bg, sprites, fx = [], txt = [], rings = [], move = {}, slit = 0, roll = 0, quake = 0, notes = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
  const tier = n => n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0;
  // cinco materiais: madeira, ferro, bronze, aço e ouro
  const MAT = ['#8A5630', '#5B6670', '#B0733C', '#8FA3AD', '#E8B93A'], form = n => Math.min(4, Math.floor(n / 5));
  const box = (g, x, y, w, h, r = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.stroke(); };
  const solid = (g, x, y, w, h, r = 1) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const poly = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); g.stroke(); };
  const ring = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); g.stroke(); };
  const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };

  /* 0 cristal (lascas claras), 1 âmbar, 2 carvão, 3 raro */
  /* pedras preciosas: cinco lapidações, cada uma com a sua silhueta */
  const GEM = ['#F2C230', '#2FA866', '#3C78D8', '#D8344A', '#CFF3FF'];
  const CUT = [
    [[0, -1.1], [.95, -.2], [.6, .9], [-.6, .9], [-.95, -.2]],
    [[-.55, -1.05], [.55, -1.05], [.85, -.7], [.85, .7], [.55, 1.05], [-.55, 1.05], [-.85, .7], [-.85, -.7]],
    [[0, -1.2], [.55, -.6], [.8, .15], [.5, .85], [0, 1.1], [-.5, .85], [-.8, .15], [-.55, -.6]],
    [[-.6, -.95], [.6, -.95], [1.1, 0], [.6, .95], [-.6, .95], [-1.1, 0]],
    [[-.65, -.8], [.65, -.8], [1.15, -.2], [0, 1.15], [-1.15, -.2]]
  ];
  function gem(g, r, i) {
    const P = CUT[i].map(p => [p[0] * r, p[1] * r]), Q = P.map(p => [p[0] * .5, p[1] * .5 - r * .08]), path = L => { g.beginPath(); L.forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](...p)); g.closePath(); };
    g.lineJoin = 'round'; path(P); g.fillStyle = GEM[i]; g.fill(); g.save(); g.clip(); g.strokeStyle = HATCH; g.lineWidth = 1.1; for (let x = -r; x < r * 2; x += 4) line(g, x, r * 1.2, x + r, r * .1); g.restore();
    path(Q); g.fillStyle = 'rgba(255,255,255,.45)'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); P.forEach((p, k) => line(g, ...p, ...Q[k])); path(P); g.lineWidth = 1.5; g.stroke();
  }
  function rock(g, r, kind, look) {
    if (kind === 9) { // pepita de ouro: três calombos
      g.fillStyle = '#E8B93A'; g.strokeStyle = INK; g.lineWidth = 1.5; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-r, r * .3); g.quadraticCurveTo(-r * 1.1, -r * .6, -r * .35, -r * .6); g.quadraticCurveTo(0, -r * 1.2, r * .5, -r * .65); g.quadraticCurveTo(r * 1.15, -r * .4, r * .95, r * .35); g.quadraticCurveTo(r * .6, r, 0, r * .8); g.quadraticCurveTo(-r * .8, r, -r, r * .3); g.fill(); g.save(); g.clip(); g.strokeStyle = HATCH; g.lineWidth = 1.1; for (let x = -r; x < r * 2; x += 4) line(g, x, r * 1.1, x + r, 0); g.restore(); g.stroke(); return;
    }
    if (kind > 3) return gem(g, r, kind - 4);
    const rand = seeded(131 + kind * 37 + look * 11), pts = [];
    if (kind === 0) { // cristal: lasca facetada, com uma face de sombra
      const v = look * .06, P = [0, -1.15, .72 + v, -.45, .62, .7, -.1, 1.02, -.74, .5 + v, -.66, -.5].map(n => n * r), m = [r * .08, -r * .2];
      g.fillStyle = PALE; g.strokeStyle = INK; g.lineWidth = 1.5; g.lineJoin = 'round'; poly(g, ...P);
      g.save(); g.beginPath(); g.moveTo(...m); g.lineTo(P[2], P[3]); g.lineTo(P[4], P[5]); g.lineTo(P[6], P[7]); g.closePath(); g.clip();
      g.strokeStyle = HATCH; g.lineWidth = 1.1; for (let i = -r * 2; i < r * 2; i += 4) line(g, i, r * 1.2, i + r * 2.4, -r * 1.2); g.restore();
      g.strokeStyle = DIM; g.lineWidth = 1.1; for (const n of [0, 2, 6, 10]) line(g, ...m, P[n], P[n + 1]); return;
    }
    const n = kind === 2 ? 5 + look % 3 : 6 + look % 3;
    for (let i = 0; i < n; i++) { const a = (i + rand() * .4) / n * T, d = r * (.94 + rand() * .12); pts.push([Math.cos(a) * d, Math.sin(a) * d]); }
    const path = () => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); };
    path(); g.fillStyle = [0, AMBER, COAL, RARE[Math.max(0, world)]][kind]; g.fill();
    g.save(); g.clip(); g.strokeStyle = HATCH; g.lineWidth = 1.1; g.beginPath();
    for (let i = -r; i < r * 2; i += 4) { g.moveTo(i - r * .3, r); g.lineTo(i + r * .8, -r * .1); } g.stroke();
    g.strokeStyle = HATCH; line(g, ...pts[1], r * .1, -r * .15, ...pts[3]); g.restore();
    path(); g.strokeStyle = INK; g.lineWidth = 1.5; g.lineJoin = 'round'; g.stroke();
  }

  /* cenário do mundo: traço fraco, no fundo, sem colisão */
  function scenery(g, w) {
    const rand = seeded(17 + w * 5 + phase * 29), col = ACCENT[w], many = (n, f) => { for (let i = 0; i < n; i++) f(rand(), rand(), i); };
    g.save(); g.globalAlpha = .75; g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.1; g.lineCap = 'round';
    const curve = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); };
    if (w === 0) { many(9, (a, b, i) => { const x = 168 + i * 24; if (x < 270) curve(x, 112, x + 8 - a * 16, 126, x + a * 10 - 5, 136 + b * 34); }); many(5, (a, b, i) => { const x = 150 + i * 46, y = 826 - (i % 2) * 7; g.strokeRect(x + 110, y, 38, 6); }); many(7, (a, b, i) => curve(0, 210 + i * 14, 14 + a * 16, 204 + i * 15, 26 + b * 40, 226 + i * 13)); }
    if (w === 1) { many(6, (a, b, i) => { const x = 14 + i * 21; line(g, x, 206, x + 5, 228 + a * 26, x + 11, 206); }); many(4, (a, b, i) => { const x = 158 + i * 13, h = 12 + a * 16; line(g, x, 789, x, 789 - h); g.beginPath(); g.arc(x, 789 - h, 5 + b * 3, Math.PI, 0); g.closePath(); g.fill(); }); many(3, (a, b, i) => { g.beginPath(); g.ellipse(290 + i * 34, 824 + b * 8, 13, 3, 0, 0, T); g.stroke(); }); }
    const gem = (x, y, h) => { g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x - 6, y - h * .7); g.lineTo(x, y - h); g.lineTo(x + 6, y - h * .7); g.lineTo(x + 5, y); g.closePath(); g.stroke(); line(g, x, y - h, x + 1, y); };
    if (w === 2) { many(5, (a, b, i) => gem(152 + i * 12, 789, 16 + a * 34)); many(4, (a, b, i) => gem(24 + i * 13, 660, 12 + a * 26)); many(5, (a, b, i) => gem(178 + i * 13, 540, 10 + b * 24)); }
    if (w === 3) { many(6, (a, b, i) => { let x = 262 + i * 22, y = 794; const p = [x, y]; for (let j = 0; j < 4; j++) p.push(x += a * 12 - 6 + j, y += 9 + b * 4); line(g, ...p); }); many(26, (a, b, i) => dot(g, a * 390, 470 + b * 310, .8 + (i % 3) * .5)); many(3, (a, b, i) => curve(150 + i * 22, 789, 158 + i * 22, 760 - a * 16, 166 + i * 22, 789)); }
    if (w === 4) { const bone = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); line(g, -13, 0, 13, 0); for (const k of [-1, 1]) for (const q of [-1, 1]) { g.beginPath(); g.arc(k * 15, q * 2.5, 2.6, 0, T); g.stroke(); } g.restore(); }; bone(40, 236, .4); bone(180, 660, -.5); bone(290, 826, .1); bone(350, 822, -.3);
      for (const [x, y] of [[92, 262], [170, 730]]) { g.beginPath(); for (let a = 0; a < 15; a += .25) g.lineTo(x + Math.cos(a) * a * 1.1, y + Math.sin(a) * a * 1.1); g.stroke(); } }
    // relevo da galeria: muda a cada fase e fica mais denso no fim do mundo
    g.globalAlpha = .34; g.lineWidth = 1.6;
    for (let i = 0; i < 4 + (phase % 5) * 2; i++) {
      const x = 20 + rand() * 330, y = 210 + rand() * 540, z = 16 + rand() * 30;
      if (w === 0) { g.beginPath(); g.ellipse(x, y, z, z * .45, rand() * 3, 0, T); g.stroke(); }
      if (w === 1) { g.beginPath(); g.arc(x, y, z * .6, Math.PI * 1.1, T * .95); g.stroke(); line(g, x, y - z * .6, x, y); }
      if (w === 2) { g.save(); g.translate(x, y); g.rotate(rand() * 6); gem(0, z * .6, z * 1.4); g.restore(); }
      if (w === 3) line(g, x, y, x + z * .4, y + z * .3, x + z * .2, y + z * .7, x + z * .8, y + z);
      if (w === 4) { g.strokeRect(x, y, z, z * .5); g.strokeRect(x - z * .5, y + z * .5, z, z * .5); }
    }
    g.restore();
  }
  const write = (t, x, y, edge) => { if (edge) c.strokeText(t, x, y); c.fillText(t, x, y); };
  function resize(canvas, scale, w, ph, turn = 0) {
    world = w; phase = ph; lap = turn; cv = canvas; k = scale * Math.min(3, devicePixelRatio || 1); cv.width = Math.round(390 * k); cv.height = Math.round(844 * k); c = cv.getContext('2d');
    sprites = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(kind => S.RAD.map(r => [0, 1, 2, 3].map(look => {
      const s = document.createElement('canvas'), d = r * 2.6 + 4; s.width = s.height = Math.ceil(d * k); s.d = d;
      const g = s.getContext('2d'); g.scale(k, k); g.translate(d / 2, d / 2); rock(g, r, kind, look); return s;
    })));
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
    const g = bg.getContext('2d'), rand = seeded(5); g.scale(k, k); g.fillStyle = GROUND[w]; g.fillRect(0, 0, 390, 844);
    for (let i = 0; i < 4200; i++) { g.fillStyle = GRAIN; g.fillRect(rand() * 390, rand() * 844, 1.2, 1.2); }
    scenery(g, w);
    if (lap) { // Mina Dourada: veios e brilhos de ouro na rocha
      const v = seeded(91 + ph * 7 + lap); g.lineCap = 'round';
      for (let i = 0; i < 9; i++) { let x = v() * 390, y = 215 + v() * 540; const p = [x, y], d = v() < .5 ? -1 : 1; for (let j = 0; j < 4; j++) { x += d * (9 + v() * 15); y += 5 + v() * 15; p.push(x, y); } g.globalAlpha = .55; g.strokeStyle = '#E8B93A'; g.lineWidth = 2.4; line(g, ...p); g.lineWidth = 1.2; line(g, p[4], p[5], p[4] - d * 8, p[5] + 12); }
      g.fillStyle = '#E8B93A'; for (let i = 0; i < 26; i++) { const x = v() * 390, y = 125 + v() * 640, q = 2 + v() * 3.5; g.globalAlpha = .75; g.beginPath(); g.moveTo(x, y - q); g.quadraticCurveTo(x, y, x + q, y); g.quadraticCurveTo(x, y, x, y + q); g.quadraticCurveTo(x, y, x - q, y); g.quadraticCurveTo(x, y, x, y - q); g.fill(); } g.globalAlpha = 1; g.lineCap = 'butt';
    }
    g.strokeStyle = INK; g.lineWidth = 1.6; const fl = turn ? S.VOLTA.FLOOR : S.FLOOR; line(g, 0, fl + .8, 390, fl + .8);
    g.strokeStyle = DIM; g.lineWidth = 1.1; if (!turn) for (let x = -4; x < 390; x += 9) line(g, x, S.FLOOR + 9, x + 6, S.FLOOR + 3);
  }

  /* bloco antigo, cristal que se liga e pedra em brasa */
  function special(r) {
    c.save(); c.translate(r.x, r.y);
    if (r.hot > 0) { const g = c.createRadialGradient(0, 0, r.r * .3, 0, 0, r.r * 1.9); g.addColorStop(0, `rgba(255,120,40,${.75 * r.hot})`); g.addColorStop(1, 'rgba(255,90,30,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r.r * 1.9, 0, T); c.fill(); c.rotate(r.a); c.strokeStyle = `rgba(255,214,120,${r.hot})`; c.lineWidth = 2; line(c, -r.r * .5, -r.r * .2, 0, r.r * .1, r.r * .15, r.r * .55); line(c, 0, r.r * .1, r.r * .5, -r.r * .35); }
    if (r.glue) { c.rotate(r.a); c.fillStyle = 'rgba(80,190,235,.55)'; c.strokeStyle = INK; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { poly(c, -4, -r.r * .45, 0, -r.r * 1.12, 4, -r.r * .45); c.rotate(T / 5); } }
    if (r.relic) { const q = r.r * .84; c.rotate(r.a); c.fillStyle = '#C9A86A'; c.strokeStyle = INK; c.lineWidth = 1.8; box(c, -q, -q, q * 2, q * 2, 3); c.strokeStyle = '#4A3517'; c.lineWidth = 2; c.beginPath(); for (let a = 0; a < 9; a += .4) c.lineTo(Math.cos(a) * a * .95, Math.sin(a) * a * .95); c.stroke(); }
    c.restore();
  }
  const NIGHT = document.createElement('canvas'); NIGHT.width = 195; NIGHT.height = 422;
  /* novidades da fase: ligações dos cristais, escuro, lanternas, partes da relíquia e o chefe */
  function boss(s) {
    const X = S.X, f = s.fz, b = X.BOSS; if (!X.twist(s, 'b') || f.won) return;
    const p = f.awake ? 1 - f.boss / X.bossHp(s) : 0, j = f.hurt > 0 && !calm ? Math.sin(roll * 70) * 2.5 : 0, br = calm ? 0 : Math.sin(roll * (f.awake ? 5 : 1.6)) * 1.5; c.save(); c.translate(b.x + j + (s.lap ? 18 : 0), b.y);
    c.fillStyle = BODY; c.strokeStyle = INK; c.lineWidth = 2; const r = b.r; poly(c, -r, r * .35, -r * .9, -r * .45, -r * .35, -r - br, r * .45, -r * .95 - br, r * .95, -r * .3, r, r * .45, r * .5, r * .9, -r * .55, r * .92);
    c.strokeStyle = DIM; c.lineWidth = 1.2; for (let i = 0; i < 5; i++) line(c, r * .3 + i * 6 - 6, r * .8, r * .55 + i * 6 - 6, r * .5);
    c.strokeStyle = INK; c.lineWidth = 2.4; c.lineCap = 'round';
    if (f.awake) { line(c, -24, -17, -8, -10); line(c, 24, -17, 8, -10); c.fillStyle = '#FF6B35'; dot(c, -14, -4, 4.5); dot(c, 14, -4, 4.5); c.fillStyle = INK; c.lineWidth = 1.6; c.fillStyle = PAPER; poly(c, -16, 12, -9, 16, -3, 12, 3, 16, 9, 12, 16, 16, 14, 24, -14, 24); }
    else { line(c, -20, -4, -8, -4); line(c, 8, -4, 20, -4); line(c, -7, 15, 7, 15); c.fillStyle = DIM; c.font = '700 13px ' + FONT; c.textAlign = 'left'; const u = calm ? .3 : (roll * .4) % 1; c.fillText('z', r * .7 + u * 8, -r - u * 14); }
    c.strokeStyle = INK; c.lineWidth = 2; const K = [[-34, -12, -22, -4, -26, 10, -16, 22], [6, -38, 2, -24, 12, -16], [36, 6, 24, 10, 20, 24, 8, 32], [-10, -38, -16, -26, -8, -18]]; for (let i = 0; i < Math.floor(p * 5) && i < 4; i++) line(c, ...K[i]);
    if (f.awake) { c.fillStyle = PAPER; c.lineWidth = 1.6; box(c, -36, -r - 17, 72, 8, 1); c.fillStyle = '#D8344A'; solid(c, -34.5, -r - 15.5, 69 * (f.boss / X.bossHp(s)), 5, 0); }
    c.restore();
  }
  function links(s) {
    if (!S.X.twist(s, 'c')) return; const L = s.rocks.filter(r => r.glue && !r.held); c.strokeStyle = '#50BEEB'; c.lineWidth = 3; c.globalAlpha = calm ? .8 : .65 + .3 * Math.sin(roll * 5);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (S.X.linked(L[i], L[j])) line(c, L[i].x, L[i].y, L[j].x, L[j].y); c.globalAlpha = 1;
  }
  function overlay(s) {
    const X = S.X, f = s.fz;
    if (X.twist(s, 'l')) {
      const g = NIGHT.getContext('2d'), hole = (x, y, r, a) => { const q = g.createRadialGradient(x, y, r * .25, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, T); g.fill(); };
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 195, 422); g.scale(.5, .5); { const a = PAPER === '#0B0B0B' ? .74 : .5, q = g.createLinearGradient(0, 112, 0, 165); q.addColorStop(0, 'rgba(4,8,18,0)'); q.addColorStop(1, `rgba(4,8,18,${a})`); g.fillStyle = q; } g.fillRect(0, 112, 390, 732); g.globalCompositeOperation = 'destination-out';
      X.LAMPS.forEach(([x, y], i) => { const t = f.lamps[i]; hole(x, y, t > 0 ? 190 * Math.min(1, .45 + t / 8) + (calm ? 0 : Math.sin(roll * 9 + i) * 3) : 34, t > 0 ? 1 : .6); }); for (const w of s.robos) hole(w.x + 14 * w.dir, 772, 30, .5);
      c.drawImage(NIGHT, 0, 0, 390, 844);
      X.LAMPS.forEach(([x, y], i) => { const t = f.lamps[i]; c.save(); c.translate(x, y); c.strokeStyle = '#F1EFE8'; c.lineWidth = 1.6; line(c, 0, -22, 0, -13); c.fillStyle = t > 0 ? '#FFC94A' : '#23262E'; box(c, -8, -9, 16, 19, 3); c.fillStyle = '#5B6670'; box(c, -10, -13, 20, 5, 1); box(c, -10, 9, 20, 5, 1); if (t > 0) { c.fillStyle = '#FF6B35'; c.beginPath(); c.moveTo(0, -5); c.quadraticCurveTo(6, 3, 0, 7); c.quadraticCurveTo(-6, 3, 0, -5); c.fill(); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 19, -T / 4, -T / 4 + T * t / X.OIL); c.stroke(); } else { c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, 19, 0, T); c.stroke(); } c.restore(); });
    }
    if (X.twist(s, 'r')) for (let i = 0; i < X.PARTS; i++) { const x = 33 + i * 20, on = i < f.parts; c.save(); c.translate(x, 236); c.lineWidth = 1.4; c.strokeStyle = on ? INK : DIM; c.fillStyle = '#C9A86A'; if (!on) c.setLineDash([2, 2]); c.beginPath(); c.moveTo(-7, 7); c.lineTo(-7, -4 - (i % 2) * 3); c.lineTo(0, -8); c.lineTo(7, -4 - (i % 2) * 3); c.lineTo(7, 7); c.closePath(); if (on) c.fill(); c.stroke(); c.restore(); }
  }

  function stone(r, alpha = 1) {
    const s = sprites[r.kind][r.size][r.look], z = r.shrink > 0 ? .96 : 1;
    if (r.kind > 3 && !calm) { const u = (roll * .9 + r.id * .37) % 1, z2 = Math.max(0, 1 - Math.abs(u - .5) * 5) * 7; if (z2 > .5) { const x = r.x + r.r * .8, y = r.y - r.r * .9; c.strokeStyle = INK; c.lineWidth = 1.5; line(c, x - z2, y, x + z2, y); line(c, x, y - z2, x, y + z2); } }
    c.save(); c.globalAlpha = alpha; c.translate(r.x, r.y);
    c.rotate(r.a); c.scale(z, z); c.drawImage(s, -s.d / 2, -s.d / 2, s.d, s.d);
    if (r.size === 3) { // gigante: cinta de pregos e a marca do tipo
      c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, r.r * .5, 0, T); c.stroke(); c.fillStyle = ['#E8B93A', '#CFF3FF', '#FF6B35', '#EDE5D4'][r.giant]; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * T; c.lineTo(Math.cos(a) * r.r * .36, Math.sin(a) * r.r * .36); } c.closePath(); c.fill(); c.stroke();
    }
    if (r.volt) { c.strokeStyle = '#FFD84A'; c.lineWidth = 2; c.setLineDash([4, 4]); c.beginPath(); c.arc(0, 0, r.r + 3, 0, T); c.stroke(); c.setLineDash([]); }
    if (r.relic || r.glue || r.hot > 0) { c.restore(); special(r); c.save(); c.globalAlpha = alpha; c.translate(r.x, r.y); c.rotate(r.a); }
    if (r.perfect) { c.strokeStyle = INK; c.lineWidth = 1.5; for (let i = 0; i < 8; i++) { c.rotate(T / 8); line(c, r.r + 4, 0, r.r + 8, 0); } }
    if (r.dmg > 0) { c.strokeStyle = PAPER; c.lineWidth = 2.200; const n = Math.min(3, 1 + Math.floor(r.dmg * 3)); for (let i = 0; i < n; i++) { c.rotate(2.1); line(c, r.r * .1, 0, r.r * .4, r.r * .2, r.r * .6, -r.r * .1, r.r * .95, r.r * .05); } } // rachaduras
    c.restore();
  }
  /* deslocamento curto de uma peça: desce e volta */
  const dip = (key, px) => calm || !(move[key] > 0) ? 0 : px * Math.sin(Math.min(1, move[key]) * Math.PI);
  const mat = t => { c.fillStyle = MAT[t]; c.strokeStyle = INK; c.lineWidth = 1.6; };
  const rivets = (...p) => { c.fillStyle = INK; for (let i = 0; i < p.length; i += 2) dot(c, p[i], p[i + 1], 1.3); };
  const crown = (x, y, w) => { mat(4); poly(c, x - w, y, x - w, y - w * .9, x - w * .45, y - w * .4, x, y - w * 1.15, x + w * .45, y - w * .4, x + w, y - w * .9, x + w, y); };
  const machine = () => { c.fillStyle = BODY; c.strokeStyle = INK; c.lineWidth = 1.6; };

  /* tatu-robô: quatro classes, cada uma com o seu apetrecho */
  function robot(w, big) {
    const party = w.party > 0, bob = party && !calm ? -Math.abs(Math.sin(w.party * 14)) * 7 : w.moving && !calm ? Math.sin(w.step / S.RAD[1] * 3) : 0, id = w.cls.id, z = big * (id === 'forte' ? 1.14 : id === 'veloz' ? .92 : 1);
    c.save(); c.translate(w.x, S.FLOOR + (w.i % 3) * 3 + bob); c.scale(w.dir * z, z); machine(); c.lineCap = 'round';
    line(c, -13, -9, -19, -6, -22, -8);
    if (lap > 0) { const f = w.moving && !calm ? Math.sin(w.step * .3) * 3 : 0; c.fillStyle = '#D8344A'; poly(c, 5, -25, -8, -27, -27, -16 + f, -25, -5 + f, -14, -9); machine(); } // 1ª volta dourada: capa
    for (const x of [-7, 7]) { c.save(); c.translate(x, -4); c.rotate(w.step / 4); ring(c, 0, 0, 4); line(c, -3, 0, 3, 0); c.restore(); }
    c.beginPath(); c.moveTo(-14, -7); c.bezierCurveTo(-16, -33, 13, -33, 14, -7); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 1.5; for (const x of [-8.5, -3.5, 1.5]) { c.beginPath(); c.moveTo(x, -8); c.quadraticCurveTo(x - 2, -17, x + 1, -25); c.stroke(); }
    c.lineWidth = 1.6; poly(c, 9, -20, 18, -19, 25, -11, 18, -8, 9, -8); c.fillStyle = INK;
    if (w.rank > 0) { if (w.rank > 3) crown(-4, -27, 7); mat([0, 1, 4, 3, 4][w.rank]); c.lineWidth = 1.3; for (const [x, y] of [[-9, -23], [-4, -26], [1.500, -26.500]]) poly(c, x - 3, y + 2, x, y - 5, x + 3, y + 2); c.beginPath(); c.moveTo(-14, -8); c.quadraticCurveTo(-14, -13, -13, -15); c.lineTo(12, -15); c.quadraticCurveTo(14, -12, 14, -8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = c.strokeStyle = INK; c.lineWidth = 1.6; }
    if (party) { c.beginPath(); c.arc(16, -13, 3, Math.PI, 0); c.stroke(); } else if (w.tired > 0) line(c, 12, -14, 20, -14); else solid(c, 12, -17, 8, 4); // olho: alegre, cansado ou atento
    if (lap > 1) { c.fillStyle = '#1B1916'; c.lineWidth = 1.3; c.beginPath(); c.roundRect(10, -18, 11, 6, 2); c.fill(); c.stroke(); line(c, 10, -16, 3, -18); c.fillStyle = INK; } // 2ª: óculos escuros
    if (lap > 2) { c.fillStyle = '#5B3FA0'; c.lineWidth = 1.3; box(c, 3, -33, 11, 11, 1); box(c, 0, -24, 17, 3, 1); c.fillStyle = '#E8B93A'; solid(c, 4, -26.5, 9, 2, 0); c.fillStyle = INK; } else { line(c, 8, -23, 9, -28); dot(c, 9, -29, 1.8); } // 3ª: cartola
    if (lap > 3) { c.strokeStyle = '#E8B93A'; c.lineWidth = 2; c.beginPath(); c.ellipse(6, -39, 9, 3, 0, 0, T); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.6; } // 4ª: auréola
    if (id === 'veloz') { c.lineWidth = 1.6; const f = w.moving && !calm ? Math.sin(w.step * .5) * 2 : 0; line(c, 8, -20, -2, -30 + f, -9, -28 - f); line(c, 8, -20, -1, -26, -8, -23 + f); }
    if (id === 'forte') { c.fillStyle = BODY; c.beginPath(); c.arc(12, -21, 7, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); line(c, 4, -21, 21, -21); }
    if (id === 'garimpeiro') { c.fillStyle = PAPER; ring(c, 20, -21, 3.2); line(c, 24, -23, 29, -25); line(c, 24, -20, 30, -20); }
    if (id === 'carregador') { c.fillStyle = BODY; c.beginPath(); c.rect(-13, -23, 8, 10); c.fill(); c.stroke(); line(c, -13, -19, -5, -19); }
    c.restore();
    if (w.tired > 0 && !calm) { c.fillStyle = DIM; c.font = '700 11px ' + FONT; c.textAlign = 'left'; c.fillText('z', w.x + 10, S.FLOOR - 36 - (roll * 8) % 8); }
    if (party) { c.strokeStyle = INK; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const a = roll * 5 + i * 2.1, x = w.x + Math.cos(a) * 18, y = S.FLOOR - 44 + Math.sin(a) * 6; line(c, x - 3, y, x + 3, y); line(c, x, y - 3, x, y + 3); } }
  }

  function handle(s) {
    for (const e of s.events) {
      const chips = (n, dots) => { for (let i = 0; i < n; i++) fx.push({ x: e.x, y: e.y, vx: rnd(-90, 90), vy: rnd(-110, -30), l: .3, dot: dots }); };
      const plus = (x, y, v, big) => txt.push({ x, y, s: '+' + (v % 1 > .05 && v < 10 ? v.toFixed(1).replace('.', ',') : S.X.fmt(Math.round(v))), l: 1, z: big ? 18 : 12 });
      if (e.e === 'thud') { move.comporta = 1; chips(3); }
      if (e.e === 'drop') move.funil = 1;
      if (e.e === 'lever') move.lever = 1;
      if (e.e === 'puxou') { move.peso = 1; for (let i = 0; i < 6; i++) fx.push({ x: 196, y: 226, vx: rnd(-90, 90), vy: rnd(-60, 40), l: .35, dot: i % 2 }); }
      if (e.e === 'up' && !s.lap && s.lv[e.k] === 15 && (e.k === 'comporta' && S.has(s, 'e') || e.k === 'varredor' && (S.has(s, 'e') || S.has(s, 'r')))) notes.push({ a: 'Passagem aberta', b: 'as pedras descem melhor', l: 3 });
      if (e.e === 'up' && !s.lap && e.k === 'comporta' && s.lv.comporta % 5 === 0) { notes.push({ a: 'Novo contrapeso', b: S.WEIGHTS[S.weight(s)].name, l: 3 }); if (s.lv.comporta === 10) notes.push({ a: 'Segunda comporta', b: 'abre sozinha', l: 3 }); }
      if (e.e === 'ready') rings.push(s.lap ? { x: 170, y: 313, l: 1 } : { x: 150, y: 257, l: 1 });
      if (e.e === 'tap') chips(2);
      if (e.e === 'touch') { // resposta no ponto do dedo: anel sempre, e uma palavra dizendo o que aconteceu
        rings.push({ x: e.x, y: e.y, l: 1 });
        const word = { abriu: 'abriu', aberta: 'soltando', vazia: 'rampa vazia', espera: 'recarregando' }[e.did] || e.did || '';
        if (word && !txt.some(p => p.word === word && p.l > .6)) txt.push({ x: Math.max(70, Math.min(320, e.x)), y: Math.max(130, e.y - 26), s: word, word, l: 1, z: 13 });
      }
      if (e.e === 'bite') chips(3, 1);
      if (e.e === 'full') { move.funil = 1; if (!txt.some(p => p.full)) txt.push({ x: 236, y: 204, s: 'reservatório cheio', l: 1.6, z: 12, full: 1 }); }
      if (e.e === 'bonus') { slit = .12; plus(e.x, e.y - 10, e.v, 1); chips(4, 1); }
      if (e.e === 'sell') { move.coletor = 1; plus(72 + rnd(-14, 14), 664, e.v, e.gem); if (e.gem) txt.push({ x: 74, y: 640, s: e.gem, l: 1.5, z: 14 }); }
      if (e.e === 'up') move[e.k] = 1;
      if (e.e === 'up' && s.lv[e.k] % 5 === 0) { // forma nova: nome e uma chuva de lascas no lugar da peça
        const at = (s.lap ? { funil: [300, 190], comporta: [170, 313], esteira: [144, 450], varredor: [24, 424], rolos: [305, 540], preciosas: [90, 190], coletor: [68, 680], robos: [250, 750] } : { funil: [316, 160], comporta: [150, 300], esteira: [144, 442], varredor: [24, 416], rolos: [305, 540], preciosas: [147, 152], coletor: [74, 730], robos: [200, 770] })[e.k];
        notes.push({ a: 'Forma nova', b: s.lap ? S.VOLTA.NAMES[e.k] + ' ' + S.VOLTA.MATTER[form(s.lv[e.k])] : S.X.FORMS[e.k][form(s.lv[e.k])], l: 2.4 }); if (notes.length > 3) notes.shift(); rings.push({ x: at[0], y: at[1], l: 1 });
        for (let i = 0; i < 18; i++) fx.push({ x: at[0], y: at[1], vx: rnd(-190, 190), vy: rnd(-230, 20), l: .5, dot: i % 2 });
      }
      const shout = (s1, s2) => { notes.push({ a: s1, b: s2, l: 3 }); if (notes.length > 3) notes.shift(); };
      if (e.e === 'museu') shout('Nova no museu', e.name);
      if (e.e === 'chegou') shout('Atenção', e.name);
      if (e.e === 'raio') chips(10, 0);
      if (e.e === 'pousou') for (let i = 0; i < 6; i++) fx.push({ x: 40 + i * 11, y: 748, vx: rnd(-60, 60), vy: rnd(-60, -10), l: .3, dot: 1 });
      if (e.e === 'raspa') for (let i = 0; i < 12; i++) fx.push({ x: e.x, y: e.y, vx: rnd(-150, 10), vy: rnd(-130, 40), l: .4, dot: i % 2 });
      if (e.e === 'balao') txt.push({ x: 80, y: 668, s: '+' + S.X.fmt(Math.round(e.v)), l: 1.7, z: e.full ? 19 : 15 });
      if (e.e === 'agua') { chips(9, 1); rings.push({ x: e.x, y: e.y, l: 1 }); }
      if (e.e === 'bomba') chips(6, 1);
      if (e.e === 'ferveu') notes.push({ a: 'Broca quente', b: 'toque nela para esfriar', l: 2.6 });
      if (e.e === 'enchente') notes.push({ a: 'Enchente!', b: 'toque na bomba', l: 3.2 });
      if (e.e === 'secou') shout('Mina seca', '+' + S.X.fmt(Math.round(e.v)));
      if (e.e === 'lab') txt.push({ x: 142, y: 160, s: e.name, l: 1.6, z: 13 });
      if (e.e === 'cadeia') { plus(e.x, e.y - 10, e.v, 1); chips(7, e.n % 2); rings.push({ x: e.x, y: e.y, l: 1 }); }
      if (e.e === 'parte') { chips(8, 1); txt.push({ x: e.x, y: e.y - 20, s: `parte ${e.n} de ${S.X.PARTS}`, l: 1.6, z: 14 }); }
      if (e.e === 'reliquia') shout('Relíquia completa', '+' + S.X.fmt(Math.round(e.v)));
      if (e.e === 'acordou') { shout('O Rochedo acordou', 'toque nele!'); quake = 1; }
      if (e.e === 'venceu') shout('Rochedo vencido', '+' + S.X.fmt(Math.round(e.v)));
      if (e.e === 'desafio') shout('Desafio cumprido', '+' + S.X.fmt(Math.round(e.v)));
      if (e.e === 'sequencia') txt.push({ x: 150, y: 700, s: e.n + ' seguidas! +' + S.X.fmt(Math.round(e.v)), l: 1.6, z: 13 });
      if (e.e === 'gigante') { slit = .15; for (let i = 0; i < 22; i++) fx.push({ x: e.x, y: e.y, vx: rnd(-260, 260), vy: rnd(-280, 40), l: .6, dot: i % 2 }); }
      if (e.e === 'evento' && e.k === 'tremor') quake = 1;
    }
    if (fx.length > 90) fx.splice(0, fx.length - 90);
  }

  function frame(s, dt) {
    roll += dt; for (const i in move) move[i] -= dt / (i === 'lever' ? .36 : i === 'peso' ? .6 : .12);
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(bg, 0, 0); quake = s.ev && s.ev.k === 'tremor' ? 1 : 0; const qx = quake && !calm ? Math.sin(roll * 60) * 1.8 : 0; c.setTransform(k, 0, 0, k, qx * k, 0); c.lineJoin = 'round'; c.lineCap = 'butt';
    const lv = s.lv, F = { a: form(lv.funil), g: form(lv.comporta), e: form(lv.esteira), v: form(lv.varredor), r: form(lv.rolos), p: form(lv.preciosas), c: form(lv.coletor), t: form(lv.robos) }, A = tier(lv.funil), G = tier(lv.comporta), E = tier(lv.esteira), R = tier(lv.rolos), C = tier(lv.coletor);

    for (const g of s.ghosts) stone(g.r, g.l);
    if (s.lap) { if (s.m) { boss(s); S.VOLTA.paint(kit, s, roll, calm); } } else {
    boss(s); for (const r of s.rocks) if (!r.held) stone(r); links(s);

    // comporta: calha com escoras
    c.save(); c.translate(0, dip('comporta', 1)); machine();
    mat(F.g); if (G) box(c, 352, 338, 14, 24); machine(); poly(c, 146, 341, 368, 318.300, 368, 336, 146, 359);
    c.lineWidth = 1.6; for (let i = 0; i < (G > 2 ? 6 : 3); i++) { const x = 162 + i * 13, y = 353 - i * 1.300; line(c, x, y, x + 6, y - 8); }
    mat(F.g); box(c, 143, 340, 9, 20, 1); if (F.g > 2) poly(c, 356, 319.500, 372, 318, 372, 337, 356, 338); c.restore();
    // porta-alavanca: sobe quando abre
    const up = s.gate * 62 - dip('lever', 12), ready = s.gateT <= 0 || s.open;
    c.fillStyle = ready ? INK : DIM; solid(c, 142, 262 - up, 16, 78, 2); dot(c, 150, 257 - up, 3.4);
    // a barra enche enquanto recarrega; cheia, espera o toque
    if (!s.open && !ready) { const q = Math.max(0, Math.min(1, s.gateT / S.stat.wait(s))); c.fillStyle = BODY; solid(c, 144.500, 264.500 - up, 11, 73 * q, 1); }
    if (ready && !s.open && s.inBin) { c.save(); c.strokeStyle = INK; c.lineWidth = 1.6; c.globalAlpha = calm ? .8 : .45 + .45 * Math.sin(roll * 6); c.beginPath(); c.roundRect(140, 249, 20, 94, 4); c.stroke(); c.restore(); }
    { const cap = S.stat.cap(s), n = Math.min(cap, S.stock(s)); c.font = '700 13px ' + FONT; c.textAlign = 'left'; c.fillStyle = n >= cap ? INK : DIM; write(n + '/' + cap, 219, 232); }
    { // a cara da porta: madeira, rebites, grade, faixas e tesouro
      const t = F.g, y = 262 - up; mat(t);
      if (t === 0) { box(c, 140, y + 10, 20, 5, 0); box(c, 140, y + 62, 20, 5, 0); }
      if (t === 1) { box(c, 139, y + 4, 22, 9); box(c, 139, y + 65, 22, 9); rivets(143, y + 8.500, 157, y + 8.500, 143, y + 69.500, 157, y + 69.500); }
      if (t === 2) { box(c, 139, y, 22, 7, 2); for (const q of [22, 40, 58]) box(c, 139, y + q, 22, 4, 0); for (const x of [143, 150, 157]) poly(c, x - 3, y + 76, x + 3, y + 76, x, y + 83); }
      if (t === 3) { box(c, 138, y - 2, 24, 14, 2); box(c, 138, y + 66, 24, 12, 2); c.lineWidth = 1.5; for (const q of [140, 147, 154]) { line(c, q, y + 11, q + 6, y - 1); line(c, q, y + 77, q + 6, y + 67); } }
      if (t === 4) { box(c, 138, y + 2, 24, 8, 2); box(c, 138, y + 68, 24, 8, 2); c.save(); c.translate(150, y + 38); c.rotate(s.gate * 5); mat(4); ring(c, 0, 0, 9); for (let i = 0; i < 4; i++) { line(c, 4, 0, 12, 0); c.rotate(T / 4); } c.fillStyle = INK; dot(c, 0, 0, 2.5); c.restore(); crown(150, y - 1, 9); }
    }
    if (S.X.using(s, 'comporta')) { // comporta dupla: segunda folha inteira, com placa 2x
      c.fillStyle = ready ? INK : DIM; solid(c, 121, 262 - up, 15, 78, 2); if (!s.open && !ready) { c.fillStyle = BODY; solid(c, 123.5, 264.5 - up, 10, 73 * Math.max(0, Math.min(1, s.gateT / S.stat.wait(s))), 1); }
      mat(4); box(c, 119, 262 - up, 19, 8, 2); box(c, 119, 332 - up, 19, 8, 2); machine(); c.lineWidth = 1.5; line(c, 128, 262 - up, 128, 190); if (G < 2) box(c, 118, 181, 30, 5, 1); mat(4); box(c, 163, 187, 21, 13, 2); c.fillStyle = '#1B1916'; c.font = '700 11px ' + FONT; c.textAlign = 'center'; c.fillText('2×', 173.5, 197);
    } else if (G > 1) { // segunda comporta: enche no tempo dela e abre sozinha
      c.fillStyle = s.auto2 <= 0 || s.self ? INK : DIM; solid(c, 126, 284 - up, 12, 56, 2); dot(c, 132, 279 - up, 3.4);
      if (!s.self && s.auto2 > 0) { const q = Math.min(1, s.auto2 / S.stat.auto(s)); c.fillStyle = BODY; solid(c, 128, 286 - up, 8, 52 * q, 1); }
    }
    { // roldana e contrapeso
      const h = S.HOOK, t = S.weight(s), y = h.y + s.gate * 20 + dip('peso', 6), ok = s.pull <= 0; machine(); if (!ok) c.strokeStyle = DIM;
      c.lineWidth = 1.5; line(c, 150, 256 - up, 150, 190); if (G > 1) line(c, 132, 278 - up, 132, 190); line(c, h.x, 190, h.x, y - 8);
      box(c, G > 1 ? 122 : 140, 181, G > 1 ? 84 : 66, 5, 1); for (const x of [150, h.x]) { c.save(); c.translate(x, 188); c.rotate(s.gate * 3); ring(c, 0, 0, 5.5); line(c, -5, 0, 5, 0); c.restore(); }
      c.save(); c.translate(h.x, y); c.rotate(calm ? 0 : Math.sin(roll * 2.2) * .05 + (move.peso > 0 ? Math.sin(roll * 22) * .2 : 0)); if (!ok) c.globalAlpha = .55; c.lineWidth = 1.6;
      if (t === 0) { c.beginPath(); c.moveTo(-4, -8); c.lineTo(4, -8); c.quadraticCurveTo(3, -4, 9, 2); c.quadraticCurveTo(13, 14, 0, 14); c.quadraticCurveTo(-13, 14, -9, 2); c.quadraticCurveTo(-3, -4, -4, -8); c.fill(); c.stroke(); line(c, -5, -4, 5, -4); line(c, -4, 6, -1, 9); line(c, 2, 4, 5, 7); }
      if (t === 1) { const q = sprites[2][1][1]; c.drawImage(q, -q.d / 2, 3 - q.d / 2, q.d, q.d); line(c, 0, -8, -11, 5); line(c, 0, -8, 11, 5); line(c, -11, 5, 11, 5); }
      if (t === 2) { c.beginPath(); c.arc(0, -5, 4, 0, T); c.stroke(); poly(c, -7, -1, 7, -1, 12, 14, -12, 14); line(c, -9, 5, 9, 5); c.fillStyle = INK; solid(c, -4, 8, 8, 3); }
      if (t === 3) { c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(9, -8, 6, 6, 12, 10); c.lineTo(-12, 10); c.bezierCurveTo(-6, 6, -9, -8, 0, -8); c.fill(); c.stroke(); line(c, -9, 6, 9, 6); c.fillStyle = INK; dot(c, move.peso > 0 ? Math.sin(roll * 22) * 5 : 0, 13, 3); }
      if (t === 4) { const q = sprites[9][1][0]; c.scale(1.15, 1.15); c.drawImage(q, -q.d / 2, 2 - q.d / 2, q.d, q.d); }
      c.restore();
      if (!ok) { c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.arc(h.x, y + 3, 17, -T / 4, -T / 4 + T * (1 - s.pull / S.WEIGHTS[t].back)); c.stroke(); } // quanto falta para voltar
    }

    // coleção: as preciosas já descobertas aparecem; as outras ficam só no contorno
    S.GEMS.forEach((q, i) => {
      const x = 33 + i * 21, on = lv.preciosas >= q.at; c.save(); c.translate(x, 197);
      if (on) { const z = sprites[4 + i][0][0]; c.scale(1.05, 1.05); c.drawImage(z, -z.d / 2, -z.d / 2, z.d, z.d); }
      else { c.strokeStyle = DIM; c.lineWidth = 1.2; c.setLineDash([2, 2]); c.beginPath(); CUT[i].forEach((p, n) => c[n ? 'lineTo' : 'moveTo'](p[0] * 7, p[1] * 7)); c.closePath(); c.stroke(); }
      c.restore();
    });

    // funil: cinco formas
    {
      c.save(); c.translate(0, dip('funil', 1)); const t = F.a, w = [40, 44, 46, 46, 48][t], p = [10, 12, 12, 13, 14][t]; machine();
      if (t > 1) { box(c, 281, 178, 18, 22); mat(t); box(c, 279, 196, 22, 5); machine(); }
      box(c, 316 - p, 178, p * 2, 28); mat(t); box(c, 316 - p - 2, 199, p * 2 + 4, 7); machine();
      if (t === 0) { poly(c, 282, 140, 350, 140, 340, 178, 292, 178); line(c, 299, 141, 304, 177); line(c, 316, 141, 316, 177); line(c, 333, 141, 328, 177); mat(0); poly(c, 284, 148, 348, 148, 347, 153, 285, 153); poly(c, 289, 167, 343, 167, 342, 172, 290, 172); }
      else if (t === 1) { poly(c, 278, 140, 354, 140, 336, 178, 296, 178); mat(1); poly(c, 278, 140, 288, 140, 303, 178, 296, 178); poly(c, 344, 140, 354, 140, 336, 178, 329, 178); rivets(285, 146, 293, 163, 347, 146, 339, 163); }
      else { c.beginPath(); c.moveTo(316 - w + 4, 140); c.lineTo(316 + w - 4, 140); c.bezierCurveTo(356, 164, 338, 166, 336, 178); c.lineTo(296, 178); c.bezierCurveTo(294, 166, 276, 164, 316 - w + 4, 140); c.closePath(); c.fill(); c.stroke(); mat(t); poly(c, 294, 171, 338, 171, 336, 178, 296, 178); }
      mat(t); box(c, 316 - w, 132, w * 2, 9, t > 1 ? 3 : 1); if (t > 0) for (let i = 0; i < 5; i++) rivets(316 - w + 7 + i * (w * 2 - 14) / 4, 136.500);
      if (t === 3) { mat(3); box(c, 358, 142, 8, 26, 1); box(c, 355, 138, 14, 6, 1); if (!calm) { c.strokeStyle = DIM; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const u = (roll * .7 + i / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(362 + Math.sin(u * 6) * 3, 134 - u * 20, 2 + u * 4, 0, T); c.stroke(); } c.globalAlpha = 1; } }
      if (t === 4) { crown(316 - w + 3, 131, 6); crown(316 + w - 3, 131, 6); }
      c.strokeStyle = INK; c.fillStyle = PAPER; c.lineWidth = 1.6; ring(c, 316, 157, 9); c.lineWidth = 2.4; c.beginPath(); const f = 1 - Math.max(0, Math.min(1, s.autoT / S.stat.every(s))); c.arc(316, 157, 5, -T / 4, -T / 4 + T * f); c.stroke(); c.restore();
    }
    // instrumento das preciosas: peneira, lupa, balança, detector e coroa
    {
      const t = F.p; c.save(); c.translate(147, 152 + dip('preciosas', 2)); c.lineCap = 'round'; mat(t); const sw = calm ? 0 : Math.sin(roll * 2);
      if (t === 0) { c.rotate(sw * .08); c.beginPath(); c.ellipse(0, 0, 14, 8, 0, 0, T); c.fill(); c.stroke(); c.fillStyle = PAPER; c.beginPath(); c.ellipse(0, -1, 10.500, 5, 0, 0, T); c.fill(); c.stroke(); c.lineWidth = 1; for (const x of [-6, -2, 2, 6]) line(c, x, -4.500, x, 2.500); line(c, -9, -1, 9, -1); }
      if (t === 1) { c.rotate(.6 + sw * .1); box(c, -2.500, 8, 5, 14, 2); c.fillStyle = PAPER; ring(c, 0, -2, 10); c.strokeStyle = MAT[1]; c.lineWidth = 2.5; c.beginPath(); c.arc(0, -2, 8, 0, T); c.stroke(); c.strokeStyle = INK; c.lineWidth = 1.5; line(c, -4, -5, -1, -8); }
      if (t === 2) { box(c, -2, -10, 4, 22, 1); box(c, -8, 11, 16, 4, 1); c.save(); c.translate(0, -9); c.rotate(sw * .14); line(c, -14, 0, 14, 0); for (const x of [-14, 14]) { line(c, x, 0, x - 5, 10); line(c, x, 0, x + 5, 10); c.beginPath(); c.arc(x, 10, 6, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); } c.restore(); }
      if (t === 3) { c.rotate(sw * .12); line(c, -8, -14, 4, 8); box(c, -13, -16, 9, 6, 1); c.beginPath(); c.ellipse(6, 11, 12, 5, 0, 0, T); c.fill(); c.stroke(); c.fillStyle = Math.floor(roll * 3) % 2 ? '#D8344A' : BODY; ring(c, 6, 10, 2.500); }
      if (t === 4) { c.translate(0, 8); crown(0, 0, 15); box(c, -15, 0, 30, 6, 1); const G5 = ['#D8344A', '#3C78D8', '#2FA866']; [-9, 0, 9].forEach((x, i) => { c.fillStyle = G5[i]; c.lineWidth = 1.2; ring(c, x, 3, 2.200); }); }
      c.restore();
    }

    // esteira
    const B = S.BELT;
    {
      c.save(); c.translate(0, dip('esteira', 1)); const t = F.e, go = s.roll || 0, x0 = B.x0 - 8, x1 = B.x1 + 8, y0 = B.y - 8.500; mat(t);
      for (const x of [64, 216]) { if (t === 0) { line(c, x - 3, B.y + 31, x + 8, B.y + 8); line(c, x + 11, B.y + 31, x, B.y + 8); } else { box(c, x, B.y + 9, 7, 20); box(c, x - 4, B.y + 27, 15, 5); } }
      if (t > 1) { machine(); box(c, 98, B.y + 13, 90, 9, 2); for (let x = 98 + go % 14; x < 188; x += 14) line(c, x, B.y + 14, x, B.y + 21); }
      machine(); box(c, x0, y0, x1 - x0, 17, 2);
      if (t === 0) { mat(0); for (let x = B.x0 + 16; x < B.x1 - 8; x += 20) { c.save(); c.translate(x, B.y); c.rotate(go / 6); ring(c, 0, 0, 5.500); line(c, -4, 0, 4, 0); c.restore(); } }
      if (t === 1) for (let x = B.x0 + 10 + go % 14; x < B.x1 - 8; x += 14) line(c, x, B.y - 5, x, B.y + 5);
      if (t === 2) { mat(2); c.lineWidth = 1.4; for (let x = B.x0 + 10 + go % 16; x < B.x1 - 12; x += 16) { c.beginPath(); c.ellipse(x, B.y, 6, 3.600, 0, 0, T); c.stroke(); box(c, x + 6, B.y - 1.500, 4, 3, 1); } }
      if (t === 3) { mat(3); for (let x = B.x0 + 10 + go % 18; x < B.x1 - 18; x += 18) { poly(c, x, B.y - 5.500, x + 12, B.y - 5.500, x + 15, B.y, x + 12, B.y + 5.500, x, B.y + 5.500, x + 3, B.y); } }
      if (t === 4) { mat(4); box(c, x0, y0, x1 - x0, 4, 1); box(c, x0, y0 + 13, x1 - x0, 4, 1); c.lineWidth = 2; for (let x = B.x0 + 12 + go % 16; x < B.x1 - 10; x += 16) line(c, x, B.y - 3, x + 4, B.y, x, B.y + 3); }
      for (const x of t > 2 ? [B.x0, B.x0 + 17, B.x1 - 17, B.x1] : [B.x0, B.x1]) { c.save(); c.translate(x, B.y); c.rotate(go / 8); mat(t); ring(c, 0, 0, 8.500); if (t > 1) for (let i = 0; i < 6; i++) { line(c, 8, 0, 10.500, 0); c.rotate(T / 6); } line(c, -5, 0, 5, 0); line(c, 0, -5, 0, 5); c.restore(); }
      c.restore();
    }
    // obstáculos da fase e varredor
    c.lineCap = 'round';
    for (const q of S.solids(s)) { c.strokeStyle = INK; c.lineWidth = 11.6; line(c, ...q); c.strokeStyle = BODY; c.lineWidth = 8.4; line(c, ...q); c.strokeStyle = INK; c.lineWidth = 1.5; const n = Math.hypot(q[2] - q[0], q[3] - q[1]); for (let d = 7; d < n - 3; d += 9) { const x = q[0] + (q[2] - q[0]) * d / n, y = q[1] + (q[3] - q[1]) * d / n; line(c, x - 2, y + 2.500, x + 2, y - 2.500); } }
    for (const q of S.pegs(s)) { machine(); ring(c, q[0], q[1], 6); c.fillStyle = INK; dot(c, q[0], q[1], 2); }
    if (S.has(s, 'g')) { const q = S.WHEEL; c.save(); c.translate(q.x, q.y); c.rotate(s.spin || 0); for (let j = 0; j < 4; j++) { c.strokeStyle = INK; c.lineWidth = 7.600; line(c, 0, 0, q.r, 0); c.strokeStyle = BODY; c.lineWidth = 4.400; line(c, 0, 0, q.r, 0); c.rotate(T / 4); } machine(); ring(c, 0, 0, 6); c.restore(); }
    machine(); const ax = S.ARM.x + s.arm; {
      const t = F.v; if (t > 2) { box(c, -4, 406, ax + 4, 6); box(c, -4, 419, ax + 4, 6); } else box(c, -4, 411, ax + 4, 7);
      c.lineCap = 'round'; mat(t);
      if (t === 0) { box(c, ax - 5, 402, 6, 28, 1); c.lineWidth = 1.5; for (let y = 404; y < 430; y += 4) line(c, ax + 1, y, ax + 6, y + 1); }
      if (t === 1) { c.beginPath(); c.moveTo(ax - 5, 402); c.lineTo(ax + 1, 400); c.quadraticCurveTo(ax + 7, 416, ax + 1, 432); c.lineTo(ax - 5, 430); c.closePath(); c.fill(); c.stroke(); rivets(ax - 2, 408, ax - 2, 424); }
      if (t === 2) { box(c, ax - 7, 403, 9, 26, 3); for (let i = 0; i < 4; i++) box(c, ax - 1, 403 + i * 6.700, 8, 5.500, 2.500); }
      if (t === 3) { box(c, ax - 10, 402, 8, 28, 1); poly(c, ax - 2, 401, ax + 6, 409, ax + 6, 423, ax - 2, 431); line(c, ax - 2, 416, ax + 6, 416); rivets(ax - 6, 407, ax - 6, 425); }
      if (t === 4) { box(c, ax - 13, 405, 7, 22, 1); c.beginPath(); c.roundRect(ax - 7, 401, 14, 30, 5); c.fill(); c.stroke(); for (const y of [408.500, 416, 423.500]) line(c, ax, y, ax + 7, y); c.beginPath(); c.arc(ax - 1, 431, 4, Math.PI, 0); c.stroke(); }
      mat(t); box(c, -4, 402, 18, 24, 2); rivets(9, 407, 9, 421);
    } c.lineCap = 'butt';

    // bateria de pilões
    {
      const slab = q => { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 11.600; line(c, ...q); c.strokeStyle = BODY; c.lineWidth = 8.400; line(c, ...q); c.lineCap = 'butt'; };
      slab(S.TABLE); { const q = S.TABLE; c.fillStyle = INK; for (let i = 1; i < 7; i++) { const x = q[0] + (q[2] - q[0]) * i / 7, y = q[1] + (q[3] - q[1]) * i / 7; c.save(); c.translate(x, y); c.rotate(.32); solid(c, -3, -1.5, 6, 3, 1.5); c.restore(); } } slab(S.chute(s)); machine();
      slab(S.LID); machine();
      { const q = S.GRATE; box(c, q[0] - 4, 484, 8, 6); c.lineWidth = 1.600; line(c, q[0] - 3, 490, q[0] - 3, q[3]); line(c, q[0] + 3, 490, q[0] + 3, q[3]); for (let y = 500; y < q[3]; y += 14) line(c, q[0] - 3, y, q[0] + 3, y); }
      line(c, S.CHEEK[0], S.CHEEK[1], S.CHEEK[2], S.CHEEK[3]);
      const list = S.pestles(s), n = list.length, x0 = 272, x1 = 338, d = dip('rolos', 1);
      mat(F.r); box(c, x0 - 4, 476 + d, 6, 74); box(c, x1 - 2, 476 + d, 6, 74); machine();                       // montantes
      list.forEach((p, i) => {
        const foot = p.base - p.lift * S.beat(s, i, n), rod = Math.max(5, p.w * .36), head = 20 + R * 8, tooth = 4 + R * 2.500;
        box(c, p.x - rod / 2, foot - 104, rod, 86);                                          // haste
        c.lineWidth = 1.500; line(c, p.x - rod / 2, foot - 84, p.x + rod / 2, foot - 88); line(c, p.x - rod / 2, foot - 76, p.x + rod / 2, foot - 80);
        c.fillStyle = DIM; const teeth = Math.max(2, Math.round(p.w / 9)) , tw = p.w / teeth;  // dentes na sola
        for (let k = 0; k < teeth; k++) { const x = p.x - p.w / 2 + tw * k; poly(c, x, foot - tooth, x + tw / 2, foot, x + tw, foot - tooth); }
        const volt = i === n >> 1 && S.X.using(s, 'pilao'); mat(F.r); if (volt) c.fillStyle = s.bolt < 1.5 && !calm && Math.floor(roll * 10) % 2 ? '#D6F4FF' : '#50BEEB'; box(c, p.x - p.w / 2, foot - tooth - head, p.w, head, F.r === 0 ? 1 : 2); if (volt) { mat(4); c.lineWidth = 1.1; for (let q = 3; q < head - 3; q += 7) box(c, p.x - p.w / 2 - 1.5, foot - tooth - head + q, p.w + 3, 3, 1); machine(); }                // cabeça
        line(c, p.x - p.w / 2, foot - tooth - 6, p.x + p.w / 2, foot - tooth - 6); if (R > 0) line(c, p.x - p.w / 2, foot - tooth - 11, p.x + p.w / 2, foot - tooth - 11);
        if (F.r === 0) line(c, p.x - p.w * .2, foot - tooth - head + 3, p.x - p.w * .2, foot - tooth - 8); if (F.r === 4) { c.fillStyle = '#CFF3FF'; c.lineWidth = 1.2; poly(c, p.x, foot - tooth - head + 3, p.x + 4, foot - tooth - head + 8, p.x, foot - tooth - head + 13, p.x - 4, foot - tooth - head + 8); } else if (R > 1) rivets(p.x, foot - tooth - head + 6);
      });
      mat(F.r); box(c, x0 - 8, 470 + d, x1 - x0 + 16, 11, 2); machine(); box(c, x0 - 8, 494 + d, x1 - x0 + 16, 8, 2); if (F.r > 0) rivets(x0 - 3, 475.500 + d, x1 + 3, 475.500 + d); if (F.r === 4) crown(305, 469 + d, 9); mat(F.r);  // travessas
      c.save(); c.translate(x1 + 14, 476 + d); c.rotate((s.pound || 0) * T); ring(c, 0, 0, 9); line(c, -9, 0, 9, 0); line(c, 0, -9, 0, 9); c.restore(); // volante
    }

    if (S.X.using(s, 'esteira')) { // ímã pendurado sobre a esteira
      const y = 376 + (calm ? 0 : Math.sin(roll * 2)); machine(); line(c, 176, 352, 176, y - 14); mat(F.e); box(c, 168, 348, 16, 6, 1); c.lineCap = 'butt';
      for (const [col, w] of [[INK, 11], ['#D8344A', 8]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(166, y + 9); c.lineTo(166, y - 3); c.arc(176, y - 3, 10, Math.PI, 0); c.lineTo(186, y + 9); c.stroke(); } mat(3); box(c, 161, y + 8, 10, 6, 1); box(c, 181, y + 8, 10, 6, 1);
      if (s.rocks.some(r => r.fly)) { c.strokeStyle = '#50BEEB'; c.lineWidth = 1.8; for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(176 + d * 12, y, 11 + i * 6, d > 0 ? -.6 : Math.PI - .6, d > 0 ? .6 : Math.PI + .6); c.stroke(); } }
    }
    if (s.flash > 0) { // raio no moinho
      c.save(); c.globalAlpha = Math.min(1, s.flash * 4); c.fillStyle = 'rgba(80,190,235,.3)'; solid(c, 260, 482, 82, 108, 2); if (!calm || s.flash > .2) for (const x of [280, 305, 328]) { const p = [x, 486]; for (let i = 1; i < 6; i++) p.push(x + (i % 2 ? 9 : -8), 486 + i * 17); c.strokeStyle = INK; c.lineWidth = 5.5; line(c, ...p); c.strokeStyle = '#FFD84A'; c.lineWidth = 3; line(c, ...p); } c.restore();
    }
    // motor da esteira, a partir do nível 5
    if (E) { mat(F.e); box(c, 194, 452, 20, 13, 2); c.save(); c.translate(204, 458); c.rotate((s.roll || 0) / 6); ring(c, 0, 0, 4); line(c, -4, 0, 4, 0); c.restore(); }
    // peças que o jogador controla: martelo, mola e o aviso de que dá para tocar
    {
      const X = S.X, h = X.HAMMER, down = s.hit > 0 ? 24 : 0, hot = s.hammer <= 0; machine(); if (!hot) c.strokeStyle = DIM;
      line(c, h.x, h.y - 26, h.x, h.y - 10 + down); box(c, h.x - 10, h.y - 14 + down, 20, 12, 2); c.lineWidth = 1.5; line(c, h.x - 5, h.y - 14 + down, h.x - 5, h.y - 2 + down); line(c, h.x + 5, h.y - 14 + down, h.x + 5, h.y - 2 + down);
      const m = X.SPRING, up = s.sprung > 0 ? 15 : 0; machine(); if (s.spring > 0) c.strokeStyle = DIM;
      box(c, m.x - 15, S.FLOOR + 1 - up, 30, 6, 2); c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(m.x + (i % 2 ? 7 : -7), S.FLOOR + 7 - up + i * (24 + up) / 6); c.stroke();
      const q = S.chute(s), mark = (x, y) => { c.save(); c.translate(x, y); c.rotate(calm ? 0 : roll); c.strokeStyle = DIM; c.lineWidth = 1.2; c.setLineDash([3, 4]); c.beginPath(); c.arc(0, 0, 13, 0, T); c.stroke(); c.restore(); };
      mark((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); if (S.has(s, 'g')) mark(S.WHEEL.x, S.WHEEL.y);
      if (s.chest) { const b = s.chest, j = calm ? 0 : Math.sin(roll * 9) * 1.5; c.save(); c.translate(b.x, b.y + j); machine(); c.fillStyle = '#8A5630'; box(c, -19, -8, 38, 20, 2); c.fillStyle = '#B0733C'; c.beginPath(); c.moveTo(-19, -8); c.quadraticCurveTo(-19, -22 - b.taps, 0, -22 - b.taps); c.quadraticCurveTo(19, -22 - b.taps, 19, -8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#E8B93A'; c.lineWidth = 1.2; for (const x of [-14, 10]) box(c, x, -8, 4, 20, 0); box(c, -5, -12, 10, 10, 1); c.fillStyle = '#3A2413'; dot(c, 0, -7, 1.8); c.fillStyle = INK; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-12 + i * 6, 20, 2, 0, T); if (i < b.taps) c.fill(); else { c.lineWidth = 1; c.stroke(); } } c.restore(); }
      if (X.on(s, 'trava')) { c.save(); c.translate(144, 418); c.rotate(.5 - s.ev.taps * .5); machine(); box(c, -46, -5, 92, 10, 1); for (const x of [-30, -8, 16, 34]) line(c, x, -3, x + 6, 3); c.restore(); }
      if (X.on(s, 'vento') && !calm) { c.strokeStyle = DIM; c.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const x = 390 - (roll * 260 + i * 71) % 330, y = 620 + i * 24; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 16, y - 6, x - 34, y); c.stroke(); } }
    }

    // coletor: balança com calha
    {
      c.save(); c.translate(0, dip('coletor', 1)); const t = F.c, m = [42, 44, 48, 48, 50][t]; machine();
      if (t === 3) { mat(3); box(c, 22, 686, 9, 26, 1); box(c, 19, 681, 15, 6, 1); if (!calm) { c.strokeStyle = DIM; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const u = (roll * .6 + i / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.arc(26 - u * 10, 677 - u * 24, 2 + u * 5, 0, T); c.stroke(); } c.globalAlpha = 1; } machine(); }
      if (t === 0) { poly(c, 32, 684, 116, 684, 100, 712, 48, 712); line(c, 60, 685, 64, 711); line(c, 88, 685, 84, 711); } else { c.beginPath(); c.moveTo(74 - m, 684); c.lineTo(74 + m, 684); c.quadraticCurveTo(94, 694, 92, 712); c.lineTo(56, 712); c.quadraticCurveTo(54, 694, 74 - m, 684); c.closePath(); c.fill(); c.stroke(); }
      mat(t); box(c, 74 - m - 6, 675, m * 2 + 12, 9, t > 1 ? 3 : 1); machine(); box(c, 20, 710, 108, 80, [0, 3, 6, 3, 8][t]);
      mat(t);
      if (t === 0) { box(c, 20, 712, 108, 5, 0); box(c, 20, 770, 108, 5, 0); box(c, 101, 712, 5, 76, 0); }
      if (t === 1) { box(c, 20, 710, 108, 7, 2); rivets(26, 713.500, 50, 713.500, 74, 713.500, 98, 713.500, 122, 713.500); }
      if (t === 2) { box(c, 20, 710, 108, 8, 3); box(c, 24, 782, 20, 9, 2); box(c, 104, 782, 20, 9, 2); }
      if (t === 3) { box(c, 20, 710, 108, 7, 2); box(c, 122, 726, 10, 8, 1); box(c, 122, 752, 10, 8, 1); }
      if (t === 4) { box(c, 20, 710, 108, 8, 3); box(c, 20, 782, 108, 8, 3); }
      // boca do lado: gaveta, fogo ou roda do cofre
      if (t === 4) { c.save(); c.translate(110, 750); c.rotate(roll * .5); mat(4); ring(c, 0, 0, 12); for (let i = 0; i < 5; i++) { line(c, 6, 0, 15, 0); c.rotate(T / 5); } c.fillStyle = INK; dot(c, 0, 0, 3); c.restore(); if (!S.X.using(s, 'coletor')) crown(74, 674, 11); }
      else if (t > 0) { c.fillStyle = PAPER; c.beginPath(); c.moveTo(102, 778); c.lineTo(102, 748); c.arc(112, 748, 10, Math.PI, 0); c.lineTo(122, 778); c.closePath(); c.fill(); c.stroke(); c.fillStyle = ['', '#D8643A', '#E8843A', '#6FB7E8'][t]; for (let i = 0; i < 2; i++) { const h = 14 + t * 3 + (calm ? 0 : Math.sin(roll * 8 + i * 2) * 4); c.beginPath(); c.moveTo(104 + i * 8, 777); c.quadraticCurveTo(103 + i * 8, 777 - h * .6, 108 + i * 8, 777 - h); c.quadraticCurveTo(113 + i * 8, 777 - h * .5, 112 + i * 8, 777); c.closePath(); c.fill(); } }
      else { c.fillStyle = INK; solid(c, 111, 722, 9, 40); }
      c.fillStyle = INK; solid(c, 30, t === 4 ? 772 : 777, 46, 4); c.restore();
    }

    if (S.X.using(s, 'coletor')) { // guloso: dentes na boca do funil, olhos e barra de apetite
      const m = [42, 44, 48, 48, 50][F.c]; c.lineWidth = 1.3; c.strokeStyle = INK; c.fillStyle = '#FFFFFF'; const j = move.coletor > 0 && !calm ? 2 : 0; for (let i = 0; i < 8; i++) { const x = 74 - m + i * m / 4; poly(c, x + 1, 675, x + m / 4 - 1, 675, x + m / 8, 665 + j); }
      for (const x of [63, 85]) { c.fillStyle = '#FFFFFF'; c.lineWidth = 1.5; ring(c, x, 697, 6.5); c.fillStyle = '#1B1916'; dot(c, x + 2, 696 - s.gula * 2, 2.8); } c.lineWidth = 2; line(c, 54, 687, 68, 691); line(c, 94, 687, 80, 691);
      c.fillStyle = PAPER; c.lineWidth = 1.5; box(c, 131, 712, 9, 76, 2); const n = ['#E8B93A', '#E8B93A', '#FF8A3D', '#FF6B35', '#D8344A']; for (let i = 0; i < 5; i++) if (s.gula * 5 > i + .02) { c.fillStyle = n[i]; const h = 12 * Math.min(1, s.gula * 5 - i); solid(c, 133, 785 - i * 14.5 - h, 5, h, 0); }
    }
    for (const w of s.robos) { w.rank = F.t; robot(w, lv.robos >= 10 ? 1.15 : 1); }
    if (s.foreman) { // capataz: maior, com capacete, bandeira e megafone
      const f = s.foreman; c.save(); c.strokeStyle = '#E8B93A'; c.lineWidth = 1.4; c.globalAlpha = .7; c.setLineDash([5, 5]); c.beginPath(); c.ellipse(f.x, S.FLOOR - 2, 70, 9, 0, 0, T); c.stroke(); c.restore();
      robot({ x: f.x, i: 0, dir: f.dir, party: 0, tired: 0, moving: true, step: f.step, rank: 0, cls: { id: 'capataz' } }, 1.45);
      c.save(); c.translate(f.x, S.FLOOR); c.scale(f.dir * 1.45, 1.45); machine(); line(c, -12, -14, -12, -50); mat(4); c.lineWidth = 1.3; poly(c, -12, -50, -26, -45, -12, -40); c.beginPath(); c.arc(10, -21, 8.5, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); box(c, -1, -22, 22, 3, 1); c.fillStyle = '#D8344A'; poly(c, 25, -13, 35, -18, 35, -6, 25, -10); c.restore();
    }
    for (const r of s.rocks) if (r.held) stone(r);
    }

    overlay(s);
    const bo = s.bonus; if (bo && (bo.l > 1.5 || bo.type === 2 || calm || Math.floor(bo.l * 6) % 2)) {
      c.save(); c.translate(bo.x, bo.y); c.strokeStyle = INK; c.lineWidth = 1.600; c.fillStyle = PAPER; ring(c, 0, 0, 19); line(c, -31, 0, -23, 0); line(c, 23, 0, 31, 0);
      if (bo.type === 1) { c.fillStyle = INK; dot(c, 0, 0, 11); c.strokeStyle = PAPER; line(c, 0, -6, 0, 6); } else { c.rotate(s.t); const q = sprites[3][1][0]; c.drawImage(q, -q.d / 2, -q.d / 2, q.d, q.d); } c.restore();
    }
    c.strokeStyle = c.fillStyle = INK; c.lineWidth = 1.500;
    fx = fx.filter(p => (p.l -= dt) > 0);
    for (const p of fx) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.dot) dot(c, p.x, p.y, 1.5); else line(c, p.x, p.y, p.x + p.vx * .03, p.y + p.vy * .03); }
    rings = rings.filter(p => (p.l -= dt * 3) > 0);
    for (const p of rings) { c.globalAlpha = p.l; c.beginPath(); c.arc(p.x, p.y, calm ? 18 : 10 + (1 - p.l) * 18, 0, T); c.stroke(); } c.globalAlpha = 1;
    txt = txt.filter(p => (p.l -= dt / .6) > 0); c.textAlign = 'center';
    for (const p of txt) { if (!p.full) p.y -= 40 * dt; c.globalAlpha = Math.min(1, p.l * 2); c.font = `700 ${p.z}px ${FONT}`; c.lineWidth = 4; c.strokeStyle = PAPER; write(p.s, p.x, p.y, true); }
    c.globalAlpha = 1;
    // faixa do acontecimento e avisos, no vão à esquerda dos pilões
    {
      if (s.lap) { c.save(); c.translate(98, 24); } c.textAlign = 'left'; let y = 608; const ev = s.ev && S.X.EVENTS[s.ev.k];
      const card = (a, b, f, al) => { c.globalAlpha = al; c.fillStyle = PAPER; c.strokeStyle = INK; c.lineWidth = 1.6; c.beginPath(); c.rect(24, y, 164, 36); c.fill(); c.stroke(); c.fillStyle = INK; c.font = '700 13px ' + FONT; c.fillText(a, 31, y + 14); c.font = '400 12px ' + FONT; c.fillText(b, 31, y + 28); if (f !== undefined) solid(c, 24, y + 33, 164 * f, 3, 0); c.globalAlpha = 1; y -= 0; };
      const n = notes[0]; if (n) { n.l -= dt; card(n.a, n.b, undefined, Math.min(1, n.l * 3)); if (n.l <= 0) notes.shift(); }
      else if (ev) card(ev.name, ev.text, s.ev.l / ev.l, 1);
      if (s.lap) c.restore();
    }
    if ((slit -= dt) > 0 && !calm) { c.strokeStyle = INK; c.lineWidth = 1.6; c.strokeRect(8, 108, 374, 728); }
  }
  /* desenho de cada peça do museu */
  /* vitrine da loja: desenho grande de cada peça */
  const kit = { box, line, poly, ring, dot, solid, stone, links, rock, gem, FONT, X: S.X, V: S.V, stat: S.stat, ctx: () => c, cols: () => ({ INK, PAPER, BODY, DIM }) };
  function goods(cv2, kind, id, turn) {
    const g = cv2.getContext('2d'), was = c, z = cv2.width / 160, F = FONT, GOLD = '#E8B93A', BRONZE = '#B0733C', STEEL = '#8FA3AD', IRON = '#5B6670', RED = '#D8344A', BLUE = '#50BEEB', H = { robot, crown };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv2.width, cv2.height); g.setTransform(z, 0, 0, z, cv2.width / 2, cv2.height / 2); c = g;
    const pen = (f = BODY, w = 1.7) => { g.fillStyle = f; g.strokeStyle = INK; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; };
    const text = (t, x, y, s, col = INK, b = 700, al = 'left') => { g.fillStyle = col; g.font = `${b} ${s}px ${F}`; g.textAlign = al; g.fillText(t, x, y); };
    const at = (x, y, f, z = 1, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(z, z); f(); g.restore(); };
    const st = (x, y, r, k, l = 0, a = 0) => at(x, y, () => rock(g, r, k, l), 1, a), gm = (x, y, r, i) => at(x, y, () => gem(g, r, i));
    const bolt = (x, y, z, col = GOLD) => at(x, y, () => { pen(col, 1.5); poly(g, 3, -14, -8, 3, -1, 3, -4, 14, 8, -4, 1, -4); }, z);
 const P={
 comporta(){ pen();line(g,-66,-52,36,-52);pen(BRONZE);box(g,-70,-56,112,7,2);
  for(const x of[-34,-4]){pen(PAPER);ring(g,x,-46,6);pen();line(g,x,-40,x,-24)}
  for(const [x,y] of[[-34,-26],[-4,-26]]){pen(BRONZE);box(g,x-9,y,18,62,2);pen(BODY);box(g,x-5,y+10,10,40,1);pen(GOLD);box(g,x-11,y,22,8,2);box(g,x-11,y+54,22,9,2);g.fillStyle=INK;for(const q of[-7,7])dot(g,x+q,y+4,1.2)}
  pen();line(g,28,-52,28,-26);pen(GOLD);poly(g,20,-26,36,-26,41,-6,15,-6);text('2×',28,-11,11,'#1B1916',700,'center');
  pen(BODY);poly(g,-62,53,72,37,72,46,-62,62);g.lineWidth=1.2;for(let i=0;i<6;i++)line(g,-48+i*20,57-i*2.4,-43+i*20,52-i*2.4);
  st(20,28,12,1,1);st(41,26,12,2,2);st(63,22,12,0,1);st(52,4,11,1,3);st(-57,37,11,2,1); },
 esteira(){ pen(BRONZE);box(g,-6,-60,12,13,1);pen();line(g,0,-47,0,-40);
  at(0,-12,()=>{g.lineCap='butt';const arc=(col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(-17,14);g.lineTo(-17,-8);g.arc(0,-8,17,Math.PI,0);g.lineTo(17,14);g.stroke()};arc(INK,16);arc(RED,12.6);pen(STEEL,1.7);box(g,-25,12,16,9,1);box(g,9,12,16,9,1)});
  g.strokeStyle=BLUE;g.lineWidth=2;for(const [d,n] of[[1,3],[-1,3]])for(let i=0;i<n;i++){g.beginPath();g.arc(d*17,-14,18+i*8,d>0?-.5:Math.PI-.5,d>0?.5:Math.PI+.5);g.stroke()}
  pen(BODY);box(g,-68,37,136,16,8);pen(BRONZE);for(const x of[-60,60])ring(g,x,45,8);pen();g.lineWidth=1.3;for(let i=0;i<7;i++)line(g,-44+i*14,41,-39+i*14,45,-44+i*14,49);pen(BRONZE);for(const x of[-38,30])box(g,x,53,9,9,1);
  gm(54,25,11,1);gm(31,25,11,3);gm(5,23,10,2);st(-28,25,12,2,1);st(-54,25,12,1,2); },
 pilao(){ pen(IRON);box(g,-62,-46,124,11,2);box(g,-59,-35,8,92,1);box(g,51,-35,8,92,1);pen();box(g,-56,-18,112,8,1);
  const pe=(x,y,z)=>{pen(PAPER);box(g,x-3.500,-58+y,7,58,1);pen(z?BLUE:IRON);box(g,x-10,y,20,30,2);pen(z?GOLD:STEEL);poly(g,x-10,y+30,x+10,y+30,x+5,y+38,x,y+32,x-5,y+38);if(z){pen(GOLD,1.4);for(const q of[5,12,19])box(g,x-12,y+q,24,4,2)}};
  g.fillStyle='rgba(80,190,235,.25)';dot(g,0,28,29);pe(-33,-4);pe(33,-10);pe(0,-14,1);
  bolt(-21,37,.8);bolt(22,36,.8);st(0,44,14,2,1);g.strokeStyle='#FFE28A';g.lineWidth=2.4;line(g,-3,31,2,40,-4,45,3,56);
  st(-42,48,8,1,1);st(42,48,8,0,2);pen(BODY);box(g,-66,57,132,7,2);
  at(0,-41,()=>{H.crown(0,-4,8)}); },
 tatu(){ const r=(x,y,z,rank,cls,dir)=>{g.save();g.translate(0,y-Sim.FLOOR);H.robot({x,i:0,dir,party:0,tired:0,moving:false,step:2,rank,cls:{id:cls}},z);g.restore()};
  g.strokeStyle=GOLD;g.lineWidth=1.6;g.setLineDash([5,5]);g.beginPath();g.ellipse(0,38,70,24,0,0,T);g.stroke();g.setLineDash([]);
  r(-46,54,.86,1,'veloz',1);r(50,54,.86,1,'veloz',1);g.strokeStyle=DIM;g.lineWidth=1.6;for(const x of[-46,50])for(let i=0;i<3;i++)line(g,x-34+i*2,36+i*6,x-24+i*2,36+i*6);
  r(-4,45,1.95,0,'comum',1);
  at(12,2,()=>{pen(GOLD);g.beginPath();g.arc(0,0,17,Math.PI,0);g.closePath();g.fill();g.stroke();box(g,-21,-2,44,5,2);pen(BODY);box(g,-3.500,-18,7,15,2)},.95);
  at(46,22,()=>{pen(RED);poly(g,0,-3,19,-11,19,11,0,4);pen(BODY);box(g,-6,-4,7,9,1);pen();for(const [q,l]of[[25,7],[31,11]]){g.beginPath();g.arc(q-8,0,l+3,-.7,.7);g.stroke()}},.8);
  pen();line(g,-36,34,-36,-44);pen(GOLD);poly(g,-36,-44,-60,-37,-36,-28);bolt(-46,-36.500,.36,'#1B1916'); },
 coletor(){ pen(GOLD);poly(g,-42,-46,42,-46,22,-20,-22,-20);pen(BODY);box(g,-46,-52,92,8,2);box(g,-48,-20,96,78,4);pen(GOLD);box(g,-50,50,100,9,2);
  pen('#FFFFFF');ring(g,-19,-5,8);ring(g,19,-5,8);g.fillStyle='#1B1916';dot(g,-17,-7,3.5);dot(g,21,-7,3.5);pen();line(g,-30,-17,-12,-14);line(g,30,-17,12,-14);
  g.fillStyle='#7A1F2B';g.strokeStyle=INK;g.lineWidth=1.8;g.beginPath();g.roundRect(-34,10,68,32,9);g.fill();g.stroke();g.fillStyle='#FF6B35';g.beginPath();g.ellipse(0,38,19,7,0,Math.PI,0);g.fill();
  pen('#FFFFFF',1.4);for(let i=0;i<5;i++)poly(g,-29+i*12,11,-18+i*12,11,-23.500+i*12,20);for(let i=0;i<4;i++)poly(g,-23+i*12,41,-12+i*12,41,-17.500+i*12,33);
  gm(-13,-61,8,0);st(9,-61,9,1,2);
  pen(PAPER);box(g,56,-46,12,104,3);const n=[GOLD,GOLD,'#FF8A3D','#FF6B35',RED];for(let i=0;i<5;i++){g.fillStyle=n[i];if(i<4)solid(g,58.500,42-i*20,7,14,1);else{g.strokeStyle=DIM;g.lineWidth=1;g.strokeRect(58.500,-38,7,14)}} }
 };
  const I={
   adianta(){for(let i=0;i<4;i++){pen([BODY,IRON,BRONZE,GOLD][i]);box(g,-36+i*18,22-i*14,18,14+i*14,1)}pen(RED);line(g,27,-20,27,-44);poly(g,27,-44,44,-37,27,-30)},
   funil(){pen(STEEL);poly(g,-32,-34,32,-34,14,-4,-14,-4);box(g,-36,-40,72,8,2);pen(BODY);box(g,-11,-4,22,13,1);st(-11,22,9,1,1);st(10,20,9,2,2);st(0,36,8,0,1)},
   pilao(){pen(PAPER);box(g,-4,-44,8,34,1);pen(STEEL);box(g,-14,-14,28,28,2);pen(GOLD);poly(g,-14,14,14,14,7,25,0,16,-7,25);st(-15,33,9,2,1);st(15,33,9,2,3);g.strokeStyle=GOLD;g.lineWidth=2.200;line(g,-28,20,-35,15);line(g,28,20,35,15);line(g,-24,8,-31,1);line(g,24,8,31,1)},
   tatu(){g.save();g.translate(0,30-Sim.FLOOR);H.robot({x:8,i:0,dir:1,party:0,tired:0,moving:false,step:2,rank:1,cls:{id:'comum'}},1.6);g.restore();g.strokeStyle=GOLD;g.lineWidth=2.200;for(let i=0;i<3;i++)line(g,-46+i*3,2+i*10,-31+i*3,2+i*10)},
   coletor(){for(let i=0;i<4;i++){pen(GOLD);g.beginPath();g.ellipse(-10,28-i*11,24,9,0,0,T);g.fill();g.stroke()}pen('#2FA866');poly(g,28,-36,44,-16,34,-16,34,12,22,12,22,-16,12,-16)},
   gema(){gm(0,-4,25,4);gm(-26,22,12,3);gm(26,22,12,1);pen(GOLD,1.300);for(const [x,y,z]of[[28,-28,8],[-28,-22,6]])poly(g,x,y-z,x+z*.3,y-z*.3,x+z,y,x+z*.3,y+z*.3,x,y+z,x-z*.3,y+z*.3,x-z,y,x-z*.3,y-z*.3)}};
    if (turn && kind === 'especial') S.VOLTA.goods(kit, g, id); else (kind === 'especial' ? P : I)[id](); c = was;
  }

  function icon(cv2, id, known) {
    const z = 3, g = cv2.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv2.width, cv2.height); g.setTransform(z, 0, 0, z, cv2.width / 2, cv2.height / 2); g.lineJoin = g.lineCap = 'round'; g.lineWidth = 1.6; g.strokeStyle = known ? INK : DIM; g.fillStyle = BODY;
    if (!known) { g.setLineDash([3, 3]); g.beginPath(); g.arc(0, 0, 12, 0, T); g.stroke(); g.setLineDash([]); return; }
    const m = { 'm-cristal': 0, 'm-ambar': 1, 'm-carvao': 2, 'm-ouro': 9, 'm-topazio': 4, 'm-esmeralda': 5, 'm-safira': 6, 'm-rubi': 7, 'm-diamante': 8, 'g-ouro': 9, 'g-cristal': 0, 'g-vulcao': 2, 'g-ancestral': 1 }[id];
    if (m !== undefined) { rock(g, id[0] === 'g' ? 15 : 11, m, 0); if (id[0] === 'g') { g.strokeStyle = INK; g.beginPath(); g.arc(0, 0, 7, 0, T); g.stroke(); } return; }
    if (id === 'm-perfeita') { gem(g, 10, 4); g.strokeStyle = INK; for (let i = 0; i < 8; i++) { g.rotate(T / 8); line(g, 13, 0, 17, 0); } }
    if (id === 'f-concha') { g.beginPath(); for (let a = 0; a < 14; a += .3) g.lineTo(Math.cos(a) * a * .95, Math.sin(a) * a * .95); g.stroke(); for (let i = 0; i < 9; i++) { const a = i * .7; line(g, Math.cos(a) * 9, Math.sin(a) * 9, Math.cos(a) * 13, Math.sin(a) * 13); } }
    if (id === 'f-dente') { g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(0, -13, 8, -9); g.quadraticCurveTo(7, 4, 0, 14); g.quadraticCurveTo(-7, 4, -8, -9); g.fill(); g.stroke(); line(g, -7, -4, 7, -4); }
    if (id === 'f-pegada') { g.beginPath(); g.ellipse(0, 4, 7, 6, 0, 0, T); g.fill(); g.stroke(); for (const [x, y] of [[-9, -5], [-3, -10], [4, -10], [10, -4]]) { g.beginPath(); g.ellipse(x, y, 2.2, 3.6, x * .06, 0, T); g.fill(); g.stroke(); } }
    if (id === 'f-osso') { g.rotate(-.6); g.beginPath(); g.rect(-9, -2.5, 18, 5); g.fill(); g.stroke(); for (const q of [-1, 1]) for (const w of [-1, 1]) { g.beginPath(); g.arc(q * 11, w * 3.2, 3.6, 0, T); g.fill(); g.stroke(); } }
    if (id === 'r-0') { g.beginPath(); g.rect(-7, -6, 14, 15); g.fill(); g.stroke(); g.beginPath(); g.arc(0, -8, 6, Math.PI, 0); g.stroke(); line(g, -9, 9, 9, 9); g.fillStyle = '#E8B93A'; g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(6, 4, 0, 6); g.quadraticCurveTo(-6, 4, 0, -3); g.fill(); g.stroke(); }
    if (id === 'r-1') { g.beginPath(); g.moveTo(-5, -12); g.lineTo(5, -12); g.quadraticCurveTo(4, -7, 10, -1); g.quadraticCurveTo(11, 10, 4, 12); g.lineTo(-4, 12); g.quadraticCurveTo(-11, 10, -10, -1); g.quadraticCurveTo(-4, -7, -5, -12); g.fill(); g.stroke(); line(g, -10, 0, -5, 4, 0, 0, 5, 4, 10, 0); }
    if (id === 'r-2') { poly(g, 0, -13, 11, 9, -11, 9); line(g, 0, -13, 3, 9); g.strokeStyle = '#A9B6F2'; line(g, -14, 0, -5, -2); g.strokeStyle = '#FF6B35'; line(g, 6, 0, 15, 3); }
    if (id === 'r-3') { g.beginPath(); g.moveTo(-10, -8); g.lineTo(-5, -14); g.lineTo(0, -9); g.lineTo(5, -14); g.lineTo(10, -8); g.quadraticCurveTo(9, 9, 0, 13); g.quadraticCurveTo(-9, 9, -10, -8); g.fill(); g.stroke(); g.fillStyle = '#FF6B35'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 4.5, -2, 2.6, 1.8, q * .4, 0, T); g.fill(); g.stroke(); } line(g, -4, 6, 0, 8, 4, 6); }
    if (id === 'r-4') { g.fillStyle = '#E8B93A'; ring(g, 0, 0, 12); g.beginPath(); g.arc(0, 0, 8.5, 0, T); g.stroke(); line(g, -4, 3, -5, -4, -1.5, -1, 0, -5, 1.5, -1, 5, -4, 4, 3, -4, 3); }
  }
  return { goods, icon, resize, frame, handle, setTheme, ground: w => GROUND[w] };
})();
