/* =====================================================================
 * efDesign — design dyal "Etat finale" (fichier efTracking.gs, f lekher)
 *   Ster 1: B1 = chher, C1 = nhar (filtre), F1 = résumé.   Ster 2: CHECK (efCheck).   Ster 4: titres.
 *   Ster dyal date: l VALEUR katb9a "Date: 31/12/2026" (scripts kay9rawha), ghir l FORMAT kayban "Jeudi 31/12/2026 — 34 colis · ...".
 *   Blassat dyal colonnes w stora ma kaytbeddlouch. Commande bla status -> "Pas encore".
 *   efdSetup() : mra wa7da (l design kaml).   efdRefresh_() : ar9am, dates jdad, "Pas encore".
 * ===================================================================== */
const EFD = { M0: '📅 Tous les mois', D0: 'Tous les jours', DAY: '#674ea7',
  MO: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
  JO: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'] };
let EFD_CH = false;   // chi status tbeddel f had run -> n3awdo n7sbo

// A = texte li kayban, V = E..K. Kayrje3 iyam: {row, end, d, m, n, l, r, p, blank:[stora]}
function efdDays_(A, V) {
  const out = []; let c = null;
  A.forEach((a, i) => {
    const row = EFT.FIRST + i, tel = String(V[i][0]).trim();
    if (!tel) {
      const m = String(a[0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (m) { const p2 = x => ('0' + x).slice(-2), dt = new Date(+m[3], m[2] - 1, +m[1]);
        out.push(c = { row: row, end: row, d: EFD.JO[dt.getDay()] + ' ' + p2(m[1]) + '/' + p2(m[2]) + '/' + m[3], m: EFD.MO[m[2] - 1] + ' ' + m[3], n: 0, l: 0, r: 0, p: 0, blank: [] }); }
      else if (c) c.end = row;
      return;
    }
    if (!c) return;
    const k = String(V[i][6]).trim(); c.end = row; c.n++;
    if (/^livr/i.test(k)) c.l++; else if (/^(retour|change|annul|refus)/i.test(k)) c.r++; else c.p++;
    if (!k) c.blank.push(row);
  });
  return out;
}
function efdScan_(ef) {
  const n = ef.getLastRow() - EFT.FIRST + 1; if (n < 1) return [];
  return efdDays_(ef.getRange(EFT.FIRST, 1, n, 1).getDisplayValues(), ef.getRange(EFT.FIRST, 5, n, 7).getValues());
}
function efdFmt_(x) {
  const t = '"' + x.d + '      —      ' + x.n + ' colis   ·   ✅ ' + x.l + ' livrés   ·   ↩️ ' + x.r + ' retours   ·   ⏳ ' + x.p + ' pas encore"';
  return [t, t, t, t].join(';');
}
function efdSum_(L) {
  const s = k => L.reduce((a, x) => a + x[k], 0), l = s('l'), r = s('r'), sp = '       ·       ';
  return '⏳ ' + s('p') + ' pas encore' + sp + '✅ ' + l + ' livrées' + sp + '↩️ ' + r + ' retours / change' + sp + 'Taux de livraison ' + (l + r ? Math.round(100 * l / (l + r)) + ' %' : '—');
}
function efdPick_(days, m, d) { return days.filter(x => (m === EFD.M0 || x.m === m) && (d === EFD.D0 || x.d === d)); }
function efdList_(cell, list) {
  const v = cell.getDataValidation(), old = v ? String((v.getCriteriaValues()[0] || []).join('|')) : '';
  if (old !== list.join('|')) cell.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build());
}
const efdUniq_ = a => a.filter((x, i) => a.indexOf(x) === i);

// Résumé + listes dyal chher w nhar
function efdHead_(ef, days) {
  const cm = ef.getRange('B1'), cd = ef.getRange('C1'), months = efdUniq_(days.map(x => x.m)).reverse();
  let m = String(cm.getValue()), d = String(cd.getValue());
  if (m !== EFD.M0 && months.indexOf(m) < 0) m = EFD.M0;
  const dl = efdUniq_(days.filter(x => m === EFD.M0 || x.m === m).map(x => x.d)).reverse();
  if (d !== EFD.D0 && dl.indexOf(d) < 0) d = EFD.D0;
  efdList_(cm, [EFD.M0].concat(months)); efdList_(cd, [EFD.D0].concat(dl));
  if (cm.getValue() !== m) cm.setValue(m); if (cd.getValue() !== d) cd.setValue(d);
  const L = efdPick_(days, m, d), t = efdSum_(L), c = ef.getRange('F1'); if (c.getValue() !== t) c.setValue(t);
  return L;
}
// Filtre: khelli ghir chher / nhar li mkhtar. Stora jdad (te7t) dima kaybano.
function efdApply_(ef) {
  const days = efdScan_(ef), L = efdHead_(ef, days), last = ef.getLastRow();
  ef.showRows(EFT.FIRST, last - EFT.FIRST + 1);
  if (L.length === days.length) return;
  let at = EFT.FIRST;
  L.forEach(x => { if (x.row > at) ef.hideRows(at, x.row - at); at = x.end + 1; });
  if (at <= last) ef.hideRows(at, last - at + 1);
}
function efdRefresh_() {
  const ef = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(EFT.SHEET); if (!ef || ef.getLastRow() < EFT.FIRST) return;
  const days = efdScan_(ef); if (!days.length) return;
  // commande bla status -> "Pas encore" (n3awdo nt2akkdo mn ster 9bel ma nktbo)
  days.forEach(x => x.blank.forEach(r => { const v = ef.getRange(r, 5, 1, 7).getValues()[0]; if (String(v[0]).trim() && !String(v[6]).trim()) ef.getRange(r, 11).setValue('Pas encore'); }));
  const n = ef.getLastRow() - EFT.FIRST + 1, rA = ef.getRange(EFT.FIRST, 1, n, 1), bg = rA.getBackgrounds(), nf = rA.getNumberFormats();
  const neuf = days.filter(x => bg[x.row - EFT.FIRST][0] !== EFD.DAY);
  if (neuf.length) {
    const mg = {}; rA.getMergedRanges().forEach(g => { mg[g.getRow()] = g; });
    neuf.forEach(x => { const g = mg[x.row]; if (g && g.getLastColumn() === EFT.COL) return; if (g) g.breakApart(); ef.getRange(x.row, 1, 1, EFT.COL).merge(); });
    ef.getRangeList(neuf.map(x => 'A' + x.row + ':N' + x.row)).setBackground(EFD.DAY).setFontColor('#ffffff').setFontWeight('bold').setFontSize(12).setFontFamily('Cairo').setHorizontalAlignment('center').setVerticalAlignment('middle');
  }
  days.forEach(x => { const f = efdFmt_(x); if (nf[x.row - EFT.FIRST][0] !== f) ef.getRange(x.row, 1).setNumberFormat(f); });
  efdHead_(ef, days);
}
// Tbdil b lyed: filtre (B1 / C1) wla status (K)
function onEdit(e) {
  try {
    const r = e && e.range; if (!r) return; const ef = r.getSheet(); if (ef.getName() !== EFT.SHEET) return;
    if (r.getRow() === 1 && r.getColumn() <= 3) { if (r.getColumn() <= 2) ef.getRange('C1').setValue(EFD.D0); efdApply_(ef); }
    else if (r.getLastRow() >= EFT.FIRST && r.getColumn() <= 11 && r.getLastColumn() >= 11) efdRefresh_();
  } catch (err) { console.error('onEdit EF: ' + err); }
}
// Mra wa7da: design kaml
function efdSetup() {
  const ef = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(EFT.SHEET), max = ef.getMaxRows(), body = ef.getRange(EFT.FIRST, 1, max - EFT.FIRST + 1, EFT.COL);
  const top = ef.getRange('A1:Q3'); top.breakApart(); top.clearContent(); top.clearNote();
  top.setBackground('#ffffff').setFontColor('#1c1c1c').setFontFamily('Cairo').setFontWeight('bold').setVerticalAlignment('middle').setHorizontalAlignment('center').setBorder(false, false, false, false, false, false);
  ef.getRange('C1:E1').merge(); ef.getRange('F1:N1').merge(); ef.getRange('B2:N2').merge();
  ef.getRange('B1:E1').setBackground('#e0ebff').setFontColor('#1c4587').setFontSize(13);
  ef.getRange('F1:N1').setFontSize(15);
  ef.getRange('B2:N2').setBackground('#f8f9fc').setFontColor('#5f6368').setFontSize(9).setHorizontalAlignment('left').setWrap(true);
  ef.getRange('B1').setValue(EFD.M0); ef.getRange('C1').setValue(EFD.D0);
  ef.setRowHeight(1, 46); ef.setRowHeight(2, 38); ef.setRowHeight(3, 3); ef.setRowHeight(4, 36); ef.setFrozenRows(4);
  ef.getRange('B4:N4').setValues([['Produit', 'Qté', 'Client', 'Téléphone', 'Adresse', 'Ville', 'Prix (DH)', 'Note', 'Confirmation', 'Situation', 'Source', 'Raison', 'TRACKING']]);
  ef.getRange('A4:N4').setBackground('#a4c2f4').setFontColor('#1c1c1c').setFontFamily('Cairo').setFontSize(12).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle');
  [330, 45, 200, 140, 240, 140, 90, 240, 170, 190, 150, 260, 130].forEach((w, i) => ef.setColumnWidth(i + 2, w));
  body.setFontFamily('Cairo').setVerticalAlignment('middle');
  // Alwan 3la 7sab K: n7iydo l 9dam dyal $K, w nkhelliw l khrin
  const keep = ef.getConditionalFormatRules().filter(x => { const b = x.getBooleanCondition(); return !(b && b.getCriteriaType() === SpreadsheetApp.BooleanCriteria.CUSTOM_FORMULA && /\$K\d/i.test(String(b.getCriteriaValues()[0]))); });
  const h = max - EFT.FIRST + 1, bE = [ef.getRange(EFT.FIRST, 1, h, 4), ef.getRange(EFT.FIRST, 6, h, 9)];   // Pas encore: bla E (fih alwan dyal CHECK w historique)
  const add = [['Livrée', '#b7d7a8'], ['Livrée *', '#d9ead3'], ['Pas encore', '#fff2cc', bE], ['Change', '#e6b8af'], ['Retour reçu', '#f4cccc'], ['Retournée', '#f9cb9c']]
    .map(([k, c, g]) => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=$K5="' + k + '"').setBackground(c).setRanges(g || [body]).build());
  ef.setConditionalFormatRules(add.concat(keep));
  efdRefresh_();
  const days = efdScan_(ef); ef.getRange('B1').setValue(days[days.length - 1].m); efdApply_(ef);
  efCheck();
}
