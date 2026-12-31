/* Interface da Mina do Tatu: etiquetas, toques, topo, avisos, salvamento e laço principal. */
{
  const $ = i => document.getElementById(i), KEY = 'tatumina-1', S = Sim.stat;
  let s, last = 0, saveT = 0, scale = 1, shown = '', paused = false;
  const { fmt, short } = Sim.X;
  const COPY = 'mina-antes-da-loja'; // cópia do salvamento de antes desta versão, por segurança
  /* cópias automáticas: ao trocar de fase, ao carregar um código, ao recomeçar e ao desfazer. Ficam as 8 últimas. */
  const SAFE = 'mina-copias', copies = () => { try { const l = JSON.parse(localStorage.getItem(SAFE)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const keepCopy = why => { try { localStorage.setItem(SAFE, JSON.stringify([{ t: Date.now(), why, d: Sim.dump(s) }, ...copies()].slice(0, 8))); } catch (e) {} };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Sim.dump(s))); } catch (e) {} };
  // posição da etiqueta de cada peça: x, y
  const AT = { preciosas: [24, 146], funil: [176, 146], comporta: [244, 364], esteira: [24, 494], rolos: [98, 558], varredor: [24, 292], robos: [146, 804], coletor: [28, 738] };
  $('tags').innerHTML = Object.entries(AT).map(([k, [x, y]]) => `<button class="t" id="b-${k}" style="left:${x}px;top:${y}px"><em>${Sim.PARTS[k].name}</em><i></i><b></b></button>`).join('');

  // na Mina Dourada as etiquetas trocam de nome e de lugar
  let laid = -1;
  function layout() {
    const v = s.lap > 0; if (laid === v) return; laid = v; document.body.classList.toggle('volta', v);
    for (const k in AT) { const b = $('b-' + k), q = v ? Sim.VOLTA.AT[k] : AT[k]; b.style.left = q[0] + 'px'; b.style.top = q[1] + 'px'; b.style.width = v ? q[2] + 'px' : ''; b.children[0].textContent = part(k); }
    $('hint').textContent = v ? 'Quando a volta em torno da catapulta fechar, toque em qualquer lugar para arremessar' : 'Quando a barra da comporta encher, toque em qualquer lugar para abrir';
  }
  const part = k => s.lap ? Sim.VOLTA.NAMES[k] : Sim.PARTS[k].name;
  function hud() {
    layout();
    const key = [fmt(s.money), fmt(s.earned), JSON.stringify(s.lv), s.buys, s.phase, s.lap, s.combo, Sim.X.count(s), Sim.X.goalText(s), Sim.X.on(s, 'cristal')].join(); if (key === shown) return; shown = key;
    const pr = Sim.progress(s), lows = Object.values(s.lv), lo = Math.min(...lows), hi = Math.max(...lows);
    $('phase').textContent = String(s.phase + 1).padStart(2, '0'); $('world').textContent = Sim.WORLDS[Sim.PHASES[s.phase].world] + (s.lap ? ` ${s.lap}ª` : ''); $('name').textContent = s.lap ? 'Mina Dourada' : 'Mina do Tatu'; document.body.classList.toggle('ouro', s.lap > 0); $('money').textContent = fmt(s.money); $('gems').textContent = `${Sim.X.count(s)}/${Sim.X.TOTAL}`;
    $('combo').textContent = s.combo > 1 ? `combo ${s.combo}` : Sim.X.goalText(s);
    $('fill').style.width = pr.have / pr.need * 100 + '%'; $('goal').textContent = `investido ${fmt(pr.have)} / ${fmt(pr.need)}`;
    for (const k in AT) {
      const b = $('b-' + k), cost = S.cost(s, k), max = cost === Infinity;
      b.classList.toggle('ok', s.money >= cost); b.classList.toggle('full', max); b.classList.toggle('low', hi > lo && s.lv[k] === lo && !max);
      b.children[1].textContent = max ? 'máx' : short(cost); b.children[2].textContent = s.lv[k];
      b.setAttribute('aria-label', `Melhorar ${part(k)}, nível ${s.lv[k]}, ${max ? 'nível máximo' : 'preço ' + cost}`);
    }
    $('shop').classList.toggle('new', Sim.X.canShop(s));
    const w = Math.floor(S.gem(s) * 100 + .5); $('chance').textContent = `${w}% das pedras`;
  }
  function press(k) { if (Sim.buy(s, k)) { save(); hud(); return true; } return false; }
  $('game').addEventListener('click', e => { const b = e.target.closest('[id^=b-]'); if (b) press(b.id.slice(2)); });
  // toque em qualquer lugar abre a comporta, se ela já recarregou; segurar abre assim que der
  let held = false;
  document.body.addEventListener('pointerdown', e => {
    // etiqueta que ainda não dá para comprar não rouba o toque
    const b0 = e.target.closest('button'); if (paused || (b0 && (!/^b-/.test(b0.id) || b0.classList.contains('ok')))) return; const b = $('cv').getBoundingClientRect(); e.preventDefault();
    held = !['bonus', 'peça'].includes(Sim.tap(s, (e.clientX - b.left) / scale, (e.clientY - b.top) / scale)); $('hint').hidden = true;
  });
  for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { held = false; });

  function dialog(title, text, go = 'Continuar') { held = false; $('keep').textContent = go; $('ot').textContent = title; $('sum').textContent = text; $('stay').hidden = true; $('ov').hidden = false; paused = true; $('keep').focus(); }
  const close = () => { $('ov').hidden = true; paused = false; };
  $('keep').onclick = () => {
    if (s.done) keepCopy('antes de mudar de fase');
    if (s.done && Sim.nextPhase(s)) { $('hint').hidden = !(s.lap && !s.phase); $('bar').classList.remove('blink'); shown = ''; save(); hud(); size(); }
    close();
  };
  $('stay').onclick = close; // fica na mina completa; a engrenagem mostra o convite de novo
  // apagar pede dois toques, para não perder tudo sem querer
  let sure = 0;
  $('again').onclick = () => { if (Date.now() - sure > 4000) { sure = Date.now(); $('again').textContent = 'Toque de novo para apagar'; setTimeout(() => { $('again').textContent = 'Recomeçar do zero'; }, 4000); return; } sure = 0; $('again').textContent = 'Recomeçar do zero'; keepCopy('antes de recomeçar'); const keep = s.museum, shop = s.shop; s = Sim.create({ shop }); s.museum = keep; for (const k in s.lv) s.lv[k] = 1 + shop.perk.adianta; // o museu e a loja não se perdem
    shown = ''; save(); hud(); size(); close(); };
  // código de progresso: leva a mina de um aparelho ou endereço para outro
  const pack = () => 'TATU' + btoa(JSON.stringify(Sim.dump(s)));
  function unpack(t) {
    const d = JSON.parse(atob(t.trim().replace(/^TATU/, ''))), num = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a)), o = { lv: {}, museum: {} };
    if (!d || typeof d.lv !== 'object') throw 0;
    o.phase = Math.floor(num(d.phase, 0, 24)); o.lap = Math.floor(num(d.lap, 0, 50)); o.money = num(d.money, 0, 1e60); o.earned = num(d.earned, 0, 1e60); o.goals = Math.floor(num(d.goals, 0, 1e6));
    for (const k in Sim.PARTS) o.lv[k] = Math.floor(num(d.lv[k], 1, 20)); for (const k in Sim.X.NAME) if (d.museum && d.museum[k]) o.museum[k] = Math.floor(num(d.museum[k], 1, 1e9));
    o.goal = { i: Math.floor(num(d.goal && d.goal.i, 0, 1e6)), n: 0, l: 60 }; o.shop = Sim.X.readShop(d.shop); if (d.fz) o.fz = { parts: Math.floor(num(d.fz.parts, 0, 4)), boss: 0, won: d.fz.won ? 1 : 0 }; return o;
  }
  const say = t => { $('pm').textContent = t; };
  const tell = d => `${d.lap ? `Mina Dourada ${d.lap}ª, ` : ''}fase ${d.phase + 1}, saldo ${Sim.X.fmt(d.money)}`;
  function listCopies() {
    const day = t => { const a = new Date(t), b = new Date(), h = String(a.getHours()).padStart(2, '0') + ':' + String(a.getMinutes()).padStart(2, '0'); return a.toDateString() === b.toDateString() ? 'hoje, ' + h : `${a.getDate()}/${a.getMonth() + 1}, ${h}`; };
    $('cl').innerHTML = copies().map((c, i) => `<button data-c="${i}"><b>${tell(c.d)}</b><span>${day(c.t)}, ${c.why}</span></button>`).join('') || '<p>Nenhuma ainda. O jogo guarda uma cada vez que você muda de fase ou carrega um código.</p>';
  }
  const enter = d => { s = Sim.create(d); shown = ''; save(); hud(); size(); $('prog').hidden = true; close(); };
  let asked = -1;
  $('cl').onclick = e => { // dois toques: o primeiro só avisa
    const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.c, c = copies()[i]; if (!c) return;
    if (asked !== i) { listCopies(); asked = i; $('cl').children[i].querySelector('span').textContent = 'Toque de novo para voltar para esta'; return; }
    asked = -1; keepCopy('antes de desfazer'); enter(c.d);
  };
  $('carry').onclick = () => { asked = -1; armed = ''; $('pload').textContent = 'Carregar código colado'; listCopies(); $('pc').value = pack(); say('Copie este código e cole no outro lugar. Ou cole aqui um código seu e toque em Carregar.'); $('prog').hidden = false; };
  $('pcopy').onclick = async () => { const c = $('pc'); c.value = pack(); try { await navigator.clipboard.writeText(c.value); say('Código copiado.'); } catch (e) { c.focus(); c.select(); say('Não consegui copiar sozinho. O código está selecionado: use Copiar do celular.'); } };
  let armed = ''; // mostra o que tem no código antes de trocar
  $('pload').onclick = () => { try { const v = $('pc').value.trim(), d = unpack(v);
    if (armed !== v) { armed = v; $('pload').textContent = 'Toque de novo para trocar'; say(`Este código tem: ${tell(d)}. Agora você está na fase ${s.phase + 1}, saldo ${Sim.X.fmt(s.money)}.`); return; }
    armed = ''; keepCopy('antes de carregar código'); enter(d); } catch (e) { say('Este código não funcionou. Confira se ele foi colado inteiro.'); } };
  $('pback').onclick = () => { $('prog').hidden = true; };
  // loja: peças especiais primeiro, depois as melhorias permanentes
  function store() {
    const X = Sim.X, y = $('sl').scrollTop, btn = (kind, k, cost, own, use) => own ? `<button data-k="${kind}" data-i="${k}" class="${use ? 'on' : ''}" aria-pressed="${use}">${use ? 'Em uso. Toque para guardar' : 'Usar na mina'}</button>` : cost === Infinity ? '<button disabled>No máximo</button>' : `<button data-k="${kind}" data-i="${k}" ${s.money >= cost ? 'class="go"' : 'disabled'}>${s.money >= cost ? 'Comprar por ' + fmt(cost) : `Custa ${fmt(cost)}, faltam ${fmt(Math.ceil(cost - s.money))}`}</button>`;
    $('sm').textContent = fmt(s.money);
    $('sl').innerHTML = '<h3>Peças especiais</h3><p class="n">Compra uma vez. Pode ligar e desligar quando quiser.</p>' + Object.entries(X.SPECIAL).map(([k, [n0, cost, a0, b0]]) => { const [n, a, b] = s.lap ? Sim.VOLTA.SPECIAL[k] : [n0, a0, b0]; return `<div class="it"><canvas width="348" height="300" data-k="especial" data-i="${k}"></canvas><div><strong>${n}</strong><p>${a}</p><p class="n">${b}</p></div>${btn('especial', k, cost, s.shop.own[k], s.shop.use[k])}</div>`; }).join('')
      + '<h3>Melhorias permanentes</h3><p class="n">Valem em todas as fases.</p>' + Object.entries(X.PERKS).map(([k, [n0, , f0]]) => { const [n, f] = s.lap && Sim.VOLTA.PERKS[k] || [n0, f0], l = X.perk(s, k); return `<div class="it"><canvas width="348" height="300" data-k="perk" data-i="${k}"></canvas><div><strong>${n}</strong>${l ? `<p>${f(l)}</p>` : ''}${l < X.PERKMAX ? `<p class="n">${l ? 'Próximo: ' : ''}${l ? f(l + 1).toLowerCase() : f(1)}</p>` : ''}<div class="pips" role="img" aria-label="Nível ${l} de ${X.PERKMAX}">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'f' : ''}"></i>`).join('')}</div></div>${btn('perk', k, X.perkCost(s, k))}</div>`; }).join('');
    for (const c of $('sl').querySelectorAll('canvas')) Draw.goods(c, c.dataset.k, c.dataset.i, s.lap); $('sl').scrollTop = y;
  }
  $('shop').onclick = () => { held = false; paused = true; $('store').hidden = false; store(); $('sl').scrollTop = 0; };
  $('sl').onclick = e => { const b = e.target.closest('button[data-k]'); if (b && Sim.shop(s, b.dataset.k, b.dataset.i)) { Sound.handle(s); s.events.length = 0; shown = ''; save(); hud(); store(); } };
  $('sx').onclick = () => { $('store').hidden = true; paused = false; };
  // museu: o que já foi descoberto
  $('gems').onclick = () => {
    held = false; paused = true; $('mus').hidden = false;
    $('mt').textContent = `${Sim.X.count(s)} de ${Sim.X.TOTAL} descobertas. Cada uma dá 2% a mais em tudo, para sempre.`;
    $('ml').innerHTML = Sim.X.MUSEUM.map(([t, list]) => `<h3>${t}</h3><div class="g">${list.map(([id, n]) => `<div><canvas width="120" height="108" data-i="${id}"></canvas><span>${s.museum[id] ? n : '?'}</span></div>`).join('')}</div>`).join('');
    for (const c of $('ml').querySelectorAll('canvas')) Draw.icon(c, c.dataset.i, !!s.museum[c.dataset.i]); $('mx').focus();
  };
  $('mx').onclick = () => { $('mus').hidden = true; paused = false; };
  // tema claro ou escuro, lembrado no aparelho
  let theme = 'escuro'; try { if (localStorage.getItem('tatumina-tema') === 'claro') theme = 'claro'; } catch (e) {}
  function applyTheme() { document.body.classList.toggle('claro', theme === 'claro'); Draw.setTheme(theme); $('theme').textContent = theme === 'claro' ? 'Tema escuro' : 'Tema claro'; }
  $('theme').onclick = () => { theme = theme === 'claro' ? 'escuro' : 'claro'; try { localStorage.setItem('tatumina-tema', theme); } catch (e) {} applyTheme(); size(); Draw.frame(s, 0); };
  // sons e música: ligam no primeiro toque, e cada um tem o seu botão
  try { Object.assign(Sound.set, JSON.parse(localStorage.getItem('mina-som') || '{}')); } catch (e) {}
  const soundLabels = () => { $('fx').textContent = 'Sons: ' + (Sound.set.fx ? 'sim' : 'não'); $('mu').textContent = 'Música: ' + (Sound.set.music ? 'sim' : 'não'); $('fx').setAttribute('aria-pressed', Sound.set.fx); $('mu').setAttribute('aria-pressed', Sound.set.music); };
  for (const [id, k] of [['fx', 'fx'], ['mu', 'music']]) $(id).onclick = () => { Sound.set[k] = !Sound.set[k]; try { localStorage.setItem('mina-som', JSON.stringify(Sound.set)); } catch (e) {} Sound.levels(); soundLabels(); };
  soundLabels(); for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, Sound.unlock, true);
  document.addEventListener('visibilitychange', () => Sound.sleep(document.hidden));
  const brief = (p, l = s.lap) => { const n = Sim.X.news(p, l); return n.length === 1 ? `${n[0][0]}. ${n[0][1]}` : n.map(q => `${q[0]}: ${q[2]}.`).join(' '); };
  $('gear').onclick = () => { if (s.done) return finish(); const n = brief(s.phase); dialog('Pausa', s.lap ? `${n ? `Nesta fase: ${n}\n\n` : ''}Toque em qualquer lugar para usar a catapulta. Toque na broca para esfriar, no balão para soltar antes da hora (cheio, ele paga 25% a mais), no ventilador para uma ventania e na bomba quando a água subir. Leve tudo ao nível 20 para passar de fase.` : `${n ? `Nesta fase: ${n}\n\n` : ''}Toque em qualquer lugar para abrir a comporta. Leve as peças ao nível 20, e os tatus ao ${Sim.top(s, 'robos')}, para passar de fase. Também dá para tocar em: contrapeso, martelo, mola, calha, roda, baú, bônus e pedra gigante.`); };

  function size() {
    const e = getComputedStyle($('safe')), T = parseFloat(e.paddingTop) || 0, B = parseFloat(e.paddingBottom) || 0, H = innerHeight - T - B * .5; // área livre do iPhone
    scale = Math.min(innerWidth / 390, H / 844); if (!(scale > 0)) return;
    $('game').style.transform = `translate(${(innerWidth - 390 * scale) / 2}px,${T + (H - 844 * scale) / 2}px) scale(${scale})`;
    Draw.resize($('cv'), scale, Sim.PHASES[s.phase].world, s.phase, s.lap);
    document.body.classList.toggle('noite', Sim.X.twist(s, 'l'));
    document.body.style.background = Draw.ground(Sim.PHASES[s.phase].world);
  }
  function loop(n) {
    const dt = Math.min(.1, Math.max(0, (n - last) / 1000)); last = n;
    if (!paused) {
      if (held) Sim.openGate(s); Sim.advance(s, dt); Draw.handle(s); Sound.handle(s); const won = s.events.some(e => e.e === 'done'); s.events.length = 0;
      Draw.frame(s, dt); hud(); if ((saveT += dt) > 3) { saveT = 0; save(); }
      if (won) { save(); $('bar').classList.add('blink'); finish(); }
    }
    Sound.tick(Sim.PHASES[s.phase].world); requestAnimationFrame(loop);
  }
  function finish() {
    const n = Sim.PHASES[s.phase + 1], nova = n ? brief(s.phase + 1) : '';
    if (!n) { const v = s.lap + 1, look = '';
      dialog(s.lap ? `Volta ${s.lap} completa` : 'Mina completa', `Você venceu as 25 fases! Agora abre a Mina Dourada, ${v}ª volta: começa de novo na fase 1, com pedras bem mais valiosas${s.lap ? ' e mais duras' : ', oito máquinas novas e a enchente'}.\n\nSeu dinheiro, a loja e o museu continuam.`, s.lap ? 'Começar outra volta' : 'Entrar na Mina Dourada'); $('stay').hidden = false; return; }
    const w = Sim.WORLDS[n.world], novo = n.world !== Sim.PHASES[s.phase].world;
    dialog('Fase concluída', `${novo ? `Você chegou a um mundo novo: ${w}. ` : ''}Esta mina deu tudo o que tinha. Na próxima, as peças recomeçam do nível 1, com preços maiores e pedras que valem mais.${nova ? '\n\nNa próxima: ' + nova : ''}`, `Ir para a fase ${s.phase + 2}`);
  }
  function start(data) {
    if (!data || !data.lv) try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    try { const old = localStorage.getItem(KEY); if (old && !JSON.parse(old).shop && !localStorage.getItem(COPY)) localStorage.setItem(COPY, old); } catch (e) {}
    s = Sim.create(data); applyTheme(); size();  $('hint').hidden = s.phase > 0 || s.earned > 60; addEventListener('resize', size); addEventListener('pagehide', save); hud();
    window.jogo = { get s() { return s; }, press };
    requestAnimationFrame(n => { last = n; loop(n); });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => s && Sim.dump(s));
  hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
