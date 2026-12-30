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
    carvao: { name: 'Veio de carvão', text: 'pilões em dobro', l: 15 }, tremor: { name: 'Tremor', text: 'tudo sacode', l: 4 },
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
  const NAMES = ['Bento', 'Zeca', 'Tonha', 'Garimpo', 'Chico', 'Faísca', 'Dora', 'Lampião', 'Juca', 'Pingo', 'Marreta', 'Pepita'];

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
  const init = s => Object.assign(s, { ev: null, evT: rnd(25, 40), last: [], giantT: rnd(45, 70), museum: {}, goal: { i: 0, n: 0, l: 60 }, goals: 0, streak: 0, streakT: 0, flip: false, wind: 1, hammer: 0, hit: 0, spring: 0, sprung: 0, chest: null });

  /* um passo do relógio; api traz o que a simulação sabe fazer */
  function tick(s, dt, api) {
    if ((s.streakT -= dt) <= 0) s.streak = 0;
    s.hammer -= dt; s.hit -= dt; s.spring -= dt; s.sprung -= dt;
    const g = GOALS[s.goal.i % GOALS.length]; if (g.l && (s.goal.l -= dt) <= 0) { s.goal.l = 60; s.goal.n = 0; }
    if (s.ev) {
      s.ev.l -= dt;
      if (s.ev.k === 'tremor') for (const r of s.rocks) if (!r.held && Math.random() < .012) { r.vy -= rnd(60, 170); r.vx += rnd(-90, 90); r.quiet = 0; }
      if (s.ev.k === 'vento') for (const r of s.rocks) if (!r.held && r.y > 600 && r.size < 2) { r.vx -= 420 * dt; r.quiet = 0; }
      if (s.ev.l <= 0) { s.ev = null; s.evT = rnd(35, 60); }
    } else if ((s.evT -= dt) <= 0) {
      let k; do k = any(Object.keys(EVENTS)); while (s.seen === k); s.seen = k; begin(s, k);
      if (k === 'desaba') for (let i = 0; i < 9; i++) api.rock(rnd(290, 360), 665 - i * 6, 1, { vy: 40 });
    }
    if ((s.giantT -= dt) <= 0 && !s.rocks.some(r => r.size === 3)) { s.giantT = rnd(75, 120); s.giant = Math.floor(rnd(0, 4)); }
    // baú: aparece no chão, abre com 5 toques e vai embora se ninguém ligar
    if (s.chest) { if ((s.chest.l -= dt) <= 0) s.chest = null; } else if (Math.random() < dt / 110) s.chest = { x: rnd(214, 236), y: 640, l: 14, taps: 0 };
  }

  /* toques nas peças que o jogador controla. Devolve o nome do que foi usado, ou nada. */
  function tap(s, x, y, api) {
    const near = (a, b, r) => (a - x) ** 2 + (b - y) ** 2 < r * r;
    if (s.chest && near(s.chest.x, s.chest.y, 30)) {
      const c = s.chest; s.events.push({ e: 'tap', x: c.x, y: c.y });
      if (++c.taps >= 5) { const v = s.avg * 10; s.chest = null; s.events.push({ e: 'bonus', x, y, v }); s.pay(v); count1(s, 'bonus'); if (Math.random() < .5) find(s, 'r-' + api.world); else find(s, any(['f-concha', 'f-dente', 'f-pegada', 'f-osso'])); }
      return 'baú';
    }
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
    robos: ['Tatus de roda', 'Tatus com placas', 'Tatus de elite']
  };
  const HAMMER = { x: 226, y: 392 }, SPRING = { x: 356, y: 812 };
  return { GIANTS, EVENTS, MUSEUM, NAME, TOTAL, KIND, CLASS, NAMES, FORMS, HAMMER, SPRING, init, tick, tap, find, count, on, begin, count1, goalText };
})();
if (typeof module !== 'undefined') module.exports = Extras;
