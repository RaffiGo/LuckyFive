// Gemeinsame Bestenliste über Supabase. Ohne url und key bleibt sie ausgeschaltet.
// Der key ist der öffentliche "Publishable key". Niemals einen "Secret key" eintragen.
const Online = (() => {
  const CONFIG = { url: 'https://aqqdzixybojlneqabqmc.supabase.co', key: 'sb_publishable_44oDzsvYsFQwF2BsjRz-9w_aU-UBR2x' };
  const on = !!(CONFIG.url && CONFIG.key);
  const read = () => { try { const q = JSON.parse(localStorage.getItem('pickup.queue')); return Array.isArray(q) ? q : []; } catch { return []; } };
  const write = q => { try { localStorage.setItem('pickup.queue', JSON.stringify(q)); } catch {} };
  async function call(path, opt = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
    try {
      return await fetch(CONFIG.url + '/rest/v1/' + path, { ...opt, cache: 'no-store', signal: stop.signal,
        headers: { apikey: CONFIG.key, 'Content-Type': 'application/json', ...opt.headers } });
    } finally { clearTimeout(t); }
  }
  // ok = gespeichert (409: war schon da), bad = abgelehnt, later = nicht erreichbar
  async function post(row) {
    try {
      const r = await call('scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
      return r.ok || r.status === 409 ? 'ok' : r.status === 400 ? 'bad' : 'later';
    } catch { return 'later'; }
  }
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  // Erst auf dem Handy merken, dann senden: So geht ohne Internet nichts verloren.
  async function submit(name, score) {
    const row = { id: uuid(), name, score };
    write([...read(), row]);
    const res = await post(row);
    if (res !== 'later') write(read().filter(r => r.id !== row.id));
    return res;
  }
  let flushing = null;
  const flush = () => flushing ??= (async () => {
    for (const row of read()) {
      if (await post(row) === 'later') break;
      write(read().filter(r => r.id !== row.id));
    }
  })().finally(() => { flushing = null; });
  async function top(n = 10) {
    const r = await call(`scores?select=name,score,created_at&order=score.desc,created_at.asc&limit=${n}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).map(x => ({ n: x.name, s: +x.score, d: Date.parse(x.created_at) }));
  }
  if (on) addEventListener('online', flush);
  return { on, submit, flush, top };
})();
