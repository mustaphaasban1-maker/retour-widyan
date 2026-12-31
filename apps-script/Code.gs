/**
 * RETOUR WIDYAN LJANNA — backend dyal app scan
 * Kol scan: kaytkteb f "✅ Scans" + "Retour reçu" f NEW SHEET:
 *   - Digylog J (STATUS) ila commande mazal f Digylog  -> moveLivreeRows kaydiha l Retournée
 *   - Retournée J ila deja t9adat
 *   - Etat finale K ila ma kaynach f joj
 * PIN dyal lbnat kaytzado mn menu "🐝 Retour" -> "🔐 Zid / beddel PIN" (ma kaytktbouch f sheet).
 */
const NEW_ID = '1RT2kmpfMj_6CFgKlU06SejwIzRq7JWNNK_lvSvhK3zk';
const RET_RX = /annul|refus|hub de retour|retour au vendeur|retourn/i;
const OUT_RX = /relanc/i;
const RCVD_RX = /^\s*retour\s*re[cç]u/i;
const LIST_TAB = '📦 Retours attendus';
const SCAN_TAB = '✅ Scans';
const BON_TAB = '🧾 Bons';
let CUR_BON = '';

/* ---------------- Menu f sheet ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🐝 Retour')
    .addItem('🔐 Zid / beddel PIN (staff)', 'pinAdd')
    .addItem('👑 Zid / beddel PIN Admin', 'pinAddAdmin')
    .addItem('🗑️ 7iyed PIN', 'pinRemove')
    .addItem('👥 Chkoun 3ndo PIN', 'pinList')
    .addToUi();
}

function pins_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PINS') || '{}'); }
  catch (e) { return {}; }
}
function savePins_(p) { PropertiesService.getScriptProperties().setProperty('PINS', JSON.stringify(p)); }
// kol PIN: "Smiya" (staff) wla {n:"Smiya", a:1} (admin)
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
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(p) {
  try {
    if (p.action === 'ping') return { ok: true };
    const u = checkPin_(String(p.pin || ''));
    if (u === null) return { ok: false, err: 'pin' };
    if (u === false) return { ok: false, err: 'locked' };
    const who = u.name;
    if (p.action === 'login') return { ok: true, name: who, admin: u.admin };
    if (p.action === 'list') { const l = list_(who); l.codes = l.items.filter(i => !i.ok).map(i => i.t); if (!u.admin) l.items = []; return Object.assign({ ok: true, name: who, admin: u.admin }, l); }
    if (p.action === 'scan') { CUR_BON = String(p.bon || ''); return scan_(p.code, who, !!p.force, String(p.pick || '')); }
    if (p.action === 'bonOpen') return bonOpen_(who, p.total, p.ref, p.qr, p.date);
    if (p.action === 'bonAdd') return bonAdd_(who, String(p.bon || ''), p.total, p.ref, p.date);
    if (p.action === 'bonClose') return bonClose_(who, String(p.bon || ''));
    // ---- Admin ghir ----
    if (/^admin/.test(p.action || '') && !u.admin) return { ok: false, err: 'admin' };
    if (p.action === 'admin') return Object.assign({ ok: true }, admin_());
    if (p.action === 'adminPinSet') { setPin_(p.name, p.newPin, false); return Object.assign({ ok: true, msg: 'PIN dyal ' + p.name + ' tzad' }, admin_()); }
    if (p.action === 'adminPinDel') { const isAdm = Object.values(pins_()).some(v => pinIsAdmin_(v) && pinName_(v).toLowerCase() === String(p.name).toLowerCase());
      if (isAdm) return { ok: false, err: 'Admin ma kayt7iyedch mn l\'app' };
      delPin_(p.name); return Object.assign({ ok: true, msg: p.name + ' t7iyed' }, admin_()); }
    return { ok: false, err: 'action' };
  } catch (err) {
    return { ok: false, err: String(err && err.message || err) };
  }
}

// null = PIN ghalat, false = mbloqué (bzaf dyal l'mo7awalat)
function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinFails') || 0);
  if (fails >= 40) return false;
  const v = pins_()[pin];
  if (!v) { cache.put('pinFails', String(fails + 1), 900); return null; }
  return { name: pinName_(v), admin: pinIsAdmin_(v) };
}

/* ---------------- Lista ---------------- */
function list_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(LIST_TAB);
  const last = sh.getLastRow();
  const items = [];
  if (last >= 5) {
    sh.getRange(5, 1, last - 4, 11).getValues().forEach(r => {
      const t = String(r[0] || '').trim();
      if (!/^[A-Z0-9]{5,12}$/.test(t)) return;
      items.push({ t: t, c: String(r[1]), tel: String(r[2]), v: String(r[3]), a: String(r[4]).trim(),
        p: r[5], s: String(r[6]), n: String(r[7]), src: String(r[8]), ok: r[9] === '✅' });
    });
  }
  const sc = SpreadsheetApp.getActive().getSheetByName(SCAN_TAB);
  const today = Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyyy-MM-dd');
  let todayCount = 0, mine = 0; const recent = [];
  const sl = sc.getLastRow();
  if (sl > 1) {
    const n = Math.min(sl - 1, 300);
    const rows = sc.getRange(sl - n + 1, 1, n, 8).getValues();
    rows.forEach(r => {
      if (r[0] instanceof Date && Utilities.formatDate(r[0], 'Africa/Casablanca', 'yyyy-MM-dd') === today
          && String(r[6]).indexOf('✅') === 0) { todayCount++; if (who && r[7] === who) mine++; }
    });
    const rows11 = sc.getRange(sl - n + 1, 1, n, 11).getValues();
    rows11.slice().reverse().forEach(r => {
      if (!(r[0] instanceof Date) || Utilities.formatDate(r[0], 'Africa/Casablanca', 'yyyy-MM-dd') !== today) return;
      recent.push({ at: Utilities.formatDate(r[0], 'Africa/Casablanca', 'HH:mm'), t: String(r[1]), c: String(r[2]), v: String(r[3]),
        res: String(r[6]), by: String(r[7]), bon: String(r[10] || '') });
    });
  }
  const bons = bonsRecent_().filter(b => b.at && b.at.slice(0, 5) === Utilities.formatDate(new Date(), 'Africa/Casablanca', 'dd/MM'));
  return { items: items, today: todayCount, mine: mine, recent: recent, bons: bons, bon: who ? openBon_(who) : null };
}

/* ---------------- Admin ---------------- */
function admin_() {
  const tz = 'Africa/Casablanca';
  const sc = SpreadsheetApp.getActive().getSheetByName(SCAN_TAB);
  const sl = sc.getLastRow();
  const rows = sl > 1 ? sc.getRange(2, 1, sl - 1, 10).getValues() : [];
  const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const days = {}; for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 864e5); days[Utilities.formatDate(d, tz, 'yyyy-MM-dd')] = 0; }
  const byStaff = {}; let okAll = 0, warnToday = 0, nfToday = 0, valToday = 0;
  const month = Utilities.formatDate(new Date(), tz, 'yyyy-MM');
  let wkN = 0, wkV = 0, moN = 0, moV = 0;
  const daysV = {}; Object.keys(days).forEach(k => daysV[k] = 0);
  const issues = [], recent = [];
  rows.forEach(r => {
    if (!(r[0] instanceof Date)) return;
    const d = Utilities.formatDate(r[0], tz, 'yyyy-MM-dd'); const res = String(r[6]);
    const ok = res.indexOf('✅') === 0;
    if (ok) { okAll++; const pv = Number(r[5]) || 0;
      if (d in days) { days[d]++; daysV[d] += pv; wkN++; wkV += pv; }
      if (d.slice(0, 7) === month) { moN++; moV += pv; } }
    if (d === today) {
      const st = byStaff[r[7]] = byStaff[r[7]] || { ok: 0, other: 0 };
      if (ok) { st.ok++; valToday += Number(r[5]) || 0; } else st.other++;
      if (res.indexOf('⚠') === 0) warnToday++; if (res.indexOf('❌') === 0) nfToday++;
    }
  });
  rows.slice(-300).reverse().forEach(r => {
    if (!(r[0] instanceof Date)) return;
    const o = { at: Utilities.formatDate(r[0], tz, 'dd/MM HH:mm'), t: String(r[1]), c: String(r[2]), v: String(r[3]),
      p: r[5], res: String(r[6]), by: String(r[7]), where: String(r[8]), note: String(r[9]) };
    if (recent.length < 60) recent.push(o);
    if (!/^[✅🔁]/.test(o.res) && issues.length < 40) issues.push(o);
  });
  const staff = Object.values(pins_()).map(v => ({ n: pinName_(v), a: pinIsAdmin_(v) }));
  const l = list_();
  const pend = l.items.filter(i => !i.ok);
  const grp = (keyFn) => { const g = {}; pend.forEach(i => { const k = keyFn(i) || '—'; g[k] = g[k] || { n: 0, v: 0 }; g[k].n++; g[k].v += Number(i.p) || 0; });
    return Object.keys(g).map(k => ({ k: k, n: g[k].n, v: g[k].v })).sort((a, b) => b.n - a.n || b.v - a.v); };
  const stLabel = (s) => /annul/i.test(s) ? 'Annulée' : /refus/i.test(s) ? 'Refusée' : /exp[eé]dition au hub de retour/i.test(s) ? 'F tri9 l hub dyal retour'
    : /hub de retour/i.test(s) ? 'F hub dyal retour' : /retour au vendeur/i.test(s) ? 'Jaya l magasin (ramassage)' : /retourn/i.test(s) ? 'Digylog gal wslat — mazal ma tscanat' : s;
  const art = (a) => String(a || '').replace(/🍯/g, '').replace(/\s+/g, ' ').trim();
  return { week: { n: wkN, v: wkV }, month: { n: moN, v: moV }, daysV: daysV,
    byStatus: grp(i => stLabel(i.s)), byArticle: grp(i => art(i.a)).slice(0, 12), byVille: grp(i => String(i.v || '').trim()).slice(0, 10),
    pendingList: pend.map(i => ({ t: i.t, c: i.c, tel: i.tel, v: i.v, a: art(i.a), p: i.p, s: stLabel(i.s), n: i.n })),
    today: { ok: Object.values(byStaff).reduce((a, b) => a + b.ok, 0), warn: warnToday, nf: nfToday, value: valToday },
    pending: l.items.filter(i => !i.ok).length, pendingValue: l.items.filter(i => !i.ok).reduce((a, i) => a + (Number(i.p) || 0), 0),
    okAll: okAll, bons: bonsRecent_(), byStaff: byStaff, days: days, issues: issues, recent: recent, staff: staff };
}

/* ---------------- Bons dyal ramasseur ---------------- */
function bonSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(BON_TAB);
  if (!sh) {
    sh = ss.insertSheet(BON_TAB);
    sh.getRange(1, 1, 1, 12).setValues([['Bon', 'Bda', 'Staff', 'Ra9m l\'bon', 'Total f bon', 'Tscanaw', 'Mochkil', 'Na9sin', 'Tsedd', 'Statut', 'QR', 'Date bon']])
      .setFontWeight('bold').setBackground('#0D2A4A').setFontColor('#F2A541');
    sh.setFrozenRows(1);
    sh.getRange('B:B').setNumberFormat('dd/mm/yyyy hh:mm'); sh.getRange('I:I').setNumberFormat('dd/mm/yyyy hh:mm'); sh.getRange('L:L').setNumberFormat('dd/mm/yyyy');
  }
  return sh;
}
function openBon_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(BON_TAB);
  if (!sh || sh.getLastRow() < 2) return null;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
  for (let i = v.length - 1; i >= 0; i--) {
    if (v[i][2] === who && v[i][9] === 'Mfto7') return bonInfo_(v[i]);
  }
  return null;
}
function bonCounts_(id) {
  const sc = SpreadsheetApp.getActive().getSheetByName(SCAN_TAB);
  const n = sc.getLastRow(); let ok = 0, bad = 0;
  if (n > 1) sc.getRange(2, 7, n - 1, 5).getValues().forEach(r => {
    if (String(r[4]) !== id) return;
    const res = String(r[0]);
    if (res.indexOf('✅') === 0) ok++; else if (res.indexOf('🔁') !== 0) bad++;
  });
  return { ok: ok, bad: bad };
}
function bonInfo_(r) {
  const c = bonCounts_(String(r[0]));
  return { id: String(r[0]), at: r[1] instanceof Date ? Utilities.formatDate(r[1], 'Africa/Casablanca', 'dd/MM HH:mm') : '',
    by: String(r[2]), ref: String(r[3]), total: Number(r[4]) || 0, ok: c.ok, bad: c.bad,
    miss: Math.max(0, (Number(r[4]) || 0) - c.ok), status: String(r[9]),
    d: r[11] instanceof Date ? Utilities.formatDate(r[11], 'Africa/Casablanca', 'dd/MM/yyyy') : '' };
}
// Ra9m l'bon deja kayn? (l'bons l'mjmou3in: "BRS 1 + BRS 2")
function bonDup_(v, ref, qr) {
  const refN = (String(ref || '').match(/\d{3,}/) || [''])[0];
  return v.find(r => (qr && String(r[10]).toLowerCase() === qr) ||
    (refN.length >= 3 && String(r[3]).split('+').some(x => (x.match(/\d{3,}/) || [''])[0] === refN)));
}
// Autre bon: kanzidouh l nfs l'bon l'mfto7 (ra9m + total kayt'jem3o)
function bonAdd_(who, id, total, ref, date) {
  total = Math.round(Number(total)); ref = String(ref || '').trim();
  if (!(total > 0 && total < 1000)) return { ok: false, err: 'Kteb total commandes' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = bonSheet_(); if (sh.getLastRow() < 2) return { ok: false, err: 'Bon ma kaynch' };
    const v = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
    const d = bonDup_(v, ref, '');
    if (d) return { ok: false, err: 'Had l\'bon deja tsjjel (' + Utilities.formatDate(d[1], 'Africa/Casablanca', 'dd/MM HH:mm') + ' · ' + d[2] + ')' };
    for (let i = v.length - 1; i >= 0; i--) {
      if (String(v[i][0]) !== id || v[i][9] !== 'Mfto7') continue;
      const nt = (Number(v[i][4]) || 0) + total;
      const m = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const nr = (String(v[i][3]) ? String(v[i][3]) + ' + ' : '') + ref + (m ? ' (' + m[3] + '/' + m[2] + ')' : '');
      sh.getRange(i + 2, 4, 1, 2).setValues([[nr.slice(0, 120), nt]]);
      v[i][3] = nr; v[i][4] = nt;
      return { ok: true, bon: bonInfo_(v[i]) };
    }
    return { ok: false, err: 'Bon ma b9ach mfto7' };
  } finally { lock.releaseLock(); }
}
function bonOpen_(who, total, ref, qr, date) {
  qr = String(qr || '').trim().toLowerCase(); ref = String(ref || '').trim();
  total = Math.round(Number(total));
  if (!(total > 0 && total < 1000)) return { ok: false, err: 'Kteb chhal mn colis f l\'bon' };
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cur = openBon_(who);
    if (cur) return { ok: true, bon: cur, msg: 'Deja 3ndek bon mfto7' };
    const sh = bonSheet_();
    // Nfs l'bon ma ytdkhelch jouj merrat (b QR wla b ra9m)
    if (sh.getLastRow() > 1 && (qr || ref)) {
      const v = sh.getRange(2, 1, sh.getLastRow() - 1, 11).getValues();
      const d = bonDup_(v, ref, qr);
      if (d) return { ok: false, err: 'Had l\'bon deja tsjjel (' + Utilities.formatDate(d[1], 'Africa/Casablanca', 'dd/MM HH:mm') + ' · ' + d[2] + ')' };
    }
    const id = 'B' + Utilities.formatDate(new Date(), 'Africa/Casablanca', 'yyMMdd-HHmmss');
    let dBon = new Date(); const m = String(date || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) dBon = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
    if (sh.getRange(1, 12).getValue() !== 'Date bon') sh.getRange(1, 12).setValue('Date bon').setFontWeight('bold').setBackground('#0D2A4A').setFontColor('#F2A541');
    sh.appendRow([id, new Date(), who, ref.slice(0, 40), total, 0, 0, total, '', 'Mfto7', qr, dBon]);
    sh.getRange(sh.getLastRow(), 12).setNumberFormat('dd/mm/yyyy');
    return { ok: true, bon: { id: id, at: '', by: who, ref: String(ref || ''), total: total, ok: 0, bad: 0, miss: total, status: 'Mfto7', d: Utilities.formatDate(dBon, 'Africa/Casablanca', 'dd/MM/yyyy') } };
  } finally { lock.releaseLock(); }
}
function bonClose_(who, id) {
  const sh = SpreadsheetApp.getActive().getSheetByName(BON_TAB);
  if (!sh || sh.getLastRow() < 2) return { ok: false, err: 'Bon ma kaynch' };
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
  for (let i = v.length - 1; i >= 0; i--) {
    if (String(v[i][0]) !== id) continue;
    const b = bonInfo_(v[i]);
    sh.getRange(i + 2, 6, 1, 5).setValues([[b.ok, b.bad, b.miss, new Date(), b.miss > 0 ? 'Na9s ' + b.miss : 'Kaml']]);
    b.status = b.miss > 0 ? 'Na9s ' + b.miss : 'Kaml';
    return { ok: true, bon: b };
  }
  return { ok: false, err: 'Bon ma kaynch' };
}
function bonsRecent_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(BON_TAB);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 12).getValues();
  return v.slice(-20).reverse().map(bonInfo_);
}

/* ---------------- Scan ---------------- */
// COLIIX: code dyal QR = 7rouf (l mdina) + 9..13 ra9m + 7rouf. Machi Digylog (S.......X)
const CX_RX = /(?:^|[^A-Z0-9])((?!TK)[A-Z]{2,5}\d{9,13}[A-Z]{1,3})(?![A-Z0-9])/;
const isCx_ = c => CX_RX.test(c);
// Commandes COLIIX li mazal ma salawch f Digylog (COLIIX ma 3ndouch tracking temma): mktoub fiha "coliix", wla bla tracking mn ktar mn 2 iyam (machi Agadir)
function cxOpen_(V, now) {
  const out = []; let day = null;
  V.forEach((r, i) => {
    const g = k => String(r[k] == null ? '' : r[k]).trim();
    const d = g(0).match(/Date:\s*(\d{2})\/(\d{2})\/(\d{4})/); if (d) { day = new Date(+d[3], +d[2] - 1, +d[1]); return; }
    if (!g(4) || /^livr/i.test(g(10)) || RCVD_RX.test(g(9)) || /S[0-9A-F]{7}[A-Z]/i.test(g(11))) return;
    const mark = /coliix/i.test(g(8) + ' ' + g(10) + ' ' + g(11)), old = day && now - day > 2 * 864e5;
    if (!mark && (!old || /agadir/i.test(g(9)))) return;
    out.push({ r: i + 2, tel: g(4).replace(/\D/g, '').replace(/^212/, '').replace(/^0+/, ''), c: g(3), v: g(6), a: g(1), p: r[7], d: day ? ('0' + day.getDate()).slice(-2) + '/' + ('0' + (day.getMonth() + 1)).slice(-2) : '', s: g(9) });
  });
  out.forEach(x => { x.t4 = x.tel.slice(-4); x.k = [x.t4, x.p, x.d, x.c].join('|'); });
  return out;
}
function cxScan_(code, pick, who, log) {
  if (pick === 'none') {
    logScan_(log, { code: code }, '❌ Ma kaynach', who, '', 'COLIIX: ma kaynch f lista');
    return { ok: true, res: 'nf', code: code, msg: 'Tsjjel bli ma kaynch f lista' };
  }
  const sh = SpreadsheetApp.openById(NEW_ID).getSheetByName('Digylog');
  const L = cxOpen_(sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 12).getValues().map(r => { if (r[0] instanceof Date) r[0] = ''; return r; }), new Date());
  if (!pick) return { ok: true, res: 'cx', code: code, list: L.map(x => ({ c: x.c, v: x.v, a: x.a, p: x.p, d: x.d, t4: x.t4, k: x.k })),   // staff: ghir akher 4 ar9am dyal nmra
    msg: 'Khtar l client li mktoub 3la l colis' };
  // pick = x.k: n3awdo nl9aw ster (y9der ykoun t7errek)
  const hit = L.filter(x => x.k === pick);
  if (hit.length !== 1) return { ok: true, res: 'busy', code: code, msg: 'Lista tbeddlat, 3awd scan' };
  const x = hit[0], info = { code: code, c: x.c, v: x.v, a: x.a, p: x.p, where: 'Digylog' };
  if (String(sh.getRange(x.r, 5).getValue()).replace(/\D/g, '').replace(/^212/, '').replace(/^0+/, '') !== x.tel) return { ok: true, res: 'busy', code: code, msg: 'Str t7errek, 3awd scan' };
  sh.getRange(x.r, 10).setValue('Retour reçu');
  logScan_(log, info, '✅ Retour reçu', who, 'Digylog J' + x.r, 'COLIIX');
  return Object.assign({ ok: true, res: 'ok', msg: 'Retour reçu ✔' }, info);
}

// Code Digylog = S + 7 (0-9 A-F) + 7erf: O/0 w I/1 li tktbou b lghalat kaytsll7o ("S1234A7B0" -> "S1234A7BO")
function dgFix_(c) { return /^S[0-9A-FOI]{7}[A-Z0-9]$/.test(c) ? 'S' + c.slice(1, 8).replace(/O/g, '0').replace(/I/g, '1') + c[8].replace('0', 'O').replace('1', 'I') : c; }
function parseCode_(raw) {
  const s = String(raw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const cx = s.match(CX_RX); if (cx) return cx[1];                                // COLIIX: KDS12261588262IW
  const m = s.match(/(?:^|[^A-Z0-9])(S[A-Z0-9]{8})(?![A-Z0-9])/g);
  if (m) return dgFix_(m[m.length - 1].replace(/^[^A-Z0-9]/, ''));
  const parts = s.split(/\s*-\s*|\//).map(x => x.replace(/[^A-Z0-9]/g, '')).filter(Boolean);
  const last = parts[parts.length - 1] || '';
  return /^[A-Z0-9]{5,12}$/.test(last) ? last : '';
}

function findRow_(sheet, col, code) {
  const last = sheet.getLastRow();
  if (last < 2) return 0;
  const rng = sheet.getRange(2, col, last - 1, 1);
  const hits = rng.createTextFinder(code).matchCase(false).matchEntireCell(false).findAll();
  for (let i = hits.length - 1; i >= 0; i--) {
    if (String(hits[i].getValue()).trim().toUpperCase() === code) return hits[i].getRow();
  }
  return 0;
}

// Echange (l'colis l'9dim li rejje3 l client): Digylog katktbo "EC-S……". Ma 3ndouch commande f NEW SHEET -> kaytsejjel ghir f Scans.
const EC_RX = /(?:^|[^A-Z0-9])EC[\s_-]*(S[A-Z0-9]{8})(?![A-Z0-9])/;
function ecCode_(raw) { const m = String(raw || '').toUpperCase().match(EC_RX); return m ? 'EC-' + dgFix_(m[1]) : ''; }
function ecScan_(log, code, who, note) {
  const info = { code: code, c: 'Échange' };
  // Ila deja tsejjel "Ma kaynach" f nfs l'bon: nbeddlo dak str (bla ma nzido wa7ed akhor)
  const pr = findRow_(log, 2, code.slice(3));
  if (pr && String(log.getRange(pr, 7).getValue()).indexOf('❌') === 0 && String(log.getRange(pr, 11).getValue()) === CUR_BON) {
    log.getRange(pr, 1, 1, 11).setValues([[new Date(), code, 'Échange', '', '', '', '✅ Échange reçu', who, '', note || '', CUR_BON]]);
  } else logScan_(log, info, '✅ Échange reçu', who, '', note || '');
  return { ok: true, res: 'ech', code: code, c: 'Échange', msg: 'Échange reçu' };
}

function scan_(raw, who, force, pick) {
  const ec = ecCode_(raw), code = ec || parseCode_(raw);
  if (!code) return { ok: true, res: 'bad', msg: 'Code ma t9rach — 3awd scan' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: true, res: 'busy', msg: 'Tsenna chwiya w 3awd' };
  try {
    const ss = SpreadsheetApp.getActive();
    const log = ss.getSheetByName(SCAN_TAB);

    // Deja tscanat (b ✅)?
    const prev = findRow_(log, 2, code) || (ec ? 0 : findRow_(log, 2, 'EC-' + code));
    if (prev && String(log.getRange(prev, 7).getValue()).indexOf('✅') === 0) {
      const pr = log.getRange(prev, 1, 1, 8).getValues()[0];
      return { ok: true, res: 'dup', code: code, c: String(pr[2]), v: String(pr[3]),
        msg: 'Deja tscanat ' + Utilities.formatDate(pr[0], 'Africa/Casablanca', 'dd/MM HH:mm') + ' — ' + pr[7] };
    }

    if (ec) return ecScan_(log, ec, who, '');
    if (isCx_(code)) return cxScan_(code, pick, who, log);

    const nss = SpreadsheetApp.openById(NEW_ID);
    const tabs = [
      { name: 'Digylog', trk: 12, write: 10, kind: 'J' },
      { name: 'Retournée', trk: 12, write: 10, kind: 'J' },
      { name: 'Etat finale', trk: 14, write: 11, kind: 'K' }
    ];
    for (const tb of tabs) {
      const sh = nss.getSheetByName(tb.name);
      if (!sh) continue;
      const r = findRow_(sh, tb.trk, code);
      if (!r) continue;
      const row = sh.getRange(r, 1, 1, tb.trk).getValues()[0];
      const info = { code: code, c: String(row[3]).trim(), v: String(row[6]).trim(),
        a: String(row[1]).trim(), p: row[7], where: tb.name };
      const cur = String(row[tb.write - 1] || '').trim();
      const k = String(row[10] || '').trim();

      // Deja Retour reçu f NEW SHEET
      if (RCVD_RX.test(cur)) {
        logScan_(log, info, '🔁 Deja Retour reçu', who, tb.name, '');
        return Object.assign({ ok: true, res: 'dup', msg: 'Deja "Retour reçu" f ' + tb.name }, info);
      }
      // Machi retour (Livrée, f tri9, Relancé…)
      let notRet = '';
      if (tb.name === 'Digylog') {
        if (OUT_RX.test(cur)) notRet = 'Relancé nouveau client — ma khasshach trja3';
        else if (!RET_RX.test(k)) notRet = 'Status: ' + (k || 'khawi');
      } else if (tb.name === 'Etat finale' && k !== 'Retournée') {
        notRet = 'Etat finale: ' + (k || 'khawi');
      }
      if (notRet && !force) {
        logScan_(log, info, '⚠️ Machi retour', who, tb.name, notRet);
        return Object.assign({ ok: true, res: 'warn', msg: notRet, canForce: true }, info);
      }

      // 3awd t2kked mn str 9bel ma tkteb
      const chk = String(sh.getRange(r, tb.trk).getValue()).trim().toUpperCase();
      if (chk !== code) return { ok: true, res: 'busy', msg: 'Str t7errek — 3awd scan' };
      const newVal = tb.kind === 'K' ? 'Retour reçu' : 'Retour reçu';
      sh.getRange(r, tb.write).setValue(newVal);
      // Commande deja f onglet Retournée: Etat finale K "Retournée" -> "Retour reçu" 7ta hiya
      if (tb.name === 'Retournée') {
        const ef = nss.getSheetByName('Etat finale');
        const er = ef ? findRow_(ef, 14, code) : 0;
        if (er && String(ef.getRange(er, 11).getValue()).trim() === 'Retournée') ef.getRange(er, 11).setValue('Retour reçu');
      }
      logScan_(log, info, '✅ Retour reçu', who, tb.name + ' ' + tb.kind + r, force ? 'Forcé: ' + notRet : '');
      return Object.assign({ ok: true, res: 'ok', msg: 'Retour reçu ✔', forced: !!force }, info);
    }

    if (pick === 'ech') return ecScan_(log, 'EC-' + code, who, 'T2akked b yeddo');
    logScan_(log, { code: code, c: '', v: '', a: '', p: '' }, '❌ Ma kaynach', who, '', String(raw).slice(0, 80));
    return { ok: true, res: 'nf', code: code, canEch: true, msg: 'Had code ma kaynch f NEW SHEET' };
  } finally {
    lock.releaseLock();
  }
}

function logScan_(log, info, res, who, where, note) {
  log.appendRow([new Date(), info.code, info.c || '', info.v || '', info.a || '', info.p || '', res, who, where, note || '', CUR_BON || '']);
}

/* Test mn editor (ma kaykteb walo f NEW SHEET) */
function testParse() {
  ['6b086e964b283 - sebf05feb', 'SEBF05FEB', 'https://x.ma/t?c=S9291107S', 'C12345'].forEach(s => Logger.log(s + ' -> ' + parseCode_(s)));
}
