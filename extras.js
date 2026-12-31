/* Acontecimentos, museu, desafios e tatus da Mina do Tatu. Só regras: quem desenha é o draw.js. */
var Extras = (() => {
  const rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];

  // pedras gigantes: tipo da pedra que aparece, do que ela é feita e o que solta
  const GIANTS = [
    { id: 'g-ouro', name: 'Gigante de ouro', kind: 9 }, { id: 'g-cristal', name: 'Gigante cristalizada', kind: 0 },
    { id: 'g-vulcao', name: 'Gigante vulcânica', kind: 2 }, { id: 'g-ancestral', name: 'Gigante ancestral', kind: 1 }];

  // acontecimentos: nome, frase e duração em segundos
  const EVENTS = {
    ouro: { name: 'Veio de ouro', text: 'entregas valem 3x', l: 15 }, cristal: { name: 'Veio de cristal', text: 'muito mais gemas', l: 15 },
    carvao: { name: 'Veio de carvão', text: 'quebra em dobro', l: 15 }, tremor: { name: 'Tremor', text: 'tudo sacode', l: 4 },
    vento: { name: 'Ventania', text: 'empurra para os tatus', l: 9 }, desaba: { name: 'Desmoronamento', text: 'pedras de graça', l: 5 },
    filao: { name: 'Descoberta', text: 'tudo vale o dobro', l: 12 }, trava: { name: 'Esteira travada', text: 'toque nela 3 vezes', l: 12 }
  };

  // museu: cada peça nova dá 2% a mais em tudo, para sempre
  const MUSEUM = [
    ['Minerais', [['m-cristal', 'Cristal'], ['m-ambar', 'Âmbar'], ['m-carvao', 'Carvão'], ['m-ouro', 'Ouro']]],
    ['Gemas', [['m-topazio', 'Topázio'], ['m-esmeralda', 'Esmeralda'], ['m-safira', 'Safira'], ['m-rubi', 'Rubi'], ['m-diamante', 'Diamante'], ['m-perfeita', 'Gema perfeita']]],
    ['Gigantes', GIANTS.map(g => [g.id, g.name])],
    ['Fósseis', [['f-concha', 'Caracol antigo'], ['f-dente', 'Dente'], ['f-pegada', 'Pegada'], ['f-osso', 'Osso de tatu']]],
    ['Relíquias', [['r-0', 'Lamparina'], ['r-1', 'Pote de barro'], ['r-2', 'Prisma'], ['r-3', 'Máscara de fogo'], ['r-4', 'Moeda do rei']]]
  ];
  const NAME = {}; for (const [, list] of MUSEUM) for (const [id, n] of list) NAME[id] = n;
  const TOTAL = Object.keys(NAME).length, KIND = ['m-cristal', 'm-ambar', 'm-carvao', 'm-ambar', 'm-topazio', 'm-esmeralda', 'm-safira', 'm-rubi', 'm-diamante', 'm-ouro'];
  const count = s => Object.keys(s.museum).length;
  function find(s, id) {
    const novo = !s.museum[id]; s.museum[id] = (s.museum[id] || 0) + 1;
    if (novo) s.events.push({ e: 'museu', name: NAME[id] });
  }

  // quatro classes, que se alternam conforme os tatus chegam
  const CLASS = [
    { id: 'carregador', walk: 1, load: 1.6 }, { id: 'veloz', walk: 1.6, load: 1.35 },
    { id: 'forte', walk: .9, load: .95, two: true }, { id: 'garimpeiro', walk: 1.1, load: 1.1, nose: true }];
  const NAMES = ['Bento', 'Zeca', 'Tonha', 'Garimpo', 'Chico', 'Faísca', 'Dora', 'Lampião', 'Juca', 'Pingo', 'Marreta', 'Pepita', 'Rosa', 'Tião', 'Cuia', 'Ventania', 'Lola', 'Biriba', 'Jambo', 'Quirino'];

  // desafios opcionais, um de cada vez
  const GOALS = [
    { t: n => `quebrar ${n}/min`, k: 'quebra', n: 25, l: 60 }, { t: n => `entregar ${n} gemas`, k: 'gema', n: 4 },
    { t: n => `${n} entregas seguidas`, k: 'seguidas', n: 12, streak: true }, { t: n => `quebrar ${n} gigante`, k: 'gigante', n: 1 },
    { t: n => `entregar ${n} pedaços`, k: 'entrega', n: 60 }, { t: n => `pegar ${n} bônus`, k: 'bonus', n: 2 }];
  function count1(s, k, n = 1) {
    const c = s.goal, g = GOALS[c.i % GOALS.length]; if (g.k !== k) return;
    c.n = g.streak ? n : c.n + n; if (c.n < need(c)) return;
    const v = s.avg * 12; s.goals++; s.goal = { i: c.i + 1, n: 0, l: 60 }; s.events.push({ e: 'desafio', v }); s.pay(v);
  }
  const need = c => { const g = GOALS[c.i % GOALS.length]; return g.n + Math.floor(c.i / GOALS.length) * Math.ceil(g.n * .25); };
  const goalText = s => { const g = GOALS[s.goal.i % GOALS.length], n = need(s.goal); return `${g.t(n)}: ${Math.min(n, s.goal.n)}`; };

  const on = (s, k) => !!(s.ev && s.ev.k === k);
  function begin(s, k) { s.ev = { k, l: EVENTS[k].l, taps: 0 }; s.events.push({ e: 'evento', k }); }
  const init = s => Object.assign(s, { ev: null, evT: rnd(25, 40), last: [], giantT: rnd(45, 70), museum: {}, goal: { i: 0, n: 0, l: 60 }, goals: 0, streak: 0, streakT: 0, flip: false, wind: 1, hammer: 0, hit: 0, spring: 0, sprung: 0, chest: null, fz: fresh(), shop: noShop(), bolt: 9, flash: 0, gula: 0 });

  /* novidades das fases: l lanternas, c cristais em cadeia, q pedra quente, r relíquia, b chefe.
     Da 7 à 11 entra uma por fase; dali em diante elas se misturam. */
  const TWISTS = ['', '', '', '', '', '', 'l', 'c', 'q', 'r', 'b', 'lc', 'cq', 'qr', 'rb', 'lq', 'cr', 'qb', 'lr', 'cb', 'lcq', 'cqr', 'lqr', 'lcr', 'lcqrb'];
  // nas voltas douradas toda fase tem novidade, e o Rochedo volta a cada cinco
  const letters = (phase, lap = 0) => {
    const o = new Set(TWISTS[phase] || ''); if (!lap) return [...o];
    o.delete('l'); // pedido do Sam: nada de acender luz depois da fase 25
    for (let i = 0, n = Math.min(2, lap); i < 3 && n; i++) { const k = 'cqr'[(phase + lap + i) % 3]; if (!o.has(k)) { o.add(k); n--; } }
    if (phase % 5 === 4) o.add('b'); return [...o];
  };
  const twist = (s, k) => (s.lap ? letters(s.phase, s.lap).join('') : TWISTS[s.phase] || '').includes(k);
  const NEWS = {
    l: ['Mina no escuro', 'Toque nas quatro lanternas para acender. Cada uma acesa aumenta em 10% o valor das entregas, e o óleo dura 25 segundos.', 'toque nas lanternas para acender'],
    c: ['Cristais em cadeia', 'Os cristais azuis se ligam uns aos outros. Quebre um e os ligados a ele estouram juntos, com bônus. Três toques também quebram.', 'quebre um e os ligados estouram'],
    q: ['Pedra quente', 'Pedra em brasa vale até o dobro, mas esfria no caminho. Toque nela para esquentar de novo.', 'toque nela para reaquecer'],
    r: ['Relíquia antiga', 'Blocos com desenhos guardam uma parte da relíquia. Junte cinco partes para ganhar um prêmio e tudo valer o dobro por um tempo.', 'junte cinco partes'],
    b: ['O Rochedo', 'Ele dorme no fundo da mina e acorda quando todas as peças chegam ao máximo. Toque nele e quebre pedras para vencer e passar de fase.', 'acorda com tudo no máximo']
  };
  const news = (phase, lap) => letters(phase, lap).map(k => NEWS[k]);
  const bossHp = s => BOSS.hp * (1 + .25 * Math.min(4, s.lap || 0));
  const LAMPS = [[262, 262], [218, 500], [362, 548], [170, 664]], OIL = 25, HEAT = 35, PARTS = 5, BOSS = { x: 228, y: 648, r: 40, hp: 160 };
  const fresh = () => ({ lamps: [0, 0, 0, 0], chain: [], parts: 0, relicT: 6, boss: 0, awake: false, hurt: 0, won: 0 });
  const lit = s => twist(s, 'l') ? s.fz.lamps.filter(t => t > 0).length : 0;
  // cada pedra que sai do funil pode ganhar uma novidade da fase
  function mark(s, r) {
    if (r.size !== 2) return;
    if (twist(s, 'r') && s.fz.relicT <= 0) { r.relic = true; s.fz.relicT = 13; return; }
    if (twist(s, 'c') && Math.random() < .55) { r.glue = true; r.kind = 0; } else if (twist(s, 'q') && Math.random() < .4) { r.hot = 1; r.kind = 2; }
  }
  const linked = (a, b) => a !== b && b.glue && !b.held && (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < (a.r + b.r + 18) ** 2;
  // uma pedra acabou de quebrar
  function broke(s, r) {
    hurt(s, 1);
    if (r.relic) { s.fz.parts++; s.events.push({ e: 'parte', x: r.x, y: r.y, n: s.fz.parts });
      if (s.fz.parts >= PARTS) { const v = s.avg * 30; s.fz.parts = 0; s.events.push({ e: 'reliquia', v }); s.pay(v); begin(s, 'filao'); find(s, 'r-' + Math.floor(rnd(0, 5))); } }
    if (r.glue && !r.link) { // procura todas as ligadas, da mais perto para a mais longe
      const seen = [r]; for (let i = 0; i < seen.length && seen.length < 7; i++) for (const q of s.rocks) if (seen.length < 7 && !seen.includes(q) && linked(seen[i], q)) seen.push(q);
      seen.slice(1).forEach((q, i) => { q.link = i + 1; s.fz.chain.push({ r: q, t: .11 * (i + 1) }); });
    }
  }
  const worth = (s, r) => (1 + .1 * lit(s)) * (1 + (r.hot > 0 ? r.hot : 0));
  function hurt(s, n) {
    const f = s.fz; if (!f.awake || f.boss <= 0) return; f.boss -= n; f.hurt = .15;
    if (f.boss <= 0) { f.awake = false; f.won = 1; const v = s.avg * 40; s.events.push({ e: 'gigante', x: BOSS.x, y: BOSS.y, name: 'O Rochedo' }, { e: 'venceu', v }); s.pay(v); }
  }
  // a fase só termina depois do chefe, quando ela tem um
  function cleared(s) { if (!twist(s, 'b') || s.fz.won) return true; if (!s.fz.awake) { s.fz.awake = true; s.fz.boss = s.fz.boss > 0 ? s.fz.boss : bossHp(s); s.chest = null; s.events.push({ e: 'acordou' }); } return false; }
  function twists(s, dt, api) {
    const f = s.fz; f.relicT -= dt; f.hurt -= dt;
    if (twist(s, 'l')) f.lamps = f.lamps.map(t => Math.max(0, t - dt));
    if (twist(s, 'q')) for (const r of s.rocks) if (r.hot > 0 && (r.past || r.x < 150 || r.y > 360)) r.hot = Math.max(0, r.hot - dt / HEAT);
    if (f.chain.length) f.chain = f.chain.filter(k => { if ((k.t -= dt) > 0) return true; if (s.rocks.includes(k.r) && !k.r.held) { const v = s.avg * .5 * k.r.link; s.events.push({ e: 'cadeia', x: k.r.x, y: k.r.y, n: k.r.link, v }); s.pay(v); api.split(k.r); } return false; });
  }

  /* um passo do relógio; api traz o que a simulação sabe fazer */
  function tick(s, dt, api) {
    if ((s.streakT -= dt) <= 0) s.streak = 0; twists(s, dt, api);
    s.hammer -= dt; s.hit -= dt; s.spring -= dt; s.sprung -= dt;
    if (s.lap && GOALS[s.goal.i % GOALS.length].k === 'gigante') s.goal = { i: s.goal.i + 1, n: 0, l: 60 }; // não há gigantes na Mina Dourada
    const g = GOALS[s.goal.i % GOALS.length]; if (g.l && (s.goal.l -= dt) <= 0) { s.goal.l = 60; s.goal.n = 0; }
    if (s.ev) {
      s.ev.l -= dt;
      if (s.ev.k === 'tremor') for (const r of s.rocks) if (!r.held && Math.random() < .012) { r.vy -= rnd(60, 170); r.vx += rnd(-90, 90); r.quiet = 0; }
      if (s.ev.k === 'vento') for (const r of s.rocks) if (!r.held && r.y > 600 && r.size < 2) { r.vx -= 420 * dt; r.quiet = 0; }
      if (s.ev.l <= 0) { s.ev = null; s.evT = rnd(35, 60); }
    } else if ((s.evT -= dt) <= 0) {
      const list = s.lap ? ['filao', 'ouro', 'cristal', 'carvao', 'desaba'] : Object.keys(EVENTS); let k; do k = any(list); while (s.seen === k); s.seen = k; begin(s, k);
      if (k === 'desaba') for (let i = 0; i < 9; i++) api.rock(rnd(290, 360), 665 - i * 6, 1, { vy: 40 });
    }
    if (!s.lap && (s.giantT -= dt) <= 0 && !s.rocks.some(r => r.size === 3)) { s.giantT = rnd(75, 120); s.giant = Math.floor(rnd(0, 4)); }
    // baú: aparece no chão, abre com 5 toques e vai embora se ninguém ligar
    if (s.chest) { if ((s.chest.l -= dt) <= 0) s.chest = null; } else if (!twist(s, 'b') && Math.random() < dt / 110) s.chest = { x: rnd(214, 236), y: 640, l: 14, taps: 0 };
  }

  /* toques nas peças que o jogador controla. Devolve o nome do que foi usado, ou nada. */
  function tap(s, x, y, api) {
    const near = (a, b, r) => (a - x) ** 2 + (b - y) ** 2 < r * r;
    if (s.chest && near(s.chest.x, s.chest.y, 30)) {
      const c = s.chest; s.events.push({ e: 'tap', x: c.x, y: c.y });
      if (++c.taps >= 5) { const v = s.avg * 10; s.chest = null; s.events.push({ e: 'bonus', x, y, v }); s.pay(v); count1(s, 'bonus'); if (Math.random() < .5) find(s, 'r-' + api.world); else find(s, any(['f-concha', 'f-dente', 'f-pegada', 'f-osso'])); }
      return 'baú';
    }
    if (twist(s, 'l')) for (let i = 0; i < 4; i++) if (near(LAMPS[i][0], LAMPS[i][1], 25)) { s.fz.lamps[i] = OIL; s.events.push({ e: 'lamp', x: LAMPS[i][0], y: LAMPS[i][1] }); return 'lanterna acesa'; }
    if (s.fz.awake && near(BOSS.x + (s.lap ? 18 : 0), BOSS.y, BOSS.r + 6)) { hurt(s, 1); s.events.push({ e: 'tap', x, y }); } // o toque também abre a comporta
    if (twist(s, 'q')) for (const r of s.rocks) if (r.hot !== undefined && !r.held && r.hot < .9 && near(r.x, r.y, 38)) { r.hot = 1; s.events.push({ e: 'quente', x: r.x, y: r.y }); }
    if (s.lap) return; // as máquinas da Mina Dourada têm os próprios toques
    if (on(s, 'trava') && y > 395 && y < 470 && x < 275) { if (++s.ev.taps >= 3) { const v = s.avg * 5; s.ev = null; s.evT = rnd(35, 60); s.events.push({ e: 'bonus', x, y, v }); s.pay(v); } return 'destravando'; }
    if (near(HAMMER.x, HAMMER.y - 12, 20)) { if (s.hammer > 0) return 'martelo voltando'; s.hammer = 4; s.hit = .3; api.hammer(); return 'martelo'; }
    if (near(SPRING.x, SPRING.y, 24)) { if (s.spring > 0) return 'mola armando'; s.spring = 6; s.sprung = .35; for (const r of s.rocks) if (!r.held && r.x > 290 && r.y > 690) { r.vy = -rnd(330, 520); r.vx = -rnd(140, 330); r.quiet = 0; } return 'mola'; }
    if (api.wheel && near(api.wheel.x, api.wheel.y, 28)) { s.wind = -s.wind; return 'roda virou'; }
    if (near(api.chute[0], api.chute[1], 26)) { s.flip = !s.flip; return 'calha virou'; }
  }
  // nome de cada forma, nos níveis 1, 5, 10, 15 e 20
  const FORMS = {
    funil: ['Balde de tábuas', 'Caçamba de ferro', 'Funil de duas bocas', 'Funil a vapor', 'Funil real'],
    comporta: ['Tábua', 'Chapa rebitada', 'Grade de bronze', 'Porta de aço', 'Portão do tesouro'],
    esteira: ['Roletes de madeira', 'Esteira com motor', 'Esteira de corrente', 'Esteira blindada', 'Esteira de luxo'],
    varredor: ['Rodo', 'Pá de ferro', 'Mão de bronze', 'Ariete de aço', 'Punho de ouro'],
    rolos: ['Tocos de madeira', 'Pilões de ferro', 'Pilões de bronze', 'Pilões de aço', 'Pilões de ouro'],
    preciosas: ['Peneira', 'Lupa', 'Balança', 'Detector', 'Coroa'],
    coletor: ['Caixote', 'Forno de ferro', 'Forno de bronze', 'Refinaria', 'Cofre da mina'],
    robos: ['Tatus de roda', 'Tatus com placas', 'Tatus de elite', 'Tatus de aço', 'Tatus reais']
  };
  const HAMMER = { x: 226, y: 392 }, SPRING = { x: 356, y: 812 };
  const br = x => x.toFixed(1).replace('.0', '').replace('.', ',');
  // milhão, bilhão, trilhão e daí em diante
  const big = n => { const i = Math.min(8, Math.floor(Math.log10(n) / 3 + 1e-9)); return br(Math.floor(n / 10 ** (i * 3 - 1)) / 10) + ['', 'k', 'M', 'B', 'T', 'q', 'Q', 's', 'S'][i]; };
  const fmt = n => n < 1e4 ? String(Math.floor(n + 1e-6)) : n < 1e6 ? br(Math.floor(n / 100) / 10) + 'k' : big(n);
  const short = n => fmt(n).replace(/^(\d{3}),\d/, '$1'); // nas etiquetas, 252,8M vira 252M

  /* Loja: gasta o dinheiro que sobra. Melhorias valem em todas as fases; peças especiais ligam e desligam.
     Preço fixo, que quadruplica a cada nível: cada nível fica ao alcance umas quatro fases depois do anterior. */
  const PERKS = {
    adianta: ['Começo adiantado', 60e3, n => `As peças começam no nível ${n + 1}`],
    funil: ['Funil cheio', 40e3, n => `${n * 20}% de chance de uma pedra a mais`],
    pilao: ['Pilão pesado', 40e3, n => `Pilões ${n * 12}% mais fortes`],
    tatu: ['Tatu ligeiro', 40e3, n => `Tatus ${n * 6}% mais rápidos`],
    coletor: ['Coletor rico', 50e3, n => `Entregas valem ${n * 5}% a mais`],
    gema: ['Olho de gema', 50e3, n => `Chance de gema ${n}% maior`]
  };
  const SPECIAL = {
    comporta: ['Comporta dupla', 120e3, 'Solta o dobro, e o funil repõe na hora.', 'Demora mais para recarregar.'],
    tatu: ['Tatu capataz', 250e3, 'Acelera em 50% os tatus perto dele.', 'Ocupa a vaga de um tatu e não carrega.'],
    pilao: ['Pilão de trovão', 500e3, 'A cada 7 segundos, um raio quebra tudo no moinho, e esses pedaços valem o triplo.', 'Entre os raios, bate mais fraco.'],
    esteira: ['Esteira ímã', 900e3, 'As gemas voam por cima da fila e valem 50% a mais.', 'A esteira anda um pouco mais devagar.'],
    coletor: ['Coletor guloso', 1.6e6, 'Entregas seguidas enchem a barra: paga até 35% a mais.', 'Barra vazia paga 15% a menos. Parou, ela zera.']
  };
  const PERKMAX = 5, noShop = () => ({ perk: Object.fromEntries(Object.keys(PERKS).map(k => [k, 0])), own: {}, use: {} });
  // lê um salvamento, novo ou antigo, sem confiar no que vem nele
  const readShop = d => { const o = noShop(); if (d && typeof d === 'object') { for (const k in PERKS) o.perk[k] = Math.max(0, Math.min(PERKMAX, Math.floor(+(d.perk || {})[k]) || 0)); for (const k in SPECIAL) { o.own[k] = !!(d.own || {})[k]; o.use[k] = o.own[k] && !!(d.use || {})[k]; } } return o; };
  const perk = (s, k) => s.shop.perk[k], using = (s, k) => !!s.shop.use[k];
  const perkCost = (s, k) => perk(s, k) >= PERKMAX ? Infinity : PERKS[k][1] * 4 ** perk(s, k);
  function shopBuy(s, kind, k) {
    const sp = kind === 'especial'; if (sp && s.shop.own[k]) { s.shop.use[k] = !s.shop.use[k]; s.events.push({ e: 'equipou' }); return true; }
    const c = sp ? SPECIAL[k][1] : perkCost(s, k); if (!(s.money >= c)) return false;
    s.money -= c; if (sp) s.shop.own[k] = s.shop.use[k] = true; else s.shop.perk[k]++;
    s.events.push({ e: 'comprou' }); return true;
  }
  const canShop = s => Object.keys(PERKS).some(k => s.money >= perkCost(s, k)) || Object.keys(SPECIAL).some(k => !s.shop.own[k] && s.money >= SPECIAL[k][1]);

  return { fmt, short, PERKS, SPECIAL, PERKMAX, noShop, readShop, perk, using, perkCost, shopBuy, canShop, bossHp, letters, twist, news, LAMPS, OIL, PARTS, BOSS, fresh, lit, mark, linked, broke, worth, cleared, GIANTS, EVENTS, MUSEUM, NAME, TOTAL, KIND, CLASS, NAMES, FORMS, HAMMER, SPRING, init, tick, tap, find, count, on, begin, count1, goalText };
})();
if (typeof module !== 'undefined') module.exports = Extras;
