// Gemeinsame Bestenliste über Supabase. Eine andere Rangliste gibt es nicht.
// Der key ist der öffentliche "Publishable key". Niemals einen "Secret key" eintragen.
const Online = (() => {
  const CONFIG = { url: 'https://aqqdzixybojlneqabqmc.supabase.co', key: 'sb_publishable_44oDzsvYsFQwF2BsjRz-9w_aU-UBR2x' };
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem('pickup.' + k)) ?? d; } catch { return d; } };
  const keep = (k, v) => { try { v == null ? localStorage.removeItem('pickup.' + k) : localStorage.setItem('pickup.' + k, JSON.stringify(v)); } catch {} };
  const list = k => { const v = load(k, []); return Array.isArray(v) ? v : []; };
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));

  async function call(path, opt = {}) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 8000);
    try {
      const r = await fetch(CONFIG.url + '/rest/v1/' + path, { ...opt, cache: 'no-store', signal: stop.signal,
        headers: { apikey: CONFIG.key, 'Content-Type': 'application/json', ...opt.headers } });
      return { ok: r.ok, status: r.status, range: r.headers.get('content-range'), text: await r.text() };
    } finally { clearTimeout(t); }
  }
  // ok = gespeichert (409: war schon da), bad = abgelehnt, later = nicht erreichbar
  async function post(row) {
    try {
      const r = await call('scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
      return r.ok || r.status === 409 ? 'ok' : r.status === 400 ? 'bad' : 'later';
    } catch { return 'later'; }
  }

  // Warteschlange: Jedes Ergebnis liegt zuerst auf dem Handy und wird von dort hochgeladen.
  const queue = () => list('queue');
  let running = null;
  const flush = () => running ??= (async () => {
    for (let row; (row = queue()[0]);) {
      const res = await post(row);
      if (res === 'later') return false;
      keep('queue', queue().filter(r => r.id !== row.id));
      dispatchEvent(new CustomEvent('score', { detail: { id: row.id, res } }));
    }
    return true;
  })().finally(() => { running = null; });

  // Ein beendetes Spiel wartet als "pending" auf den Namen. enter() reiht es zum Hochladen ein.
  const pending = () => load('pending', null);
  const hold = (name, score) => { const row = { id: uuid(), name, score }; keep('pending', row); return row; };
  const rename = name => { const p = pending(); if (p) keep('pending', { ...p, name }); };
  function enter() {
    const p = pending();
    if (!p?.name) return false;
    if (!queue().some(r => r.id === p.id)) keep('queue', [...queue(), p]);
    keep('pending', null);
    flush();
    return true;
  }

  const entry = x => ({ n: x.name, s: +x.score, d: Date.parse(x.created_at) });
  async function top(n = 10) {
    const r = await call(`scores?select=name,score,created_at&order=score.desc,created_at.asc&limit=${n}`);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const rows = JSON.parse(r.text).map(entry);
    keep('top', rows);
    return rows;
  }
  // Zuletzt geladene Liste plus eigene Ergebnisse, die noch aufs Hochladen warten.
  const cached = (n = 10) => [...list('top'), ...queue().map(r => ({ id: r.id, n: r.name, s: r.score, wait: true }))].sort((a, b) => b.s - a.s).slice(0, n);
  async function rank(score) {
    const r = await call(`scores?select=score&score=gt.${score}&limit=1`, { headers: { Prefer: 'count=exact' } });
    const total = +(r.range || '').split('/')[1];
    return r.ok && Number.isFinite(total) ? total + 1 : 0;
  }

  const retry = () => { if (queue().length && !document.hidden) flush(); };
  addEventListener('online', retry);
  document.addEventListener('visibilitychange', retry);
  setInterval(retry, 30000);
  return { flush, hold, rename, enter, top, cached, rank };
})();
