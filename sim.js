/* Simulação da Mina do Tatu. Não conhece tela nem botões: só estado, passo fixo e eventos.
   Coordenadas lógicas 390 x 844. */
var Sim = (() => {
  const X = typeof require !== 'undefined' ? require('./extras.js') : Extras;
  const VOLTA = typeof require !== 'undefined' ? require('./volta.js') : Volta;
  const STEP = 1 / 60, SUB = 4, H = STEP / SUB, G = 1800, VMAX = 900;
  const RAD = [7, 11, 17, 25];         // fragmento, médio, grande
  // valor por tipo: cristal, âmbar, carvão, rara; e as pedras preciosas, do topázio ao diamante
  const WORTH = [1, 3, 6, 30, 15, 25, 45, 80, 150, 30]; // o último é o ouro
  const GEMS = [{ name: 'Topázio', at: 1 }, { name: 'Esmeralda', at: 4 }, { name: 'Safira', at: 8 }, { name: 'Rubi', at: 12 }, { name: 'Diamante', at: 16 }];
  const MAX = 90, FLOOR = 790, SELLX = 144, WALK = 40, RARE = 30;

  // cinco mundos de cinco fases
  const WORLDS = ['Superfície', 'Caverna', 'Cristais', 'Lava', 'Ruínas'];
  // obstáculos de cada fase: r rampa, p prateleira, e passagem estreita, g roda girando, i rampa invertida, c parede de contenção, v varredor duplo
  const PHASES = ['', 'r', 'rp', 'pe', 'rpe', 'p', 'pg', 'ig', 'ige', 'igep',
    'p', 'pr', 'rv', 'rve', 'rveg', 'i', 'ic', 'icp', 'icpg', 'icpge',
    'c', 'cv', 'cvr', 'cvrp', 'cvrpg'].map((obs, i) => ({ obs, world: Math.floor(i / 5) }));
  // nível máximo de cada peça na fase: sobe um pouco a cada fase. Todas no máximo = fase concluída.
  // tatus: 12 até a fase 5 e, dali em diante, mais um a cada duas fases, até 20 na fase 20
  const herd = phase => Math.max(12, Math.min(20, 12 + Math.round((phase - 4) * 8 / 15)));
  const top = (s, k) => k === 'robos' ? (s.lap ? 20 : herd(s.phase)) : 20;
  // Mina Dourada: cada volta continua a escada de preços e valores de onde a anterior parou
  const depth = s => s.phase + PHASES.length * (s.lap || 0);
  // cada fase é uma mina nova: tudo custa e rende mais
  const PRICE = 1.35, GAIN = 1.35;
  const price = (s, k, lv) => Math.round(PARTS[k].base * PARTS[k].grow ** (lv - 1) * (1 + (lv - 1) * .05) * PRICE ** depth(s) / 5) * 5;
  // o que manda é o dinheiro: quanto já foi investido nesta mina e quanto falta para tudo chegar ao máximo
  const progress = s => {
    let have = 0, need = 0; for (const k in s.lv) for (let l = 1; l < top(s, k); l++) { const c = price(s, k, l); need += c; if (l < s.lv[k]) have += c; }
    return { have, need, full: Object.keys(s.lv).every(k => s.lv[k] >= top(s, k)) };
  };
  const has = (s, o) => PHASES[s.phase].obs.includes(o);

  const PARTS = { // tabela do briefing v2: base, crescimento e teto
    funil:    { name: 'Funil',    base: 30, grow: 1.18, max: 30 },
    comporta: { name: 'Comporta', base: 25, grow: 1.16, max: 30 },
    esteira:  { name: 'Esteira',  base: 20, grow: 1.15, max: 30 },
    rolos:    { name: 'Pilões',   base: 40, grow: 1.17, max: 30 },
    robos:    { name: 'Tatus',    base: 60, grow: 1.25, max: 12 },
    varredor: { name: 'Varredor', base: 45, grow: 1.16, max: 30 },
    preciosas:{ name: 'Preciosas', base: 50, grow: 1.18, max: 30 },
    coletor:  { name: 'Coletor',  base: 80, grow: 1.20, max: 30 }
  };
  const BIN = { x0: 152, x1: 366, y0: 346, y1: 324 }, GATE = { x: 150, top: 266, bottom: 340 };
  const BELT = { x0: 34, x1: 254, y: 442 };
  // obstáculos fixos: x1,y1,x2,y2. A passagem estreita usa a rampa e o batente.
  const SOLID = { r: [[16, 336, 66, 374]], e: [[16, 336, 66, 374], [146, 366, 124, 378]], p: [[292, 254, 326, 246]], i: [[252, 690, 206, 712]], c: [[204, 366, 204, 386]] };
  const solids = s => { const out = []; const big = narrow(s); for (const o of PHASES[s.phase].obs) if (SOLID[o] && !(big && 'epc'.includes(o))) for (const g of SOLID[o]) if (!out.includes(g) && !cleared(s, g)) out.push(g); return out; };
  // a evolução abre a passagem: a aba da parede sai com o varredor no 15, a da comporta sai com a comporta no 15
  const cleared = (s, g) => g[0] === 16 && s.lv.varredor >= 15 || g[0] === 146 && s.lv.comporta >= 15;
  const narrow = s => s.rocks.some(r => r.size === 3 && r.y < 450); // a gigante recolhe batente, prateleira e parede
  // moedor: cilindros deitados e inclinados, x1,y1,x2,y2 (raio 13)
  // bateria de pilões: hastes em pé que socam a pedra sobre a mesa inclinada. A calha de baixo muda por fase.
  const TABLE = [262, 566, 335, 590];
  const GRATE = [344, 452, 344, 594], CHEEK = [254, 474, 257, 562]; // grade: só pedaço passa. CHEEK segura a pilha do outro lado
  const LID = [374, 422, 344, 450]; // tampa: a pilha não passa por cima da grade, escorre para dentro do moinho
  const CHUTES = [[372, 640, 308, 666], [292, 648, 336, 662], [372, 632, 280, 670], [300, 664, 340, 648]];
  const chute = s => { const c = CHUTES[s.phase % 4]; return s.flip ? [c[0], c[3], c[2], c[1]] : c; };
  const pestles = s => { // quantos pilões e onde: 2, 3 (nível 5), 4 (10), 5 (15)
    const n = 2 + Math.min(3, Math.floor(s.lv.rolos / 5)), gap = 68 / n, out = [];
    for (let i = 0; i < n; i++) { const x = 272 + gap * (i + .5), base = 566 + (x - 262) * .329 - 7; out.push({ x, w: gap - 5 + (n - 2) * 1.2, base, lift: 44 }); }
    return out;
  };
  // 0 = embaixo, 1 = em cima: sobe devagar e cai de uma vez, um depois do outro
  const beat = (s, i, n) => { const u = ((s.pound || 0) + i / n) % 1; return u < .72 ? u / .72 : Math.max(0, 1 - ((u - .72) / .14) ** 2); };
  // estacas no caminho até o chão: posições mudam de fase em fase
  // contrapeso da comporta: muda de tipo a cada 5 níveis. back = segundos para voltar, more = pedras a mais no puxão
  const WEIGHTS = [{ name: 'Saco de areia', back: 14, more: 0 }, { name: 'Pedra amarrada', back: 12, more: 2 }, { name: 'Peso de ferro', back: 10, more: 4 }, { name: 'Sino de bronze', back: 8, more: 6 }, { name: 'Pepita de ouro', back: 6, more: 8 }];
  const HOOK = { x: 196, y: 212 }, weight = s => Math.min(4, Math.floor(s.lv.comporta / 5));
  const PEGS = [[], [[196, 700]], [[180, 690], [226, 712]], [[330, 690]], [[176, 700], [336, 690]], [[210, 690], [256, 716], [166, 716]]];
  const pegs = s => PEGS[(s.phase * 5 + Math.floor(s.phase / 6)) % 6].filter(p => !(has(s, 'g') && p[0] > 290) && !(has(s, 'i') && p[0] < 280));
  const WHEEL = { x: 344, y: 708, r: 21, w: -4.5 };   // roda de pás: joga a pedra para o lado do coletor
  const ARM = { x: 12, y0: 408, y1: 424 };            // varredor

  const len2 = (a, b) => Math.sqrt(a * a + b * b);
  const rnd = (a, b) => a + Math.random() * (b - a);

  function create(save) {
    const s = {
      phase: 0, lap: 0, money: 0, earned: 0, gems: 0, buys: 0, done: false,
      lv: { funil: 1, comporta: 1, esteira: 1, varredor: 1, rolos: 1, robos: 1, coletor: 1, preciosas: 1 },
      t: 0, acc: 0, feed: 0, queue: [], queueT: 0, arm: 0, armV: 0, armP: 0, bonus: null, bonusT: rnd(35, 60), rareT: rnd(12, 20), flow: 0, avg: 3, stuck: 0, gate: 0, open: false, cool: 0, autoT: 1, gateT: 1.5, pull: 0, auto2: 6, self: false, left: 0, openT: 0, belt: 0, combo: 0, comboT: 0, comboId: 0, ids: 0,
      rocks: [], robos: [], ghosts: [], events: []
    };
    X.init(s); s.pay = v => earn(s, v);
    if (save && save.shop) s.shop = X.readShop(save.shop);
    if (save && save.lv) {
      if (save.museum) s.museum = { ...save.museum }; if (save.goal) s.goal = { ...save.goal }; s.goals = save.goals || 0; if (save.fz) for (const k of ['parts', 'boss', 'won']) s.fz[k] = +save.fz[k] || 0;
      for (const k of ['phase', 'lap', 'money', 'earned', 'gems', 'buys']) if (k in save) s[k] = save[k];
      for (const k in s.lv) if (save.lv[k]) s.lv[k] = save.lv[k];
      s.phase = Math.min(s.phase, PHASES.length - 1);
      for (const k in s.lv) s.lv[k] = Math.min(s.lv[k], top(s, k));
    }
    for (let i = 0; i < 4; i++) addRock(s, 190 + i * 40, 300 - i * 4, 2); // já começa com pilha
    return s;
  }
  const dump = s => ({ phase: s.phase, lap: s.lap, money: s.money + (s.m ? s.m.bal.v : 0), earned: s.earned, gems: s.gems, buys: s.buys, done: s.done, lv: { ...s.lv }, museum: { ...s.museum }, goal: { ...s.goal }, goals: s.goals, fz: { parts: s.fz.parts, boss: s.fz.boss, won: s.fz.won }, shop: JSON.parse(JSON.stringify(s.shop)) });

  const stat = {
    // cada peça tem o seu relógio; nenhuma espera a outra
    every: s => Math.max(.5, 2 * .94 ** (s.lv.funil - 1)),
    wait: s => Math.max(.8, 4 * .92 ** (s.lv.comporta - 1)) * (X.using(s, 'comporta') ? 1.4 : 1),
    auto: s => Math.max(3.5, 5 - .15 * (s.lv.comporta - 10)), autoBatch: s => 5 + Math.floor(Math.max(0, s.lv.comporta - 10) * .3), // segunda comporta (nível 10): abre sozinha; 5 s e 5 pedras, até 3,5 s e 8 pedras no 20
    batch: s => (3 + Math.floor(s.lv.comporta / 2)) * (X.using(s, 'comporta') ? 2 : 1),
    drops: s => 1 + Math.min(3, Math.floor(s.lv.funil / 5)),
    cap: s => Math.min(16, 11 + s.lv.comporta), // o que cabe de verdade na rampa
    belt: s => 20 * 1.1 ** (s.lv.esteira - 1) * (X.using(s, 'esteira') ? .9 : 1),
    reach: s => Math.min(96, 34 * 1.1 ** (s.lv.varredor - 1)),
    sweep: s => 34 * 1.1 ** (s.lv.varredor - 1),
    // pancadas: a pedra fica mais dura a cada fase, e o nível dos pilões aumenta a força
    force: s => (1 + .22 * (s.lv.rolos - 1)) * (1 + .12 * X.perk(s, 'pilao')) * (X.using(s, 'pilao') ? .85 : 1),
    hard: (s, kind) => (2.2 + kind * .9) * (1 + .03 * s.phase) * (1 + .3 * Math.min(4, s.lap)),
    pace: s => (1.3 + .05 * (s.lv.rolos - 1)) * (X.on(s, 'carvao') ? 2 : 1),
    bite: s => 1 + .05 * (s.lv.rolos - 1),
    mult: s => (1 + .12 * (s.lv.coletor - 1)) * (1 + .02 * X.count(s)) * (1 + .05 * X.perk(s, 'coletor')) * (X.using(s, 'coletor') ? .85 + .5 * s.gula : 1), // museu: 2% por peça encontrada
    gem: s => Math.min(.25, .04 + .008 * (s.lv.preciosas - 1)) + .01 * X.perk(s, 'gema') + (X.on(s, 'cristal') ? .3 : 0), // chance de cada pedra do funil ser preciosa
    cost: (s, k) => s.lv[k] >= top(s, k) ? Infinity : price(s, k, s.lv[k])
  };
  // fragmento vale metade do tipo, arredondado para baixo, mínimo 1
  function nextPhase(s) {
    if (s.phase >= PHASES.length - 1) { s.phase = 0; s.lap++; } else s.phase++; // depois da última, começa outra volta
    s.fz = X.fresh(); s.m = null; for (const k in s.lv) s.lv[k] = 1 + X.perk(s, 'adianta'); s.gula = 0; s.rocks = []; s.robos = []; s.ghosts = []; s.queue = []; s.gateT = 1.5; s.open = false; s.autoT = 0; s.avg = 3 * GAIN ** depth(s); for (let i = 0; i < 4; i++) addRock(s, 190 + i * 40, 300 - i * 4, 2); s.done = false; s.bonus = null; s.ev = null; s.chest = null; s.giant = undefined; s.flip = false; return true;
  }
  const value = (s, r) => (r.size ? WORTH[r.kind] : Math.max(1, WORTH[r.kind] >> 1)) * stat.bite(s) * stat.mult(s) * GAIN ** depth(s) * (r.perfect ? 5 : 1) * X.worth(s, r) * (r.kind > 3 && r.kind < 9 && X.using(s, 'esteira') ? 1.5 : 1) * (r.volt ? 3 : 1);
  const found = s => GEMS.filter(g => s.lv.preciosas >= g.at).length;
  // as descobertas mais novas são mais raras
  const pick = s => { if (Math.random() >= stat.gem(s)) return pickKind(); let i = 0; const n = found(s); while (i < n - 1 && Math.random() < .5) i++; return 4 + i; };
  const pickKind = () => { const x = Math.random(); return x < .3 ? 0 : x < .68 ? 1 : 2; };
  function earn(s, v) { s.money += v; s.earned += v; }

  function addRock(s, x, y, size, o) {
    const r = { id: ++s.ids, x, y, px: x, py: y, vx: 0, vy: 0, size, r: RAD[size], kind: pickKind(), look: s.ids % 4, a: rnd(0, 6), spin: rnd(.35, 1.05) * (Math.random() < .5 ? -1 : 1), hp: size === 2 ? 3 : 0, bit: 0, shrink: 0, perfect: size === 1 && o && o.kind > 3 && o.kind < 9 && Math.random() < .02, tag: null, held: null, hitN: 0, quiet: 0, touch: false, ...o };
    s.rocks.push(r); return r;
  }
  function buy(s, k) {
    const c = stat.cost(s, k); if (s.money < c) return false;
    s.money -= c; s.lv[k]++; s.events.push({ e: 'up', k }); return true;
  }

  // compra na loja; o começo adiantado já levanta as peças desta fase que estiverem abaixo
  function shop(s, kind, k) { const ok = X.shopBuy(s, kind, k); if (ok && k === 'adianta') for (const p in s.lv) s.lv[p] = Math.max(s.lv[p], Math.min(top(s, p), 1 + X.perk(s, 'adianta'))); return ok; }
  /* quebra em pedaços: n = quantos médios (o que falta vira fragmento) */
  function split(s, r, mids) {
    const i = s.rocks.indexOf(r); if (i < 0) return; s.rocks.splice(i, 1); X.count1(s, 'quebra'); X.broke(s, r);
    if (r.size === 3) { // gigante: cada tipo solta uma coisa
      const t = r.giant, out = [[9, 9, 9, 9, 9, 9], [4, 4, 5, 6, 0, 0], [2, 2, 2, 2, 2, 2, 2], [1, 1, 1, 1, 1, 1]][t];
      out.forEach((kind, k) => { const a = k / out.length * Math.PI * 2; addRock(s, r.x + Math.cos(a) * 14, r.y + Math.sin(a) * 12, 1, { vx: Math.cos(a) * 130, vy: Math.sin(a) * 90 - 60, kind, bit: 15 }); });
      X.find(s, X.GIANTS[t].id); X.count1(s, 'gigante'); s.events.push({ e: 'gigante', x: r.x, y: r.y, name: X.GIANTS[t].name });
      if (t === 2) X.begin(s, 'carvao'); if (t === 3) X.find(s, ['f-concha', 'f-dente', 'f-pegada', 'f-osso'][Math.floor(rnd(0, 4))]);
      const v = s.avg * 6; s.events.push({ e: 'bonus', x: r.x, y: r.y, v }); earn(s, v); return;
    }
    const list = mids === 3 ? [1, 1, 1] : [1, 1, 0];
    list.forEach((size, k) => { const d = [-1, 1, 0][k]; addRock(s, r.x + d * 11, r.y - (k === 2 ? 12 : 0), size, { vx: d * rnd(60, 110) + rnd(-15, 15), vy: -rnd(40, 100), kind: r.kind, bit: 15, ...(r.hot === undefined ? 0 : { hot: r.hot, past: 1 }) }); });
  }
  /* o que os acontecimentos e as peças tocáveis podem pedir à simulação */
  const api = s => {
    const c = chute(s);
    return { world: PHASES[s.phase].world, wheel: has(s, 'g') ? WHEEL : null, chute: [(c[0] + c[2]) / 2, (c[1] + c[3]) / 2],
      rock: (x, y, size, o) => addRock(s, x, y, size, o), split: r => split(s, r, 2),
      hammer: () => { for (const r of s.rocks.slice()) if (r.size > 1 && Math.abs(r.x - X.HAMMER.x) < 30 && r.y > 370 && r.y < 436) { if (r.size === 3) { r.dmg = (r.dmg || 0) + .15; r.shrink = .12; if (r.dmg >= 1) split(s, r); } else split(s, r, 3); s.events.push({ e: 'bite', x: r.x, y: r.y - r.r }); } } };
  };
  const stock = s => (s.inBin || 0) + s.queue.length;
  /* A comporta recarrega com um timer, mas quem abre é o jogador. O nível dela encurta a recarga. */
  const packed = s => (s.onBelt || 0) + (s.waiting || 0) >= 15; // esteira e boca do moinho cheias
  function openGate(s) {
    if (s.lap) return V.fire(s);
    if (s.open) return 'aberta';
    if (packed(s)) return 'esteira cheia';
    if (s.gateT > 0) return 'espera';
    if (!s.inBin) return 'vazia';
    s.open = true; s.self = false; s.left = stat.batch(s); s.openT = 2.5; if (X.using(s, 'comporta')) { s.openT = 4; s.autoT = 0; } s.events.push({ e: 'lever' }); return 'abriu';
  }
  /* puxão no contrapeso: abre na hora, mesmo recarregando, e solta pedras a mais */
  function pullWeight(s) {
    if (s.pull > 0) return 'contrapeso voltando';
    if (!s.inBin) return 'rampa vazia';
    if (packed(s)) return 'esteira cheia';
    const w = WEIGHTS[weight(s)]; s.pull = w.back; s.open = true; s.self = false; s.left = stat.batch(s) + w.more; s.openT = 3.2;
    s.events.push({ e: 'puxou', tipo: weight(s) }); return 'puxão!';
  }
  /* toque em (x,y): pega o bônus, ou abre a comporta. Em cima de uma pedra grande, também lasca. */
  function tap(s, x, y) {
    const b = s.bonus;
    if (b && len2(b.x - x, b.y - y) < 30) {
      const v = b.type === 1 ? s.avg * 10 : RARE * stat.bite(s) * stat.mult(s) * GAIN ** depth(s);
      s.bonus = null; s.events.push({ e: 'bonus', x: b.x, y: b.y, v }); earn(s, v); X.count1(s, 'bonus'); return 'bonus';
    }
    const used = s.lap ? X.tap(s, x, y, { world: 0 }) || V.tap(s, x, y) : len2(HOOK.x - x, HOOK.y + 8 - y) < 25 ? pullWeight(s) : X.tap(s, x, y, api(s)); if (used) { s.events.push({ e: 'touch', x, y, did: used }); return 'peça'; }
    let best = null, bd = 1e9;
    for (const r of s.rocks) { const d = len2(r.x - x, r.y - y); if (d < r.r + 4 && d < bd && !r.held) { bd = d; best = r; } }
    if (best && best.size === 3) { best.dmg = (best.dmg || 0) + .06; best.shrink = .12; s.events.push({ e: 'tap', x: best.x, y: best.y }); if (best.dmg >= 1) split(s, best); }
    else if (best && best.hp > 0) {
      best.hp--; best.shrink = .12; s.events.push({ e: 'tap', x: best.x, y: best.y });
      if (best.id !== s.comboId) { s.combo = s.comboT > 0 ? s.combo + 1 : 1; s.comboId = best.id; if (s.combo % 10 === 0) s.super = true; }
      s.comboT = 1.2;
      if (s.super || best.hp <= 0) { split(s, best, s.super ? 3 : 2); s.super = false; }
    }
    const did = openGate(s); s.events.push({ e: 'touch', x, y, did, t: s.gateT });
    return best ? 'pedra' : 'comporta';
  }

  /* contato com um ponto fixo (px,py) de raio pr cuja superfície anda a (svx,svy) */
  function hit(r, px, py, pr, svx, svy, mu) {
    let dx = r.x - px, dy = r.y - py, d = len2(dx, dy); const m = r.r + pr;
    if (d >= m) return 0;
    if (d < 1e-4) { dx = 0; dy = -1; d = 1; }
    const nx = dx / d, ny = dy / d, vn = r.vx * nx + r.vy * ny;
    r.x = px + nx * m; r.y = py + ny * m;
    const tx = -ny, ty = nx, slip = (r.x - r.px - svx * H) * tx + (r.y - r.py - svy * H) * ty;
    r.x -= tx * slip * mu; r.y -= ty * slip * mu; r.touch = true;
    if (vn < -160 && -vn > r.hitN) { r.hitN = -vn; r.hx = nx; r.hy = ny; }
    return Math.max(1, -vn);
  }
  function seg(r, x1, y1, x2, y2, pr, svx, mu) {
    const g = r.r + pr; if (r.y + g < (y1 < y2 ? y1 : y2) || r.y - g > (y1 > y2 ? y1 : y2) || r.x + g < (x1 < x2 ? x1 : x2) || r.x - g > (x1 > x2 ? x1 : x2)) return 0;
    const ax = x2 - x1, ay = y2 - y1, k = Math.max(0, Math.min(1, ((r.x - x1) * ax + (r.y - y1) * ay) / (ax * ax + ay * ay)));
    return hit(r, x1 + ax * k, y1 + ay * k, pr, svx, 0, mu);
  }

  function substep(s) {
    const R = s.rocks, belt = s.belt, fixed = s.fixed, CH = chute(s), P = pegs(s), wheel = has(s, 'g'), ww = WHEEL.w * s.wind, ax = ARM.x + s.arm;
    for (const r of R) {
      r.px = r.x; r.py = r.y; r.hitN = 0; r.touch = false;
      if (r.held) continue;
      r.vy = Math.min(VMAX, r.vy + G * H); r.x += r.vx * H; r.y += r.vy * H;
    }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < R.length; i++) {
        const a = R[i]; if (a.held || a.fly) continue;
        for (let j = i + 1; j < R.length; j++) {
          const b = R[j]; if (b.held || b.fly) continue;
          const dx = b.x - a.x; if (dx > 52) break; const m = a.r + b.r; if (dx > m || dx < -m) continue;
          const dy = b.y - a.y, q = dx * dx + dy * dy; if (q >= m * m || q < 1e-6) continue;
          const d = Math.sqrt(q), nx = dx / d, ny = dy / d, ma = a.r * a.r, mb = b.r * b.r, p = Math.min(m - d, 1.2), ia = mb / (ma + mb), ib = 1 - ia;
          a.x -= nx * p * ia; a.y -= ny * p * ia; b.x += nx * p * ib; b.y += ny * p * ib;
          const tx = -ny, ty = nx, sl = ((b.x - b.px - a.x + a.px) * tx + (b.y - b.py - a.y + a.py) * ty) * .06;
          a.x += tx * sl * ia; a.y += ty * sl * ia; b.x -= tx * sl * ib; b.y -= ty * sl * ib;
          a.touch = b.touch = true;
        }
      }
      for (const r of R) {
        if (r.held) continue;
        if (r.x < 16 + r.r) { r.x = 16 + r.r; r.touch = true; }
        if (r.x > 374 - r.r) { r.x = 374 - r.r; r.touch = true; }
        const v = seg(r, BIN.x0, BIN.y0, BIN.x1, BIN.y1, 6, 0, .004);
        if (v > 260 && !it) s.events.push({ e: 'thud', x: r.x, y: r.y + r.r });
        if (!s.open) seg(r, GATE.x, GATE.top, GATE.x, GATE.bottom, 5, 0, .02);
        seg(r, BELT.x0, BELT.y, BELT.x1, BELT.y, 8.5, belt, r.y < BELT.y ? .3 : 0);
        for (const p of fixed) if (seg(r, p[0], p[1], p[2], p[3], 5, 0, .01)) r.quiet = 0;
        seg(r, ax, ARM.y0, ax, ARM.y1, 5, s.armV, .05);
        if (r.x > 310 && r.y > 380 && r.y < 480) seg(r, LID[0], LID[1], LID[2], LID[3], 4, 0, .01);
        if (r.size > 1 && r.x > 290 && r.y > 430 && r.y < 640) seg(r, GRATE[0], GRATE[1], GRATE[2], GRATE[3], 3, 0, .01);
        if (r.x > 240 && r.y > 450 && r.y < 700) {
          if (r.size > 1 && seg(r, TABLE[0], TABLE[1], TABLE[2], TABLE[3], 5, 45, .05)) r.quiet = 0;
          seg(r, CHEEK[0], CHEEK[1], CHEEK[2], CHEEK[3], 3, 0, .01);
          if (seg(r, CH[0], CH[1], CH[2], CH[3], 5, Math.sign(CH[2] - CH[0]) * 40, .04)) r.quiet = 0;
        }
        for (const p of P) if (hit(r, p[0], p[1], 6, 0, 0, .02)) r.quiet = 0;
        if (wheel) for (let j = 0; j < 4; j++) {
          const a = (s.spin || 0) + j * Math.PI / 2, ex = WHEEL.x + Math.cos(a) * WHEEL.r, ey = WHEEL.y + Math.sin(a) * WHEEL.r;
          if (Math.abs(r.x - WHEEL.x) < 45 && Math.abs(r.y - WHEEL.y) < 45) seg(r, WHEEL.x, WHEEL.y, ex, ey, 3, -(r.y - WHEEL.y) * ww, .1);
        }
        if (r.y > 640 && r.x < 160) { seg(r, 10, 662, 126, 680, 4, 0, .01); seg(r, 128, 684, 128, FLOOR, 4, 0, .01); } // tampa e lado do coletor
        if (r.y > FLOOR - r.r) { r.y = FLOOR - r.r; r.touch = true; r.x -= (r.x - r.px) * .25; }
        if (r.x < 16 + r.r) r.x = 16 + r.r; else if (r.x > 374 - r.r) r.x = 374 - r.r;
        if (r.y < 200 + r.r) r.y = 200 + r.r; // nada passa para cima do funil
      }
    }
    for (const r of R) {
      if (r.held) continue;
      const dx = r.x - r.px, dy = r.y - r.py;
      // descanso: pedra apoiada e quase parada fica parada de verdade
      if (r.touch && dx * dx + dy * dy < .0016 && !(s.open && r.y < 360)) { if (++r.quiet > 12) { r.x = r.px; r.y = r.py; } } else r.quiet = 0;
      r.vx = (r.x - r.px) / H; r.vy = (r.y - r.py) / H;
      if (r.hitN) { r.vx += r.hx * r.hitN * .25; r.vy += r.hy * r.hitN * .25; }
      const v = len2(r.vx, r.vy); if (v > VMAX) { r.vx *= VMAX / v; r.vy *= VMAX / v; }
      if (r.quiet < 12) r.a += (r.touch ? r.vx / r.r : r.spin) * H;
    }
  }

  function crack(s) {
    s.pound = (s.pound || 0) + STEP * stat.pace(s);
    const list = pestles(s), n = list.length;
    list.forEach((p, i) => {
      const h = beat(s, i, n), was = p.lift * (s.last && s.last[i] !== undefined ? s.last[i] : 1); (s.last = s.last || [])[i] = h;
      s.struck = s.struck || [];
      const foot = p.base - p.lift * h; if (p.lift * h >= was) { if (h > .5) s.struck[i] = false; return; } // só machuca na descida
      let goal = null;
      for (const r of s.rocks) {
        if (r.held || r.y < 480 || r.y > 625 || r.x < p.x - p.w / 2 - r.r * .8 || r.x > p.x + p.w / 2 + r.r * .8) continue;
        if (r.size > 1) { if (r.y - r.r <= foot + 14 && (!goal || r.y > goal.y)) goal = r; }
        else if (r.y - r.r <= foot && r.beat !== i) { r.beat = i; r.vx += 30; r.quiet = 0; }
      }
      if (!goal || s.struck[i]) return;
      s.struck[i] = true; goal.dmg = (goal.dmg || 0) + stat.force(s) / stat.hard(s, goal.kind) / (goal.size === 3 ? 5 : 1); goal.shrink = .12; // uma pedra por pancada
      s.events.push({ e: 'bite', x: goal.x, y: goal.y - goal.r * .6 });
      if (goal.dmg >= 1) split(s, goal, 2);
    });
  }

  /* peças especiais da loja que agem a cada passo */
  function specials(s) {
    s.flash -= STEP; s.bolt -= STEP;
    if (X.using(s, 'pilao') && s.bolt <= 0) { // raio: quebra tudo que está no moinho; a gigante só racha
      const L = s.rocks.filter(r => !r.held && r.size > 1 && r.x > 252 && r.x < 350 && r.y > 470 && r.y < 605);
      if (L.length) { const id = s.ids; s.bolt = 7; s.flash = .35; s.events.push({ e: 'raio', x: 305, y: 540 }); for (const r of L) if (r.size === 3) { r.dmg = (r.dmg || 0) + .3; r.shrink = .12; if (r.dmg >= 1) split(s, r); } else split(s, r, 2); for (const r of s.rocks) if (r.id > id && r.size < 2) r.volt = true; }
    }
    const mag = X.using(s, 'esteira');
    for (const r of s.rocks) { // ímã: a gema passa por cima da fila da esteira
      r.fly = mag && !r.held && r.size === 1 && r.kind > 3 && r.kind < 9 && r.x < 292 && r.y > 384 && r.y < 440 && (r.past || r.y > 392);
      if (r.fly) { r.vx = 170; r.vy = (403 - r.y) * 9; r.quiet = 0; }
    }
    if (X.using(s, 'coletor')) { if (s.streakT < 2.5) s.gula = 0; } else s.gula = 0;
    if (X.using(s, 'tatu')) { const f = s.foreman = s.foreman || { x: 210, dir: 1, step: 0 }; f.x += f.dir * 26 * STEP; f.step += 26 * STEP; if (f.x > 300) f.dir = -1; if (f.x < SELLX + 26) f.dir = 1; } else s.foreman = null;
  }

  function workers(s) {
    const n = Math.min(20, s.lv.robos) - (s.foreman && s.lv.robos > 3 ? 1 : 0), gap = Math.min(17, 200 / Math.max(1, n - 1));
    while (s.robos.length > n) { const w = s.robos.pop(); for (const r of [w.rock, ...w.extra]) if (r) r.tag = r.held = null; } // o capataz ocupa uma vaga
    while (s.robos.length < n) { const i = s.robos.length; s.robos.push({ i, cls: X.CLASS[i % 4], name: X.NAMES[i], x: SELLX + 14 + i * gap, dir: 1, st: 'procurar', rock: null, extra: [], step: 0, moving: false, lift: 0, trips: 0, tired: 0, party: 0 }); }
    for (const w of s.robos) {
      w.moving = false; w.tired -= STEP;
      if (w.party > 0) { w.party -= STEP; continue; } // comemorando
      const sp = WALK * STEP * (w.st === 'levar' ? w.cls.load : w.cls.walk) * (w.tired > 0 ? .55 : 1) * (1 + .06 * X.perk(s, 'tatu')) * (s.foreman && Math.abs(w.x - s.foreman.x) < 70 ? 1.5 : 1), home = SELLX + 14 + w.i * gap;
      const go = x => { const d = x - w.x; if (Math.abs(d) <= sp) { w.x = x; return true; } w.dir = Math.sign(d); w.x += w.dir * sp; w.step += sp; w.moving = true; return false; };
      const free = r => !(r.tag || r.held || r.size > 1 || r.y < 690 || Math.abs(r.vy) > 60);
      if (w.st === 'procurar') {
        let best = null, bd = 1e9;
        for (const r of s.rocks) { if (!free(r)) continue; const d = Math.abs(r.x - w.x) + (FLOOR - r.y) * .3 - Math.min(20, WORTH[r.kind]) * (w.cls.nose ? 14 : 6); if (d < bd) { bd = d; best = r; } }
        if (best) { best.tag = w; w.rock = best; w.st = 'ir'; } else go(home);
      } else if (w.st === 'ir') {
        if (!s.rocks.includes(w.rock)) { w.rock = null; w.st = 'procurar'; continue; }
        if (go(Math.max(SELLX, w.rock.x))) {
          w.rock.held = w; w.fx = w.rock.x; w.fy = w.rock.y; w.lift = 0; w.st = 'pegar';
          // quantos leva por viagem: 1, 2 com placas (nível 5), 3 de elite (nível 10); o forte leva um a mais
          const more = Math.min(2, Math.floor(s.lv.robos / 5)) + (w.cls.two ? 1 : 0);
          for (const b of s.rocks) { if (w.extra.length >= more) break; if (free(b) && Math.abs(b.x - w.x) < 48) { b.tag = b.held = w; w.extra.push(b); } }
        }
      } else if (w.st === 'pegar') {
        w.lift = Math.min(1, w.lift + STEP / .22); if (w.lift >= 1) { w.st = 'levar'; if (w.rock.kind > 3) w.party = .7; }
      } else if (go(SELLX)) {
        for (const r of [w.rock, ...w.extra]) {
          if (!r) continue;
          const v = value(s, r) * (X.on(s, 'ouro') ? 3 : X.on(s, 'filao') ? 2 : 1), gem = r.kind > 3; s.avg += (Math.min(v, s.avg * 6) - s.avg) * .05;
          s.rocks.splice(s.rocks.indexOf(r), 1); X.find(s, X.KIND[r.kind]); if (r.perfect) X.find(s, 'm-perfeita');
          s.events.push({ e: 'sell', v, gem: r.perfect ? 'Gema perfeita!' : r.kind === 9 ? 'Ouro' : gem ? GEMS[r.kind - 4].name : '' }); earn(s, v); X.count1(s, 'entrega'); if (gem && r.kind < 9) X.count1(s, 'gema');
          s.streak++; s.streakT = 4; if (X.using(s, 'coletor')) s.gula = Math.min(1, s.gula + 1 / 40); X.count1(s, 'seguidas', s.streak);
          if (s.streak % 25 === 0) { const b = s.avg * 2; earn(s, b); s.events.push({ e: 'sequencia', n: s.streak, v: b }); }
          if (gem) w.party = .8;
        }
        if (w.cls.nose && Math.random() < .012) { X.find(s, ['f-concha', 'f-dente', 'f-pegada', 'f-osso'][Math.floor(rnd(0, 4))]); w.party = 1.2; }
        w.rock = null; w.extra = []; w.st = 'procurar'; if (++w.trips % 18 === 0) w.tired = 5;
      }
      [w.rock, ...w.extra].forEach((r, q) => {
        if (!r || !r.held) return; const k = w.lift * (2 - w.lift), ty = FLOOR - 33 - r.r - q * 15;
        r.x = w.fx + (w.x - w.fx) * k; r.y = w.fy + (ty - w.fy) * k; r.vx = r.vy = 0;
      });
    }
  }

  function tick(s) {
    if (!s.done && progress(s).full && X.cleared(s)) { s.done = true; s.events.push({ e: 'done' }); }
    if (s.lap) return V.tick(s); // Mina Dourada: outras máquinas
    s.t += STEP; s.spin = (s.spin || 0) + STEP * WHEEL.w * s.wind; X.tick(s, STEP, api(s));
    s.feed -= STEP; s.queueT -= STEP; s.cool -= STEP; s.bonusT -= STEP;
    if ((s.comboT -= STEP) <= 0) { s.combo = 0; s.comboId = 0; }
    let n = 0, m = 0, high = false;
    for (const r of s.rocks) {
      r.shrink -= STEP;
      if (r.x > GATE.x && r.y < 356) { n++; if (r.y < 236) high = true; }
      else if (r.y < BELT.y && r.x < BELT.x1 + 8) { m++; }
    }
    s.inBin = n; s.onBelt = m; s.waiting = s.rocks.filter(r => !r.held && r.size > 1 && r.x >= BELT.x1 + 8 && r.y > 360 && r.y < 470).length;
    if (s.giant !== undefined && !high && n < stat.cap(s) - 3) { // pedra gigante pelo funil
      const g = X.GIANTS[s.giant]; addRock(s, 316, 226, 3, { vx: -20, vy: 40, kind: g.kind, giant: s.giant, hp: 0 }); s.events.push({ e: 'chegou', name: g.name }); s.giant = undefined; s.queueT = .8;
    }
    if (s.queue.length && s.queueT <= 0 && n < stat.cap(s) && !high) {
      const kind = s.queue.shift(); const twin = s.lv.funil >= 10 && s.ids % 2;
      X.mark(s, addRock(s, (twin ? 290 : 316) + rnd(-3, 3), 220, kind > 3 ? 1 : 2, { vx: rnd(-28, 28), vy: 40, kind })); s.queueT = .12; s.events.push({ e: 'drop' });
    }
    // funil: relógio próprio; o nível dá o intervalo e quantas pedras saem
    // com a rampa cheia ele fica pronto e espera; assim que abre espaço, solta só o que cabe
    s.autoT = Math.max(0, s.autoT - STEP);
    if (s.autoT === 0 && stock(s) < stat.cap(s)) { for (let i = stat.drops(s) + (Math.random() < .2 * X.perk(s, 'funil') ? 1 : 0); i-- && stock(s) < stat.cap(s);) s.queue.push(pick(s)); s.autoT = stat.every(s); }
    // comporta: solta um lote, fecha e recarrega. Só abre no toque.
    for (const r of s.rocks) if (!r.past && r.x < GATE.x - 4 && r.y < 420) { r.past = 1; s.left--; }
    s.pull -= STEP; if (s.lv.comporta >= 10) s.auto2 = Math.max(0, s.auto2 - STEP);
    if (s.gateT > 0 && (!s.open || s.self) && (s.gateT -= STEP) <= 0) s.events.push({ e: 'ready' });
    if (s.open) { s.openT -= STEP; if (s.left <= 0 || s.openT <= 0) { s.open = false; if (!s.self) s.gateT = stat.wait(s); s.self = false; } }
    else if (s.lv.comporta >= 10 && s.auto2 <= 0 && n > 0 && !packed(s)) { // a segunda abre sozinha e não gasta a recarga do jogador
      s.auto2 = stat.auto(s); s.open = s.self = true; s.left = stat.autoBatch(s); s.openT = 2.4; s.events.push({ e: 'auto' });
    }
    s.gate += ((s.open ? 1 : 0) - s.gate) * .2;
    s.belt = X.on(s, 'trava') ? 0 : stat.belt(s); s.roll = (s.roll || 0) + s.belt * STEP;
    // sem saída da esteira por 6 s, ou pedaço preso no moedor por 3 s: um tranco solta
    if (s.rocks.some(r => r.x > BELT.x1 + 8 && r.x < 300 && r.y > 430 && r.y < 500) || !m) s.flow = 0; else s.flow += STEP * Math.min(1, s.belt / 40 + .5);
    if (s.flow > 14 && !X.on(s, 'trava')) { s.flow = 6; s.stuck++; for (const r of s.rocks) if (r.y > 250 && r.y < 436 && r.x < BELT.x1 + 8 && (r.x < GATE.x || r.y > 360)) { r.vy -= rnd(120, 260); r.vx += rnd(-40, 160); r.quiet = 0; } }
    for (const r of s.rocks) if (!r.held && r.size < 2 && r.y > 452 && r.y < 670) { r.idle = Math.abs(r.vx) + Math.abs(r.vy) < 12 ? (r.idle || 0) + STEP : 0; if (r.idle > 3) { r.idle = 0; r.vy = -rnd(60, 160); r.vx = rnd(-90, 90); r.quiet = 0; } }
    // varredor: vai e volta
    const twice = has(s, 'v') ? 1.5 : 1, len = Math.min(110, stat.reach(s) * twice), v = stat.sweep(s) * twice, per = 2 * len / v; s.armP = (s.armP + STEP / per) % 1;
    const next = len * (.5 - .5 * Math.cos(s.armP * Math.PI * 2)); s.armV = (next - s.arm) / STEP; s.arm = next;
    // bônus flutuante, um por vez, 6 s
    if (s.bonus) { const b = s.bonus; b.l -= STEP;
      if (b.type === 2) { b.y += 95 * STEP; if (b.l <= 0) { addRock(s, b.x, b.y, 1, { kind: 1, vy: 60 }); s.bonus = null; } }
      else { b.x += b.vx * STEP; b.y = b.y0 + Math.sin(s.t * 2.2) * 10; if (b.x < 50 || b.x > 340) b.vx *= -1; if (b.l <= 0) s.bonus = null; }
    }
    else if ((s.rareT -= STEP) <= 0) { s.bonus = { x: 316, y: 222, l: 2, type: 2 }; s.rareT = rnd(22, 38); }
    else if (s.bonusT <= 0) { s.bonus = { x: rnd(70, 320), y0: rnd(230, 660), y: 0, vx: rnd(14, 24) * (Math.random() < .5 ? -1 : 1), l: 6, type: Math.random() < .5 ? 1 : 0 }; s.bonus.y = s.bonus.y0; s.bonusT = rnd(45, 90); }
    s.fixed = solids(s); s.rocks.sort((a, b) => a.x - b.x); // em ordem de x: cada pedra só olha as vizinhas
    for (let i = 0; i < SUB; i++) substep(s);
    crack(s); specials(s); workers(s);
    if (s.rocks.length > MAX) {
      const free = s.rocks.filter(r => !r.tag && !r.held && r.y > 700).sort((a, b) => a.size - b.size);
      for (const r of free.slice(0, s.rocks.length - MAX)) { s.rocks.splice(s.rocks.indexOf(r), 1); s.ghosts.push({ r, l: 1 }); }
    }
    s.ghosts = s.ghosts.filter(g => (g.l -= STEP * 4) > 0);
  }
  const V = VOLTA.make({ X, STEP, addRock, split, value, earn, stat, GEMS, pick, RAD });
  function advance(s, dt) { s.acc = Math.min(.1, s.acc + dt); while (s.acc >= STEP) { tick(s); s.acc -= STEP; } }

  return { V, VOLTA, shop, herd, create, dump, advance, tick, tap, openGate, stock, buy, stat, GEMS, found, pestles, beat, chute, TABLE, GRATE, LID, CHEEK, PARTS, PHASES, BIN, GATE, BELT, WORLDS, solids, has, nextPhase, top, progress, pegs, X, WEIGHTS, HOOK, weight, WHEEL, ARM, FLOOR, RAD };
})();
if (typeof module !== 'undefined') module.exports = Sim;
