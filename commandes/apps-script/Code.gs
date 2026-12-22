/**
 * COMMANDES WIDYAN LJANNA — backend dyal app "Commandes dyal lyouma"
 * Kay9ra GHIR (read-only) mn NEW SHEET: Orders (statuts) + Send (confirmées li ghadi ykhrjo).
 * Ma kaykteb walo f NEW SHEET.
 * PIN dyal staff kaytzad mn menu "🐝 Commandes" (ma kaybanch f sheet).
 */
const NEW_ID = '1RT2kmpfMj_6CFgKlU06SejwIzRq7JWNNK_lvSvhK3zk';
const CONF_RX = /confirm|changement d.?adresse/i;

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
    const u = checkPin_(String(p.pin || ''));
    if (u === null) return { ok: false, err: 'pin' };
    if (u === false) return { ok: false, err: 'locked' };
    if (p.action === 'login') return { ok: true, name: u.name, admin: u.admin };
    if (p.action === 'data') { if (p.fresh) CacheService.getScriptCache().remove('data'); return Object.assign({ ok: true, name: u.name, admin: u.admin }, data_()); }
    if (/^admin/.test(p.action || '') && !u.admin) return { ok: false, err: 'admin' };
    if (p.action === 'adminStaff') return { ok: true, staff: staff_() };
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

function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinFails') || 0);
  if (fails >= 40) return false;
  const v = pins_()[pin];
  if (!v) { cache.put('pinFails', String(fails + 1), 900); return null; }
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
  let day = '';
  ov.forEach(r => {
    const a = String(r[0] || '');
    const dm = a.match(/(\d{1,2}\/\d{1,2}\/\d{4})/);
    if (dm && !r[5]) { day = dm[1]; return; }
    if (!r[5] && !r[2]) return;                 // str khawi
    const g = statusGroup_(r[8]);
    counts[g] = (counts[g] || 0) + 1;
    if (g === 'Confirmé') going.push(row_(r, 'Orders', day));
  });
  // Send (confirmées, mazal ma tkhrjat ticket)
  const sd = ss.getSheetByName('Send');
  const sl = sd.getLastRow();
  const sv = sl > 5 ? sd.getRange(6, 1, sl - 5, 13).getValues() : [];
  sv.forEach(r => {
    if (!r[2] && !r[3] && !r[5]) return;
    // ila Mariam beddlat statut f Send (Annulé, Reporté...) -> ma kat7sebch f li ghadi ykhrjo
    const g = String(r[8] || '').trim() ? statusGroup_(r[8]) : 'Confirmé';
    counts[g] = (counts[g] || 0) + 1;
    if (g !== 'Confirmé') return;
    const dd = r[10] instanceof Date ? r[10] : (String(r[10] || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/) ? new Date(RegExp.$3, RegExp.$2 - 1, RegExp.$1) : null);
    const x = row_(r, 'Send', dd ? Utilities.formatDate(dd, tz, 'dd/MM') : '');
    x.late = !!(dd && Utilities.formatDate(dd, tz, 'yyyy-MM-dd') < today);
    going.push(x);
  });
  // Digylog: ticket khrej walakin l'colis mazal f magasin ("En cours de réception au network")
  const dg = ss.getSheetByName('Digylog');
  const dl = dg.getLastRow();
  const dv = dl > 1 ? dg.getRange(2, 1, dl - 1, 12).getValues() : [];
  let dday = '';
  dv.forEach(r => {
    const dm = String(r[0] || '').match(/(\d{1,2}\/\d{1,2})\/\d{4}/);
    if (dm && !r[4]) { dday = dm[1]; return; }
    if (!r[4]) return;
    const kk = String(r[10] || '').trim(), jj = String(r[9] || '');
    // Agadir f Digylog = deja khrjat (bla Digylog) -> ma katbanch. Ghir "réception au network" mazal f magasin.
    const isAg = false;
    if (!/r[ée]ception au network/i.test(kk)) return;
    counts['Confirmé'] = (counts['Confirmé'] || 0) + 1;
    going.push({ name: String(r[3] || '').trim(), city: String(r[6] || '').trim(), prod: String(r[1] || '').trim(),
      note: String(r[8] || '').trim(), st: kk || jj, src: 'Digylog', day: dday, qty: Number(r[2]) || 1, late: false, ag: isAg });
  });
  // Produits (Agadir bo7dha)
  const build = list => {
    const packs = {}; const custom = [];
    list.forEach(x => {
      const k = packKey_(x.prod);
      if (k.std) { const q = (x.qty || 1) * (k.m || 1); const P = packs[k.k] = packs[k.k] || { n: 0, late: 0 }; P.n += q; if (x.late) P.late += q; }
      else custom.push({ p: k.k, c: x.name, v: x.city, n: x.note, qty: x.qty, late: !!x.late, day: x.day });
    });
    return { packs: Object.keys(packs).map(k => ({ k: k, n: packs[k].n, late: packs[k].late })).sort((a, b) => b.n - a.n),
      custom: custom.sort((a, b) => (b.late ? 1 : 0) - (a.late ? 1 : 0)), n: list.length };
  };
  const main = build(going.filter(x => !x.ag)), ag = build(going.filter(x => x.ag));
  const res = {
    at: Utilities.formatDate(new Date(), tz, 'HH:mm'),
    counts: counts,
    total: Object.values(counts).reduce((a, b) => a + b, 0),
    late: going.filter(x => x.late).length,
    packs: main.packs, custom: main.custom, agadir: ag,
    out: outToday_(),
    going: going.sort((a, b) => ((b.ag ? 2 : 0) + (b.late ? 1 : 0)) - ((a.ag ? 2 : 0) + (a.late ? 1 : 0)))
  };
  cache.put('data', JSON.stringify(res), 20);
  return res;
}
function row_(r, src, day) {
  const qty = Number(r[12]) || 1;
  return { name: String(r[2] || '').trim(), city: String(r[6] || '').trim(), prod: String(r[3] || '').trim(),
    note: String(r[1] || '').trim(), st: String(r[8] || '').trim(), src: src, day: day, qty: src === 'Send' ? qty : 1,
    ag: /agadir/i.test(String(r[8] || '')) };
}


/* ---------------- 🚚 Khrjat: chkoun khrej mn magasin w fo9ach ---------------- */
const OUT_TAB = '🚚 Khrjat';
function outSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(OUT_TAB);
  if (!sh) {
    sh = ss.insertSheet(OUT_TAB, 0);
    sh.getRange(1, 1, 1, 7).setValues([['Khrjat', 'Tari9a', 'Client', 'Ville', 'Produit', 'Tracking', 'Key']])
      .setFontWeight('bold').setBackground('#0D2A4A').setFontColor('#F2A541');
    sh.setFrozenRows(1); sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm'); sh.hideColumns(7);
  }
  return sh;
}
function stateSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName('_state');
  if (!sh) { sh = ss.insertSheet('_state'); sh.hideSheet(); }
  return sh;
}
// Trigger kol 5 d9aye9: kaychouf Digylog (read-only) w kaysjjel li khrjou
function trackOut() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return;
  try {
    const dg = SpreadsheetApp.openById(NEW_ID).getSheetByName('Digylog');
    const n = dg.getLastRow(); if (n < 2) return;
    const v = dg.getRange(2, 1, n - 1, 13).getValues();
    const st = stateSheet_();
    let state = {}; const raw = String(st.getRange(1, 1).getValue() || '');
    const first = !raw; if (raw) try { state = JSON.parse(raw); } catch (e) {}
    // S-tracking: unique l kol colis. Bla tracking (Agadir / COLIIX): kan7sbo chhal mn colis "barra"
    // l kol (tel + produit + prix), bach client li kayrje3 b commande jdida ma ytkhltch m3a l9dima.
    const now = new Date(), out = [], next = {}, cnt = {}, rowsOf = {};
    v.forEach(r => {
      if (!r[4]) return;                                       // ligne dyal date
      const trk = String(r[11] || '').trim().toUpperCase();
      const isS = /^S[A-Z0-9]{8}$/.test(trk);
      const k = String(r[10] || '').trim(), j = String(r[9] || '');
      const carrier = /agadir/i.test(j) ? 'Agadir' : /coliix/i.test(trk) ? 'COLIIX' : 'Digylog';
      const inStore = carrier === 'Digylog' && (!k || /r[ée]ception au network/i.test(k));
      const rec = [now, carrier, String(r[3] || '').trim(), String(r[6] || '').trim(), String(r[1] || '').trim(), isS ? trk : ''];
      if (isS) {
        next[trk] = inStore ? 'in' : 'out';
        if (first || inStore) return;
        if (state[trk] === 'out') return;                      // deja tsjjel
        rec.push(trk); out.push(rec);
        return;
      }
      if (inStore) return;
      const g = '#' + String(r[4]).replace(/\D/g, '') + '|' + String(r[1]).trim().slice(0, 40) + '|' + String(r[7] || '').trim();
      cnt[g] = (cnt[g] || 0) + 1; (rowsOf[g] = rowsOf[g] || []).push(rec);
    });
    Object.keys(cnt).forEach(g => {
      next[g] = cnt[g];
      if (first) return;
      const prev = Number(state[g]) || 0, add = cnt[g] - prev;
      if (add > 0) rowsOf[g].slice(-add).forEach(rec => { rec.push(g); out.push(rec); });
    });
    if (out.length) { const sh = outSheet_(); sh.getRange(sh.getLastRow() + 1, 1, out.length, 7).setValues(out); }
    st.getRange(1, 1).setValue(JSON.stringify(next));
    CacheService.getScriptCache().remove('data');
  } finally { lock.releaseLock(); }
}
function setupTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'trackOut') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('trackOut').timeBased().everyMinutes(5).create();
  outSheet_(); trackOut();
}
function outToday_() {
  const tz = 'Africa/Casablanca', today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const sh = SpreadsheetApp.getActive().getSheetByName(OUT_TAB);
  const res = { n: 0, by: {}, list: [], days: {} };
  for (let i = 6; i >= 0; i--) res.days[Utilities.formatDate(new Date(Date.now() - i * 864e5), tz, 'yyyy-MM-dd')] = 0;
  if (!sh || sh.getLastRow() < 2) return res;
  const n = Math.min(sh.getLastRow() - 1, 3000);
  sh.getRange(sh.getLastRow() - n + 1, 1, n, 6).getValues().forEach(r => {
    if (!(r[0] instanceof Date)) return;
    const d = Utilities.formatDate(r[0], tz, 'yyyy-MM-dd');
    if (d in res.days) res.days[d]++;
    if (d !== today) return;
    res.n++; res.by[r[1]] = (res.by[r[1]] || 0) + 1;
    res.list.push({ at: Utilities.formatDate(r[0], tz, 'HH:mm'), car: String(r[1]), c: String(r[2]), v: String(r[3]), p: String(r[4]) });
  });
  res.list.reverse();
  return res;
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
    out.push({ ph: r[5], p: r[3], c: r[2], v: r[6], ag: /agadir/i.test(String(r[8])) });
  });
  const sd = ss.getSheetByName('Send'), sl = sd.getLastRow();
  (sl > 5 ? sd.getRange(6, 1, sl - 5, 13).getValues() : []).forEach(r => {
    if (!r[5]) return;
    const st = String(r[8] || '').trim();
    if (st && statusGroup_(st) !== 'Confirmé') return;
    out.push({ ph: r[5], p: r[3], c: r[2], v: r[6], ag: /agadir/i.test(st) });
  });
  return out.map(x => Object.assign(x, { std: packKey_(x.p).std,
    key: String(x.ph).replace(/\D/g, '') + '|' + String(x.p).replace(/\s+/g, ' ').trim() }));
}
// smiya b9at notifyTaghyir bach trigger l9dim ykhdem
function notifyTaghyir() {
  const key = PropertiesService.getScriptProperties().getProperty('OS_KEY'); if (!key) return;
  const lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    const P = PropertiesService.getScriptProperties();
    let seen = {}; const raw = P.getProperty('NOTIF_SEEN2'); const first = !raw;
    if (raw) try { seen = JSON.parse(raw); } catch (e) {}
    const now = Date.now(), list = confirmedNow_();
    const fresh = list.filter(x => !seen[x.key]);
    list.forEach(x => { seen[x.key] = now; });                // akher mra tchafet
    Object.keys(seen).forEach(k => { if (now - seen[k] > 864e5) delete seen[k]; });   // khrjat 9bel 24h -> tnsat
    P.setProperty('NOTIF_SEEN2', JSON.stringify(seen));
    if (first || !fresh.length) return;                      // awel mra: ma kanseftou walo 3la l9dam
    const clean = s => String(s || '').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();
    const line = x => clean(x.p) + ' — ' + clean(x.c) + (x.v ? ', ' + clean(x.v) : '') + (x.ag ? ' (Agadir)' : '');
    const nT = fresh.filter(x => !x.std).length;
    const head = fresh.length === 1
      ? (fresh[0].std ? '✅ Commande confirmée' : '✏️ Commande confirmée b taghyir')
      : '✅ ' + fresh.length + ' commandes confirmées' + (nT ? ' (' + nT + ' b taghyir)' : '');
    const body = fresh.length === 1 ? line(fresh[0])
      : fresh.slice().sort((a, b) => a.std - b.std).slice(0, 5).map(x => (x.std ? '• ' : '✏️ ') + line(x)).join('\n') + (fresh.length > 5 ? '\n+' + (fresh.length - 5) + ' okhrin' : '');
    const res = UrlFetchApp.fetch('https://api.onesignal.com/notifications?c=push', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { Authorization: 'Key ' + key },
      payload: JSON.stringify({
        app_id: OS_APP, target_channel: 'push',
        included_segments: ['Total Subscriptions'],          // ghir staff li dkhlo l'app b PIN w daro Allow
        headings: { en: head }, contents: { en: body },
        url: 'https://mustaphaasban1-maker.github.io/retour-widyan/commandes/'
      })
    });
    if (res.getResponseCode() >= 300) console.log('OneSignal ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
  } finally { lock.releaseLock(); }
}
