// Baut die spielbare Seite: node build.mjs <c64.wasm> <spiel.d64> <ziel.html>
// Startet die Diskette einmal bis „Type your name“ und bettet diesen Zustand ein,
// damit die Ladezeit der Diskettenstation im Browser entfällt.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const [wasmFile, diskFile, out] = process.argv.slice(2);
if (!out) { console.error('Aufruf: node build.mjs <c64.wasm> <spiel.d64> <ziel.html>'); process.exit(1); }
const here = f => new URL(f, import.meta.url);
const b64 = f => readFileSync(f).toString('base64');
const wasm = b64(wasmFile);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ path: here('c64.js').pathname });
const snapshot = await page.evaluate(async ({ wasm, disk }) => {
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const c = await createC64(bytes(wasm));
  const run = n => { for (let i = 0; i < n; i++) c.run(20); };
  const tap = (k, shift) => { if (shift) c.key(45, true); c.key(k, true); run(4); c.key(k, false); if (shift) c.key(45, false); run(4); };
  const text = () => Array.from({ length: 1000 }, (_, i) => { const v = c.peek(1024 + i) & 127; return v > 0 && v < 27 ? String.fromCharCode(96 + v) : v > 31 ? String.fromCharCode(v) : ' '; }).join('');
  const until = re => { for (let i = 0; i < 200; i++) { run(50); if (re.test(text())) return; } throw new Error('Nicht erreicht: ' + re + '\n' + text()); };
  c.insertDisk(bytes(disk));
  run(200);
  tap(39); tap(25); tap(31); tap(33); tap(2, true); tap(28); tap(2, true); tap(53); tap(8); tap(53); tap(1); tap(43); // LOAD"*",8,1
  until(/loading\s+ready/i);
  tap(20); tap(23); tap(51); tap(43); // RUN
  until(/press 1 to load/i);
  tap(1);
  until(/type your name/i);
  run(20);
  const s = c.save();
  let r = '';
  for (let i = 0; i < s.length; i += 9999) r += String.fromCharCode(...s.subarray(i, i + 9999));
  return btoa(r);
}, { wasm, disk: b64(diskFile) });
await browser.close();

const parts = {
  WASM: wasm,
  SNAPSHOT: gzipSync(Buffer.from(snapshot, 'base64'), { level: 9 }).toString('base64'),
  FONT500: b64(here('../fonts/saira-semi-condensed-latin-500-normal.woff2')),
  FONT700: b64(here('../fonts/saira-semi-condensed-latin-700-normal.woff2')),
  C64JS: readFileSync(here('c64.js'), 'utf8'),
  PLAYERJS: readFileSync(here('player.js'), 'utf8'),
};
writeFileSync(out, readFileSync(here('template.html'), 'utf8').replace(/%([A-Z0-9]+)%/g, (m, k) => parts[k] ?? m));
console.log('Fertig:', out);
