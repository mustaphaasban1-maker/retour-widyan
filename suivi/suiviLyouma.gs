
// ====================================================================
// 📞 Suivi lyouma — lista dyal chkoun khass Zineb t3ayet lih DABA (kat9ra Digylog + Suivi Log, ma katbeddel fihom walo)
// Kattjedded kol 15 d9i9a, w mnin Zineb katbeddel STATUS / NOTE f Digylog.
// ====================================================================
const SJ_SHEET = '📞 Suivi lyouma';
const SJ_HEAD = ['Chno khass', 'Client', 'Téléphone', 'Ville', 'WhatsApp', 'Digylog', 'Note', 'Status livreur', 'Akher action Zineb', 'Mo7awalat', 'Article', 'Prix'];
const SJ_FIRST = 5;   // 1 titre | 2 chra7 | 3 ar9am | 4 titres | mn 5 = commandes
const SJ_G = {
  1: ['🔴 3ayet daba', '#F9D5D3'],
  2: ['📅 Lyouma', '#D3E3F8'],
  3: ['🟠 3awd 3ayet', '#FBE0C4'],
  4: ['🟡 Sowel l\'client', '#FFF0BF'],
  5: ['⚫ Qerrer', '#DADDE2'],
  6: ['⏳', '#FFFFFF'],
};
const sjP_ = p => String(p || '').replace(/\D/g, '').replace(/^212/, '').replace(/^0+/, '');
// status 9sir: "Traiter en cours de livraison)" -> "En cours de livraison"
const sjS_ = s => String(s || '').replace(/^Traiter\s*\(?/i, '').replace(/\)\s*$/, '').replace(/2er jour/, '2e jour').replace(/([3-9])er jour/, '$1e jour').replace(/^./, c => c.toUpperCase());
const sjN_ = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');

// "dd/MM HH:mm" -> Date (l3am dyal daba, wla l3am li fat ila kan f lmousta9bal)
function sjT_(s, now) {
  const m = String(s || '').match(/^(\d{1,2})\/(\d{1,2})(?:\/\d{4})?(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const d = new Date(now.getFullYear(), +m[2] - 1, +m[1], +(m[3] || 0), +(m[4] || 0));
  if (d - now > 864e5) d.setFullYear(d.getFullYear() - 1);
  return d;
}
// Note ("LE 25", "28 hitch en deplacement", "demain", "25/12") -> nhar li ttfa9 m3ah l client
function sjDue_(note, base) {
  let s = String(note || '').toLowerCase().replace(/\+?\d[\d\s.\-]{6,}\d/g, ' ');      // 7iyed noumarat
  const day = (y, m, d) => { const x = new Date(y, m, d); return x.getDate() === d ? x : null; };
  let m = s.match(/(\d{1,2})\s*\/\s*(\d{1,2})(?!\d)/);
  if (m && +m[2] >= 1 && +m[2] <= 12) {
    const x = day(base.getFullYear(), +m[2] - 1, +m[1]);
    if (x && base - x > 60 * 864e5) x.setFullYear(x.getFullYear() + 1);
    return x;
  }
  const b0 = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  m = s.match(/\ble\s*(\d{1,2})(?!\d)/);
  if (!m && /demain|ghda|ghedda|غدا/.test(s)) return new Date(b0.getFullYear(), b0.getMonth(), b0.getDate() + 1);
  if (!m) m = s.match(/(?:^|[\s/(:])(\d{1,2})(?![\da-z])(?!\s*(?:h|j|kg|min|er|iyam)\b)/);
  if (m && +m[1] >= 1 && +m[1] <= 31) {
    const d = +m[1];
    return d >= b0.getDate() - 7 ? day(b0.getFullYear(), b0.getMonth(), d) : day(b0.getFullYear(), b0.getMonth() + 1, d);
  }
  return null;
}

// dig = Digylog (A..M, mn ligne 2) ; log = Suivi Log (A..L, mn ligne 4) ; kollchi getDisplayValues
function sjRows_(dig, log, now) {
  const by = {};
  log.forEach(r => { const t = slT_(r[5]), p = sjP_(r[3]); if (/\d/.test(t)) { by[t + '|' + p] = r; by[t + '|' + sjN_(r[2])] = r; } else if (p) by['P' + p] = r; });
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const out = [];
  dig.forEach((v, i) => {
    if (!v[4] || /^Date:/.test(v[0])) return;
    const k = sjN_(v[10]).replace(/\s*\*$/, ''), j = sjN_(v[9]);
    if (/^livr|retour|^reçu|^change/.test(k)) return;                                   // salat wla raj3a
    if (/annuler|demande de retour|pas int|relanc|retour|^livr/.test(j)) return;         // Zineb deja 9errat
    const t = slT_(v[11]), p = sjP_(v[4]);
    const L = /\d/.test(t) ? (by[t + '|' + p] || by[t + '|' + sjN_(v[3])]) : by['P' + p];
    const steps = L ? String(L[6]).split('→').map(x => x.trim()).filter(Boolean) : [];
    const act = L ? sjT_(L[1], now) : null, chg = sjT_(v[12], now);
    const isP = /^pas de r/.test(j), isR = /reporter/.test(j);
    let tries = 0;
    for (let q = steps.length - 1; q >= 0 && /pas de r/i.test(steps[q]); q--) tries++;
    const lv = j.match(/(\d)\s*er jour/); if (isP) tries = Math.max(tries, lv ? +lv[1] : 1); else tries = 0;
    if (!chg && !isP && !isR && /changement/.test(j)) return;                             // colis mcha l client jdid: status dyal l client l9dim
    const fresh = !act || (chg && chg > act);                                            // livreur beddel mn ba3d akher action
    const hot = /annul|refus|injoign|incorrect/.test(k), rep = /report|rappel/.test(k);
    const due = isR || (!isP && rep) ? sjDue_(v[8], act || chg || now) : null;
    let g = 0;
    // Zineb hedrat m3a l client w dart "Traiter en cours": kat7iyd mn lista 7ta ybeddel l livreur status.
    // Ila daz 24 sa3a w l livreur ma dar walo -> katrje3 (khass appel l livreur)
    const wait = act && !fresh && /en cours/.test(j) && (hot || rep), stuck = wait && now - act > 864e5;
    if (wait && !stuck) return;
    if (stuck) g = 4;
    else if (hot && fresh) g = 1;
    else if (due) g = due <= now ? 2 : 6;
    else if (isP) g = tries >= 3 ? 5 : 3;
    else if (hot) g = 1;
    else if (rep) g = 4;
    if (!g) return;
    let what = SJ_G[g][0];
    if (g === 1 && /incorrect/.test(k)) what = '🔴 Sl7 ' + (/ville/.test(k) ? 'l\'mdina' : 'nmra');
    if (g === 2) what = due < today ? '📅 Fat nharha' : '📅 Lyouma';
    if (g === 6) what = '⏳ ' + ('0' + due.getDate()).slice(-2) + '/' + ('0' + (due.getMonth() + 1)).slice(-2);
    if (stuck) what = '🟡 3ayet l livreur';
    if (g === 3 && act && now - act < 2 * 36e5) what = '🟠 Mor chi sa3tayn';
    out.push({ g: g, due: due, act: act, chg: chg, what: what, row: i + 2, tries: tries, v: v, last: L ? L[1] + ' · ' + sjS_(L[7]) : 'Walo mazal' });
  });
  const ts = d => d ? d.getTime() : 0;
  return out.sort((a, b) => a.g - b.g || (a.g === 6 ? ts(a.due) - ts(b.due) : ts(a.act) - ts(b.act)) || ts(a.chg) - ts(b.chg));
}

function sjRefresh() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    const ss = SpreadsheetApp.getActive(), dg = ss.getSheetByName('Digylog'), lg = ss.getSheetByName(SL_SHEET);
    if (!dg || !lg) return;
    const now = new Date(), W = SJ_HEAD.length;
    const rows = sjRows_(dg.getRange(2, 1, Math.max(dg.getLastRow() - 1, 1), 13).getDisplayValues(),
      lg.getRange(SL_FIRST, 1, Math.max(lg.getLastRow() - SL_FIRST + 1, 1), SL_W).getDisplayValues(), now);
    let sh = ss.getSheetByName(SJ_SHEET);
    if (!sh) sh = ss.insertSheet(SJ_SHEET, dg.getIndex());
    if (sh.getRange(4, 1).getValue() !== SJ_HEAD[0] || sh.getRange(4, W).getValue() !== SJ_HEAD[W - 1]) sjDesign_(sh);
    const n = g => rows.filter(x => x.g === g).length, q = t => String(t || '').replace(/"/g, '""');
    sh.getRange(2, 1).setValue('Beddli STATUS f Digylog w had lista katbeddel b wa7dha. Ma tketbi walo hna.   Tjeddat: ' + Utilities.formatDate(now, slTz_(ss), 'dd/MM HH:mm'));
    sh.getRange(3, 1, 1, 7).setValues([['🔴 Daba: ' + n(1), '📅 Lyouma: ' + n(2), '🟠 PDR: ' + n(3), '🟡 Sowel: ' + n(4), '⚫ ' + n(5), '⏳ ' + n(6), 'Khasshom khedma: ' + (rows.length - n(6))]]);
    const old = sh.getLastRow() - SJ_FIRST + 1;
    if (old > 0) { sh.getRange(SJ_FIRST, 1, old, W).clearContent(); sh.getRange(SJ_FIRST, 1, old, 1).setBackground(null); }
    if (!rows.length) return;
    const msg = encodeURIComponent('السلام عليكم، معاك تعاونية وديان الجنة. الطلبية ديالك واجدة عند الليفرور. واش نأكدو ليك التوصيل؟ ووقتاش يناسبك؟');
    const gid = dg.getSheetId(), T = t => "'" + String(t || '').trim();
    sh.getRange(SJ_FIRST, 1, rows.length, W).setValues(rows.map(x => {
      const v = x.v, p = sjP_(v[4]);
      return [x.what, T(v[3]), T(v[4]), T(v[6]),
        /^[5-7]\d{8}$/.test(p) ? '=HYPERLINK("https://wa.me/212' + p + '?text=' + q(msg) + '","WhatsApp")' : '',
        '=HYPERLINK("#gid=' + gid + '&range=J"&IFERROR(' + (/\d/.test(v[11]) ? 'MATCH("' + q(v[11]) + '",Digylog!L:L,0)' : x.row) + ',' + x.row + '),"7ell")',
        T(v[8]), T(String(v[10]).replace(/\s*\*$/, '') + (v[12] ? ' · ' + v[12] : '')), T(x.last), x.tries || '',
        T(String(v[1]).replace(/🍯/g, '').replace(/\s+/g, ' ')), T(v[7] ? v[7] + ' dh' : '')];
    }));
    sh.getRange(SJ_FIRST, 1, rows.length, 1).setBackgrounds(rows.map(x => [x.g === 6 ? null : SJ_G[x.g][1]]));
    sh.setRowHeights(SJ_FIRST, rows.length, 28);
  } finally { lock.releaseLock(); }
}

// Design b7al "📦 Retours attendus": bleu marine + dhab, ster byed / ster crème
function sjDesign_(sh) {
  const W = SJ_HEAD.length, NAVY = '#0D2A49', GOLD = '#F1A441', CREAM = '#FFF8EB';
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart();
  sh.getBandings().forEach(b => b.remove());
  sh.setFrozenRows(0); sh.clear(); sh.clearConditionalFormatRules();
  if (sh.getMaxColumns() > W) sh.deleteColumns(W + 1, sh.getMaxColumns() - W);
  const R = sh.getMaxRows() - SJ_FIRST + 1;
  sh.getRange(1, 1, sh.getMaxRows(), W).setFontFamily('Montserrat').setFontSize(10).setFontColor(NAVY).setVerticalAlignment('middle').setHorizontalAlignment('left');
  sh.getRange(1, 1, 1, W).merge().setValue('🐝 WIDYAN LJANNA — Suivi lyouma').setFontSize(18).setFontWeight('bold').setBackground(NAVY).setFontColor(GOLD);
  sh.getRange(2, 1, 1, W).merge().setFontStyle('italic').setBackground(NAVY).setFontColor('#FFF7EA');
  sh.getRange(3, 1, 1, W).setFontSize(12).setFontWeight('bold').setBackground(CREAM);
  sh.getRange(4, 1, 1, W).setValues([SJ_HEAD]).setFontWeight('bold').setBackground(GOLD).setHorizontalAlignment('center');
  sh.getRange(SJ_FIRST, 1, R, W).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false).setFirstRowColor('#FFFFFF').setSecondRowColor(CREAM);
  sh.getRange(SJ_FIRST, 1, R, 2).setFontWeight('bold');
  sh.getRange(SJ_FIRST, 3, R, 1).setFontFamily('Roboto Mono').setFontWeight('bold').setFontSize(11);
  sh.getRange(SJ_FIRST, 5, R, 2).setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(SJ_FIRST, 10, R, 1).setHorizontalAlignment('center'); sh.getRange(SJ_FIRST, 12, R, 1).setHorizontalAlignment('right');
  sh.getRange(SJ_FIRST, 1, R, W).setWrap(true);
  [165, 190, 125, 185, 95, 75, 330, 250, 270, 95, 420, 75].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setRowHeight(1, 52); sh.setRowHeight(2, 30); sh.setRowHeight(3, 36); sh.setRowHeight(4, 34);
  sh.setFrozenRows(4); sh.setHiddenGridlines(true); sh.setTabColor(GOLD);
}

function sjOnEdit(e) {
  try {
    if (!e || !e.range || e.range.getSheet().getName() !== 'Digylog') return;
    const c = e.range.getColumn(); if (c !== 9 && c !== 10) return;
    Utilities.sleep(2500);                         // khelli slOnEdit ykteb f Suivi Log lowel
    sjRefresh();
  } catch (err) { console.error(err); }
}

// Run mrra wa7da: triggers + awel lista
function sjInstall() {
  const ss = SpreadsheetApp.getActive();
  ScriptApp.getProjectTriggers().forEach(t => { if (['sjRefresh', 'sjOnEdit'].includes(t.getHandlerFunction())) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('sjRefresh').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('sjOnEdit').forSpreadsheet(ss).onEdit().create();
  sjRefresh();
}
