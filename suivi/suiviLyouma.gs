
// ====================================================================
// 📞 Suivi lyouma — lista dyal chkoun khass Zineb t3ayet lih DABA (kat9ra Digylog + Suivi Log, ma katbeddel fihom walo)
// Kattjedded kol 15 d9i9a, w mnin Zineb katbeddel STATUS / NOTE f Digylog.
// ====================================================================
const SJ_SHEET = '📞 Suivi lyouma';
const SJ_HEAD = ['Chno khass', 'Client', 'Téléphone', 'Ville', 'WhatsApp', 'Digylog', 'Tracking', 'Note', 'Status livreur', 'Akher action Zineb', 'Mo7awalat', 'Article', 'Prix'];
const SJ_V = '5';
const SJ_MAX = 4;     // ch7al mn nhar bla jawab 9bel ⚫ Qerrer
const SJ_FIRST = 5;   // 1 titre | 2 chra7 | 3 ar9am | 4 titres | mn 5 = commandes
const SJ_G = {
  1: ['🔴 3ayet daba', '#F9D5D3'],
  2: ['📅 Lyouma', '#D3E3F8'],
  3: ['🟠 3awd 3ayet', '#FBE0C4'],
  4: ['🟡 Sowel l\'client', '#FFF0BF'],
  5: ['⚫ Qerrer', '#DADDE2'],
  6: ['⏳', '#FFFFFF'],
  7: ['↩️ F tri9 retour', '#ECEAE6'],
};
// 🟡: [regex, lon], b tartib
const SJ_Y = [[/3ayet l livreur|akharjach/, '#CDEBE3'], [/Report|Sowel/, '#FFE08A'], [/Programm/, '#E6F0B8'], [/Rappel/, '#FFF4CC'], [/3al9|khbar/, '#E6DCF5']];
const sjY_ = w => { const i = SJ_Y.findIndex(k => k[0].test(w)); return i < 0 ? [9, '#FFF0BF'] : [i, SJ_Y[i][1]]; };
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
  // 7iyed noumarat, walakin khelli tarikh li lasse9 morahom ("AUTRE 06........ 30/12" -> 30/12)
  let s = String(note || '').toLowerCase().replace(/(?:\+?212|0)[\s.\-]?[5-7](?:[\s.\-]?\d){8}(?!\d)/g, ' ')
    .replace(/\+?\d[\d\s.\-]{6,}\d/g, (x, o, t) => { const q = /^\/\d/.test(t.slice(o + x.length)) && x.match(/\s(\d{1,2})$/); return q ? ' ' + q[1] : ' '; });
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

// sa3at bin joj d l iwqat, bla l 7ed (Zineb ma katkhdemch l 7ed)
function sjH_(a, b) {
  let h = (b - a) / 36e5; const d = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  for (; d <= b; d.setDate(d.getDate() + 1)) if (d.getDay() === 0) {
    const e = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    h -= Math.max(0, (Math.min(b, e) - Math.max(a, d)) / 36e5);
  }
  return h;
}

// dig = Digylog (A..M, mn ligne 2) ; log = Suivi Log (A..L, mn ligne 4) ; kollchi getDisplayValues
function sjRows_(dig, log, now) {
  const by = {};
  log.forEach(r => { const t = slT_(r[5]), p = sjP_(r[3]); if (/\d/.test(t)) { by[t + '|' + p] = r; by[t + '|' + sjN_(r[2])] = r; } else if (p) by['P' + p] = r; });
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const out = []; let dr = null;                                                          // dr = nhar dyal "Date: dd/MM/yyyy" lfoug l commande
  dig.forEach((v, i) => {
    if (/^Date:/.test(v[0])) dr = sjT_(String(v[0]).replace(/^Date:\s*/, ''), now);
    if (!v[4] || /^Date:/.test(v[0])) return;
    const k = sjN_(v[10]).replace(/\s*\*$/, ''), j = sjN_(v[9]);
    const back = /retour/.test(k) && !/retourn|reçu/.test(k);                            // mazal f tri9 retour
    const home = /retourn/.test(k);                                                      // Digylog: "Retournée" w mazal ma tscannatch
    if (/^livr|^change/.test(k) || (/retour/.test(k) && !back && !home)) return;                                   // salat wla raj3a
    if (/retour re|^livr/.test(j)) return;                                               // tscana (app Retour) wla tsellem
    const relc = /relanc/.test(j), dec = relc || /annuler|demande de retour|pas int|retour/.test(j);   // Zineb deja 9errat         // Zineb deja 9errat
    const t = slT_(v[11]), p = sjP_(v[4]);
    const L = /\d/.test(t) ? (by[t + '|' + p] || by[t + '|' + sjN_(v[3])]) : by['P' + p];
    const steps = L ? String(L[6]).split('→').map(x => x.trim()).filter(Boolean) : [];
    let act = L ? sjT_(L[1], now) : null, last = L ? L[1] + ' · ' + sjS_(L[7]) : 'Walo mazal'; const chg = sjT_(v[12], now);
    // STATUS f Digylog howa l 7a9: ila Log fih akher status mkhtalef (chi 7ed rejje3 STATUS bla ma ytsjjel) -> nakhdo l mra li dart fiha had STATUS
    const st0 = x => sjN_(sjS_(x));
    if (L && v[9] && st0(L[7]) !== st0(v[9])) {
      const m = steps.filter(x => st0(x.replace(/^\d{1,2}\/\d{1,2}\s*/, '')) === st0(v[9])).pop(), dd = m && (m.match(/^\d{1,2}\/\d{1,2}/) || [])[0];
      if (dd) act = sjT_(dd, now) || act;
      last = (dd ? dd + ' · ' : '') + sjS_(v[9]);
    }
    const isP = /^pas de r/.test(j), isW = /n3awd/.test(j),       // isW = "⏳ N3awd lih l3chiya": 3aytat, ma jawebch, w ghadi t3awd lyouma (mazal ma salat)
      isC = /makharjach/.test(j), ok = /en cours/.test(j) || isC,      // isC = "Client confirmé ✅ Colis makharjach ⚠️": client baghi, Digylog mazal ma scana l colis
      isR = /reporter|voyage|d.argent|^client int/.test(j), isL0 = /livreur/.test(j);
    // Mo7awalat = IYAM (jouj "Pas de réponse" f nafs nhar = nhar wa7ed). "3er jour" mktouba kat3ref bo7dha
    const pd = {}; let tries = 0, num = 0;
    for (let q = steps.length - 1; q >= 0 && /pas de r|n3awd/i.test(steps[q]); q--) if (/pas de r/i.test(steps[q])) {
      const m = steps[q].match(/^(\d{1,2})\/(\d{1,2})/), x = steps[q].match(/(\d)\s*er? jour/i);
      pd[m ? +m[1] + '/' + +m[2] : 'q' + q] = 1; if (!num) num = x ? +x[1] : 1;
    }
    const lv = j.match(/(\d)\s*er jour/), pToday = pd[now.getDate() + '/' + (now.getMonth() + 1)];
    if (isP || isW) tries = Math.max(Object.keys(pd).length, num, isP ? (lv ? +lv[1] : 1) : 0);
    const nh = tries + (pToday || (isP && act && act >= today) ? 0 : 1);                  // chhal mn nhar f had l 3ayta
    if (!chg && !isP && !isW && !isR && /changement/.test(j) && !(dr && sjH_(dr, now) > 96)) return;                             // colis mcha l client jdid: status dyal l client l9dim
    const fresh = !act || (chg && chg > act);                                            // livreur beddel mn ba3d akher action
    const hot = /annul|refus|injoign|incorrect/.test(k), rep = /report|rappel|programm/.test(k);
    const due = isR || (!isP && !isW && rep) ? sjDue_(v[8], act || chg || now) : null;
    let g = 0, isL = false;
    // colis 3al9: status 3adi w ma tbddelch 48 sa3a | COLIIX / Agadir / bla status: 3 iyam bla khbar (mn akher 7aja w9e3at, bla l 7ed)
    const mute = !k || k === 'coliix', base = [dr, act, chg].filter(Boolean).sort((a, b) => b - a)[0];
    const idle = base ? sjH_(base, now) : 0, still = !hot && !rep ? idle : 0, lim = mute || !chg ? 72 : 48, old = still > lim;
    // Zineb hedrat m3a l client w dart "Traiter en cours": kat7iyd mn lista 7ta ybeddel l livreur status.
    // Ila daz 24 sa3a w l livreur ma dar walo -> katrje3 (khass appel l livreur)
    const wait = act && !fresh && ok && (hot || rep), stuck = wait && now - act > 864e5;
    if (wait && !stuck) return;
    isL = isL0 && (!act || !fresh || rep);                                               // livreur t7errek mn ba3d: safi (ila 3awd 7bes 48 sa3a -> colis 3al9)
    const stay = isC && k && k !== 'coliix' && !hot && !rep && !back && !home && !/en cours de livraison|par livreur/.test(k);   // mazal f dispatch / hub
    if (stay && act >= today) return;                                                    // Zineb dazt lyouma. Ghedda ila mazal ma khrej: 3ayet l Digylog
    const rt = dec && !back && !home;
    if (rt && idle <= 72) return;                                                        // 9errat w l colis mazal ma t7errek 3 iyam -> kayban
    if (back || home) g = 7;
    else if (rt) g = 4;
    else if (stuck || stay) g = 4;
    else if (hot && fresh) g = 1;
    else if (due) g = due <= now ? 2 : 6;
    else if (isL) g = 4;
    else if (isW) g = 3;
    else if (isP) g = tries >= SJ_MAX && !(act && act >= today && act.getHours() < 14 && now.getHours() < 16) ? 5 : 3;   // 9arar machi f sba7: l client y9der yjaweb
    else if (hot) g = 1;
    else if (rep || isR || old) g = 4;
    if (!g) return;
    let what = SJ_G[g][0];
    if (g === 1 && /incorrect/.test(k)) what = '🔴 Sl7 ' + (/ville/.test(k) ? 'l\'mdina' : 'nmra');
    if (g === 2) what = due < today ? '📅 Fat nharha' : '📅 Lyouma';
    if (g === 6) what = '⏳ ' + ('0' + due.getDate()).slice(-2) + '/' + ('0' + (due.getMonth() + 1)).slice(-2);
    const kol = g === 4 && !rt && !stuck && !stay && !isL && !isR && !rep;                                // 7ala "3al9 / bla khbar"
    if (g === 4 && (stuck || isL)) what = '🟡 3ayet l livreur';
    if (g === 4 && isR) what = '🟡 Sowel imta';
    // 🟡: kol sabab b smiyto (machi kolchi "Sowel l'client")
    if (g === 4 && !rt && !stuck && !isL && rep) what = act && ok && sjH_(act, now) <= 48 ? '🟡 3ayet l livreur'   // client 9bel w livreur ma wesselch
      : /rappel/.test(k) ? '🟡 Rappel: 3ayet l client' : /programm/.test(k) ? '🟡 Programmée: sowel imta' : '🟡 Reportée: sowel imta';
    if (stay) what = '🟡 Makharjach: 3ayet Digylog';
    if (home) what = '↩️ Retournée, scannih';
    if (rt) what = relc ? '🟡 Colis 3al9' : '🟡 Retour 3al9';
    if (kol) what = mute ? '🟡 Bla khbar' : '🟡 Colis 3al9';
    if (g === 3) {
      const td = act && act >= today, n = ', nhar ' + nh + (nh >= SJ_MAX ? ' (akher)' : '');
      if (isW) what = (td && now.getHours() < 14 ? '🟠 N3awd l3chiya' : '🟠 3awd daba') + n;
      else if (tries >= SJ_MAX) what = '🟠 3awd l3chiya' + n;
      else if (td && act.getHours() >= 14) what = '🟠 Salat lyouma, ghedda nhar ' + (nh + 1);
      else what = (act && now - act < 2 * 36e5 ? '🟠 Mor chi sa3tayn' : '🟠 3awd 3ayet') + n;
    }
    // 3nd men l mochkil? Z = Zineb ma ktbat walo ktar mn 24 sa3a | D = livreur/Digylog | C = client | T = mazal f lwa9t (9el mn 24 sa3a)
    const lt = d => d ? sjH_(d, now) : 999, f = d => d ? ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) : '';
    let who = 'T', why = '';
    if (g === 1) {
      if (fresh && chg && lt(chg) > 24) { who = 'Z'; why = String(v[10]).replace(/\s*\*$/, '') + ' mn ' + v[12] + ' w ma tktb walo'; }
      else if (fresh && act && ok) { who = 'D'; why = 'Client 9bel f ' + f(act) + ' w livreur dar ' + String(v[10]).replace(/\s*\*$/, ''); }
    } else if (g === 2 && due < today) {
      const seen = act && act >= due; who = seen ? 'D' : 'Z';
      why = seen ? 'Zineb hedrat f nharha w ma tlivratch' : 'Nharha kan ' + f(due) + ' w ma tktb walo mn b3d';
    } else if (g === 3 || g === 5) {
      who = lt(act) > 24 ? 'Z' : 'C';
      why = isW ? 'Ma jawebch f ' + (act ? f(act) : '?') + (who === 'Z' ? ' w ma t3awdch lih' : ', mazal khass t3awd lih') : who === 'Z' ? (g === 5 ? 'Khassha tqerrer mn ' : 'Akher mo7awala ') + (act ? f(act) : 'ma kaynach') : 'Ma jawebch (nhar ' + tries + ')';
    } else if (g === 4) {
      if (rt) { who = 'D'; why = sjS_(v[9]) + ' mn ' + f(base) + ' w l colis ma t7errekch'; }
      else if (stay) { who = 'D'; why = 'Client confirmé f ' + f(act) + ' w l colis mazal ' + String(v[10]).replace(/\s*\*$/, ''); }
      else if (stuck) { who = 'D'; why = 'Client 9bel f ' + f(act) + ' w livreur ma t7errekch'; }
      else if (isL) { who = 'D'; why = 'Mochkil m3a l livreur' + (act ? ' mn ' + f(act) : ''); }
      else if (kol && !mute) { who = 'D'; why = String(v[10]).replace(/\s*\*$/, '') + ' mn ' + f(base) + ' w ma t7errekch'; }
      else if (kol) { who = still > lim + 24 ? 'Z' : 'T'; why = (k ? 'COLIIX' : 'Bla status') + ' mn ' + f(base) + ', khass chi 7ed ysowel'; }
      else if (isR) { who = 'Z'; why = sjS_(v[9]) + ' bla nhar f NOTE'; }
      else if (fresh && act && ok && lt(chg) <= 24) { who = 'D'; why = 'Client 9bel f ' + f(act) + ' w livreur ejjelha'; }
      else if (lt(chg) > 24) { who = 'Z'; why = (/programm/.test(k) ? 'Programmée mn ' : 'Livreur ejjelha mn ') + (v[12] || '?') + ' w ma tktb walo'; }
    } else if (g === 6) { who = 'C'; why = 'Client ejjel'; }
    else if (g === 7) { who = 'R'; why = home ? 'Retournée w ma tscannatch' : 'Raj3a'; }
    out.push({ rt: rt, w: isW, st: stay, liv: g === 4 && isL, who: who, why: why, key: /\d/.test(t) ? t : 'P' + p, g: g, due: due, act: act, chg: chg, what: what, row: i + 2, tries: tries, v: v, last: last });
  });
  const ts = d => d ? d.getTime() : 0, o4 = x => x.g === 4 ? sjY_(x.what)[0] : 0;                // 🟡: kol sabab majmou3
  return out.sort((a, b) => a.g - b.g || o4(a) - o4(b) || (a.g === 6 ? ts(a.due) - ts(b.due) : ts(a.act) - ts(b.act)) || ts(a.chg) - ts(b.chg));
}

// Ster li fih nafs tracking w nafs nmra. Ila ster t7errek: b tracking. Ila ma kaynch: ster li kan.
function sjLink_(gid, v, row, q) {
  const t = String(v[11] || ''), k = q(t);
  const n = /\d/.test(t) ? 'IF(INDEX(Digylog!L:L,' + row + ')="' + k + '",' + row + ',IFERROR(MATCH("' + k + '",Digylog!L:L,0),' + row + '))' : String(row);
  return '=HYPERLINK("#gid=' + gid + '&range=D"&' + n + '&":M"&' + n + ',"7ell")';
}

function sjRefresh() {
  const lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return;
  try {
    const ss = SpreadsheetApp.getActive(), dg = ss.getSheetByName('Digylog'), lg = ss.getSheetByName(SL_SHEET);
    if (!dg || !lg) return;
    const now = new Date(), W = SJ_HEAD.length;
    const logV = lg.getRange(SL_FIRST, 1, Math.max(lg.getLastRow() - SL_FIRST + 1, 1), SL_W).getDisplayValues();
    const digV = dg.getRange(2, 1, Math.max(dg.getLastRow() - 1, 1), 13).getDisplayValues(), rows = sjRows_(digV, logV, now);
    sjControl_(ss, rows, logV, now, digV);
    let sh = ss.getSheetByName(SJ_SHEET);
    if (!sh) sh = ss.insertSheet(SJ_SHEET, dg.getIndex());
    const PR = PropertiesService.getDocumentProperties();
    if (sh.getRange(SJ_FIRST - 1, 1).getValue() !== SJ_HEAD[0] || PR.getProperty('SJ_V') !== SJ_V) { sjDesign_(sh); PR.setProperty('SJ_V', SJ_V); }
    // Page 9dima bla Tracking: zid l colonne mor "Digylog", w khelli l format li dar l user kif howa
    if (sh.getRange(SJ_FIRST - 1, 7).getValue() !== 'Tracking') {
      sh.insertColumnAfter(6); sh.setColumnWidth(7, 130);
      sh.getRange(SJ_FIRST - 1, 7).setValue('Tracking');
      sh.getRange(SJ_FIRST, 7, sh.getMaxRows() - SJ_FIRST + 1, 1).setFontFamily('Roboto Mono').setFontWeight('bold');
    }
    const n = g => rows.filter(x => x.g === g).length, q = t => String(t || '').replace(/"/g, '""');
    sh.getRange(2, 1).setValue('Beddli STATUS f Digylog w had lista katbeddel b wa7dha. Ma tketbi walo hna.   Tjeddat: ' + Utilities.formatDate(now, slTz_(ss), 'dd/MM HH:mm'));
const card = (c, top, sub) => sh.getRange(3, c).setRichTextValue(SpreadsheetApp.newRichTextValue().setText(top + '\n' + sub)
      .setTextStyle(0, top.length, SpreadsheetApp.newTextStyle().setFontSize(12).setBold(true).build())
      .setTextStyle(top.length + 1, top.length + 1 + sub.length, SpreadsheetApp.newTextStyle().setFontSize(8).setBold(false).build()).build());
    
    card(1, '🔴 ' + n(1) + '  3ayet daba', 'Livreur 7bes l colis'); card(2, '📅 ' + n(2) + '  Nharha lyouma', 'Client 9al "nhar flan"');
    card(3, '🟠 ' + n(3) + '  3awd', 'Client ma jawebch'); card(4, '🟡 ' + n(4) + '  Sowel', 'Chouf 3lach w7lat');
    card(5, '⚫ ' + n(5) + '  Qerrer', SJ_MAX + ' iyam ma jawebch'); card(8, '⏳ ' + n(6) + '  Tsenna, ma tdiri walo', 'Client ejjel, mazal ma wsel nharha');
    card(9, '👉 ' + (rows.length - n(6) - n(7)) + '  khasshom khedma', 'Chra7: page ' + SJ_CTRL);
    card(10, '↩️ ' + n(7) + '  F tri9 retour', 'Raj3in l magasin, ghir l khbar');
    PR.setProperty('SJ_TICK', sjHash_(digV.map(v => v.slice(8))));
    const old = sh.getLastRow() - SJ_FIRST + 1;
    if (old > 0) { sh.getRange(SJ_FIRST, 1, old, W).clearContent(); sh.getRange(SJ_FIRST, 1, old, W).setBackground(null); }
    if (!rows.length) return;
    const gid = dg.getSheetId(), T = t => "'" + String(t || '').trim();
    sh.getRange(SJ_FIRST, 1, rows.length, W).setValues(rows.map(x => {
      const v = x.v, p = sjP_(v[4]);
      return [x.what, T(v[3]), T(v[4]), T(v[6]),
        /^[5-7]\d{8}$/.test(p) ? '=HYPERLINK("https://wa.me/212' + p + '","WhatsApp")' : '',
        sjLink_(gid, v, x.row, q),   // kay3ellem ster kaml f Digylog (Client -> Akher tbdil)
        T(v[11]),
        T(v[8]), T(String(v[10]).replace(/\s*\*$/, '') + (v[12] ? ' · ' + v[12] : '')), T(x.last), x.tries || '',
        T(String(v[1]).replace(/🍯/g, '').replace(/\s+/g, ' ')), T(v[7] ? v[7] + ' dh' : '')];
    }));
    sh.getRange(SJ_FIRST, 1, rows.length, W).setBackgrounds(rows.map(x => Array(W).fill(x.g === 6 ? null : x.g === 4 ? sjY_(x.what)[1] : SJ_G[x.g][1])));   // ster kaml b lon dyal l 7ala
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
  sh.getRange(1, 1, sh.getMaxRows(), W).setFontFamily('Montserrat').setFontSize(11).setFontColor(NAVY).setVerticalAlignment('middle').setHorizontalAlignment('center');
  sh.getRange(1, 1, 1, W).merge().setValue('🐝 WIDYAN LJANNA — Suivi lyouma').setFontSize(18).setFontWeight('bold').setBackground(NAVY).setFontColor(GOLD);
  sh.getRange(2, 1, 1, W).merge().setFontStyle('italic').setBackground(NAVY).setFontColor('#FFF7EA');
  sh.getRange(3, 1, 1, W).setBackground(CREAM).setWrap(true); sh.getRange(3, 5, 1, 2).merge();
  sh.getRange(4, 1, 1, W).setValues([SJ_HEAD]).setFontWeight('bold').setBackground(GOLD).setHorizontalAlignment('center');
  sh.getRange(SJ_FIRST, 1, R, W).applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false).setFirstRowColor('#FFFFFF').setSecondRowColor(CREAM);
  sh.getRange(SJ_FIRST, 1, R, 2).setFontWeight('bold');
  sh.getRange(SJ_FIRST, 3, R, 1).setFontFamily('Roboto Mono').setFontWeight('bold').setFontSize(11);
  sh.getRange(SJ_FIRST, 5, R, 2).setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(SJ_FIRST, 7, R, 1).setFontFamily('Roboto Mono').setFontWeight('bold');
  sh.getRange(SJ_FIRST, 1, R, W).setWrap(true);
  [235, 257, 252, 185, 95, 63, 130, 330, 250, 304, 127, 420, 75].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.setRowHeight(1, 52); sh.setRowHeight(2, 30); sh.setRowHeight(3, 50); sh.setRowHeight(4, 34); sh.setRowHeight(5, 28);
  sh.setFrozenRows(4); sh.setHiddenGridlines(true); sh.setTabColor(GOLD);
}

// ====================================================================
// 📊 Contrôle suivi — l Mustapha: 3nd men l mochkil (Zineb / Digylog / client), programme, chra7 dyal l ikonat, 7 iyam li fato
// ====================================================================
const SJ_CTRL = '📊 Contrôle suivi';
const SJ_LATE = '16:30';   // li ban mor had lwa9t kayt7seb l ghedda (Zineb katkhrej)
const SJ_LEG = [
  ['🔴 3ayet daba', 'Livreur dar Annulée / Injoignable / nmra wla mdina ghalta', 'T3ayet l client f l 7in, 9bel ma yrje3 l colis'],
  ['📅 Lyouma', 'Client 9al "jibouha nhar flan" w dak nhar wsel', 'T2akked m3a l client w dir "Traiter en cours de livraison"'],
  ['🟠 3awd 3ayet, nhar 2', 'Client ma jawebch lbare7. Lyouma nhar 2', 'T3ayet f w9t mkhtalef, w tsift WhatsApp'],
  ['🟠 N3awd l3chiya, nhar 2', 'Zineb 3aytat f sba7 w ma jawebch. Mazal ma salat, ma kayt7sebch nhar', 'Mor 14:00 t3awd t3ayet. Jaweb: beddel STATUS. Ma jawebch: Pas de réponse (nhar 2 = 2er jour)'],
  ['🟡 Reportée: sowel imta', 'Livreur ejjelha bla ma n3rfo 3lach', 'T3ayet l client w tkteb nhar f NOTE'],
  ['🟡 Rappel: 3ayet l client', 'Digylog katgoul "Rappel en cours": livreur mazal ma tsellem', 'T3ayet l client: wach baghiha lyouma wla nhar akhor'],
  ['🟡 Programmée: sowel imta', 'Digylog berrmjat livraison l nhar akhor, w ma 3refnach imta', 'Sowel l client imta, w kteb nhar f NOTE'],
  ['🟡 Makharjach: 3ayet Digylog', 'Client confirmé lbare7, w l colis mazal f dispatch (ma tscanach)', 'T3ayet l Digylog ykhrjouh. Ma kayt7sebch 3la Zineb'],
  ['🟡 3ayet l livreur', 'Client 9bel, walakin livreur ejjelha 3awtani wla ma dar walo f 24 sa3a', 'T3ayet l livreur wla l Digylog'],
  ['🟡 3ayet l livreur', 'Nti drti "Problem avec le livreur"', 'T3ayet l livreur wla l Digylog'],
  ['🟡 Sowel imta', 'En Voyage / Pas d\'argent / Client intéressé / reporter, bla nhar', 'T3ayet l client w tkteb nhar f NOTE'],
  ['🟡 Colis 3al9', 'Status dyal Digylog ma tbddelch ktar mn 48 sa3a', 'T3ayet l Digylog, w dir "Traiter en cours de livraison"'],
  ['🟡 Bla khbar', 'COLIIX, Agadir wla bla status: 3 iyam bla ma n3rfo fin wslat', 'Tsowel wach wslat w tbeddel STATUS'],
  ['🟡 Retour 3al9', 'Drti annuler / demande de retour / pas intéressé, w l colis ma t7errekch 3 iyam', 'T3ayet l Digylog yrej3o l colis (machi l client)'],
  ['⚫ Qerrer', SJ_MAX + ' iyam w ma jawebch', 'T3tiha l client akhor wla tkhlliha trje3'],
  ['⏳ 25/12', 'Client ejjel, nharha mazal ma wsel', 'Walo. Kattla3 b wa7dha f nharha'],
  ['↩️ F tri9 retour', 'L colis raj3 l magasin', 'Walo. Ma kayt7sebch f l khedma'],
  ['↩️ Retournée, scannih', 'Digylog katgoul rej3at, walakin ma tscannatch f magasin', 'T9elbo 3lih f magasin w tscanniwh. Ma kaynch: talbo bih Digylog'],
];
// Chno 9al l client -> STATUS -> NOTE
const SJ_HOW = [
  ['"Ana msafer 7ta l 28"', 'En Voyage', '28'],
  ['"Ma3ndich flous, ghedda"', 'Pas d\'argent', 'ghda'],
  ['"Sifto nhar 25"', 'Traiter (reporter)', 'le 25'],
  ['"L livreur ma 3ayetch liya"', 'Problem avec le livreur', 'ma darori walo'],
  ['Baghi l colis, w mazal "En cours de dispatch"', 'Client confirmé ✅ Colis makharjach ⚠️', 'ma darori walo'],
  ['Ma jawebch f sba7', '⏳ N3awd lih l3chiya', 'msg / bv'],
  ['Ma jawebch 7ta l3chiya', 'Pas de réponse (1er, 2er, 3er, 4er jour)', 'msg / bv'],
];

// Chkoun khassou khedma lyouma w chkoun tdar: {d, k: {key: [smiya, groupe, wa9t li ban, wa9t li tdar | 'L' = t7el b wa7dou | '']}}
function sjTrack_(day, rows, logV, now) {
  const p2 = x => ('0' + x).slice(-2), d = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate()), hm = p2(now.getHours()) + ':' + p2(now.getMinutes());
  let closed = null;
  if (!day || day.d !== d) { closed = day || null; day = { d: d, k: {} }; }
  const cur = {};
  rows.forEach(x => { cur[x.key] = x; if (x.g <= 5 && !x.rt && !x.st && !day.k[x.key]) day.k[x.key] = [String(x.v[3]).trim().slice(0, 18), x.g, hm, '']; });
  const act = {}, dm = p2(now.getDate()) + '/' + p2(now.getMonth() + 1) + ' ';
  logV.forEach(r => { if (String(r[1]).indexOf(dm) !== 0) return; const t = slT_(r[5]), k = /\d/.test(t) ? t : 'P' + sjP_(r[3]); if (!act[k] || act[k] < r[1]) act[k] = r[1]; });
  Object.keys(day.k).forEach(k => {
    const x = cur[k], a = act[k], e = day.k[k];
    const pend = x && x.g <= 5 && !(!x.w && (x.g === 3 || x.g === 5 || x.liv) && a);
    e[3] = pend ? '' : a ? a.slice(6, 11) : 'L';
  });
  return { day: day, closed: closed };
}
function sjSum_(day) {
  const v = Object.values(day.k).filter(e => e[2] < SJ_LATE), by = v.filter(e => e[3] !== 'L');
  const left = Object.keys(day.k).filter(k => { const e = day.k[k]; return e[2] < SJ_LATE && !e[3]; });   // tracking, wla "P6........|smiya" ila ma kaynch tracking
  return { d: day.d, need: by.length, done: by.length - left.length, left: left.map(k => k + '|' + (k[0] === 'P' ? day.k[k][0] : String(day.k[k][0]).trim().slice(0, 8))), self: v.length - by.length };
}

// Tracking li b9aw -> [[ktaba, link l ster dyalo]]: feuille Digylog, wla Etat finale ila l commande khrjat mn Digylog
function sjLeft_(ss, digV, logV) {
  const dg = ss.getSheetByName('Digylog'), ef = ss.getSheetByName('Etat finale'), T = {}, P = {};
  // Colis "Change": nefs tracking 3nd 2 clients -> l ster kayt3ref b tracking + bdayt smiya (8 7orouf)
  const n8 = n => String(n || '').trim().slice(0, 8), RX = /^S[0-9A-F]{7}[A-Z]$/;
  const DG = { g: dg.getSheetId(), c: 'Digylog!L:L', b: 'M' }, EF = ef && { g: ef.getSheetId(), c: "'Etat finale'!N:N", b: 'N' };
  const put = (w, r, t, p, n) => { const u = [w, r]; t = slT_(t); p = sjP_(p); if (RX.test(t)) { T[t] = u; T[t + '|' + n8(n)] = u; } if (p) P[p] = u; };
  if (ef && ef.getLastRow() > 5) { const n = Math.min(1500, ef.getLastRow() - 4), r0 = ef.getLastRow() - n + 1; ef.getRange(r0, 4, n, 11).getDisplayValues().forEach((v, i) => { if (v[1]) put(EF, r0 + i, v[10], v[1], v[0]); }); }
  digV.forEach((v, i) => { if (v[4] && !/^Date:/.test(v[0])) put(DG, i + 2, v[11], v[4], v[3]); });
  // iyam 9dam: kan mtsejjel ghir smiya. Tracking mn Suivi Log ila kant smiya wa7da f dak lwa9t
  const L = logV.map(r => { const m = String(r[0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m && { d: Date.UTC(+m[3], m[2] - 1, +m[1]), n: String(r[2]).trim().slice(0, 18), t: slT_(r[5]) }; }).filter(x => x && /^S[0-9A-F]{7}[A-Z]$/.test(x.t));
  const old = (n, d) => { const D = Date.UTC(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8)), c = Array.from(new Set(L.filter(x => x.n === n && x.d <= D && x.d > D - 16 * 864e5).map(x => x.t))); return c.length === 1 ? c[0] : ''; };
  // l formula katqelleb 3la ster b rasha: ila t7errek, wla khrej mn Digylog l Etat finale, l lien kaybqa s7i7
  const url = (w, m) => '"#gid=' + w.g + '&range=D"&' + m + '&":' + w.b + '"&' + m, mt = (w, t) => 'MATCH("' + t + '",' + w.c + ',0)';
  const live = (u, t) => { const w = u[0], r = u[1]; if (!t) return url(w, r);
    return 'IFERROR(' + url(w, 'IF(INDEX(' + w.c + ',' + r + ')="' + t + '",' + r + ',' + mt(w, t) + ')') + ',' + (w === DG && EF ? 'IFERROR(' + url(EF, mt(EF, t)) + ',' + url(w, r) + ')' : url(w, r)) + ')'; };
  return h => h.left.map(k => {
    const q = k.indexOf('|'), a = q < 0 ? k : k.slice(0, q), n = q < 0 ? '' : k.slice(q + 1);
    if (q > 0 && /^P\d+$/.test(a)) return [n || 'bla tracking', P[a.slice(1)] && live(P[a.slice(1)])];
    const t = RX.test(a) ? a : old(k, h.d), u = t && (T[t + '|' + n8(RX.test(a) ? n : k)] || T[t]);
    return [t || (q < 0 ? k : a), u && live(u, t)];
  });
}
function sjControl_(ss, rows, logV, now, digV) {
  const P = PropertiesService.getDocumentProperties(), rd = (k, z) => { try { return JSON.parse(P.getProperty(k)) || z; } catch (e) { return z; } };
  const tr = sjTrack_(rd('SJ_DAY', null), rows, logV, now); let hist = rd('SJ_HIST', []);
  if (tr.closed) { const c = sjSum_(tr.closed); c.left = c.left.slice(0, 30); if ((c.need || c.self) && new Date(c.d + 'T12:00:00').getDay() !== 0) hist = [c].concat(hist).slice(0, 7); P.setProperty('SJ_HIST', JSON.stringify(hist)); }
  P.setProperty('SJ_DAY', JSON.stringify(tr.day));

  const TK = 5, W = 5 + TK, NAVY = '#0D2A49', GOLD = '#F1A441', CREAM = '#FFF8EB', WH = '#FFFFFF';
  const V = [], B = [], F = [], S = [], C = [], H = [];
  const add = (r, o) => { o = o || {}; const f = x => Array(W).fill(x); if (!o.raw) r = r.slice(0, 5).concat(Array(5).fill('')).slice(0, 5).concat(Array(TK - 1).fill(''), r[5] === undefined ? '' : r[5]);   // blast E = TK colonnes sghar (tracking wa7ed f kol cellule)
   
    V.push(r); B.push(o.bgs || f(o.bg || WH)); F.push(f(o.b ? 'bold' : 'normal').map((x, i) => o.b1 && i === 0 ? 'bold' : x)); S.push(f(o.s || 10)); C.push(f(o.c || NAVY)); H.push(o.h || 28); };
  const sec = t => { add([], { h: 14 }); add([t], { bg: NAVY, c: GOLD, b: 1, s: 13, h: 36 }); };
  const head = r => add(r, { bg: GOLD, b: 1, h: 30 });
  const n = w => rows.filter(x => x.who === w).length, day = Object.values(tr.day.k).filter(e => e[3] !== 'L' && e[2] < SJ_LATE);
  const Z = n('Z'), D = n('D');

  add(['🐝 WIDYAN LJANNA — Contrôle suivi'], { bg: NAVY, c: GOLD, b: 1, s: 18, h: 52 });
  add(['Katjedded b wa7dha kol 15 d9i9a. Tjeddat: ' + Utilities.formatDate(now, slTz_(ss), 'dd/MM HH:mm')], { bg: NAVY, c: '#FFF7EA', h: 28 });

  sec('1. 3nd men l mochkil daba?');
  head(['3nd men', 'Ch7al', 'Kifach kan7sbouha']);
  add(['👩 Zineb', Z, 'Mochkil khasso khedma w ma tktb walo f STATUS ktar mn 24 sa3a (bla l 7ed)'], { b1: 1, bg: '#F9D5D3' });
  add(['🚚 Digylog', D, 'Client 9bel m3a Zineb, w livreur 3awd 7besha wla ma t7errekch'], { b1: 1, bg: '#D3E3F8' });
  add(['🙋 Client', n('C'), 'Ma jawebch lyouma, wla ejjel l nhar akhor'], { b1: 1, bg: CREAM });
  add(['🆕 Mochkil jdid', n('T'), '9el mn 24 sa3a: Zineb mazal 3ndha lwa9t t7ello. Mor 24 sa3a kaywelli 3nd Zineb'], { b1: 1 });
  add([Z || D ? (Z > D ? '➡️ Daba: ktar 3nd Zineb.' : D > Z ? '➡️ Daba: ktar 3nd Digylog.' : '➡️ Daba: b7al b7al bin Zineb w Digylog.') + ' Chouf smiyat f 6.' : '➡️ Daba: ma kayn 7ta mochkil m3ttel.'], { b: 1, s: 11, h: 32 });
  add(['Rddo lbal: ila Zineb 3aytat w ma beddlatch STATUS, kat7seb "ma dartch". Sowelha 9bel ma t7kem.'], { s: 9, c: '#6B7787' });

  sec('2. Programme dyal Zineb lyouma');
  head(['Sa3a', 'Khasshom', 'Tdaro', 'B9aw', 'Chno tdir']);
  const am = day.filter(e => e[1] <= 2 && e[2] < '12:00'), md = day.filter(e => e[1] >= 3 && e[2] < '12:00'), pm = day.filter(e => e[2] >= '12:00');
  const blk = (h, l, t, i) => { const d = l.filter(e => e[3]).length; add([h, l.length, d, l.length - d, t], { b1: 1, bg: i % 2 ? CREAM : WH }); };
  blk('10:00 - 12:00', am, '🔴 lowlin, mn ba3d 📅', 0);
  blk('12:00 - 14:00', md, '🟠 w 🟡 w ⚫', 1);
  blk('14:00 - 16:00', pm, 'Li tzado mor 12:00, w t3awd 🟠 li ma jawbouch sbah', 0);
  add(['16:00 - 17:00', '—', '—', '—', 'WhatsApp l 🟠 li b9aw, w t2akked kol "reporter" fih nhar f NOTE (ma kayt7sebch b wa7dou)'], { b1: 1, bg: CREAM });

  add(['Li kayban mor 16:30 ma kayt7sebch lyouma, kayt7seb ghedda f sbah.'], { s: 9, c: '#6B7787' });

  sec('3. Nhar b nhar');
  head(['Nhar', 'Khasshom', 'Tdaro', 'B9aw', 'Tracking li b9aw (brek 3lih)', '%']);
  const LK = [], lf = sjLeft_(ss, digV, logV);
  [sjSum_(tr.day)].concat(hist).slice(0, 8).forEach((h, i) => {
    const b = h.need - h.done, l = lf(h), c = l.map(x => x[1] ? '=HYPERLINK(' + x[1] + ',"' + x[0].replace(/"/g, '""') + '")' : "'" + x[0]);
    if (b > l.length) c.push("'+" + (b - l.length));
    for (let k = 0; k === 0 || k < c.length; k += TK) {
      const t = c.slice(k, k + TK).concat(Array(TK).fill('')).slice(0, TK);
      add((k ? ['', '', '', ''] : ["'" + h.d.slice(8) + '/' + h.d.slice(5, 7) + (i ? '' : ' (lyouma)'), h.need, h.done, b]).concat(t, k ? '' : h.need ? "'" + Math.round(100 * h.done / h.need) + '%' : '—'), { raw: 1, b1: 1, bg: i % 2 ? CREAM : WH });
      t.forEach((x, q) => { if (x[0] === '=') LK.push(String.fromCharCode(69 + q) + V.length); });
    }
  });

  sec('4. Chra7 dyal l ikonat');
  head(['Ikon', 'Chno ma3naha', '', '', 'Chno tdir Zineb']);
  SJ_LEG.forEach((l, i) => add([l[0], l[1], '', '', l[2]], { b1: 1, bg: i % 2 ? CREAM : WH }));

  sec('5. STATUS w NOTE: chno tkteb Zineb');
  head(['L client 9al', '', 'STATUS', '', 'NOTE']);
  SJ_HOW.forEach((l, i) => add([l[0], '', l[1], '', "'" + l[2]], { b1: 1, bg: i % 2 ? CREAM : WH }));
  add(['Dima beddli STATUS, machi ghir NOTE. Nhar tktbih b ra9m (28, le 28, 28/12) wla "ghda". "Mn b3d" wla "simana jaya" ma kattfhemch.'], { b: 1, s: 9, h: 30 });

  sec('6. Smiyat: Zineb (' + Z + ') w Digylog (' + D + ')');
  head(['3nd men', 'Client', 'Tracking', 'Ville', '3lach', 'Chno khass']);
  const list = rows.filter(x => x.who === 'Z').concat(rows.filter(x => x.who === 'D'));
  list.forEach(x => add([x.who === 'Z' ? '👩 Zineb' : '🚚 Digylog', "'" + String(x.v[3]).trim(), "'" + (x.v[11] || 'bla tracking'), "'" + x.v[6], x.why, x.what], { b1: 1, bg: x.who === 'Z' ? '#FDF0EF' : '#EFF5FD' }));
  if (!list.length) add(['Walo ✅']);

  let sh = ss.getSheetByName(SJ_CTRL); const isNew = !sh;
  if (isNew) { sh = ss.insertSheet(SJ_CTRL, ss.getSheetByName(SJ_SHEET) ? ss.getSheetByName(SJ_SHEET).getIndex() : ss.getSheetByName('Digylog').getIndex());
    if (sh.getMaxColumns() > W) sh.deleteColumns(W + 1, sh.getMaxColumns() - W);
    [165, 190, 130, 180, 104, 104, 104, 104, 104, 170].forEach((w, i) => sh.setColumnWidth(i + 1, w));
    sh.setHiddenGridlines(true); sh.setTabColor(NAVY); }
  if (sh.getMaxColumns() < W) { sh.insertColumnsAfter(5, W - sh.getMaxColumns()); sh.setColumnWidths(5, TK, 104); }   // page 9dima: 6 colonnes
  sh.clear();
  if (sh.getMaxRows() < V.length + 5) sh.insertRowsAfter(sh.getMaxRows(), V.length + 5 - sh.getMaxRows());
  sh.getRange(1, 1, V.length, W).setValues(V).setBackgrounds(B).setFontWeights(F).setFontSizes(S).setFontColors(C)
    .setFontFamily('Montserrat').setVerticalAlignment('middle').setHorizontalAlignment('left');
  if (LK.length) sh.getRangeList(LK).setFontColor('#1155CC').setFontLine('underline').setFontWeight('bold');
  const hs = H.join(',');
  if (isNew || P.getProperty('SJ_H') !== hs) { let i = 0; while (i < H.length) { let j = i; while (j + 1 < H.length && H[j + 1] === H[i]) j++; sh.setRowHeights(i + 1, j - i + 1, H[i]); i = j + 1; } P.setProperty('SJ_H', hs); }
}

// Kol d9i9a (kay3eyyet liha ycSyncOrders): kat9ra ghir I:M dyal Digylog, w kattjedded lista GHIR ila tbeddel chi status.
// Ma katkhdemch f lil (00:00 -> 7:00), w ay ghalat hna ma kaywe9efch ycSyncOrders.
const sjHash_ = v => Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(v), Utilities.Charset.UTF_8));
function sjTick() {
  try {
    const ss = SpreadsheetApp.getActive(), h = +Utilities.formatDate(new Date(), slTz_(ss), 'H');
    if (h < 7) return;
    const dg = ss.getSheetByName('Digylog');
    const k = sjHash_(dg.getRange(2, 9, Math.max(dg.getLastRow() - 1, 1), 5).getDisplayValues());
    if (k === PropertiesService.getDocumentProperties().getProperty('SJ_TICK')) return;
    sjRefresh();
  } catch (err) { console.error('sjTick: ' + err); }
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
