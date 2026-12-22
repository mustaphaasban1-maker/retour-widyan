/**
 * FLOUSI — API dyal l'app jdida (GitHub Pages). Kat3ayet liha doPost ila kan fiha "api".
 * Ma katbeddel walo f l'app l9dima wla f raccourci dyal iPhone.
 * PIN: menu "💰 Flousi" > "4. PIN dyal l'app".
 */
function setAppPin() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('🔐 PIN dyal l\'app Flousi', 'Kteb PIN (4 7ta 8 ar9am). Ghir nta li ghat3rfo.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const pin = r.getResponseText().trim();
  if (!/^\d{4,8}$/.test(pin)) { ui.alert('PIN khasso ykon 4 7ta 8 ar9am'); return; }
  PropertiesService.getScriptProperties().setProperty('APP_PIN', pin);
  ui.alert('✅ PIN tsajjel.');
}

function apiOut_(b) {
  let out;
  try { out = api_(b); } catch (err) { out = { ok: false, err: String(err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function apiAuth_(pin) {
  const P = PropertiesService.getScriptProperties(), C = CacheService.getScriptCache();
  const fails = Number(C.get('fl_fails') || 0);
  if (fails >= 30) throw new Error('Bzzaf dyal l\'ghalat. Tsenna 15 d9i9a.');
  const real = P.getProperty('APP_PIN');
  if (!real) throw new Error('PIN mazal ma t7et. Menu 💰 Flousi > 4. PIN dyal l\'app');
  if (String(pin || '') !== real) { C.put('fl_fails', String(fails + 1), 900); throw new Error('PIN ghalat'); }
}

function api_(b) {
  apiAuth_(b.pin);
  const a = b.api, K = getToken_();
  if (a === 'login') return { ok: true };
  if (a === 'stats') return Object.assign({ ok: true }, apiStats_(b.month));
  if (a === 'list') return Object.assign({ ok: true }, apiList_(b));
  if (a === 'add') {
    const t = String(b.type || 'khraj');
    addEntry_({ type: t, amount: b.amount, category: b.cat, account: b.acc, label: b.label, note: b.note, date: b.date, goal: b.goal || '' });
    return Object.assign({ ok: true }, apiStats_());
  }
  if (a === 'transfer') { addTransfer(K, b.from, b.to, b.amount); return Object.assign({ ok: true }, apiStats_()); }
  if (a === 'adjust') { adjustBalance(K, b.acc, b.real); return Object.assign({ ok: true }, apiStats_()); }
  if (a === 'goal') { addToGoalOnly(K, b.name, b.amount); return Object.assign({ ok: true }, apiStats_()); }
  if (a === 'edit') { apiEdit_(b); return Object.assign({ ok: true }, apiStats_()); }
  if (a === 'del') { apiDel_(b); return Object.assign({ ok: true }, apiStats_()); }
  throw new Error('Action ma kaynach');
}

function apiCfg_() {
  return { categories: CFG.CATEGORIES, dkhalCats: CFG.DKHAL_CATS.filter(c => c !== 'Bdya'), accounts: CFG.ACCOUNTS,
    biz: Object.keys(CFG.BIZ).map(k => ({ k: k, cat: CFG.BIZ[k].cat, out: CFG.BIZ[k].out })) };
}

// Ar9am + fin mchaw flousi (chhar mkhtar w li 9blo) + 12 chhar
function apiStats_(monthKey) {
  const s = getStats(), tz = tz_();
  const m = sheet_(CFG.SH_MASARIF), n = Math.max(m.getLastRow() - 1, 0);
  const data = n ? m.getRange(2, 1, n, 7).getValues() : [];
  const biz = bizCats_(), now = new Date();
  const curKey = monthKey || Utilities.formatDate(now, tz, 'yyyy-MM');
  const [cy, cm] = curKey.split('-').map(Number);
  const prevKey = Utilities.formatDate(new Date(cy, cm - 2, 1), tz, 'yyyy-MM');
  const months = {};
  data.forEach(r => {
    if (!(r[0] instanceof Date)) return;
    if (biz.indexOf(r[2]) >= 0 || CFG.NEUTRAL.indexOf(r[2]) >= 0) return;
    const k = Utilities.formatDate(r[0], tz, 'yyyy-MM'), out = Number(r[3]) || 0, inn = Number(r[4]) || 0;
    const M = months[k] = months[k] || { out: 0, inn: 0, cats: {} };
    M.out += out; if (r[2] !== 'Bdya') M.inn += inn;
    if (out) M.cats[r[2]] = (M.cats[r[2]] || 0) + out;
  });
  const cur = months[curKey] || { out: 0, inn: 0, cats: {} }, prev = months[prevKey] || { out: 0, inn: 0, cats: {} };
  const cats = CFG.CATEGORIES.concat(Object.keys(cur.cats).filter(c => CFG.CATEGORIES.indexOf(c) < 0))
    .map(c => ({ cat: c, v: Math.round(cur.cats[c] || 0), prev: Math.round(prev.cats[c] || 0) }));
  const hist = [];
  for (let i = 11; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1), k = Utilities.formatDate(d, tz, 'yyyy-MM'), M = months[k] || { out: 0, inn: 0 };
    hist.push({ m: k, inn: Math.round(M.inn), out: Math.round(M.out), save: Math.round(M.inn - M.out) }); }
  return { s: s, month: curKey, mOut: Math.round(cur.out), mIn: Math.round(cur.inn), cats: cats, hist: hist, cfg: apiCfg_(),
    at: Utilities.formatDate(now, tz, 'dd/MM HH:mm') };
}

function sig_(r) { return [r[0] instanceof Date ? r[0].getTime() : String(r[0]), r[1], r[2], r[3], r[4], r[5]].join('|'); }

function apiList_(b) {
  const tz = tz_(), m = sheet_(CFG.SH_MASARIF), n = Math.max(m.getLastRow() - 1, 0);
  const data = n ? m.getRange(2, 1, n, 7).getValues() : [];
  const q = String(b.q || '').toLowerCase().trim(), mk = String(b.month || '');
  const out = [];
  for (let i = data.length - 1; i >= 0; i--) {
    const r = data[i]; if (!r[1] && !r[3] && !r[4]) continue;
    const d = r[0] instanceof Date ? r[0] : null, dk = d ? Utilities.formatDate(d, tz, 'yyyy-MM-dd') : '';
    if (mk && dk.slice(0, 7) !== mk) continue;
    if (q && (String(r[1]) + ' ' + r[2] + ' ' + r[5] + ' ' + r[6]).toLowerCase().indexOf(q) < 0) continue;
    out.push({ row: i + 2, sig: sig_(r), date: dk, label: String(r[1]), cat: String(r[2]), out: Number(r[3]) || 0, inn: Number(r[4]) || 0, acc: String(r[5]), note: String(r[6] || '') });
    if (out.length >= (b.limit || 400)) break;
  }
  return { rows: out };
}

function rowChecked_(b) {
  const m = sheet_(CFG.SH_MASARIF), row = Number(b.row);
  if (!(row >= 2 && row <= m.getLastRow())) throw new Error('Had str ma b9ach');
  const r = m.getRange(row, 1, 1, 7).getValues()[0];
  if (sig_(r) !== String(b.sig)) throw new Error('Had str tbeddel f sheet. Dir Refresh w 3awd.');
  if (r[2] === 'Bdya') throw new Error('Str dyal lbdya ma kaytbeddelch mn hna');
  return { m: m, row: row, r: r };
}

function apiEdit_(b) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const x = rowChecked_(b);
    if (x.r[2] === 'Transfer') throw new Error('Transfer ma kaytbeddelch, mse7o w 3awd');
    const amount = Number(String(b.amount).replace(',', '.'));
    if (!amount || amount <= 0) throw new Error('Kteb montant s7i7');
    if (CFG.ACCOUNTS.indexOf(b.acc) < 0) throw new Error('Khtar fin (Cash, CIH, Kast)');
    const isOut = !!(Number(x.r[3]) || 0);
    const p = String(b.date || '').split('-').map(Number);
    const d = p.length === 3 ? new Date(p[0], p[1] - 1, p[2]) : x.r[0];
    x.m.getRange(x.row, 1, 1, 7).setValues([[d, b.label || b.cat, b.cat || x.r[2], isOut ? amount : '', isOut ? '' : amount, b.acc, b.note || '']]);
    x.m.getRange(x.row, 1).setNumberFormat('dd/mm/yyyy');
  } finally { lock.releaseLock(); }
}

function apiDel_(b) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const x = rowChecked_(b);
    if (x.r[2] === 'Transfer') {               // transfer = jouj stour
      const lbl = x.r[1];
      const up = x.row > 2 ? x.m.getRange(x.row - 1, 1, 1, 7).getValues()[0] : null;
      const dn = x.row < x.m.getLastRow() ? x.m.getRange(x.row + 1, 1, 1, 7).getValues()[0] : null;
      if (dn && dn[2] === 'Transfer' && dn[1] === lbl) x.m.deleteRow(x.row + 1);
      x.m.deleteRow(x.row);
      if (up && up[2] === 'Transfer' && up[1] === lbl && !(dn && dn[2] === 'Transfer' && dn[1] === lbl)) x.m.deleteRow(x.row - 1);
    } else x.m.deleteRow(x.row);
  } finally { lock.releaseLock(); }
}
