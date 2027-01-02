/**
 * COMMANDES WIDYAN LJANNA — backend dyal app "Commandes dyal lyouma"
 * Kay9ra GHIR (read-only) mn NEW SHEET: Orders (statuts) + Send (confirmées li ghadi ykhrjo).
 * Ma kaykteb walo f NEW SHEET.
 * PIN dyal staff kaytzad mn menu "🐝 Commandes" (ma kaybanch f sheet).
 */
const NEW_ID = '1RT2kmpfMj_6CFgKlU06SejwIzRq7JWNNK_lvSvhK3zk';
const CONF_RX = /confirm|changement d.?adresse/i;
// Agadir / COLIIX: staff (ghir hado) kayclickiw "Khrjat" mlli ysellmo l'colis
const SHIPPERS = ['ayoub', 'brahim'];
const SHIP_TAB = '📦 Agadir-COLIIX';
const SHIP_START = '2026-12-22';
const CMD_ID = '1QvdzwED3tMOij1hs8lHeh8jT2jjTHgnpwSbJb0olco0';

/* ---------------- Menu ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🐝 Commandes')
    .addItem('🔐 Zid / beddel PIN (staff)', 'pinAdd')
    .addItem('👑 Zid / beddel PIN Admin', 'pinAddAdmin')
    .addItem('🗑️ 7iyed PIN', 'pinRemove')
    .addItem('👥 Chkoun 3ndo PIN', 'pinList')
    .addSeparator()
    .addItem('🔔 Code dyal notifications (OneSignal)', 'osKeySet')
    .addToUi();
}
function pins_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PINS') || '{}'); }
  catch (e) { return {}; }
}
function savePins_(p) { PropertiesService.getScriptProperties().setProperty('PINS', JSON.stringify(p)); }
function pinName_(v) { return typeof v === 'string' ? v : (v && v.n) || ''; }
function pinIsAdmin_(v) { return !!(v && typeof v === 'object' && v.a); }
function setPin_(name, pin, admin) {
  name = String(name || '').trim(); pin = String(pin || '').trim();
  if (!name) throw new Error('Smiya khawya');
  if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN khasso ykon 4 7ta 8 ar9am');
  const all = pins_();
  if (all[pin] && pinName_(all[pin]).toLowerCase() !== name.toLowerCase()) throw new Error('Had PIN deja 3nd chi wa7ed akhor');
  Object.keys(all).forEach(k => { if (pinName_(all[k]).toLowerCase() === name.toLowerCase()) delete all[k]; });
  all[pin] = admin ? { n: name, a: 1 } : name;
  savePins_(all);
}
function delPin_(name) {
  const all = pins_(); let c = 0;
  Object.keys(all).forEach(k => { if (pinName_(all[k]).toLowerCase() === String(name).trim().toLowerCase()) { delete all[k]; c++; } });
  savePins_(all); return c;
}
function pinAdd() { pinPrompt_(false); }
function pinAddAdmin() { pinPrompt_(true); }
function pinPrompt_(admin) {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt(admin ? '👑 Smiya dyal l\'admin' : 'Smiya dyal staff', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK || !n.getResponseText().trim()) return;
  const p = ui.prompt('PIN (4 7ta 8 ar9am)', ui.ButtonSet.OK_CANCEL);
  if (p.getSelectedButton() !== ui.Button.OK) return;
  try { setPin_(n.getResponseText(), p.getResponseText(), admin); ui.alert('✅ PIN dyal ' + n.getResponseText().trim() + (admin ? ' (admin)' : '') + ' tzad.'); }
  catch (e) { ui.alert('⚠️ ' + e.message); }
}
function pinRemove() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt('Smiya li bghiti t7iyed lih PIN', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK) return;
  ui.alert(delPin_(n.getResponseText()) ? '✅ T7iyed.' : 'Ma l9itch had smiya.');
}
function pinList() {
  const v = Object.values(pins_());
  SpreadsheetApp.getUi().alert(v.length ? '👥 ' + v.map(x => pinName_(x) + (pinIsAdmin_(x) ? ' 👑' : '')).join(', ') : 'Mazal 7ta PIN.');
}

/* ---------------- API ---------------- */
function doGet(e) { return json_(handle_((e && e.parameter) || {})); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) { p = (e && e.parameter) || {}; }
  return json_(handle_(p));
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function handle_(p) {
  try {
    if (p.action === 'ping') return { ok: true };
    const u = checkPin_(String(p.pin || ''), p.d);
    if (u === null) return { ok: false, err: 'pin' };
    if (u === false) return { ok: false, err: 'locked' };
    if (p.action === 'login') return { ok: true, name: u.name, admin: u.admin };
    if (p.action === 'data') { if (p.fresh) CacheService.getScriptCache().remove('data'); return Object.assign({ ok: true, name: u.name, admin: u.admin, canShip: canShip_(u) }, data_()); }
    if (p.action === 'ship') { const r = shipSet_(u, String(p.sk || ''), p.on !== false && p.on !== 0); if (!r.ok) return r; return Object.assign({ ok: true, name: u.name, admin: u.admin, canShip: canShip_(u) }, data_()); }
    if (p.action === 'dwLogin') return dwLogin_(u);                               // app Data (relance)
    if (/^sv/.test(p.action || '')) return svHandle_(p, u);                       // 📞 app Suivi (ghir Zineb w admin)
    if (/^admin/.test(p.action || '') && !u.admin) return { ok: false, err: 'admin' };
    if (p.action === 'adminStaff') return { ok: true, staff: staff_() };
    if (p.action === 'adminAnalyse') { if (p.fresh) CacheService.getScriptCache().remove('analyse'); return Object.assign({ ok: true }, analyse_()); }
    if (p.action === 'adminPinSet') { setPin_(p.name, p.newPin, false); return { ok: true, msg: 'PIN dyal ' + p.name + ' tzad', staff: staff_() }; }
    if (p.action === 'adminPinDel') {
      if (Object.values(pins_()).some(v => pinIsAdmin_(v) && pinName_(v).toLowerCase() === String(p.name).toLowerCase()))
        return { ok: false, err: 'Admin ma kayt7iyedch mn l\'app' };
      delPin_(p.name); return { ok: true, msg: p.name + ' t7iyed', staff: staff_() };
    }
    return { ok: false, err: 'action' };
  } catch (err) {
    return { ok: false, err: String(err && err.message || err) };
  }
}
function staff_() { return Object.values(pins_()).map(v => ({ n: pinName_(v), a: pinIsAdmin_(v) })); }

// 9fel dyal PIN:
//  - Telephone li deja dkhel b PIN s7i7 (d) 3ndo 9fel bo7do: ghalat dyal wa7ed akhor ma kaysedd 3lih walo.
//  - Li ma m3roufinch: 40 PIN ghalat MKHTALFIN (nafs PIN m3awed katt7seb mra wa7da) -> msdoud 15 d9i9a.
function devs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('DEVS') || '{}'); } catch (e) { return {}; } }
function checkPin_(pin, dev) {
  if (!pin) return null;
  dev = /^[0-9a-f]{32}$/.test(String(dev || '')) ? String(dev) : '';
  const cache = CacheService.getScriptCache(), D = devs_(), known = !!(dev && D[dev]);
  const key = known ? 'pf_' + dev : 'pf', max = known ? 20 : 40;
  let bad = []; try { bad = JSON.parse(cache.get(key) || '[]'); } catch (e) {}
  if (bad.length >= max) return false;
  const v = pins_()[pin];
  if (!v) { if (bad.indexOf(pin) < 0) cache.put(key, JSON.stringify(bad.concat(pin)), 900); return null; }
  if (dev && !known) {
    D[dev] = Date.now(); const k = Object.keys(D).sort((a, b) => D[b] - D[a]).slice(0, 60), N = {}; k.forEach(x => { N[x] = D[x]; });
    PropertiesService.getScriptProperties().setProperty('DEVS', JSON.stringify(N));
  }
  return { name: pinName_(v), admin: pinIsAdmin_(v) };
}

/* ---------------- Data ---------------- */
// "باقة اليسر" -> Pack lyousser ; "باقة اليسر الجديدة" -> Pack lyousser ljadida ; lba9i kima howa
function packKey_(prod) {
  const s = String(prod || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
  // Ghir pack wa7d bla 7ta taghyir. "2 باقات اليسر" katb9a f taghyir.
  if (s === 'باقة اليسر') return { std: true, k: 'Pack lyousser' };
  if (s === 'باقة اليسر الجديدة') return { std: true, k: 'Pack lyousser ljadida' };
  return { std: false, k: s };
}
function statusGroup_(st) {
  const s = String(st || '').trim();
  if (!s) return 'Jdida';
  if (CONF_RX.test(s)) return 'Confirmé';
  if (/pas de r/i.test(s)) return 'Pas de réponse';
  if (/report|réport/i.test(s)) return 'Reporté';
  if (/annul/i.test(s)) return 'Annulé';
  if (/double/i.test(s)) return 'Double';
  if (/fake|faux/i.test(s)) return 'Fake';
  return s;
}


function shipKey_(ph, prod) {
  const raw = String(ph || '').replace(/\D/g, '').slice(-9) + '|' + cleanTx_(prod);
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, raw).map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('').slice(0, 14);
}
function shipSheet_() {
  const ss = SpreadsheetApp.openById(CMD_ID); let sh = ss.getSheetByName(SHIP_TAB);
  if (!sh) { sh = ss.insertSheet(SHIP_TAB, 0); sh.getRange(1, 1, 1, 7).setValues([['Khrjat', 'Chkoun', 'Tari9a', 'Client', 'Ville', 'Produit', 'Key']]).setFontWeight('bold').setBackground('#0D2A4A').setFontColor('#F2A541');
    sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm'); sh.hideColumns(7); }
  return sh;
}
function shipped_() {
  const sh = SpreadsheetApp.openById(CMD_ID).getSheetByName(SHIP_TAB), out = {};
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 7).getValues().forEach(r => { if (r[6]) out[String(r[6])] = { at: r[0], by: r[1], kind: r[2], c: r[3], v: r[4], p: r[5] }; });
  return out;
}
function canShip_(u) { return !!u && (u.admin || SHIPPERS.indexOf(String(u.name || '').trim().toLowerCase()) >= 0); }
function shipSet_(u, sk, on) {
  if (!canShip_(u)) return { ok: false, err: 'Ghir Ayoub w Brahim y9dro ydiro hadi' };
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = shipSheet_();
    if (on) {
      if (shipped_()[sk]) return { ok: true };
      CacheService.getScriptCache().remove('data');
      const x = (data_().going || []).find(g => g.sk === sk);
      if (!x) return { ok: false, err: 'Ma l9itch had l\'commande' };
      sh.appendRow([new Date(), u.name, x.kind, x.name, x.city, x.prod, sk]);
    } else {
      const n = sh.getLastRow(); if (n >= 2) { const v = sh.getRange(2, 7, n - 1, 1).getValues();
        for (let i = v.length - 1; i >= 0; i--) if (String(v[i][0]) === sk) sh.deleteRow(i + 2); }
    }
    CacheService.getScriptCache().remove('data');
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function data_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('data');
  if (hit) return JSON.parse(hit);

  const ss = SpreadsheetApp.openById(NEW_ID);
  const tz = 'Africa/Casablanca';
  // Orders
  const o = ss.getSheetByName('Orders');
  const ol = o.getLastRow();
  const ov = ol > 1 ? o.getRange(2, 1, ol - 1, 10).getValues() : [];
  const counts = {}; const going = [];
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const SH = shipped_();
  // Digylog: kol star b tarikh dyalo (tarikh dyal ticket). Kanrbto kol commande f Send/Orders b star wa7d f Digylog:
  // nafs téléphone + tarikh dyal ticket ma9bel mn tarikh dyal l'commande + (ila kaynin bzzaf) nafs l'produit.
  // B7al haka client li 3ndo commande 9dima f triq w dar commande jdida, ma kaytkhltouch.
  const ymdOf = s => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; };
  const yest = Utilities.formatDate(new Date(Date.now() - 864e5), tz, 'yyyy-MM-dd');
  const dg = ss.getSheetByName('Digylog');
  const dl = dg.getLastRow();
  const dv = dl > 1 ? dg.getRange(2, 1, dl - 1, 12).getValues() : [];
  const DGL = {}, USED = {}, NOC = {};   // NOC = tannulat / treportat f Send
  { let cur = ''; dv.forEach((r, i) => {
    const y = !r[4] ? ymdOf(r[0]) : ''; if (y) { cur = y; return; }
    if (!r[4]) return;
    const trk = String(r[11] || '').trim();
    (DGL[phKey_(r[4])] = DGL[phKey_(r[4])] || []).push({ i: i, ymd: cur, k: String(r[10] || '').trim(), s: /^S[A-Z0-9]{8}$/i.test(trk),
      p: cleanTx_(r[1]), raw: String(r[1] || ''), col: /coliix/i.test(String(r[8]) + ' ' + String(r[10]) + ' ' + trk), ag: /agadir/i.test(String(r[9])) });
  }); }
  const dgFor_ = (x, minYmd) => { const L = x.ph && DGL[x.ph]; if (!L) return null;
    const c = L.filter(d => !USED[d.i] && (!d.ymd || d.ymd >= minYmd)); if (!c.length) return null;
    const pr = cleanTx_(x.prod), mt = c.filter(d => d.p === pr), d = mt.length ? mt[mt.length - 1] : c[c.length - 1]; USED[d.i] = 1; return d; };   // l'jdid machi l9dim
  const goneD_ = d => /livr|annul|retour/i.test(d.k) || (d.s && !!d.k && !/r[ée]ception au network/i.test(d.k));   // ramasseur ddaha / final
  const link_ = (x, d) => {                                       // x deja f Digylog (ticket)
    if (d.s && /r[ée]ception au network/i.test(d.k)) x.tk = true;
    if (!x.kind && (d.col || d.ag)) { x.kind = d.ag ? 'Agadir' : 'COLIIX'; x.sk = shipKey_(x.ph, d.raw); if (d.ag) x.ag = true; }
    if (d.ymd && d.ymd < today) { x.late = true; x.day = d.ymd.slice(8) + '/' + d.ymd.slice(5, 7); }
  };
  // Commandes li deja f Send (Mariam katnsakhhom mn Orders) -> ma kat7sebch jouj mrat
  const sdx = ss.getSheetByName('Send'), sdl = sdx.getLastRow(), SENDK = {};
  (sdl > 5 ? sdx.getRange(6, 1, sdl - 5, 6).getValues() : []).forEach(r => { if (r[5]) SENDK[phKey_(r[5]) + '|' + cleanTx_(r[3])] = 1; });
  let day = '';
  ov.forEach(r => {
    const a = String(r[0] || '');
    const dm = a.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (dm && !r[5]) { day = dm[1]; return; }
    if (!r[5] && !r[2]) return;                 // str khawi
    const g = statusGroup_(r[8]);
    counts[g] = (counts[g] || 0) + 1;
    if (g !== 'Confirmé') return;
    if (SENDK[phKey_(r[5]) + '|' + cleanTx_(r[3])]) { counts[g]--; return; }
    const x = row_(r, 'Orders', day), d = dgFor_(x, ymdOf(day) || yest);
    if ((x.sk && SH[x.sk]) || (d && goneD_(d))) { counts[g]--; return; }
    if (d) link_(x, d);
    if (x.sk && SH[x.sk]) { counts[g]--; return; }
    going.push(x);
  });
  // Send (confirmées; katb9a fiha tal 12 dlil wakha tkhrej ticket)
  const sd = ss.getSheetByName('Send');
  const sl = sd.getLastRow();
  const sv = sl > 5 ? sd.getRange(6, 1, sl - 5, 13).getValues() : [];
  sv.forEach(r => {
    if (!r[2] && !r[3] && !r[5]) return;
    // ila Mariam beddlat statut f Send (Annulé, Reporté...) -> ma kat7sebch f li ghadi ykhrjo
    const g = String(r[8] || '').trim() ? statusGroup_(r[8]) : 'Confirmé';
    counts[g] = (counts[g] || 0) + 1;
    if (g !== 'Confirmé') { NOC[phKey_(r[5])] = 1; return; }
    const dd = r[10] instanceof Date ? r[10] : (String(r[10] || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/) ? new Date(RegExp.$3, RegExp.$2 - 1, RegExp.$1) : null);
    const x = row_(r, 'Send', dd ? Utilities.formatDate(dd, tz, 'dd/MM') : '');
    x.late = !!(dd && Utilities.formatDate(dd, tz, 'yyyy-MM-dd') < today);
    const d = dgFor_(x, dd ? Utilities.formatDate(dd, tz, 'yyyy-MM-dd') : today);   // Send = commandes dyal lyouma (katkhwa m3a 12)
    if ((x.sk && SH[x.sk]) || (d && goneD_(d))) { counts[g]--; return; }
    if (d) link_(x, d);
    if (x.sk && SH[x.sk]) { counts[g]--; return; }
    going.push(x);
  });
  // Digylog bo7dha (machi f Send/Orders): ticket wajed w mazal f magasin, wla Agadir / COLIIX li mazal ma tclickach "Khrjat"
  let dday = '', dymd = '';
  dv.forEach((r, i) => {
    const y = !r[4] ? ymdOf(r[0]) : ''; if (y) { dymd = y; dday = y.slice(8) + '/' + y.slice(5, 7); return; }
    if (!r[4] || USED[i]) return;
    const kk = String(r[10] || '').trim(), jj = String(r[9] || '');
    const trk = String(r[11] || '').trim();
    const base = { name: String(r[3] || '').trim(), city: String(r[6] || '').trim(), prod: String(r[1] || '').trim(),
      note: String(r[8] || '').trim(), src: 'Digylog', day: dday, qty: Number(r[2]) || 1, late: !!dymd && dymd < today };
    if (!/^S[A-Z0-9]{8}$/i.test(trk)) {
      // Agadir / COLIIX (bla tracking dyal Digylog): katb9a 7ta Ayoub wla Brahim yclicki "Khrjat"
      const kind = /agadir/i.test(jj) ? 'Agadir' : /coliix/i.test(String(r[8]) + ' ' + kk + ' ' + trk) ? 'COLIIX' : '';
      if (!dymd || dymd < SHIP_START || /livr|annul|retour/i.test(kk)) return;
      const sk = shipKey_(r[4], r[1]); if (SH[sk]) return;
      if (!kind) {   // bla ticket (tconfirmat m3ttla, Send khwat f 12 dlil): tb9a tban 7ta ytsawb liha ticket
        if (trk || kk || NOC[phKey_(r[4])] || /annul|retour|relanc/i.test(jj)) return;
        counts['Confirmé'] = (counts['Confirmé'] || 0) + 1;
        going.push(Object.assign(base, { st: jj, ag: false, nt: true }));
        return;
      }
      counts['Confirmé'] = (counts['Confirmé'] || 0) + 1;
      going.push(Object.assign(base, { st: jj, ag: kind === 'Agadir', kind: kind, sk: sk }));
      return;
    }
    // ticket wajed w mazal ma tscanach ("réception au network")
    if (!/r[ée]ception au network/i.test(kk)) return;
    counts['Confirmé'] = (counts['Confirmé'] || 0) + 1;
    going.push(Object.assign(base, { st: kk, ag: false, tk: true }));
  });
  // Produits (Agadir bo7dha)
  const build = list => {
    const packs = {}; const custom = [];
    list.forEach(x => {
      const k = packKey_(x.prod);
      if (k.std) { const q = (x.qty || 1) * (k.m || 1); const P = packs[k.k] = packs[k.k] || { n: 0, late: 0 }; P.n += q; if (x.late) P.late += q; }
      else custom.push({ p: k.k, c: x.name, v: x.city, n: x.note, qty: x.qty, late: !!x.late, day: x.day, mod: !!x.mod, ts: x.ts || 0, since: x.since || '' });
    });
    return { packs: Object.keys(packs).map(k => ({ k: k, n: packs[k].n, late: packs[k].late })).sort((a, b) => b.n - a.n),
      custom: custom.sort((a, b) => (b.ts || 0) - (a.ts || 0)), n: list.length };   // jdid l'fou9
  };
  // commandes li tbeddlo lyouma (b téléphone, ma kaytseftch l app)
  const goPh = {}; going.forEach(x => { if (x.ph) goPh[x.ph] = 1; });
  const EVT = events_().filter(e => e.t !== 'mod' || goPh[e.ph]), modPh = {};   // tbeddlat w khrjat -> ma tb9ach tban
  EVT.filter(e => e.t === 'mod').forEach(e => { modPh[e.ph] = 1; });
  let TR = {}; try { TR = JSON.parse(PropertiesService.getScriptProperties().getProperty('TRACK') || '{}'); } catch (e) {}
  going.forEach(x => { if (x.ph && modPh[x.ph]) x.mod = true;
    const f = x.ph && TR[x.ph] && TR[x.ph].f; if (f) { x.ts = f; x.since = Utilities.formatDate(new Date(f), tz, 'dd/MM HH:mm'); }
    delete x.ph; });
  const main = build(going.filter(x => !x.ag)), ag = build(going.filter(x => x.ag));
  const res = {
    at: Utilities.formatDate(new Date(), tz, 'HH:mm'),
    counts: counts,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    late: going.filter(x => x.late).length,
    packs: main.packs, custom: main.custom, agadir: ag,
    shipToday: Object.keys(SH).filter(k => SH[k].at instanceof Date && Utilities.formatDate(SH[k].at, tz, 'yyyy-MM-dd') === today)
      .map(k => ({ sk: k, at: Utilities.formatDate(SH[k].at, tz, 'HH:mm'), by: String(SH[k].by), kind: String(SH[k].kind), c: String(SH[k].c), v: String(SH[k].v), p: String(SH[k].p) })).reverse(),
    events: EVT.map(e => ({ t: e.t, at: e.at, c: e.c, v: e.v, old: e.old, nw: e.nw })).reverse(),
    going: going.sort((a, b) => ((b.ag ? 2 : 0) + (b.late ? 1 : 0)) - ((a.ag ? 2 : 0) + (a.late ? 1 : 0)))
  };
  cache.put('data', JSON.stringify(res), 20);
  return res;
}
function row_(r, src, day) {
  const qty = Number(r[12]) || 1;
  return { name: String(r[2] || '').trim(), city: String(r[6] || '').trim(), prod: String(r[3] || '').trim(),
    note: String(r[1] || '').trim(), st: String(r[8] || '').trim(), src: src, day: day, qty: src === 'Send' ? qty : 1,
    ag: /agadir/i.test(String(r[8] || '')), ph: phKey_(r[5]),
    kind: /agadir/i.test(String(r[8] || '')) ? 'Agadir' : /coliix/i.test(String(r[1] || '') + ' ' + String(r[8] || '')) ? 'COLIIX' : '',
    sk: (/agadir/i.test(String(r[8] || '')) || /coliix/i.test(String(r[1] || '') + ' ' + String(r[8] || ''))) ? shipKey_(r[5], r[3]) : '' };
}


/* ---------------- 🔔 Notifications: kol commande confirmée jdida ---------------- */
const OS_APP = '65f171bb-c916-4640-8a65-f43bba36e831';
function osKeySet() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('🔔 OneSignal', 'Colli "App API Key" mn OneSignal (Settings > API keys & IDs).', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const k = r.getResponseText().trim();
  if (!k) return;
  PropertiesService.getScriptProperties().setProperty('OS_KEY', k);
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'notifyTaghyir') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('notifyTaghyir').timeBased().everyMinutes(1).create();
  notifyTaghyir();
  ui.alert('✅ Notifications khddamin. Kol d9i9a kanchoufo commandes confirmées jdad.');
}
function confirmedNow_() {
  const ss = SpreadsheetApp.openById(NEW_ID), out = [];
  const o = ss.getSheetByName('Orders'), ol = o.getLastRow();
  (ol > 1 ? o.getRange(2, 1, ol - 1, 10).getValues() : []).forEach(r => {
    if (!r[5] || statusGroup_(r[8]) !== 'Confirmé') return;
    out.push({ src: 'O', ph: r[5], p: r[3], c: r[2], v: r[6], ag: /agadir/i.test(String(r[8])) });
  });
  const sd = ss.getSheetByName('Send'), sl = sd.getLastRow();
  (sl > 5 ? sd.getRange(6, 1, sl - 5, 13).getValues() : []).forEach(r => {
    if (!r[5]) return;
    const st = String(r[8] || '').trim();
    if (st && statusGroup_(st) !== 'Confirmé') return;
    out.push({ src: 'S', ph: r[5], p: r[3], c: r[2], v: r[6], ag: /agadir/i.test(st), q: Number(r[12]) || 1 });
  });
  const sk = {}; out.forEach(x => { if (x.src === 'S') sk[phKey_(x.ph) + '|' + cleanTx_(x.p)] = 1; });
  return out.filter(x => x.src === 'S' || !sk[phKey_(x.ph) + '|' + cleanTx_(x.p)]).map(x => Object.assign(x, { std: packKey_(x.p).std,
    key: String(x.ph).replace(/\D/g, '') + '|' + String(x.p).replace(/\s+/g, ' ').trim() }));
}
// Kol d9i9a (trigger): commande confirmée jdida / tbeddlat / tannulat -> notification + log l app
const phKey_ = ph => String(ph || '').replace(/\D/g, '').slice(-9);
const cleanTx_ = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
function events_() {                                          // tbeddlat / tannulat lyouma
  const tz = 'Africa/Casablanca', today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  let ev = []; try { ev = JSON.parse(PropertiesService.getScriptProperties().getProperty('EVENTS') || '[]'); } catch (e) {}
  return ev.filter(x => x.day === today);
}
// Telephones dyal app Suivi (tag suivi) ma kaywesselhomch notifications dyal Commandes
function osSend_(key, head, body) {
  if (PropertiesService.getScriptProperties().getProperty('SV_SUBS')) {
    if (osPost_(key, { filters: [{ field: 'tag', key: 'suivi', relation: 'not_exists' }] }, head, body, 'commandes', 'OS_LAST')) return true;
  }
  return osPost_(key, { included_segments: ['Total Users'] }, head, body, 'commandes', 'OS_LAST');
}
function osPost_(key, target, head, body, page, log) {
  const res = UrlFetchApp.fetch('https://api.onesignal.com/notifications?c=push', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Key ' + key },
    payload: JSON.stringify(Object.assign({
      app_id: OS_APP, target_channel: 'push',
      headings: { en: head }, contents: { en: body },
      url: 'https://mustaphaasban1-maker.github.io/retour-widyan/' + page + '/'
    }, target))
  });
  // OneSignal kayjaweb 200 7ta ila ma sift walo -> kanchoufou "errors" w kan7fdou akhir natija
  let j = {}; try { j = JSON.parse(res.getContentText() || '{}'); } catch (e) {}
  const okk = res.getResponseCode() < 300 && j.id && !(j.errors && j.errors.length);
  if (!okk) console.error('OneSignal ma sifetch: ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
  PropertiesService.getScriptProperties().setProperty(log, JSON.stringify({ at: new Date().toISOString(), ok: !!okk, code: res.getResponseCode(), id: j.id || '', err: j.errors || null }));
  return okk;
}
// smiya b9at notifyTaghyir bach trigger l9dim ykhdem
function notifyTaghyir() {
  try { svNotif_(); } catch (e) { console.error('svNotif: ' + e); }         // app Suivi: ay ghalat hna ma kaywe9efch Commandes
  const key = PropertiesService.getScriptProperties().getProperty('OS_KEY'); if (!key) return;
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    const P = PropertiesService.getScriptProperties(), tz = 'Africa/Casablanca';
    const now = Date.now(), day = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd'), hm = Utilities.formatDate(new Date(), tz, 'HH:mm');
    let T = {}; const raw = P.getProperty('TRACK'); const first = !raw;
    if (raw) try { T = JSON.parse(raw); } catch (e) {}
    let EV = []; try { EV = JSON.parse(P.getProperty('EVENTS') || '[]'); } catch (e) {}
    // commandes confirmées daba, b téléphone
    const cur = {};
    confirmedNow_().forEach(x => { const k = phKey_(x.ph); if (!k) return;
      const C = cur[k] = cur[k] || { p: [], c: cleanTx_(x.c), v: cleanTx_(x.v), ag: x.ag, std: true };
      C.p.push(cleanTx_(x.p)); C.std = C.std && x.std; });
    Object.values(cur).forEach(C => { C.p = [...new Set(C.p)].sort().join(' | '); });   // nafs l'produit jouj mrat (Orders+Send) = commande wa7da
    const fresh = [], mods = [], gone = [];
    Object.keys(cur).forEach(k => {
      const C = cur[k], O = T[k];
      if (!O) fresh.push(C);
      // f 10 d9aye9 lowla mn l'confirmation, tbdil f l'produit = l'bent mazal katkteb taghyir (machi tbdil)
      else if (O.p !== C.p && !(O.f && now - O.f < 10 * 60000)) mods.push({ k: k, c: C.c, v: C.v, old: O.p, nw: C.p });
      T[k] = { p: C.p, c: C.c, v: C.v, t: now, f: O ? O.f : now };   // f = awel mra dkhlat l app (l9dam bla tarikh)
    });
    Object.keys(T).forEach(k => { if (!cur[k]) gone.push(k); });
    // li ghabo: wach tannulaw wla khrjou (Digylog)?
    const cancelled = [];
    if (gone.length) {
      // Kanchoufo kol commande li ghabt: wach khrjat (Digylog) wla tannulat. Client y9der ykoun 3ndo commandes 9dam
      // (annulé wla khrjat) b nafs l'raqm -> kanchertou nafs l'produit, w Digylog (khrjat) dima ghaleb 3la annulé.
      const ss = SpreadsheetApp.openById(NEW_ID), st = {};
      const prods = k => String(T[k].p || '').split(' | ').filter(String);
      const same = (k, pr) => prods(k).indexOf(cleanTx_(pr)) >= 0;
      const recent = v => { const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})/); if (!m) return false;
        const d = new Date(new Date().getFullYear(), Number(m[2]) - 1, Number(m[1])); if (d > new Date(now + 864e5)) d.setFullYear(d.getFullYear() - 1);
        return now - d.getTime() < 3 * 864e5; };
      const scan = (sh, r0, nc, phc, fn) => { const l = sh.getLastRow(); if (l < r0) return;
        const from = Math.max(r0, l - 600); sh.getRange(from, 1, l - from + 1, nc).getValues().forEach(r => { const k = phKey_(r[phc]); if (k && gone.indexOf(k) >= 0) fn(k, r); }); };
      const mark = (k, f) => { (st[k] = st[k] || {})[f] = true; };
      scan(ss.getSheetByName('Digylog'), 2, 13, 4, (k, r) => { if (same(k, r[1]) || recent(r[12])) mark(k, 'out'); });
      scan(ss.getSheetByName('Annulé'), 2, 10, 5, (k, r) => { if (same(k, r[3])) mark(k, 'ann'); });
      scan(ss.getSheetByName('Orders'), 2, 10, 5, (k, r) => { if (/annul/i.test(String(r[8])) && same(k, r[3])) mark(k, 'ann'); });
      scan(ss.getSheetByName('Send'), 6, 13, 5, (k, r) => { if (/annul/i.test(String(r[8])) && same(k, r[3])) mark(k, 'ann'); });
      gone.forEach(k => {
        const S = st[k] || {};
        if (S.out) delete T[k];                                                   // khrjat
        else if (S.ann) { cancelled.push(Object.assign({ k: k }, T[k])); delete T[k]; }
        else if (now - T[k].t > 864e5) delete T[k];                                // tnsat mn ba3d 24h
      });
    }
    P.setProperty('TRACK', JSON.stringify(T));
    if (first) return;                                       // awel mra: ma kanseftou walo 3la l9dam
    mods.forEach(m => EV.push({ day: day, at: hm, t: 'mod', ph: m.k, c: m.c, v: m.v, old: m.old, nw: m.nw }));
    cancelled.forEach(x => EV.push({ day: day, at: hm, t: 'ann', ph: x.k, c: x.c, v: x.v, old: x.p }));
    EV = EV.filter(x => x.day === day).slice(-60);
    if (mods.length || cancelled.length) { P.setProperty('EVENTS', JSON.stringify(EV)); CacheService.getScriptCache().remove('data'); }
    const who = x => x.c + (x.v ? ', ' + x.v : '');
    if (fresh.length) {
      const nT = fresh.filter(x => !x.std).length, line = x => x.p + ' — ' + who(x) + (x.ag ? ' (Agadir)' : '');
      osSend_(key, fresh.length === 1 ? (fresh[0].std ? '✅ Commande confirmée' : '✅ Commande confirmée b taghyir') : '✅ ' + fresh.length + ' commandes confirmées' + (nT ? ' (' + nT + ' b taghyir)' : ''),
        fresh.length === 1 ? line(fresh[0]) : fresh.slice(0, 5).map(x => '• ' + line(x)).join('\n') + (fresh.length > 5 ? '\n+' + (fresh.length - 5) + ' okhrin' : ''));
    }
    mods.forEach(m => osSend_(key, '✏️ Commande tbeddlat — ' + who(m), m.old + '\n➜ ' + m.nw));
    cancelled.forEach(x => osSend_(key, '❌ Commande tannulat — ' + who(x), x.p + '\nMa tb9ach ttwjjed.'));
  } finally { lock.releaseLock(); }
}

/* ---------------- 📊 Analyse (ghir admin) ---------------- */
// Chhal mn باقة اليسر / الجديدة f commande (taghyir dakhl), w wach fiha taghyir
function packCount_(prod, qty) {
  const s = cleanTx_(prod), std = packKey_(prod).std, q = Number(qty) || 1, out = { ly: 0, jd: 0, lyT: 0, jdT: 0, ok: 0 };
  const rx = /(?:(\d{1,2})\s*)?باق(?:ة|ات)\s*اليسر(\s*الجديدة)?/g; let m, hit = false;
  while ((m = rx.exec(s))) { hit = true; const n = (Number(m[1]) || 1) * q, k = m[2] ? 'jd' : 'ly'; out[k] += n; if (!std) out[k + 'T'] += n; }
  if (!hit) out.ok += q;
  return out;
}

function reasonCat_(r) {
  const s = String(r || '').toLowerCase();
  if (!s.trim()) return '(bla sabab)';
  if (/mhrs|mhars|cass|محلول|مهرس|مكسور/.test(s)) return 'Colis mhrrs / m7loul';
  if (/msaf|مساف|d[ée]pla|voyage|ala bra|f anza|safar/.test(s)) return 'Msafer / machi f mdintou';
  if (/pdr|pas de r|kat9t|kay9t|9taa|mkyjw|ma kayjaw|injoign|ma kaydir|sns w/.test(s)) return 'Ma kayjawbch (PDR)';
  if (/100%|tabi3|machi tabi|m3jb|ma3jb|flous|\d{3}\s*dh|ghali|taman|mokassar/.test(s)) return 'Taman / jawda / produit';
  if (/autre|blsa khra|blasa khra|mn 3nd|wslato/.test(s)) return 'Chra mn 3nd chi wa7d akhor';
  if (/retard|livreur|hors zone|douar|zone/.test(s)) return 'Livreur / hors zone';
  if (/gnaza|dorof|ظروف|mrid|مريض/.test(s)) return 'Dorof chakhsiya';
  if (/annul|mabgha|ma bgha|matlb|madwz|ma tlb|ghala?t|dwzt|hta mn b3d|refus|bv/.test(s)) return 'Ma bghach / annula';
  return 'Okhrin';
}
function anDate_(s) {                                   // "Date: 21/12/2026" / "21/12/2026" -> Date
  const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}
function anRows_(sh, ncol, phoneCol, startRow) {        // kayrj3 [{d, r}] b tarikh dyal section
  const last = sh.getLastRow(); startRow = startRow || 1;
  if (last < startRow) return [];
  const v = sh.getRange(startRow, 1, last - startRow + 1, ncol).getValues();
  const out = []; let d = null;
  v.forEach(r => {
    if (!r[phoneCol]) { const dd = r[0] instanceof Date ? r[0] : anDate_(r[0]); if (dd) d = dd; return; }
    out.push({ d: d, r: r });
  });
  return out;
}
function anCity_(c) {
  return String(c || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
}
function analyse_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('analyse'); if (hit) return JSON.parse(hit);
  const ss = SpreadsheetApp.openById(NEW_ID), tz = 'Africa/Casablanca';
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const ago = d => d ? Math.floor((today - d) / 864e5) : 9999;
  const num = x => Number(String(x || '').replace(/[^\d.]/g, '')) || 0;

  // 1) Etat finale: kol commande li tseftat w natija dyalha
  const ef = anRows_(ss.getSheetByName('Etat finale'), 14, 4, 5).filter(x => /\d{6,}/.test(String(x.r[4])));
  const fin = ef.map(x => {
    const k = String(x.r[10] || '').trim();
    const res = /^livr/i.test(k) ? 'liv' : /^change/i.test(k) ? 'chg' : /retour/i.test(k) ? 'ret' : 'pend';
    return { d: x.d, res: res, k: k, recu: /re[çc]u/i.test(k), city: String(x.r[6] || '').trim(), v: num(x.r[7]),
      std: packKey_(x.r[1]).std, jad: /الجديدة/.test(String(x.r[1])), reason: String(x.r[12] || '').trim(), p: String(x.r[1] || ''), ph: phKey_(x.r[4]) };
  });

  // 2) Digylog: colis f triq
  const dg = anRows_(ss.getSheetByName('Digylog'), 13, 4, 2);
  const year = now.getFullYear();
  const lastCh = s => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})/); if (!m) return null;
    let d = new Date(year, Number(m[2]) - 1, Number(m[1])); if (d > now) d = new Date(year - 1, Number(m[2]) - 1, Number(m[1])); return d; };
  const transit = []; dg.forEach(x => {
    const r = x.r, k = String(r[10] || '').trim(), trk = String(r[11] || '').trim();
    if (!/^S[A-Z0-9]{8}$/i.test(trk)) return;
    if (!k || /r[ée]ception au network|^livr|annul/i.test(k)) return;
    const ch = r[12] instanceof Date ? r[12] : lastCh(r[12]);
    transit.push({ st: k.replace(/\s*\*$/, ''), days: ago(ch), age: ago(x.d), v: num(r[7]), c: String(r[3] || '').trim(),
      city: String(r[6] || '').trim(), trk: trk, ret: /retour/i.test(k) });
  });

  // 3) Confirmation: leads 3la 7sab tarikh
  const leads = [];
  const addL = (d, s) => leads.push({ d: d, s: s });
  fin.forEach(x => addL(x.d, 'conf'));
  dg.forEach(x => addL(x.d, 'conf'));
  const sd = ss.getSheetByName('Send'), sl = sd.getLastRow();
  (sl > 5 ? sd.getRange(6, 1, sl - 5, 13).getValues() : []).forEach(r => {
    if (!r[5]) return; const st = String(r[8] || '').trim();
    const g = st ? statusGroup_(st) : 'Confirmé';
    addL(r[10] instanceof Date ? r[10] : anDate_(r[10]), g === 'Confirmé' ? 'conf' : g === 'Annulé' ? 'ann' : g === 'Fake' || g === 'Double' ? 'x' : 'pend');
  });
  const pending = { 'Reporté': [0, 9999], 'Pas de réponse': [0, 9999], 'Jdida': [0, 9999] };
  anRows_(ss.getSheetByName('Orders'), 10, 5, 2).forEach(x => {
    const st = String(x.r[8] || '').trim(), g = statusGroup_(st);
    if (/hors/i.test(st)) return addL(x.d, 'x');
    if (g === 'Confirmé') return addL(x.d, 'conf');
    if (g === 'Annulé') return addL(x.d, 'ann');
    if (g === 'Fake' || g === 'Double') return addL(x.d, 'x');
    addL(x.d, 'pend');
    if (pending[g]) { pending[g][0]++; pending[g][1] = Math.min(pending[g][1], x.d ? ago(x.d) : 9999) ; pending[g][2] = Math.max(pending[g][2] || 0, ago(x.d)); }
  });
  anRows_(ss.getSheetByName('Annulé'), 10, 5, 2).forEach(x => addL(x.d, 'ann'));
  anRows_(ss.getSheetByName('Pas de réponses'), 10, 5, 2).forEach(x => addL(x.d, 'pdr'));
  anRows_(ss.getSheetByName('Fake'), 10, 5, 2).forEach(x => addL(x.d, 'x'));

  // KPIs
  const kpi = days => {
    const L = leads.filter(x => ago(x.d) < days), F = fin.filter(x => ago(x.d) < days);
    const c = s => L.filter(x => x.s === s).length;
    const conf = c('conf'), ann = c('ann'), pdr = c('pdr');
    const liv = F.filter(x => x.res === 'liv'), ret = F.filter(x => x.res === 'ret');
    const sum = a => a.reduce((s, x) => s + x.v, 0);
    return { leads: L.filter(x => x.s !== 'x').length, conf: conf, ann: ann, pdr: pdr, fake: c('x'), pend: c('pend'),
      txConf: conf + ann + pdr ? Math.round(1000 * conf / (conf + ann + pdr)) / 10 : null,
      liv: liv.length, ret: ret.length, chg: F.filter(x => x.res === 'chg').length, enc: F.filter(x => x.res === 'pend').length,
      txLiv: liv.length + ret.length ? Math.round(1000 * liv.length / (liv.length + ret.length)) / 10 : null,
      livV: sum(liv), retV: sum(ret) };
  };
  const K = { d7: kpi(7), d30: kpi(30), d90: kpi(90) };
  const tr = { n: transit.length, v: transit.reduce((s, x) => s + x.v, 0) };

  // Simanat (12 lkhrin), b tarikh dyal commande
  const weeks = [];
  for (let i = 11; i >= 0; i--) {
    const end = new Date(today.getTime() - i * 7 * 864e5), start = new Date(end.getTime() - 6 * 864e5);
    const inW = d => d && d >= start && d <= end;
    const L = leads.filter(x => inW(x.d)), F = fin.filter(x => inW(x.d));
    const conf = L.filter(x => x.s === 'conf').length, den = conf + L.filter(x => x.s === 'ann' || x.s === 'pdr').length;
    const liv = F.filter(x => x.res === 'liv').length, ret = F.filter(x => x.res === 'ret').length;
    weeks.push({ w: Utilities.formatDate(start, tz, 'dd/MM'), conf: conf, txConf: den ? Math.round(100 * conf / den) : null,
      liv: liv, ret: ret, chg: F.filter(x => x.res === 'chg').length, pend: F.filter(x => x.res === 'pend').length,
      txLiv: liv + ret ? Math.round(1000 * liv / (liv + ret)) / 10 : null });
  }

  // Mdon (90 youm)
  const F90 = fin.filter(x => ago(x.d) < 90 && x.res !== 'pend');
  const cm = {};
  F90.filter(x => anCity_(x.city)).forEach(x => { const k = anCity_(x.city); const C = cm[k] = cm[k] || { names: {}, n: 0, liv: 0, ret: 0, chg: 0, retV: 0 };
    C.names[x.city] = (C.names[x.city] || 0) + 1; C.n++; C[x.res]++; if (x.res === 'ret') C.retV += x.v; });
  const gLiv = F90.filter(x => x.res === 'liv').length, gRet = F90.filter(x => x.res === 'ret').length;
  const gTx = gLiv + gRet ? gRet / (gLiv + gRet) : 0;
  const cities = Object.keys(cm).map(k => { const C = cm[k]; const nm = Object.keys(C.names).sort((a, b) => C.names[b] - C.names[a])[0];
    return { c: nm, n: C.n, liv: C.liv, ret: C.ret, chg: C.chg, retV: C.retV, txRet: C.liv + C.ret ? Math.round(1000 * C.ret / (C.liv + C.ret)) / 10 : 0 }; })
    .filter(x => x.n >= 5).sort((a, b) => b.n - a.n).slice(0, 30);

  // Produits (90 youm)
  const prodOf = x => x.std ? (x.jad ? 'باقة اليسر الجديدة' : 'باقة اليسر') : 'B taghyir';
  const pm = {};
  F90.forEach(x => { const k = prodOf(x); const P = pm[k] = pm[k] || { p: k, n: 0, liv: 0, ret: 0, chg: 0 }; P.n++; P[x.res]++; });
  const prods = Object.values(pm).map(P => Object.assign(P, { txRet: P.liv + P.ret ? Math.round(1000 * P.ret / (P.liv + P.ret)) / 10 : 0 })).sort((a, b) => b.n - a.n);

  // Asbab dyal retour (90 youm)
  const rm = {};
  F90.filter(x => x.res === 'ret').forEach(x => { const k = reasonCat_(x.reason); rm[k] = (rm[k] || 0) + 1; });
  const reasons = Object.keys(rm).map(k => ({ r: k, n: rm[k] })).sort((a, b) => b.n - a.n).slice(0, 10);

  // Colis 3al9in (ma tbeddel statut 3 ayam wla ktar)
  const stuck = transit.filter(x => x.days >= 3).sort((a, b) => b.days - a.days);
  const sg = {}; stuck.forEach(x => { const G = sg[x.st] = sg[x.st] || { st: x.st, n: 0, v: 0 }; G.n++; G.v += x.v; });

  // Confirmation: 14 youm
  const conf14 = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 864e5), L = leads.filter(x => x.d && ago(x.d) === i);
    const c = s => L.filter(x => x.s === s).length, conf = c('conf'), den = conf + c('ann') + c('pdr');
    conf14.push({ d: Utilities.formatDate(d, tz, 'dd/MM'), leads: L.filter(x => x.s !== 'x').length, conf: conf, ann: c('ann'), pdr: c('pdr'), pend: c('pend'), x: c('x'),
      tx: den ? Math.round(100 * conf / den) : null });
  }

  // Khrjo kol nhar (tarikh dyal ticket f Etat finale): باقة اليسر w الجديدة, taghyir dakhl
  const ship = {};
  fin.forEach(x => { if (!x.d || ago(x.d) > 60) return; const k = Utilities.formatDate(x.d, tz, 'yyyy-MM-dd');
    const S = ship[k] = ship[k] || { d: k, n: 0, ly: 0, jd: 0, lyT: 0, jdT: 0, ok: 0 };
    const c = packCount_(x.p, 1); S.n++; ['ly', 'jd', 'lyT', 'jdT', 'ok'].forEach(f => S[f] += c[f]); });
  const pend = { n: 0, ly: 0, jd: 0, lyT: 0, jdT: 0, ok: 0 }, todayK = Utilities.formatDate(today, tz, 'yyyy-MM-dd'), efToday = {};
  fin.forEach(x => { if (x.d && Utilities.formatDate(x.d, tz, 'yyyy-MM-dd') === todayK && x.ph) efToday[x.ph] = 1; });
  // Send katb9a fiha l'commande 7ta 12 wakha tkhrej lha ticket -> ma n7sbouhach jouj mrat
  confirmedNow_().forEach(g => { if (efToday[phKey_(g.ph)]) return; const c = packCount_(g.p, g.q); pend.n++; ['ly', 'jd', 'lyT', 'jdT', 'ok'].forEach(f => pend[f] += c[f]); });

  // Retournée li mazal ma wslat (machi Retour reçu)
  const notBack = fin.filter(x => x.res === 'ret' && !x.recu && ago(x.d) >= 10 && ago(x.d) <= 60);   // 9bel kant 'Retournée' hiya natija lkhra

  // 🚨 Alertes
  const al = [];
  const fmt = n => Math.round(n).toLocaleString('fr-FR');
  if (K.d7.txConf != null && K.d30.txConf != null && K.d30.txConf - K.d7.txConf >= 8)
    al.push({ l: 'red', t: 'Taux confirmation had simana ' + K.d7.txConf + '%, w f 30 youm kan ' + K.d30.txConf + '%.' });
  const old5 = stuck.filter(x => x.days >= 5);
  if (old5.length) al.push({ l: 'red', t: old5.length + ' colis f Digylog ma tbeddel statut dyalhom ktar mn 5 ayam (' + fmt(old5.reduce((s, x) => s + x.v, 0)) + ' DH).' });
  cities.filter(x => x.liv + x.ret >= 15 && x.txRet / 100 >= Math.max(0.15, gTx + 0.08)).slice(0, 4).forEach(x =>
    al.push({ l: 'orange', t: x.c + ': retour ' + x.txRet + '% f 90 youm (l3ada ' + Math.round(gTx * 1000) / 10 + '%).' }));
  const tg = pm['B taghyir'], sp = pm['باقة اليسر'];
  if (tg && sp && tg.liv + tg.ret >= 20 && tg.txRet - sp.txRet >= 5)
    al.push({ l: 'orange', t: 'Commandes b taghyir kayrj3o ' + tg.txRet + '%, w باقة اليسر 3adiya ' + sp.txRet + '%.' });
  if (notBack.length) al.push({ l: 'orange', t: notBack.length + ' colis "Retournée" mazal ma wslouch l magasin mn ktar mn 10 ayam (' + fmt(notBack.reduce((s, x) => s + x.v, 0)) + ' DH).' });
  if (pending['Jdida'][0] && pending['Jdida'][2] >= 1) al.push({ l: 'orange', t: pending['Jdida'][0] + ' commande f Orders mazal ma t3eyyet lihom (l9dima fihom ' + pending['Jdida'][2] + ' youm).' });
  if (pending['Reporté'][0] && pending['Reporté'][2] >= 7) al.push({ l: 'orange', t: pending['Reporté'][0] + ' Reporté f Orders, l9dima fihom mn ' + pending['Reporté'][2] + ' youm. Chouf wach mazal ghadi ytconfirmaw.' });
  if (pending['Pas de réponse'][0] >= 10) al.push({ l: 'orange', t: pending['Pas de réponse'][0] + ' Pas de réponse mazal f Orders.' });
  const late = data_().late; if (late) al.push({ l: 'orange', t: late + ' commande confirmée mt2akhra (mazal ma khrjat mn nhar dyal confirmation).' });
  const encOld = fin.filter(x => x.res === 'pend' && ago(x.d) >= 15).length;
  if (encOld) al.push({ l: 'orange', t: encOld + ' commande f Etat finale "Pas encore" mn ktar mn 15 youm.' });

  const res = { at: Utilities.formatDate(now, tz, 'dd/MM HH:mm'), kpi: K, transit: tr, weeks: weeks, cities: cities, prods: prods,
    reasons: reasons, stuckG: Object.values(sg).sort((a, b) => b.n - a.n),
    stuck: stuck.slice(0, 60).map(x => ({ st: x.st, days: x.days, v: x.v, c: x.c, city: x.city, trk: x.trk })),
    conf14: conf14, pending: Object.keys(pending).map(k => ({ k: k, n: pending[k][0], old: pending[k][2] || 0 })),
    ship: Object.values(ship).sort((a, b) => a.d < b.d ? 1 : -1), shipPend: pend, today: Utilities.formatDate(today, tz, 'yyyy-MM-dd'),
    notBack: { n: notBack.length, v: notBack.reduce((s, x) => s + x.v, 0) }, alerts: al, gTxRet: Math.round(gTx * 1000) / 10 };
  try { cache.put('analyse', JSON.stringify(res), 600); } catch (e) {}
  return res;
}


/* ---------------- 📞 App Suivi (l 9raya + notifications) ---------------- */
// Kat9ra "📞 Suivi lyouma" w "📊 Contrôle suivi" (deja m7soubin f NEW SHEET). Ma katkteb walo f NEW SHEET.
const SV_USERS = ['zineb'];
function svCan_(u) { return !!u && (u.admin || SV_USERS.indexOf(String(u.name).trim().toLowerCase()) >= 0); }
function svHandle_(p, u) {
  if (!svCan_(u)) return { ok: false, err: 'noaccess' };
  if (p.action === 'svLogin') return { ok: true, name: u.name, admin: u.admin };
  if (p.action === 'svData') return Object.assign({ ok: true, name: u.name, admin: u.admin }, svData_(), u.admin ? { ctl: svCtl_() } : {});
  if (p.action === 'svSub') {                                                    // had telephone dar Allow
    const id = String(p.id || ''); if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, err: 'id' };
    const S = svSubs_(), k = String(u.name).trim().toLowerCase();
    Object.keys(S).forEach(n => { S[n] = S[n].filter(x => x !== id); });
    S[k] = [id].concat(S[k] || []).slice(0, 3);
    PropertiesService.getScriptProperties().setProperty('SV_SUBS', JSON.stringify(S));
    return { ok: true };
  }
  if (p.action === 'svTest') return { ok: svSend_([u.name], '✅ Notifications khddamin', 'Ahlan ' + u.name + '. Hna ghadi ywesslouk notifications dyal suivi.') };
  return { ok: false, err: 'action' };
}
function svSubs_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('SV_SUBS') || '{}'); } catch (e) { return {}; } }
function svRows_() {
  const sh = SpreadsheetApp.openById(NEW_ID).getSheetByName('📞 Suivi lyouma'), n = sh.getLastRow() - 3;
  if (n < 1) return { at: '', rows: [] };
  const V = sh.getRange(4, 1, n, 13).getDisplayValues(), H = V.shift().map(x => x.trim()), ix = h => H.indexOf(h);
  const c = { w: ix('Chno khass'), c: ix('Client'), t: ix('Téléphone'), v: ix('Ville'), k: ix('Tracking'), n: ix('Note'), s: ix('Status livreur'), l: ix('Akher action Zineb'), m: ix('Mo7awalat'), a: ix('Article'), p: ix('Prix') };
  if (c.w < 0 || c.t < 0) throw new Error('Page Suivi lyouma tbeddlat');
  const at = (String(sh.getRange(2, 1).getDisplayValue()).match(/(\d{2}:\d{2})\s*$/) || [])[1] || '';
  return { at: at, rows: V.filter(r => r[c.w]).map(r => { const o = {}; Object.keys(c).forEach(k => { o[k] = c[k] >= 0 ? String(r[c[k]]).trim() : ''; }); return o; }) };
}
function svData_() {
  const C = CacheService.getScriptCache(), h = C.get('svdata'); if (h) return JSON.parse(h);
  const d = svRows_(); try { C.put('svdata', JSON.stringify(d), 15); } catch (e) {}
  return d;
}
function svCtl_() {
  const V = SpreadsheetApp.openById(NEW_ID).getSheetByName('📊 Contrôle suivi').getDataRange().getDisplayValues();
  const num = rx => { const r = V.find(x => rx.test(x[0])); return r ? Number(r[1]) || 0 : 0; };
  // Kol nhar: ster lowel + sotor khawyin f A te7to (tracking wa7ed f kol cellule, mn E)
  const days = []; let on = null;
  V.forEach(r => {
    const a = r[0].trim();
    if (/^\d{2}\/\d{2}( \(lyouma\))?$/.test(a)) days.push(on = { d: a, need: Number(r[1]) || 0, done: Number(r[2]) || 0, left: Number(r[3]) || 0, names: [], pct: '—' });
    else if (a || !r[4]) on = null;
    if (on) r.slice(4).forEach(x => { x = x.trim(); if (x && !/^(\d+%|—)$/.test(x)) on.names.push(x); });
  });
  days.forEach(x => { x.names = x.names.join('، '); if (x.need) x.pct = Math.round(100 * x.done / x.need) + '%'; });
  return { z: num(/Zineb$/), d: num(/Digylog$/), c: num(/Client$/), t: num(/Mochkil jdid$/), days: days };
}
function svSend_(names, head, body) {
  const key = PropertiesService.getScriptProperties().getProperty('OS_KEY'), S = svSubs_(); if (!key) return false;
  const ids = []; names.forEach(n => (S[String(n).trim().toLowerCase()] || []).forEach(i => { if (ids.indexOf(i) < 0) ids.push(i); }));
  if (!ids.length) return false;
  return osPost_(key, { include_subscription_ids: ids }, head, body, 'suivi', 'SV_LAST');
}
// Kol d9i9a, 10:00 -> 18:30, bla l 7ed
function svNotif_() {
  const tz = 'Africa/Casablanca', d = new Date(), hm = Utilities.formatDate(d, tz, 'HH:mm');
  if (hm < '10:00' || hm > '18:30' || Utilities.formatDate(d, tz, 'u') === '7') return;
  const P = PropertiesService.getScriptProperties(); if (!P.getProperty('SV_SUBS')) return;
  let S = {}; try { S = JSON.parse(P.getProperty('SV_STATE') || '{}'); } catch (e) {}
  if (hm >= '18:00' && S.end === Utilities.formatDate(d, tz, 'yyyy-MM-dd')) return;
  const r = svStep_(S, svRows_().rows, Utilities.formatDate(d, tz, 'yyyy-MM-dd'), hm, d.getTime(), svCtl_);
  P.setProperty('SV_STATE', JSON.stringify(r.S));
  const adm = Object.values(pins_()).filter(pinIsAdmin_).map(pinName_);
  r.out.forEach(m => svSend_(m.to === 'admin' ? adm : SV_USERS, m.h, m.b));
}
// Bla Google: katrj3 l 7ala jdida w l messages (bach ytjerreb)
function svStep_(S, rows, day, hm, now, ctl) {
  const out = [], who = x => x.c + (x.v ? ', ' + x.v : ''), n = rx => rows.filter(x => rx.test(x.w)).length;
  const lst = (a, f) => a.slice(0, 5).map(x => '• ' + f(x)).join('\n') + (a.length > 5 ? '\n+' + (a.length - 5) + ' khrin' : '');
  const red = {}; rows.forEach(x => { if (/^🔴/.test(x.w)) red[/\d/.test(x.k) ? x.k : x.t] = x; });
  if (S.day !== day) {
    if (!rows.length) return { S: S, out: out };
    S = { day: day, red: {} }; Object.keys(red).forEach(k => { S.red[k] = { t: now }; });
    if (hm < '18:00') { const a = n(/^🔴/), b = n(/^📅/), c = n(/^🟠/), e = n(/^🟡/), f = n(/^⚫/);
      out.push({ to: 'z', h: '☀️ ' + (a + b + c + e + f) + ' commande khasshom khedma lyouma', b: '🔴 ' + a + '   📅 ' + b + '   🟠 ' + c + '   🟡 ' + e + (f ? '   ⚫ ' + f : '') + '\nBday b 🔴, w mn b3d 📅.' }); }
    return { S: S, out: out };
  }
  if (hm < '18:00') {
    const fresh = Object.keys(red).filter(k => !S.red[k]), late = Object.keys(red).filter(k => S.red[k] && !S.red[k].r && now - S.red[k].t >= 2 * 36e5);
    Object.keys(S.red).forEach(k => { if (red[k]) delete S.red[k].g; else if (S.red[k].g) delete S.red[k]; else S.red[k].g = 1; });   // khass tghib jouj mrat (page kattjedded)
    fresh.forEach(k => { S.red[k] = { t: now }; }); late.forEach(k => { S.red[k].r = 1; });
    const F = fresh.map(k => red[k]), L = late.map(k => red[k]), st = x => x.s.split(' · ')[0];
    if (F.length === 1) out.push({ to: 'z', h: '🔴 ' + st(F[0]) + ': ' + who(F[0]), b: (/Sl7/.test(F[0].w) ? F[0].w.replace('🔴 ', '') + ' m3a l client.' : '3ayti l client daba, 9bel ma yrje3 l colis.') + (F[0].a ? '\n' + F[0].a + (F[0].p ? ' — ' + F[0].p : '') : '') });
    else if (F.length) out.push({ to: 'z', h: '🔴 ' + F.length + ' commandes jdad khasshom appel', b: lst(F, x => who(x) + ' — ' + st(x)) });
    if (L.length) out.push({ to: 'z', h: '⏰ ' + (L.length === 1 ? who(L[0]) + ' mazal 🔴' : L.length + ' commandes mazal 🔴') + ' mn 2 swaye3', b: (L.length > 1 ? lst(L, who) + '\n' : '') + 'Beddli STATUS f Digylog. Ila Reporter, kteb nhar b ra9m f NOTE.' });
  } else if (S.end !== day) {
    S.end = day; const t = ctl().days.find(x => /lyouma/.test(x.d));
    if (t) out.push({ to: 'admin', h: '📊 Suivi lyouma: ' + t.done + ' mn ' + t.need + ' tdaro (' + t.pct + ')', b: t.left ? 'B9aw ' + t.left + ': ' + t.names : 'Ma b9a walo ✅' });
  }
  return { S: S, out: out };
}

/* ---------------- App Data (relance clients) ---------------- */
// Hna ghir login: nefs PIN w nefs 9fel. L khedma kamla f script dyal sheet "DATA WIDYAN" (data/dataWidyan.gs), li kay9bel had token.
const DW_ID = '1wxIvSUKdf_UKwpRyBo5jy7z0DElQ5Bhb91jsv0MWaNc', DW_USERS = ['sana', 'mariam', 'zineb'];
function dwLogin_(u) {
  if (!u.admin && DW_USERS.indexOf(String(u.name).trim().toLowerCase()) < 0) return { ok: false, err: 'noaccess' };
  const c = CacheService.getScriptCache(); let k = c.get('dwk');
  if (!k) { const m = SpreadsheetApp.openById(DW_ID).getDeveloperMetadata().find(x => x.getKey() === 'DW_KEY'); if (!m) return { ok: false, err: 'key' }; k = m.getValue(); c.put('dwk', k, 21600); }
  const b = encodeURIComponent(u.name) + '|' + (u.admin ? 1 : 0) + '|' + (Date.now() + 3 * 864e5);   // 3 iyam, l app katjeddedo bo7dha b PIN
  return { ok: true, name: u.name, admin: u.admin, t: b + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(b, k)) };
}
