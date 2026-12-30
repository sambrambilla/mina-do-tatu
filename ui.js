/* Interface da Mina do Tatu: etiquetas, toques, topo, avisos, salvamento e laço principal. */
{
  const $ = i => document.getElementById(i), KEY = 'tatumina-1', S = Sim.stat;
  let s, last = 0, saveT = 0, scale = 1, shown = '', paused = false;
  const br = x => x.toFixed(1).replace('.0', '').replace('.', ',');
  const fmt = n => n < 1e4 ? String(Math.floor(n + 1e-6)) : n < 1e6 ? br(Math.floor(n / 100) / 10) + 'k' : br(Math.floor(n / 1e5) / 10) + 'M';
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(Sim.dump(s))); } catch (e) {} };
  // posição da etiqueta de cada peça: x, y
  const AT = { preciosas: [24, 146], funil: [176, 146], comporta: [244, 364], esteira: [24, 494], rolos: [98, 558], varredor: [24, 292], robos: [146, 804], coletor: [28, 738] };
  $('tags').innerHTML = Object.entries(AT).map(([k, [x, y]]) => `<button class="t" id="b-${k}" style="left:${x}px;top:${y}px"><em>${Sim.PARTS[k].name}</em><i></i><b></b></button>`).join('');

  function hud() {
    const key = [fmt(s.money), fmt(s.earned), JSON.stringify(s.lv), s.buys, s.phase, s.combo, Sim.X.count(s), Sim.X.goalText(s), Sim.X.on(s, 'cristal')].join(); if (key === shown) return; shown = key;
    const pr = Sim.progress(s), lows = Object.values(s.lv), lo = Math.min(...lows), hi = Math.max(...lows);
    $('phase').textContent = String(s.phase + 1).padStart(2, '0'); $('world').textContent = Sim.WORLDS[Sim.PHASES[s.phase].world]; $('money').textContent = fmt(s.money); $('gems').textContent = `${Sim.X.count(s)}/${Sim.X.TOTAL}`;
    $('combo').textContent = s.combo > 1 ? `combo ${s.combo}` : Sim.X.goalText(s);
    $('fill').style.width = pr.have / pr.need * 100 + '%'; $('goal').textContent = `investido ${fmt(pr.have)} / ${fmt(pr.need)}`;
    for (const k in AT) {
      const b = $('b-' + k), cost = S.cost(s, k), max = cost === Infinity;
      b.classList.toggle('ok', s.money >= cost); b.classList.toggle('full', max); b.classList.toggle('low', hi > lo && s.lv[k] === lo && !max);
      b.children[1].textContent = max ? 'máx' : fmt(cost); b.children[2].textContent = s.lv[k];
      b.setAttribute('aria-label', `Melhorar ${Sim.PARTS[k].name}, nível ${s.lv[k]}, ${max ? 'nível máximo' : 'preço ' + cost}`);
    }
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

  function dialog(title, text, go = 'Continuar') { held = false; $('keep').textContent = go; $('ot').textContent = title; $('sum').textContent = text; $('ov').hidden = false; paused = true; $('keep').focus(); }
  const close = () => { $('ov').hidden = true; paused = false; };
  $('keep').onclick = () => {
    if (s.done && Sim.nextPhase(s)) { $('hint').hidden = true; $('bar').classList.remove('blink'); shown = ''; save(); hud(); size(); }
    close();
  };
  $('again').onclick = () => { const keep = s.museum; s = Sim.create(); s.museum = keep; // o museu não se perde
    shown = ''; save(); hud(); size(); close(); };
  // código de progresso: leva a mina de um aparelho ou endereço para outro
  const pack = () => 'TATU' + btoa(JSON.stringify(Sim.dump(s)));
  function unpack(t) {
    const d = JSON.parse(atob(t.trim().replace(/^TATU/, ''))), num = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a)), o = { lv: {}, museum: {} };
    if (!d || typeof d.lv !== 'object') throw 0;
    o.phase = Math.floor(num(d.phase, 0, 24)); o.money = num(d.money, 0, 1e15); o.earned = num(d.earned, 0, 1e18); o.goals = Math.floor(num(d.goals, 0, 1e6));
    for (const k in Sim.PARTS) o.lv[k] = Math.floor(num(d.lv[k], 1, 20)); for (const k in Sim.X.NAME) if (d.museum && d.museum[k]) o.museum[k] = Math.floor(num(d.museum[k], 1, 1e9));
    o.goal = { i: Math.floor(num(d.goal && d.goal.i, 0, 1e6)), n: 0, l: 60 }; return o;
  }
  const say = t => { $('pm').textContent = t; };
  $('carry').onclick = () => { $('pc').value = pack(); say('Copie este código e cole no outro lugar. Ou cole aqui um código seu e toque em Carregar.'); $('prog').hidden = false; };
  $('pcopy').onclick = async () => { const c = $('pc'); c.value = pack(); try { await navigator.clipboard.writeText(c.value); say('Código copiado.'); } catch (e) { c.focus(); c.select(); say('Não consegui copiar sozinho. O código está selecionado: use Copiar do celular.'); } };
  $('pload').onclick = () => { try { const d = unpack($('pc').value); s = Sim.create(d); shown = ''; save(); hud(); size(); $('prog').hidden = true; close(); } catch (e) { say('Este código não funcionou. Confira se ele foi colado inteiro.'); } };
  $('pback').onclick = () => { $('prog').hidden = true; };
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
  const brief = p => { const n = Sim.X.news(p); return n.length === 1 ? `${n[0][0]}. ${n[0][1]}` : n.map(q => `${q[0]}: ${q[2]}.`).join(' '); };
  $('gear').onclick = () => { const n = brief(s.phase); dialog('Pausa', `${n ? `Nesta fase: ${n}\n\n` : ''}Toque em qualquer lugar para abrir a comporta. Leve as peças ao nível 20, e os tatus ao ${Sim.top(s, 'robos')}, para passar de fase. Também dá para tocar em: contrapeso, martelo, mola, calha, roda, baú, bônus e pedra gigante.`); };

  function size() {
    const e = getComputedStyle($('safe')), T = parseFloat(e.paddingTop) || 0, B = parseFloat(e.paddingBottom) || 0, H = innerHeight - T - B * .5; // área livre do iPhone
    scale = Math.min(innerWidth / 390, H / 844); if (!(scale > 0)) return;
    $('game').style.transform = `translate(${(innerWidth - 390 * scale) / 2}px,${T + (H - 844 * scale) / 2}px) scale(${scale})`;
    Draw.resize($('cv'), scale, Sim.PHASES[s.phase].world, s.phase);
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
    if (!n) return dialog('Mina completa', 'Todas as peças no máximo, nas 25 fases da Mina do Tatu.', 'Continuar cavando');
    const w = Sim.WORLDS[n.world], novo = n.world !== Sim.PHASES[s.phase].world;
    dialog('Fase concluída', `${novo ? `Você chegou a um mundo novo: ${w}. ` : ''}Esta mina deu tudo o que tinha. Na próxima, as peças recomeçam do nível 1, com preços maiores e pedras que valem mais.${nova ? '\n\nNa próxima: ' + nova : ''}`, `Ir para a fase ${s.phase + 2}`);
  }
  function start(data) {
    if (!data || !data.lv) try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) { data = null; }
    s = Sim.create(data); applyTheme(); size();  $('hint').hidden = s.phase > 0 || s.earned > 60; addEventListener('resize', size); addEventListener('pagehide', save); hud();
    window.jogo = { get s() { return s; }, press };
    requestAnimationFrame(n => { last = n; loop(n); });
  }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => s && Sim.dump(s));
  hot && hot.ready ? hot.ready(start) : start(hot && hot.data);
}
