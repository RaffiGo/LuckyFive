{
const $ = id => document.getElementById(id);

// Tastennummern des C64
const KEY = { '\b': 15, '\n': 43, ' ': 59, '+': 11, '-': 12, '*': 28, ':': 40, ';': 41, '=': 42, ',': 53, '.': 54, '/': 55 };
'1234567890'.split('').forEach((c, i) => KEY[c] = i + 1);
'qwertyuiop'.split('').forEach((c, i) => KEY[c] = i + 17);
'asdfghjkl'.split('').forEach((c, i) => KEY[c] = i + 31);
'zxcvbnm'.split('').forEach((c, i) => KEY[c] = i + 46);
const SHIFT = 45;

// Was auf dem Bildschirm steht -> deutscher Hinweis und passende Tasten
const NEXT = [['Weiter', ' ']];
const SCREENS = [
  [/type your name/i, 'Gib deinen Namen ein und bestätige mit Enter.', []],
  [/team number of the team/i, 'Welchen Verein übernimmst du? Nummer und Enter. Mit 99 siehst du weitere Vereine.', [['Weitere Vereine', '99\n']]],
  [/type your level/i, 'Schwierigkeit wählen: 1 ist Anfänger, 7 ist Genie. Dann Enter.', []],
  [/TO -\s+TYPE -/, 'Hauptmenü. „Zum Spiel“ geht weiter zur nächsten Begegnung.', [['Zum Spiel', ' '],
    ['Spieler verkaufen', 'a'], ['Punktestand', 's'], ['Kredit aufnehmen', 'o'], ['Kredit tilgen', 'p'],
    ['Tabelle', 'd'], ['Schwierigkeit', 'l'], ['Namen ändern', 'c']]],
  [/player to be sold/i, 'Dein Kader: p = aufgestellt, i = verletzt. Nummer und Enter verkauft einen Spieler.', NEXT],
  [/player no\. to/i, 'Aufstellung: p = spielt mit, i = verletzt. Nummer und Enter, elf Spieler dürfen auf den Platz.', NEXT],
  [/type t to change team/i, 'Mannschaftswerte im Vergleich. Vor dem Anpfiff kannst du die Aufstellung ändern.', [['Weiter', ' '], ['Aufstellung ändern', 't']]],
  [/loan amount required/i, 'Wie viel Kredit möchtest du? Betrag und Enter.', []],
  [/amount you want to pay/i, 'Wie viel Kredit zahlst du zurück? Betrag und Enter.', []],
  [/\(y\/n\)/i, 'Ja oder Nein?', [['Ja', 'y\n'], ['Nein', 'n\n']]],
  [/do you accept/i, 'Nimmst du das Angebot an?', [['Ja', 'y\n'], ['Nein', 'n\n']]],
  [/final score/i, 'Schlusspfiff! Darunter stehen die Einnahmen aus dem Kartenverkauf.', NEXT],
  [/space bar/i, 'Mit „Weiter“ geht es zum nächsten Bild.', NEXT],
];
const MENU = SCREENS[3];
const IDLE = [null, 'Einen Moment, oder das Spiel läuft gerade. Mit „Tempo“ geht es schneller.', NEXT];

let c64, startState, running = false, speed = 1, last = 0, lag = 0;
let queue = [], held = null, wait = 0, atMenu = null, autoAt = 0, memorySave = null;

// ---------- Bildschirm ----------
const ctx2d = $('screen').getContext('2d');
const draw = () => ctx2d.putImageData(new ImageData(c64.pixels(), C64_W, C64_H), -16, -19);
function screenText() {
  let s = '';
  for (let i = 0; i < 1000; i++) {
    const v = c64.peek(1024 + i) & 127;
    s += v > 0 && v < 27 ? String.fromCharCode(96 + v) : v >= 32 && v < 64 || v > 64 && v < 91 ? String.fromCharCode(v) : ' ';
    if (i % 40 === 39) s += '\n';
  }
  return s;
}

// ---------- Tasten ----------
const button = (label, cls, fn) => {
  const b = document.createElement('button');
  b.textContent = label; b.className = cls; b.onclick = fn;
  return b;
};
function press(text) {
  if (!running) return;
  for (const ch of text) {
    const low = ch.toLowerCase();
    if (KEY[low] && queue.length < 40) queue.push({ k: KEY[low], shift: low !== ch, ch: low });
  }
}
// Das Original schreibt Bildschirme Zeichen für Zeichen und verschluckt Tasten, die vorher kommen.
// Darum gilt ein Bildschirm erst als fertig, wenn sich sein Text acht Bilder lang nicht ändert.
let text = '', still = 0, late = 0;
const settled = () => still >= 8;
function watchText() {
  const t = screenText();
  if (t === text) still++; else { text = t; still = 0; }
}
// Pro C64-Bild aufgerufen: jede Taste vier Bilder halten, vier Bilder Pause
function stepKeys() {
  if (wait > 0) { wait--; return; }
  if (held) { c64.key(held.k, false); if (held.shift) c64.key(SHIFT, false); held = null; wait = 3; return; }
  if (!queue.length || !settled() && late++ < 250) return;
  late = 0;
  // Das Original speichert auf Kassette und bliebe hier hängen: im Browser speichern, dem Spiel „n“ antworten
  if (queue[0].ch === '\n' && /(SAVE|RESTORE) GAME\s+Are you sure \(y\/n\)\?\s*y/i.test(text)) {
    atMenu = /RESTORE GAME/i.test(text) ? loadGame : saveGame;
    queue.unshift({ k: KEY['\b'] }, { k: KEY.n });
  }
  const next = queue.shift();
  if (next.shift) c64.key(SHIFT, true);
  c64.key(next.k, true);
  held = next; wait = 3;
}
let shown;
function refresh() {
  if (!settled()) return;
  const s = SCREENS.find(x => x[0].test(text)) || IDLE;
  if (atMenu && s === MENU && !held && !queue.length) { const act = atMenu; atMenu = null; act(); return; }
  if (s === shown) return;
  shown = s;
  $('hint').textContent = s[1];
  $('ctx').replaceChildren(...s[2].map(([label, keys], i) => button(label, i ? '' : 'main' + (s[2].length === 2 ? '' : ' wide'),
    () => press(keys))));
  if (s === SCREENS[0]) letters(true); else if (s === SCREENS[1]) letters(false);
}
function letters(on) { $('abc').hidden = !on; $('letters').setAttribute('aria-expanded', on); }

$('num').append(...'12345⌫67890'.split('').map(c => button(c, '', () => press(c === '⌫' ? '\b' : c))), button('Enter', 'main', () => press('\n')));
$('num').children[5].setAttribute('aria-label', 'Löschen');
$('abc').append(...'QWERTZUIOPASDFGHJKL.YXCVBNM-'.split('').map(c => button(c, '', () => press(c.toLowerCase()))));
{ const b = button('Leer', '', () => press(' ')); b.style.gridColumn = 'span 4'; $('abc').append(b); }

addEventListener('keydown', e => {
  if (!running || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('button,a')) return;
  const k = { Enter: '\n', Backspace: '\b' }[e.key] || e.key;
  if (k.length === 1 && KEY[k.toLowerCase()]) { press(k); e.preventDefault(); }
});
// Nach einem Klick gehört die Tastatur wieder dem C64
addEventListener('pointerup', () => setTimeout(() => document.activeElement?.blur()));

// ---------- Ton: der SID liefert auf Abruf fortlaufende Blöcke ----------
let audio, gain, soundOn = true, playAt = 0;
function startAudio() {
  try {
    audio ||= new AudioContext();
    gain ||= (g => { g.connect(audio.destination); g.gain.value = .7; return g; })(audio.createGain());
    audio.resume().catch(() => {});
  } catch { audio = null; }
}
function feedAudio() {
  if (!audio || audio.state !== 'running' || !soundOn) return;
  if (playAt < audio.currentTime) playAt = audio.currentTime + .03;
  while (playAt < audio.currentTime + .12) {
    const data = c64.audio(), b = audio.createBuffer(1, data.length, 44100), n = audio.createBufferSource();
    b.copyToChannel(data, 0); n.buffer = b; n.connect(gain); n.start(playAt); playAt += b.duration;
  }
}

// ---------- Spielstände ----------
const pipe = async (data, stream) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer());
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('football-manager', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('saves');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
async function store(mode, fn) {
  const d = await db();
  try {
    return await new Promise((ok, no) => {
      const t = d.transaction('saves', mode), r = fn(t.objectStore('saves'));
      t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error);
    });
  } finally { d.close(); }
}
const write = async (name, state) => { const z = await pipe(state, new CompressionStream('gzip')); await store('readwrite', s => s.put(z, name)); };
const read = async name => {
  try { const z = await store('readonly', s => s.get(name)); return z ? await pipe(z, new DecompressionStream('gzip')) : null; }
  catch { return null; }
};
async function saveGame() {
  if (!running) return;
  const state = memorySave = c64.save();
  try { await write('hand', state); toast('Spielstand gespeichert'); }
  catch { toast('Gespeichert, aber nur bis zum Schließen der Seite'); }
}
async function loadGame() {
  const state = memorySave || await read('hand');
  if (!state) return toast('Noch kein Spielstand gespeichert');
  begin(state); toast('Spielstand geladen');
}
function autosave() {
  if (running && !held && !queue.length) write('auto', c64.save()).catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (document.hidden) autosave(); });

let toastTimer;
function toast(text) {
  $('toast').textContent = text; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, 2500);
}

// ---------- Ablauf ----------
function begin(state) {
  c64.restore(state);
  Object.values(KEY).concat(SHIFT).forEach(k => c64.key(k, false));
  queue = []; held = null; wait = 0; atMenu = null; shown = null; text = ''; still = late = 0;
  running = true; lag = 0; autoAt = performance.now() + 15000;
  $('start').hidden = true;
}
function newGame() {
  begin(startState);
  // Der Zufall des Spiels hängt vom Zeitpunkt ab
  for (let i = Math.random() * 60; i > 0; i--) c64.run(20);
}
function frame(now) {
  requestAnimationFrame(frame);
  lag = Math.min(lag + now - last, 100); last = now;
  if (!running || lag < 20) return;
  while (lag >= 20) {
    lag -= 20;
    for (let i = 0; i < speed; i++) { stepKeys(); c64.run(20); watchText(); }
  }
  draw(); refresh(); feedAudio();
  if (now > autoAt) { autoAt = now + 15000; autosave(); }
}

$('letters').onclick = () => letters($('abc').hidden);
$('speed').onclick = () => { speed = speed === 4 ? 1 : speed * 2; $('speed').textContent = `Tempo ${speed}×`; };
$('sound').onclick = () => { soundOn = !soundOn; if (gain) gain.gain.value = soundOn ? .7 : 0; $('sound').textContent = soundOn ? 'Ton an' : 'Ton aus'; };
$('save').onclick = saveGame;
$('loadgame').onclick = loadGame;
let sure = 0;
$('new').onclick = () => {
  if (!running) return;
  if (Date.now() - sure > 3000) { sure = Date.now(); return toast('Zum Neubeginn noch einmal tippen'); }
  sure = 0; newGame();
};

(async () => {
  const bytes = id => Uint8Array.from(atob($(id).textContent.trim()), c => c.charCodeAt(0));
  try {
    c64 = await createC64(bytes('wasm'));
    startState = await pipe(bytes('snap'), new DecompressionStream('gzip'));
  } catch (e) {
    $('load').textContent = 'Der C64 konnte in diesem Browser nicht starten: ' + e.message;
    return;
  }
  const auto = await read('auto');
  $('load').textContent = auto ? 'Dein letztes Spiel ist noch da.' : 'Übernimm einen Verein der vierten Liga.';
  $('resume').hidden = !auto;
  $('fresh').hidden = false;
  if (auto) $('fresh').className = '';
  $('resume').onclick = () => { startAudio(); begin(auto); };
  $('fresh').onclick = () => { startAudio(); newGame(); };
  $('hint').textContent = 'Du bist Trainer und Manager: aufstellen, verkaufen, Kredite aufnehmen, aufsteigen.';
  last = performance.now();
  requestAnimationFrame(frame);
})();
}
