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

/* ---------------- Menu f sheet ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🐝 Retour')
    .addItem('🔐 Zid / beddel PIN', 'pinAdd')
    .addItem('🗑️ 7iyed PIN', 'pinRemove')
    .addItem('👥 Chkoun 3ndo PIN', 'pinList')
    .addToUi();
}

function pins_() {
  try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('PINS') || '{}'); }
  catch (e) { return {}; }
}
function savePins_(p) { PropertiesService.getScriptProperties().setProperty('PINS', JSON.stringify(p)); }

function pinAdd() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt('Smiya dyal lbent', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK || !n.getResponseText().trim()) return;
  const p = ui.prompt('PIN (4 7ta 8 ar9am)', ui.ButtonSet.OK_CANCEL);
  if (p.getSelectedButton() !== ui.Button.OK) return;
  const pin = p.getResponseText().trim();
  if (!/^\d{4,8}$/.test(pin)) { ui.alert('PIN khasso ykon 4 7ta 8 ar9am.'); return; }
  const all = pins_();
  Object.keys(all).forEach(k => { if (all[k] === n.getResponseText().trim()) delete all[k]; });
  all[pin] = n.getResponseText().trim();
  savePins_(all);
  ui.alert('✅ PIN dyal ' + all[pin] + ' tzad.');
}
function pinRemove() {
  const ui = SpreadsheetApp.getUi();
  const n = ui.prompt('Smiya li bghiti t7iyed lih PIN', ui.ButtonSet.OK_CANCEL);
  if (n.getSelectedButton() !== ui.Button.OK) return;
  const all = pins_(); let c = 0;
  Object.keys(all).forEach(k => { if (all[k].toLowerCase() === n.getResponseText().trim().toLowerCase()) { delete all[k]; c++; } });
  savePins_(all);
  ui.alert(c ? '✅ T7iyed.' : 'Ma l9itch had smiya.');
}
function pinList() {
  const names = Object.values(pins_());
  SpreadsheetApp.getUi().alert(names.length ? '👥 ' + names.join(', ') : 'Mazal 7ta PIN.');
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
    const who = checkPin_(String(p.pin || ''));
    if (who === null) return { ok: false, err: 'pin' };
    if (who === false) return { ok: false, err: 'locked' };
    if (p.action === 'login') return { ok: true, name: who };
    if (p.action === 'list') return Object.assign({ ok: true, name: who }, list_());
    if (p.action === 'scan') return scan_(p.code, who, !!p.force);
    return { ok: false, err: 'action' };
  } catch (err) {
    return { ok: false, err: String(err && err.message || err) };
  }
}

// null = PIN ghalat, false = mbloqué (bzaf dyal l'mo7awalat)
function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinFails') || 0);
  if (fails >= 15) return false;
  const name = pins_()[pin];
  if (!name) { cache.put('pinFails', String(fails + 1), 900); return null; }
  return name;
}

/* ---------------- Lista ---------------- */
function list_() {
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
  let todayCount = 0; const recent = [];
  const sl = sc.getLastRow();
  if (sl > 1) {
    const n = Math.min(sl - 1, 300);
    const rows = sc.getRange(sl - n + 1, 1, n, 8).getValues();
    rows.forEach(r => {
      if (r[0] instanceof Date && Utilities.formatDate(r[0], 'Africa/Casablanca', 'yyyy-MM-dd') === today
          && String(r[6]).indexOf('✅') === 0) todayCount++;
    });
    rows.slice(-15).reverse().forEach(r => recent.push({
      at: r[0] instanceof Date ? Utilities.formatDate(r[0], 'Africa/Casablanca', 'HH:mm') : '',
      t: String(r[1]), c: String(r[2]), res: String(r[6]), by: String(r[7]) }));
  }
  return { items: items, today: todayCount, recent: recent };
}

/* ---------------- Scan ---------------- */
function parseCode_(raw) {
  const s = String(raw || '').toUpperCase().replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const m = s.match(/(?:^|[^A-Z0-9])(S[A-Z0-9]{8})(?![A-Z0-9])/g);
  if (m) return m[m.length - 1].replace(/^[^A-Z0-9]/, '');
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

function scan_(raw, who, force) {
  const code = parseCode_(raw);
  if (!code) return { ok: true, res: 'bad', msg: 'Code ma t9rach — 3awd scan' };

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: true, res: 'busy', msg: 'Tsenna chwiya w 3awd' };
  try {
    const ss = SpreadsheetApp.getActive();
    const log = ss.getSheetByName(SCAN_TAB);

    // Deja tscanat (b ✅)?
    const prev = findRow_(log, 2, code);
    if (prev && String(log.getRange(prev, 7).getValue()).indexOf('✅') === 0) {
      const pr = log.getRange(prev, 1, 1, 8).getValues()[0];
      return { ok: true, res: 'dup', code: code, c: String(pr[2]), v: String(pr[3]),
        msg: 'Deja tscanat ' + Utilities.formatDate(pr[0], 'Africa/Casablanca', 'dd/MM HH:mm') + ' — ' + pr[7] };
    }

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
      SpreadsheetApp.flush();
      logScan_(log, info, '✅ Retour reçu', who, tb.name + ' ' + tb.kind + r, force ? 'Forcé: ' + notRet : '');
      return Object.assign({ ok: true, res: 'ok', msg: 'Retour reçu ✔', forced: !!force }, info);
    }

    logScan_(log, { code: code, c: '', v: '', a: '', p: '' }, '❌ Ma kaynach', who, '', String(raw).slice(0, 80));
    return { ok: true, res: 'nf', code: code, msg: 'Had code ma kaynch f NEW SHEET' };
  } finally {
    lock.releaseLock();
  }
}

function logScan_(log, info, res, who, where, note) {
  log.appendRow([new Date(), info.code, info.c || '', info.v || '', info.a || '', info.p || '', res, who, where, note || '']);
}

/* Test mn editor (ma kaykteb walo f NEW SHEET) */
function testParse() {
  ['6b086e964b283 - sebf05feb', 'SEBF05FEB', 'https://x.ma/t?c=S9291107S', 'C12345'].forEach(s => Logger.log(s + ' -> ' + parseCode_(s)));
}
