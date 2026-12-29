{
const L = Logic, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const num = n => n.toLocaleString('de-DE');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------- Speicher (laufendes Spiel, Name, Ton) ----------
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('pickup.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('pickup.' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('pickup.' + k); } catch {} },
};

const cleanName = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
const esc = t => t.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// ---------- Ton ----------
let sound = store.get('sound', true), ac;
function wake() {
  if (!sound) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch {}
}
function tone(f, len, at = 0, type = 'triangle', vol = .16) {
  if (!sound || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
}
const sfx = {
  stop: i => { tone(130 + i * 14, .09, 0, 'square', .07); tone(900, .03, 0, 'triangle', .06); },
  hold: on => tone(on ? 620 : 420, .07),
  can: () => { tone(880, .1, 0, 'sine', .1); tone(1175, .14, .07, 'sine', .1); },
  score: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .2, i * .07)),
  goal: () => [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, .35, i * .09)),
  low: () => tone(740, .08, 0, 'square', .05),
  coins: () => { for (let i = 0; i < 12; i++) { const f = 1320 + (i * 7 % 5) * 160; tone(f, .07, i * .11, 'square', .03); tone(f * 1.5, .22, i * .11 + .05, 'sine', .07); } },
  end: () => [440, 349, 262].forEach((f, i) => tone(f, .28, i * .16)),
};
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };

// ---------- Aufbau ----------
$('#brand').innerHTML = Art.logo();
$('#emblems').innerHTML = ['stern', 'mond', 'hufeisen', 'herz', 'krone', 'klee'].map(s => `<span data-s="${s}">${Art.mono(s)}${Art.symbol(s)}</span>`).join('');
$('#reels').innerHTML = [1, 2, 3, 4, 5].map(() => '<button type="button" class="reel" aria-pressed="false"><canvas></canvas><em>Halten</em></button>').join('');
$('#fields').innerHTML = L.FIELDS.map(f => `<button type="button" class="field${f.symbol ? ' sym' : ''}" data-id="${f.id}"><span class="ico">${Art.fieldIcons(f)}</span><b></b></button>`).join('');
const reelEls = $$('.reel'), drawEls = $$('.draw'), fieldEls = $$('.field');

// ---------- Walzen ----------
const N = L.SYMBOLS.length, mod = i => ((i % N) + N) % N;
const reels = reelEls.map((el, i) => ({ el, cv: el.firstChild, pos: i, anim: null, v: 0, dirty: true }));
let sprites = null, spritePx = 0, size = 0;
async function layout() {
  const r = reelEls[0].getBoundingClientRect();
  if (!r.width) return;
  const dpr = Math.min(devicePixelRatio || 1, 3);
  for (const q of reels) { q.cv.width = Math.round(r.width * dpr); q.cv.height = Math.round(r.height * dpr); q.dirty = true; }
  size = Math.round(Math.min(r.width * .84, r.height * .6) * dpr);
  if (size === spritePx) return;
  const want = spritePx = size, made = await Promise.all(L.SYMBOLS.map(s => Art.raster(s, want)));
  if (want === spritePx) { sprites = made; for (const q of reels) q.dirty = true; }
}
function paint(q) {
  if (!sprites) return;
  q.dirty = false;
  const g = q.cv.getContext('2d'), w = q.cv.width, h = q.cv.height, step = Math.max(size * 1.14, Math.min(h * .54, size * 1.4));
  g.clearRect(0, 0, w, h);
  const ghosts = Math.abs(q.v) > .12 ? 3 : 1;
  for (let k = 0; k < ghosts; k++) {
    g.globalAlpha = ghosts === 1 ? 1 : .5;
    const p = q.pos + (k - (ghosts - 1) / 2) * Math.min(Math.abs(q.v), .5) * .45, c = Math.round(p);
    for (let i = c - 3; i <= c + 3; i++) {
      const s = sprites[mod(i)], y = h / 2 + (i - p) * step;
      if (y > -s.height && y < h + s.height) g.drawImage(s, (w - s.width) / 2, y - s.height / 2);
    }
  }
  g.globalAlpha = 1;
}
const settle = x => 1 + 1.7 * (x - 1) ** 3 + .7 * (x - 1) ** 2;   // Auslaufen mit kleinem Nachfedern
function spinReels(which, hand, now) {
  which.forEach((i, n) => {
    const q = reels[i], goal = L.SYMBOLS.indexOf(hand[i]), from = q.pos, turns = calm.matches ? 0 : 2 + n * .5 | 0;
    const dist = mod(Math.round(from) - goal) + N * turns + (from - Math.round(from));
    q.anim = { from, dist, goal, t0: now, len: calm.matches ? 120 + n * 60 : 620 + n * 170 };
  });
}
function moveReels(now) {
  let busy = false;
  reels.forEach((q, i) => {
    const a = q.anim;
    if (a) {
      const x = Math.min(1, Math.max(0, (now - a.t0) / a.len)), old = q.pos;
      if (x === 1) { q.pos = a.goal; q.v = 0; q.anim = null; sfx.stop(i); buzz(8); }
      else { q.pos = a.from - a.dist * settle(x); q.v = q.pos - old; busy = true; }
      q.dirty = true;
    }
    if (q.dirty) paint(q);
  });
  return busy;
}

// ---------- Spielstand ----------
// phase: play = Runde läuft, between = Rundenergebnis, over = Spielende
let S = null, opts = {}, paused = true, spinning = false, locked = false, lastSec = 0, token = 0;
const fresh = () => ({ v: 2, round: 1, total: 0, pts: 0, taken: {}, time: L.ROUND_SECONDS, hand: [], held: [0, 0, 0, 0, 0], draws: 0, phase: 'play', result: null });
const save = () => S && S.phase !== 'over' ? store.set('game', S) : store.del('game');
const saved = () => { const g = store.get('game', null); return g && g.v === 2 && (g.phase === 'between' ? g.result : g.hand?.length === 5) ? g : null; };

const say = t => { if ($('#msg').textContent !== t) $('#msg').textContent = t; };
// Full House oder fünf verschiedene gleich im ersten Dreh
const isFirst = f => !!f.first && S.draws === L.DRAWS;
function render() {
  const live = !spinning && !locked && !paused, target = L.target(S.round);
  $('#round').textContent = `Runde ${S.round}/${L.ROUNDS}`;
  $('#total b').textContent = num(S.total + S.pts);
  $('#goalText').textContent = `${num(S.pts)} / ${num(target)}`;
  $('#goal i').style.transform = `scaleX(${Math.min(1, S.pts / target)})`;
  $('#goal').classList.toggle('done', S.pts >= target);
  reelEls.forEach((el, i) => {
    el.setAttribute('aria-pressed', !!S.held[i]);
    el.setAttribute('aria-label', `Walze ${i + 1}: ${spinning ? 'dreht' : L.NAMES[S.hand[i]] || ''}`);
  });
  const all = S.held.every(Boolean);
  drawEls.forEach((el, i) => {
    const lit = L.DRAWS - S.draws <= i;            // zwei Tasten = zwei Mal nachdrehen
    el.disabled = !lit || !live || all;
    el.classList.toggle('wait', lit && el.disabled);
    el.setAttribute('aria-label', lit ? `Draw, noch ${S.draws} Mal` : 'Verbraucht');
  });
  L.FIELDS.forEach((f, i) => {
    const el = fieldEls[i], used = f.id in S.taken, can = live && opts[f.id], p = used ? S.taken[f.id] : can || L.scale(f.base, S.round);
    el.classList.toggle('used', used); el.classList.toggle('can', !!can);
    el.classList.toggle('hot', !!can && isFirst(f)); el.disabled = !can;
    el.lastChild.textContent = num(p);
    el.setAttribute('aria-label', `${f.name}, ${num(p)} Punkte${used ? ', belegt' : can ? ', wählbar' : ''}`);
  });
  $$('#emblems span').forEach(e => e.classList.toggle('on', e.dataset.s in S.taken));
  if (!live) return;
  const any = Object.keys(opts).length;
  const lucky = L.FIELDS.find(f => opts[f.id] && isFirst(f));
  say(lucky && !S.held.some(Boolean) ? `${lucky.id === 'full' ? 'Full House' : '5 verschiedene'} im ersten Dreh: +30 %` : !S.draws ? (any ? 'Wähle ein leuchtendes Feld' : 'Kein freies Feld passt')
    : all ? 'Alles gehalten: Feld wählen oder Walze lösen'
    : S.held.some(Boolean) ? `Draw dreht den Rest, noch ${S.draws} Mal`
    : any ? 'Walzen antippen zum Halten oder Feld wählen' : 'Walzen antippen zum Halten');
}
function clock() {
  const sec = Math.ceil(S.time), seg = Math.ceil(S.time / L.ROUND_SECONDS * 48);
  $('#segs i').style.clipPath = `inset(0 ${100 - seg / 48 * 100}% 0 0)`;
  if (sec !== lastSec) {
    if (sec <= 10 && sec > 0 && sec < lastSec) sfx.low();
    lastSec = sec; $('#secs').textContent = sec; $('#clock').classList.toggle('low', sec <= 10);
  }
}

function spin(which) {
  // Das Ergebnis steht sofort fest und wird gespeichert, die Animation zeigt es nur.
  for (const i of which) S.hand[i] = L.draw();
  opts = {}; spinning = true;
  spinReels(which, S.hand, performance.now());
  save(); say('Walzen drehen …'); render();
}
function newTurn() { S.next = false; locked = false; S.held = [0, 0, 0, 0, 0]; S.draws = L.DRAWS; spin([0, 1, 2, 3, 4]); }
// Fünf gleiche: Münzen springen durch die Kopfleiste, ohne Walzen, Tasten oder Felder zu verdecken.
function coins() {
  sfx.coins(); buzz([25, 40, 25, 40, 60]);
  const box = $('#coins');
  if (calm.matches || !box.animate) return;
  const w = box.clientWidth, h = box.clientHeight, size = Math.max(22, Math.min(42, h * .36));
  box.replaceChildren();
  for (let i = 0; i < 18; i++) {
    const c = document.createElement('i'), face = document.createElement('b');
    const px = size * (.75 + Math.random() * .45), top = Math.random() * h * .3, floor = h - px - 1, hops = 2 + i % 2;
    c.style.width = c.style.height = px + 'px'; face.innerHTML = Art.coin; c.append(face); box.append(c);
    const path = Array.from({ length: 25 }, (_, k) => {
      const t = k / 24, y = floor - Math.abs(Math.cos(t * Math.PI * hops)) * (floor - top) * (1 - t * .35);
      return { transform: `translate(${-px + (w + px * 2) * t}px,${y}px)` };
    });
    const time = { duration: 1300 + Math.random() * 500, delay: i * 65, fill: 'both' };
    c.animate(path, time).finished.then(() => c.remove(), () => {});
    face.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)' }, { transform: 'scaleX(1)' }], { duration: 380 + Math.random() * 200, iterations: 8 });
  }
}
function stopped() {
  spinning = false;
  opts = L.options(S.hand, S.taken, S.round, S.draws === L.DRAWS);
  if (S.hand.every(s => s === S.hand[0])) coins();
  else if (Object.keys(opts).length) sfx.can();
  render();
  if (!S.draws && !Object.keys(opts).length) finish('stuck');
}
function hold(i) {
  if (spinning || locked || paused || !S.draws) return;
  S.held[i] = S.held[i] ? 0 : 1; sfx.hold(S.held[i]); buzz(6); save(); render();
}
function again() {
  if (spinning || locked || paused || !S.draws || S.held.every(Boolean)) return;
  S.draws--; spin([0, 1, 2, 3, 4].filter(i => !S.held[i]));
}
async function pick(id) {
  if (spinning || locked || paused || !opts[id]) return;
  const p = opts[id], hadGoal = S.pts >= L.target(S.round), my = token;
  // next merkt sich: Zug ist gewertet. Auch nach Pause oder Neustart folgt dann ein neuer Dreh.
  S.taken[id] = p; S.pts += p; S.next = true; opts = {}; locked = true;
  const full = Object.keys(S.taken).length === L.FIELDS.length;
  const goal = !hadGoal && S.pts >= L.target(S.round);
  render(); goal ? sfx.goal() : sfx.score(); buzz(goal ? [30, 40, 60] : 20);
  say(goal ? `Ziel erreicht! ${num(L.bonus(S.round))} Bonus` : `${L.FIELDS.find(f => f.id === id).name}: ${num(p)} Punkte`);
  const pop = document.createElement('div'); pop.className = 'pop'; pop.textContent = '+' + num(p);
  $('#reels').append(pop); setTimeout(() => pop.remove(), 950);
  if (full) return finish('full');
  save();
  await wait(goal ? 900 : 550);
  if (my !== token || S.phase !== 'play' || paused || !S.next) return;
  newTurn();
}
async function finish(why) {
  if (S.phase !== 'play') return;
  const my = token, round = S.round, hit = S.pts >= L.target(round), bonus = hit ? L.bonus(round) : 0;
  S.total += S.pts + bonus;
  S.result = { why, round, pts: S.pts, bonus, target: L.target(round) };
  S.pts = 0; S.phase = 'between'; locked = true; opts = {};
  if (round === L.ROUNDS) {
    S.phase = 'over';
    S.entry = S.total ? Online.hold(cleanName(store.get('name', '')), S.total) : null;
  }
  save();
  reels.forEach(q => { if (q.anim) { q.pos = q.anim.goal; q.anim = null; q.v = 0; q.dirty = true; } });
  spinning = false;
  // Anzeige bleibt für den Moment auf dem Rundenstand stehen.
  fieldEls.forEach(el => { el.disabled = true; el.classList.remove('can'); });
  drawEls.forEach(el => { el.disabled = true; });
  say(why === 'time' ? 'Zeit abgelaufen' : why === 'full' ? 'Alle Felder belegt!' : 'Kein freies Feld passt, Runde vorbei');
  hit ? sfx.goal() : sfx.end(); buzz(120);
  await wait(1500);
  if (my === token) { paused = true; showResult(); }
}
function nextRound() {
  Object.assign(S, { round: S.round + 1, taken: {}, time: L.ROUND_SECONDS, phase: 'play', result: null, pts: 0 });
  begin(true);
}
function begin(turn) {
  token++; locked = false; paused = false; spinning = false; lastSec = 0;
  $('#screen').hidden = true; $('#game').inert = false;
  clock(); layout();
  if (turn || S.next) return newTurn();
  reels.forEach((q, i) => { q.pos = L.SYMBOLS.indexOf(S.hand[i]); q.anim = null; q.v = 0; q.dirty = true; });
  opts = {}; stopped();
}

// ---------- Menüs ----------
function panel(html, acts) {
  $('#panel').innerHTML = html;
  $('#screen').hidden = false; $('#screen').scrollTop = 0; $('#game').inert = true;
  for (const [id, fn] of Object.entries(acts)) { const b = document.getElementById(id); if (b) b.onclick = () => { wake(); fn(); }; }
  $('#panel .go')?.focus({ preventScroll: true });
}
const day = d => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
const table = (items, own) => `<ol class="rows top">${items.map((b, i) => `<li${own?.(b) ? ' class="me"' : ''}><span>${i + 1}.</span><span class="who">${esc(cleanName(b.n)) || 'Ohne Namen'}</span><small>${b.wait ? 'wartet' : day(b.d)}</small><b>${num(+b.s || 0)}</b></li>`).join('')}</ol>`;
// Eine Bestenliste für alle. Ohne Internet steht hier der letzte Stand plus die wartenden Ergebnisse.
async function board(n, mine) {
  const box = $('#board'), own = mine && (b => b.id ? b.id === mine.id : b.n === mine.name && b.s === mine.score);
  const old = Online.cached(n);
  box.innerHTML = old.length ? table(old, own) : '<p>Bestenliste wird geladen …</p>';
  let html, place = 0;
  try {
    await Online.flush();
    const top = await Online.top(10);
    if (mine) place = top.findIndex(own) + 1 || await Online.rank(mine.score);
    html = top.length ? table(top.slice(0, n), own) : '<p>Noch kein Eintrag. Hol dir den ersten Platz!</p>';
  } catch {
    const rest = Online.cached(n);
    html = (rest.length ? table(rest, own) : '') + `<p>Gerade keine Verbindung zur Bestenliste.${rest.some(b => b.wait) ? ' Wartende Ergebnisse werden automatisch hochgeladen.' : ''}</p>`;
  }
  if (box.isConnected) box.innerHTML = html;
  return place;
}
let installer = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (atMenu) menu(); });
addEventListener('appinstalled', () => { installer = null; if (atMenu) menu(); });
let atMenu = false;

function menu() {
  atMenu = true; paused = true; token++;
  Online.enter();   // Ergebnis mit Namen, das noch nicht eingetragen wurde
  const g = saved();
  panel(`${Art.logo()}<div class="show">${L.SYMBOLS.map(Art.symbol).join('')}</div>
    <p>Bilde mit den Walzen verschiedene Kombinationen. Vier Runden gegen die Uhr.</p>
    ${g ? `<button class="go" id="resume" type="button">Weiterspielen, Runde ${+g.round}</button><button class="alt" id="start" type="button">Neues Spiel</button>` : '<button class="go" id="start" type="button">Spiel starten</button>'}
    <div class="pair"><button class="alt" id="help" type="button">So geht’s</button><button class="alt" id="snd" type="button">${sound ? 'Ton ist an' : 'Ton ist aus'}</button></div>
    ${installer ? '<button class="alt" id="inst" type="button">Als App installieren</button>' : ''}
    <h2>Bestenliste</h2><div id="board"></div>`, {
    start() { atMenu = false; S = fresh(); begin(true); },
    resume() { atMenu = false; S = g; S.phase === 'between' ? (render(), clock(), showResult()) : begin(false); },
    help: () => help(menu),
    snd() { toggleSound(); menu(); },
    async inst() { const p = installer; installer = null; try { await p.prompt(); } catch {} menu(); },
  });
  board(5);
}
function toggleSound() { sound = !sound; store.set('sound', sound); wake(); sfx.hold(true); }
function help(back) {
  atMenu = false;
  const row = (f, t, p) => `<li><span class="ico">${Art.fieldIcons(f)}</span><span>${t}</span><b>${p}</b></li>`, by = id => L.FIELDS.find(f => f.id === id);
  panel(`<h1>So geht’s</h1><div class="help">
    <p>Die fünf Walzen drehen und stoppen von allein. Tippe auf Walzen, die du halten willst, und dann auf Draw. Du kannst zweimal nachdrehen.</p>
    <p>Passt eine freie Kombination, leuchtet ihr Feld. Tippe darauf, um die Punkte zu holen, auch schon nach dem ersten Dreh. Jedes Feld zählt einmal pro Runde.</p>
    <p>Die Runde endet, wenn die Zeit abläuft, alle Felder belegt sind oder nach dem letzten Draw kein freies Feld passt. Hebe dir Paar und Joker als Rettung auf.</p>
    <p>Erreichst du das Punkteziel, gibt es 20 % davon als Bonus. In jeder Runde steigen die Punkte um 20 %, die vierte und letzte zählt also am meisten.</p>
    <p>Full House und fünf verschiedene bringen 30 % mehr, wenn sie gleich im ersten Dreh liegen.</p>
    <p>Ohne Internet kannst du trotzdem spielen. Dein Ergebnis wird hochgeladen, sobald du wieder online bist und das Spiel offen ist.</p></div>
    <h2>Punkte in Runde 1</h2><div class="help"><ul class="rows">
    ${row(by('stern'), '3, 4 oder 5 gleiche', [3, 4, 5].map(n => num(L.SAME[n])).join('<br>'))}
    ${row(by('joker'), 'Passt immer', num(10000))}${row(by('paar'), 'Ein Paar', num(10000))}
    ${row(by('full'), 'Full House', num(40000))}${row(by('fuenfv'), '5 verschiedene', num(45000))}
    ${row(by('vier'), 'Vier gleiche', num(L.SAME[4]))}${row(by('fuenf'), 'Fünf gleiche', num(L.SAME[5]))}</ul></div>
    <button class="go" id="back" type="button">Zurück</button>`, { back });
}
function pause() {
  if (!S || paused || S.phase !== 'play') return;
  paused = true; pausedAt = performance.now(); save(); pauseMenu();
}
let pausedAt = 0;
function pauseMenu() {
  panel(`<h1>Pause</h1><p>Runde ${S.round} von ${L.ROUNDS}, noch ${Math.ceil(S.time)} Sekunden.</p>
    <button class="go" id="on" type="button">Weiter</button>
    <div class="pair"><button class="alt" id="help" type="button">So geht’s</button><button class="alt" id="snd" type="button">${sound ? 'Ton ist an' : 'Ton ist aus'}</button></div>
    <button class="alt" id="quit" type="button">Zum Menü</button>`, {
    on() {
      const d = performance.now() - pausedAt;
      reels.forEach(q => { if (q.anim) q.anim.t0 += d; });
      paused = false; $('#screen').hidden = true; $('#game').inert = false;
      S.next ? newTurn() : render();
    },
    help: () => help(pauseMenu), snd() { toggleSound(); pauseMenu(); }, quit: menu,
  });
}
function showResult() {
  const r = S.result, over = S.phase === 'over', hit = r.bonus > 0;
  const why = { time: 'Die Zeit ist abgelaufen.', stuck: 'Kein freies Feld hat mehr gepasst.', full: 'Du hast alle zwölf Felder belegt.' }[r.why];
  const rows = `<ul class="rows"><li><span>Punkte in Runde ${r.round}</span><b>${num(r.pts)}</b></li>
    <li><span>Ziel ${num(r.target)}</span><b>${hit ? '+' + num(r.bonus) + ' Bonus' : 'verfehlt'}</b></li>
    <li class="sum"><span>Gesamt</span><b>${num(S.total)}</b></li></ul>`;
  if (over) {
    const row = S.entry;
    panel(`${Art.logo()}<h1 id="place">Spiel beendet</h1><p>${why}</p>${rows}
      ${row ? `<label class="name" for="name">Dein Name für die Bestenliste<input id="name" type="text" maxlength="14" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Name eingeben" value="${esc(row.name)}"></label>
      <button class="go" id="send" type="button">Eintragen</button><p id="sent" role="status"></p>` : ''}
      <h2>Bestenliste</h2><div id="board"></div>
      <button class="${row ? 'alt' : 'go'}" id="start" type="button">Noch ein Spiel</button><button class="alt" id="quit" type="button">Zum Menü</button>`,
      { start() { Online.enter(); S = fresh(); begin(true); }, quit: menu });
    board(10);
    if (!row) return;
    const field = $('#name'), send = $('#send'), note = $('#sent');
    const hint = () => { note.textContent = row.name ? 'Name und Punkte sehen alle Mitspieler. Beim Verlassen wird automatisch eingetragen.' : 'Ohne Namen wird dein Ergebnis nicht eingetragen.'; };
    hint();
    field.oninput = () => { row.name = cleanName(field.value); store.set('name', row.name); Online.rename(row.name); hint(); };
    field.onkeydown = e => { if (e.key === 'Enter') field.blur(); };
    send.onclick = async () => {
      wake();
      if (!row.name) { note.textContent = 'Gib zuerst deinen Namen ein.'; field.focus(); return; }
      send.hidden = field.disabled = true; note.textContent = 'Wird eingetragen …';
      let bad = false;
      const heard = e => { if (e.detail.id === row.id) bad = e.detail.res === 'bad'; };
      addEventListener('score', heard);
      Online.enter();
      const place = await board(10, row);
      removeEventListener('score', heard);
      if (!note.isConnected) return;
      const waits = Online.cached(1e4).some(b => b.id === row.id);
      note.textContent = bad ? 'Der Eintrag wurde leider abgelehnt.' : waits ? 'Kein Internet. Dein Ergebnis wird automatisch hochgeladen, sobald du wieder online bist.' : 'Eingetragen!';
      if (place && !bad && !waits) $('#place').textContent = place === 1 ? 'Neuer Rekord!' : `Platz ${place}`;
    };
  } else {
    const n = r.round + 1;
    panel(`<h1>${hit ? 'Ziel erreicht!' : `Runde ${r.round} beendet`}</h1><p>${why}</p>${rows}
      <p>In Runde ${n} gibt es für jedes Feld 20 % mehr.${n === L.ROUNDS ? ' Es ist die letzte und wertvollste Runde.' : ''} Ziel: ${num(L.target(n))}.</p>
      <button class="go" id="next" type="button">Runde ${n} starten</button><button class="alt" id="quit" type="button">Zum Menü</button>`,
      { next: nextRound, quit: menu });
  }
}

// ---------- Eingaben ----------
// pointerdown reagiert sofort; click bleibt für Tastatur und Screenreader (detail 0).
const press = (el, fn) => {
  el.addEventListener('pointerdown', e => { if (e.button) return; wake(); fn(); });
  el.addEventListener('click', e => { if (!e.detail && !e.pointerType) fn(); });
};
reelEls.forEach((el, i) => press(el, () => hold(i)));
drawEls.forEach(el => el.addEventListener('click', () => { wake(); again(); }));
fieldEls.forEach(el => el.addEventListener('click', () => { wake(); pick(el.dataset.id); }));
$('#exit').addEventListener('click', pause);
addEventListener('keydown', e => {
  if (paused || e.repeat || e.ctrlKey || e.metaKey) return;
  if (e.key >= '1' && e.key <= '5') hold(e.key - 1);
  else if (e.key.toLowerCase() === 'd') again();
  else if (e.key === 'Escape') pause();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('pagehide', () => { if (S && !paused) save(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('#game')) e.preventDefault(); });
const watch = new ResizeObserver(() => layout()); watch.observe($('#reels'));

// ---------- Takt ----------
let prev = performance.now();
function frame(now) {
  const dt = Math.min(.25, (now - prev) / 1000); prev = now;
  if (S && !paused) {
    if (S.phase === 'play') { S.time = Math.max(0, S.time - dt); clock(); }
    const busy = moveReels(now);
    if (S.phase === 'play' && spinning && !busy) stopped();
    if (S.phase === 'play' && S.time === 0) finish('time');
  } else for (const q of reels) if (q.dirty) paint(q);
  requestAnimationFrame(frame);
}
// Nachträglich hochgeladene Ergebnisse gleich in der offenen Liste zeigen
addEventListener('score', () => { if (atMenu) setTimeout(() => { if (atMenu) board(5); }, 300); });
menu(); layout(); requestAnimationFrame(frame);

// ---------- Offline ----------
if ('serviceWorker' in navigator && isSecureContext) try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch {}
}
