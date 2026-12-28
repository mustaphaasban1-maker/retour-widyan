/* ============ 2b) 7imaya: status li ma weselch l .SHOP/.COM ============ */

// Kol sa3a (mn ycSyncLivraison): commande f .SHOP/.COM bla status (akher 15 yom) -> n9elbou 3la status dyalha f NEW SHEET.
// Kayktb GHIR ila kan jawab wa7ed wade7. Client 3ndo commande khra 9riba, wla jouj status mkhtalfin -> ma kayktb walo.
const YC_FILL = [   // [feuille, phone, name, product, status] (index mn 0)
  ['Orders', 5, 2, 3, 8], ['Send', 5, 2, 3, 8], ['Fake', 5, 2, 3, 8], ['Annulé', 5, 2, 3, 8],
  ['Pas de réponses', 5, 2, 3, 8], ['Hors Maroc', 5, 2, 3, 8], ['Etat finale', 4, 3, 1, 9],
];
// rows = ycAllRows_ ; src = {feuille: values} ; from/today = yyyymmdd. Katrje3 [{x, status}]
function ycFillMatch_(rows, src, from, today) {
  const miss = rows.filter(x => x.col.status >= 0 && x.status === '' && x.day >= from);
  if (!miss.length) return [];
  const want = {}, hit = {}; miss.forEach(x => { want[x.phone] = 1; });
  YC_FILL.forEach(([n, p, nm, pr, st]) => {
    let day = n === 'Send' || n === 'Hors Maroc' ? today : 0;                      // bla lignes Date: ma n3erfouch nhar
    (src[n] || []).forEach(v => {
      const m = String(v[0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
      if (m && !v[p]) { day = Number(m[3]) * 10000 + Number(m[2]) * 100 + Number(m[1]); return; }
      const ph = ycFixPhone_(v[p]), s = String(v[st] || '').trim();
      if (want[ph] && s) (hit[ph] = hit[ph] || []).push({ day: day, status: s, product: ycProdN_(v[pr]) });
    });
  });
  const out = [];
  miss.forEach(x => {
    if (rows.some(y => y !== x && y.phone === x.phone && y.day >= from - 100)) return;   // jouj commandes 9rab: khelliha l lbnt
    const c = (hit[x.phone] || []).filter(h => h.day >= x.day), u = {};
    c.forEach(h => { u[h.status.toLowerCase()] = h.status; });
    const k = Object.keys(u); if (k.length === 1) out.push({ x: x, status: u[k[0]] });
  });
  return out;
}
function ycFillStatus_() {
  try {
    const C = CacheService.getScriptCache(); if (C.get('ycFill')) return;
    C.put('ycFill', '1', 3500);
    const rows = ycAllRows_(), from = ycDayNum_(15);
    if (!rows.some(x => x.col.status >= 0 && x.status === '' && x.day >= from)) return;
    const ss = SpreadsheetApp.getActive(), src = {};
    YC_FILL.forEach(([n]) => { const s = ss.getSheetByName(n), l = s ? s.getLastRow() : 0; if (l < 1) return;
      const a = Math.max(1, l - 899); src[n] = s.getRange(a, 1, l - a + 1, 10).getDisplayValues(); });
    const add = ycFillMatch_(rows, src, from, ycDayNum_(0));
    add.forEach(({ x, status }) => {
      const cell = x.sh.getRange(x.row, x.col.status + 1);
      if (String(cell.getValue()).trim() !== '' || ycFixPhone_(x.sh.getRange(x.row, x.col.phone + 1).getDisplayValue()) !== x.phone) return;   // tbeddel f had l wa9t
      cell.setValue(status);
      const c = YC_STATUS_COLORS.find(k => k.re.test(status));
      x.sh.getRange(x.row, 1, 1, x.col.width).setBackground(c ? c.bg : null).setFontColor(null);
    });
    if (add.length) console.log('ycFillStatus: ' + add.map(a => a.x.store + ' ' + a.x.row + ' = ' + a.status).join(' | '));
  } catch (e) { console.error('ycFillStatus: ' + e); }
}

