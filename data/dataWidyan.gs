/**
 * DATA WIDYAN: relance dyal clients 9dam.
 *  Clients      = feuille principale (kolchi).
 *  📞 Appels    = 100 client dima. Li tsalat kat-tbeddel b client jdid f nefs l blassa.
 *  ✅ Confirmés = commandes. Case B2 = ENVOYER -> Orders f NEW SHEET (source: Data).
 * App (…/retour-widyan/data/) kat3ayyet 3la doPost: nefs l khedma, nefs sheet.
 * Install / jdid: Run "daSetup" (mrra wa7da, ma kaymss7 walou ila Clients deja 3amra).
 */
const DA = {
  NEW: '1RT2kmpfMj_6CFgKlU06SejwIzRq7JWNNK_lvSvhK3zk',
  DATAV: '1I1NL48BfSXOX-vuY7NrJrn0JefsH6oRZEB02k89T6mM',
  MARYAM: '1b0nH3-SiE-9qbQPCbsk6z_XMhHbWaHew3GhaEdHvBt4',
  CL: 'Clients', AP: '📞 Appels', CF: '✅ Confirmés', RA: '🔁 Rappels', PR: '📵 Pas de réponse', PI: '❌ Pas intéressé', VI: 'villes', QU: '_Queue', NQ: 1000,
  USERS: ['Sana', 'Mariam', 'Zineb'], PS: [100, 100, 20], N: 220, TZ: 'Africa/Casablanca', RECENT: 90, SAT: 45,   // SAT = Satisfait kayrje3 mor 45 yom. RECENT = client li tlivrat lih f had 90 yom ma kaytl3ch f Appels. Appels: 100 sters lowlin = Sana, 100 li morahom = Mariam, 20 lekhrin = Zineb (PS)
  TEL: 'https://mustaphaasban1-maker.github.io/retour-widyan/appel/#',
  OK: 'Commande', RAP: 'À rappeler', AUT: 'Autre', PDR: 'Pas de réponse', WA: 'WhatsApp', WAJ: 3,   // WhatsApp, ntsennaw jawab: kayrje3 mor 3 iyam
 
  NAT: { 'Commande ✅': '#b6d7a8', 'Pas de réponse 📵': '#ffe599', 'À rappeler 🔁': '#cfe2f3', 'WhatsApp 💬': '#d5f0e3', 'Satisfait - pas maintenant': '#f9cb9c',
    'Pas intéressé ❌': '#ea9999', 'Numéro erroné ⚠️': '#f4cccc', 'Ne plus appeler 🚫': '#e6b8af', 'Autre (voir note) 📝': '#ead1dc' },
  AGADIR: ['agadir', 'ait melloul', 'dcheira el jihadia', 'biougra', 'inezgane', 'tikiouine', 'anza', 'taddart anza', 'sidi bibi', 'lqliâa', 'temsia', 'tarrast', 'bensergao', 'drargua', 'azrou ait melloul', 'kasbah el taher ait melloul', 'al mazar ait melloul'],
};
// Clients (1-based)
const K = { ph: 1, name: 2, city: 3, adr: 4, lastProd: 5, n: 6, lastDate: 7, type: 8, nat: 9, date: 10, prod: 11, prix: 12, note: 13, rap: 14, adr2: 15, busy: 16, wa: 17, src: 18, hist: 19, who: 20, ret: 21 };
const KW = 21;
const K_HEAD = ['Téléphone', 'Smiya', 'Mdina', 'Adresse', 'Akher produit', 'Commandes 9bel', 'Akher commande', 'Type', 'Natija', 'Date akher appel', 'Produit', 'Prix', 'Note', 'Rappel', 'Adresse jdida', 'Commande daba', 'WhatsApp', 'Jat mn', 'Appels 9dam', 'Chkoun', 'Retour'];
// 📞 Appels (1-based)
const A = { who: 1, tel: 2, nat: 3, prod: 4, prix: 5, note: 6, rap: 7, adr2: 8, city: 9, type: 10, lastProd: 11, n: 12, lastDate: 13, adr: 14, hist: 15, waL: 16, wa: 17, ph: 18, row: 19, ret: 20 };
const A_HEAD = ['Client', '📞 Nmra', 'Natija', 'Produit', 'Prix', 'Note', 'Rappel (nhar)', 'Adresse jdida', 'Mdina', 'Type', 'Akher produit', 'Ch7al chra', 'Akher commande', 'Adresse', 'Appels 9dam', 'WhatsApp', 'Siftna WhatsApp', '_tel', '_row', 'Retour'];
const A0 = 4, AW = 20;
// ✅ Confirmés: A..H b nefs tartib dyal Orders
const C_HEAD = ['Date', 'Comment', 'Name', 'Product', 'Price', 'Phone', 'City', 'Address', 'Envoyée', 'Statut livraison', 'Update', 'Data'];
const C0 = 5;   // ster 4 mkhebbi: bach les lignes jdad yakhdo nefs design

// ---------- outils ----------
function daPh_(p) {
  if (typeof p === 'number') p = String(Math.round(p));
  let s = String(p || '').replace(/\D/g, '').replace(/^00/, '');
  if (s.startsWith('212')) s = s.slice(3);
  s = s.replace(/^0+/, '');
  return s.length === 9 ? s : '';
}
function daS_(v) { return String(v == null ? '' : v).trim(); }
function daIs_(v, k) { return daS_(v).startsWith(k); }
function daDay_(d) { return Utilities.parseDate(Utilities.formatDate(d, DA.TZ, 'yyyy-MM-dd'), DA.TZ, 'yyyy-MM-dd'); }
function daToday_() { return daDay_(new Date()); }
// sheet b format français: separateur dyal formules howa ; (ma kanbeddlouch dakchi li bin " ")
function fx_(f) { return f.split('"').map((x, i) => i % 2 ? x : x.replace(/,/g, ';')).join('"'); }
function daF_(d, f) { return d instanceof Date && !isNaN(d) ? Utilities.formatDate(d, DA.TZ, f || 'dd/MM/yyyy') : daS_(d); }
function daTxt_(v) { return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v; }
// chkoun mol had ster f Appels / smiya dyal l app -> smiya s7i7a / "Data Mariam" -> Mariam
function daAt_(ui) { return DA.PS.slice(0, ui).reduce((a, x) => a + x, 0); }          // fin kaybdaw sters dyal user (0 = lowel)
function daUi_(i) { let k = 0; while (k < DA.PS.length - 1 && i >= daAt_(k + 1)) k++; return k; }
function daOwn_(i) { return DA.USERS[daUi_(i)]; }
function daMe_(n) { return DA.USERS.find(x => x.toLowerCase() === daS_(n).toLowerCase()) || DA.USERS[0]; }
function daOf_(v) { const n = daS_(v).replace(/^data\s*/i, ''); return n ? daMe_(n) : ''; }
function daSh_(n) { return SpreadsheetApp.getActive().getSheetByName(n); }

// ---------- tbdilat (kheddama 7ta mn tilifoun) ----------
function onEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet(), n = sh.getName();
  if (n === DA.AP) return daAppelsEdit_(e, sh);
  if (n === DA.CF) return daConfEdit_(e.range, sh);
}
function onOpen() { try { daRefresh(); } catch (err) {} }

function daAppelsEdit_(e, sh) {
  const g = e.range, r0 = g.getRow(), r1 = g.getLastRow(), c0 = g.getColumn(), c1 = g.getLastColumn();
  if (r0 === 2 && c0 === 2) { if (g.getValue() === true) { g.setValue(false); daRefresh(); } return; }
  if (r1 < A0 || (c1 < A.nat) || (c0 > A.city && c1 < A.wa) || c0 > A.wa) return;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const v = daWork_(sh, Math.max(r0, A0), r1, c0 <= A.nat && c1 >= A.nat)[r1 - A0];
    // 👉 : client tsala -> ligne li mor mno, ma tsalach -> tb9a fih
    if (v) sh.getRange(2, A.row).setValue(daDone_(v) ? (u => r1 - A0 + 1 === daAt_(u + 1) ? A0 + daAt_(u) : r1 + 1)(daUi_(r1 - A0)) : r1);
  } finally { lock.releaseLock(); }
}

// Case "REFRESH" (wla 7ellan l page mn PC): ga3 li tsalaw kaybeddlou
function daRefresh() {
  const sh = daSh_(DA.AP); if (!sh) return;
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { daWork_(sh, 0, -1, false); } finally { lock.releaseLock(); }
}

// ster dyal client f Clients (nchoufou nmra, 7it l tertib y9der ytbeddel)
function daGet_(cl, p, row) {
  if (row > 1) { const v = cl.getRange(row, 1, 1, KW).getValues()[0]; if (daPh_(v[K.ph - 1]) === p) return { r: row, v: v }; }
  const f = cl.getRange(1, K.ph, cl.getLastRow(), 1).createTextFinder('0' + p).matchEntireCell(true).findNext();
  return f ? { r: f.getRow(), v: cl.getRange(f.getRow(), 1, 1, KW).getValues()[0] } : null;
}

/**
 * Khedma kamla: 1) kan9raw kolchi, 2) mn b3d kanktbo (ila khelltna bin l9raya w l ktaba, Google kay3awed y7seb 14 000 ster w kayt3ettel).
 * keep0..keep1 = sters li lbnt khddama fihom daba (kan7fdohom, ma kaybeddlouch). drop = nmari li ma b9aw khasshom ykounou f Appels.
 */
function daWork_(sh, keep0, keep1, natEdited, drop, over, known) {
  const cl = daSh_(DA.CL), cf = daSh_(DA.CF), t = daToday_(), here = new Set(), todo = [], save = [];
  const vals = sh.getRange(A0, 1, DA.N, AW).getValues();
  if (over) {                                     // app: client f l'100 -> ster dyalo; ma b9ach fihom (tsli7) -> ster zayed, ghir f Clients
    let i = vals.findIndex(v => daPh_(v[A.ph - 1]) === over.p);
    if (i < 0) { const v = Array(AW).fill(''); v[A.ph - 1] = over.p; i = vals.push(v) - 1; }
    over.set(vals[i]);
  }
  vals.forEach((v, i) => {
    const r = A0 + i, p = daPh_(v[A.ph - 1]); if (p) here.add(p);
    if (i >= DA.N) { save.push(i); return; }
    if (r >= keep0 && r <= keep1) { if (p) save.push(i); return; }
    if (daDone_(v) || (drop && drop.has(p) && !daS_(v[A.nat - 1]))) todo.push(i);
  });
  // --- 9raya
  const cs = {}, take = i => { const v = vals[i], p = daPh_(v[A.ph - 1]); if (p && !cs[i]) cs[i] = known && daPh_(known.v[K.ph - 1]) === p ? known : daGet_(cl, p, Number(v[A.row - 1])); return cs[i]; };
  save.forEach(take); todo.forEach(i => { if (daS_(vals[i][A.nat - 1])) take(i); });
  const next = todo.length ? daNext_(todo.map(daOwn_), here) : { list: [], ptr: [], used: [] };
  const last = cf.getLastRow(); CONF = last >= C0 ? cf.getRange(C0, 1, last - C0 + 1, 9).getValues() : [];
  // --- ktaba
  // natija kat-tsejjel hna w ta mlli l'client kaymchi: ila lbnt khtart joj dghya, 7ta wa7da ma katdi3
  save.concat(todo).forEach(i => {
    const v = vals[i], o = cs[i]; if (!o) return;
    const c = o.v, nat = daS_(v[A.nat - 1]), gone = save.indexOf(i) < 0;
    if (daS_(v[A.city - 1])) c[K.city - 1] = v[A.city - 1];
    if (daS_(v[A.adr2 - 1])) c[K.adr2 - 1] = v[A.adr2 - 1];
    if (i < DA.N) c[K.wa - 1] = v[A.wa - 1] === true ? '✅' : '';
    // natija tms7at: nms7ouha ghir ila tktbat lyoum (machi natija l9dima dyal client jdid)
    if (nat || (natEdited && daF_(c[K.date - 1]) === daF_(t))) { c[K.nat - 1] = v[A.nat - 1]; c[K.date - 1] = nat ? t : ''; c[K.prod - 1] = v[A.prod - 1]; c[K.prix - 1] = v[A.prix - 1]; c[K.note - 1] = v[A.note - 1]; c[K.rap - 1] = daIs_(nat, DA.WA) ? daDay_(new Date(t.getTime() + (DA.WAJ * 24 + 12) * 36e5)) : v[A.rap - 1]; }
    if (nat) c[K.who - 1] = over && over.who && daPh_(v[A.ph - 1]) === over.p ? over.who : daOwn_(i);
    if (gone || i >= DA.N) {                       // 7fed l'appel f "Appels 9dam" (tsli7 f nefs nhar kaybeddel nefs ster)
      const line = daF_(t) + ' ' + nat + (daS_(v[A.note - 1]) ? ': ' + daS_(v[A.note - 1]).replace(/\n/g, ' ') : ''), old = daS_(c[K.hist - 1]).split('\n').filter(x => x.indexOf(daF_(t)) !== 0).join('\n');
      c[K.hist - 1] = (line + (old ? '\n' + old : '')).slice(0, 900);
    }
    cl.getRange(o.r, K.city, 1, KW - K.city + 1).setValues([c.slice(K.city - 1).map(daTxt_)]);
    if (!gone || daIs_(nat, DA.OK)) daSync_(cf, daPh_(v[A.ph - 1]), v, c, t, c[K.who - 1]);
  });
  NEXT = next.list.filter(Boolean);
  if (!todo.length) return vals;
  for (let k = 0; k < todo.length;) { let e = k + 1; while (e < todo.length && todo[e] === todo[e - 1] + 1) e++; daWrite_(sh, A0 + todo[k], next.list.slice(k, e)); k = e; }   // sters mtab3in = ktaba wa7da
  const qs = daSh_(DA.QU); next.ptr.forEach(x => qs.getRange(1, x[0]).setValue(x[1]));
  if (next.used.length) qs.getRangeList(next.used.map(r => 'A' + r)).clearContent();   // tkhda: lokhra ma katakhdouch
  return vals;
}

// tsalat? Commande khassha produit + prix, Rappel khasso nhar, Autre khassha note
function daDone_(v) {
  const n = daS_(v[A.nat - 1]);
  if (!daPh_(v[A.ph - 1])) return true;
  if (!n) return false;
  if (daIs_(n, DA.OK)) return daS_(v[A.prod - 1]) !== '' && daS_(v[A.prix - 1]) !== '';
  if (daIs_(n, DA.RAP)) return v[A.rap - 1] instanceof Date;
  if (daIs_(n, DA.AUT)) return daS_(v[A.note - 1]) !== '';
  return true;
}

// l jayin mn _Queue (A1 = ster li jay l Sana, B1 = l Mariam, C1 = l Zineb; A..U = client, V = ster dyalo f Clients, W = mol rappel)
// own = smiyat li khasshom client. Rappel w WhatsApp kayrj3o ghir l li 3aytat lihom, lba9i l lowla li wsel liha dor.
function daNext_(own, here) {
  const q = daSh_(DA.QU), end = q.getLastRow(), out = own.map(() => null), used = [], ptr = []; let B = {}; try { B = JSON.parse(CacheService.getScriptCache().get('busyL') || '{}'); } catch (x) {}
  DA.USERS.forEach((u, ui) => {
    const at = own.map((o, k) => o === u ? k : -1).filter(k => k >= 0); if (!at.length) return;
    let pt = Math.max(2, Number(q.getRange(1, ui + 1).getValue()) || 2), k = 0;
    while (k < at.length && pt <= end) {
      const w = Math.min(Math.max(40, at.length - k + 10), end - pt + 1), v = q.getRange(pt, 1, w, KW + 2).getValues(), b = pt;
      for (let i = 0; i < w && k < at.length; i++) {
        pt = b + i + 1; const p = daPh_(v[i][0]), o = daS_(v[i][KW + 1]); if (!p || here.has(p) || B[p] || (o && o !== u)) continue;
        here.add(p); used.push(b + i); out[at[k++]] = { r: Number(v[i][KW]), v: v[i], own: u };
      }
    }
    ptr.push([ui + 1, pt]);
  });
  return { list: out, ptr: ptr, used: used };
}
// Kat3awed tertib (kol sa3tayn): 1) rappel li wsel nharo  2) clients dyalna li 3mmerna ma 3ayytna lihom (li chraw ktar lowlin)  3) Satisfait li fat 45 yom  4) Coliix  5) Pas de réponse l9dam
function daQueue_() {
  const cl = daSh_(DA.CL), qs = daSh_(DA.QU), t = daToday_(), q = [[], [], [], [], []], last = cl.getLastRow(); if (last < 2) return;
  const here = new Set(daSh_(DA.AP).getRange(A0, A.ph, DA.N, 1).getValues().map(r => daPh_(r[0])));
  const d = cl.getRange(2, 1, last - 1, KW).getValues(), own = {}, mol = v => daS_(v[K.who - 1]) || DA.USERS[0];
  d.forEach((v, i) => {
    const p = daPh_(v[0]); if (!p || here.has(p) || daS_(v[K.busy - 1])) return;
    const nat = daS_(v[K.nat - 1]), rap = v[K.rap - 1], dt = v[K.date - 1];
    if (!nat) q[daIs_(v[K.type - 1], 'Coliix') ? 3 : 1].push(i);
    else if (daIs_(nat, 'Satisfait')) { if (dt instanceof Date && t - dt >= (DA.SAT - 0.5) * 864e5) q[2].push(i); }
    else if (daIs_(nat, DA.RAP) || daIs_(nat, DA.WA)) { if ((!(rap instanceof Date) || rap <= t) && (own[mol(v)] = (own[mol(v)] || 0) + 1) <= 300) q[0].push(i); }
    else if (daIs_(nat, DA.PDR) && (!(dt instanceof Date) || dt < t)) q[4].push(i);
  });
  const tm = i => d[i][K.date - 1] instanceof Date ? d[i][K.date - 1].getTime() : 0;
  [2, 4].forEach(j => q[j].sort((a, b) => tm(a) - tm(b)));
  const ty = i => { const n = Number(d[i][K.n - 1]) || 0; return n >= 3 ? 0 : n === 2 ? 1 : 2; }; q[1].sort((a, b) => ty(a) - ty(b) || a - b);
  const rows = q[0].concat(q[1], q[2], q[3], q[4]).slice(0, DA.NQ).map((i, n) => d[i].map(daTxt_).concat(i + 2, n < q[0].length ? mol(d[i]) : ''));
  rows.forEach(r => { r[0] = "'0" + daPh_(r[0]); });
  qs.clearContents(); if (rows.length) qs.getRange(2, 1, rows.length, KW + 2).setValues(rows);
  qs.getRange(1, 1, 1, DA.USERS.length).setNumberFormat('0').setValues([DA.USERS.map(() => 2)]);
}

function daWrite_(sh, row, list) {
  const x = q => '"' + String(q).replace(/"/g, '') + '"';
  const vals = list.map(o => {
    const a = Array(AW).fill(''); a[A.wa - 1] = false; if (!o) return a;
    const v = o.v, p = daPh_(v[K.ph - 1]);
    a[A.who - 1] = daTxt_((daS_(v[K.name - 1]) || 'Bla smiya') + (daS_(v[K.city - 1]) ? '\n' + daS_(v[K.city - 1]) : ''));
    a[A.city - 1] = daTxt_(v[K.city - 1]); a[A.type - 1] = v[K.type - 1]; a[A.lastProd - 1] = daTxt_(v[K.lastProd - 1]);
    a[A.n - 1] = v[K.n - 1]; a[A.lastDate - 1] = v[K.lastDate - 1]; a[A.adr - 1] = daTxt_(v[K.adr2 - 1] || v[K.adr - 1]);
    a[A.hist - 1] = daTxt_(v[K.hist - 1]); a[A.wa - 1] = v[K.wa - 1] === '✅'; a[A.ph - 1] = "'0" + p; a[A.row - 1] = o.r; a[A.ret - 1] = v[K.ret - 1];
    return a;
  });
  sh.getRange(row, 1, vals.length, AW).setValues(vals);
  const f = (c, fn) => sh.getRange(row, c, list.length, 1).setFormulas(list.map(o => [o ? fx_(fn(daPh_(o.v[K.ph - 1]))) : '']));
  f(A.tel, p => '=HYPERLINK(' + x(DA.TEL + '0' + p) + ',' + x('0' + p) + ')');
  f(A.waL, p => '=HYPERLINK(' + x('https://wa.me/212' + p) + ',"💬 WhatsApp")');
}

// ---------- ✅ Confirmés ----------
let NEXT = [];   // clients jdad li dkhlo l'100 (l'app kat7tajhom)
let CMT = null;  // app: note dyal commande (Comment f Orders), machi nefs note dyal l'appel. Mn sheet: note wa7da l joj.
let CONF = [];   // Confirmés f memoire (bach ma n3awdouch n9raw)
function daSync_(sh, p, v, c, t, who) {
  const d = CONF, ok = daIs_(v[A.nat - 1], DA.OK), day = daF_(t); let found = 0;
  for (let i = 0; i < d.length; i++) if (daPh_(d[i][5]) === p && daF_(d[i][0]) === day) { if (daIs_(d[i][8], '✅')) return; found = C0 + i; break; }
  if (!ok) { if (found) { sh.deleteRow(found); d.splice(found - C0, 1); } return; }
  const row = [t, daTxt_(CMT === null ? v[A.note - 1] : CMT), daTxt_(c[K.name - 1]), daTxt_(v[A.prod - 1]), v[A.prix - 1], "'0" + p, daTxt_(c[K.city - 1]), daTxt_(c[K.adr2 - 1] || c[K.adr - 1])];
  if (!found) { sh.insertRowBefore(C0); found = C0; d.unshift(row.concat('')); sh.getRange(found, 12).setValue('Data ' + (who || DA.USERS[0])); }
  sh.getRange(found, 1, 1, 8).setValues([row]);
}
// commande manual (WhatsApp...): tktb f ster khawi -> date w 0 kaytzadou bo7dhom
function daConfEdit_(g, sh) {
  const a = Math.max(C0, g.getRow()), b = g.getLastRow(); if (b < a || g.getColumn() > 8 || b - a > 100) return;
  sh.getRange(a, 1, b - a + 1, 8).getValues().forEach((r, i) => {
    if (!r.slice(1).some(x => daS_(x) !== '')) return;
    if (r[0] === '') sh.getRange(a + i, 1).setValue(daToday_()).setNumberFormat('dd/MM/yyyy');
    const p = daPh_(r[5]); if (p && String(r[5]) !== '0' + p) sh.getRange(a + i, 6).setNumberFormat('@').setValue('0' + p);
  });
}

// Bouton ENVOYER = case B2 f Confirmés (trigger installé, kaykhdem 7ta mn tilifoun)
function daBouton(e) {
  if (!e || !e.range || e.range.getRow() !== 2 || e.range.getColumn() !== 2) return;
  const sh = e.range.getSheet(); if (sh.getName() !== DA.CF || e.range.getValue() !== true) return;
  sh.getRange('B2').setValue(false);
  daEnvoyer('');
}
function daEnvoyer(who) {                       // who: l app katsift ghir dyal molatha; bouton f sheet kaysift kolchi
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const sh = daSh_(DA.CF), last = sh.getLastRow(); if (last < C0) return;
    const d = sh.getRange(C0, 1, last - C0 + 1, 12).getValues();
    const todo = []; d.forEach((r, i) => { const o = daOf_(r[11]); if ((!who || !o || o === who) && r.slice(1, 8).some(x => daS_(x) !== '') && !daIs_(r[8], '✅')) todo.push(i); });
    if (!todo.length) return;
    const ns = SpreadsheetApp.openById(DA.NEW), or = ns.getSheetByName('Orders');
    const busy = daBusy_(ns), now = Utilities.formatDate(new Date(), DA.TZ, 'dd/MM HH:mm'), sent = [];
    const mark = (i, t) => sh.getRange(C0 + i, 9).setValue(t);
    todo.reverse().forEach(i => {
      const r = d[i], p = daPh_(r[5]), city = daS_(r[6]);
      const miss = [[p, 'nmra'], [daS_(r[2]), 'smiya'], [daS_(r[3]), 'produit'], [Number(r[4]) > 0, 'prix'], [city, 'mdina'], [daS_(r[7]), 'adresse']].filter(x => !x[0]).map(x => x[1]);
      if (miss.length) return mark(i, '⚠️ Na9sa: ' + miss.join(', '));
      if (busy[p] && daS_(r[8]).toUpperCase() !== 'OK') return mark(i, '⚠️ Deja f ' + busy[p] + '. Ila bghiti tsiftha ktbi OK hna');
      or.appendRow(['', daTxt_(r[1]), daTxt_(r[2]), daTxt_(r[3]), Number(r[4]), "'0" + p, daTxt_(city), daTxt_(r[7]), DA.AGADIR.indexOf(city.toLowerCase()) >= 0 ? 'Agadir confirmé' : 'Confirmé', 'Data']);
      busy[p] = 'Orders'; sent.push([i, p]);
    });
    if (!sent.length) return;
    SpreadsheetApp.flush(); Utilities.sleep(1500);
    const now2 = daBusy_(SpreadsheetApp.openById(DA.NEW));      // t2kked bli weslat b s7
    sent.forEach(([i, p]) => mark(i, now2[p] ? '✅ ' + now : '⚠️ Ma weslatch, 3awdi Envoyer'));
  } finally { lock.releaseLock(); }
}
function daBusy_(ns) {
  const o = {};
  [['Digylog', 5], ['Send', 6], ['Orders', 6]].forEach(([n, c]) => {
    const s = ns.getSheetByName(n); if (!s || s.getLastRow() < 2) return;
    s.getRange(2, 1, s.getLastRow() - 1, 11).getDisplayValues().forEach(r => {
      const p = daPh_(r[c - 1]); if (!p) return;
      if (n === 'Digylog' && /^(livr|retour|refus|annul|change)/i.test(daS_(r[10]))) return;
      o[p] = n;
    });
  });
  return o;
}

// ---------- kol sa3tayn: statut livraison + chkoun 3ndo commande daba ----------
// client ma khdach l colis: Retour, wla "Change" (l colis tdowwez l client akhor). RET[nmra] = { d: [iyam], u: ch7al bla date }
let RET = {};
function daIndex_() {
  RET = {}; const ret = (p, d) => { const x = RET[p] = RET[p] || { d: [], u: 0 }; if (d) x.d.push(d); else x.u++; };
  const ns = SpreadsheetApp.openById(DA.NEW), idx = {};
  const add = (p, day, rank, label) => (idx[p] = idx[p] || []).push({ day: day, rank: rank, label: label });
  const fin = k => { const s = k.toLowerCase();
    if (s.startsWith('livr')) return [9, 'Livrée ✅'];
    if (s.startsWith('retour') || s.startsWith('refus')) return [8, 'Retournée ❌'];
    if (s.startsWith('annul') || s.startsWith('change')) return [8, 'Annulée ❌'];
    return [6, '🚚 F triq' + (k ? ' (' + k + ')' : '')]; };
  const scan = (n, c, dated, fn) => {
    const s = ns.getSheetByName(n); if (!s || s.getLastRow() < 2) return;
    const w = Math.max(c, dated === 'k' || n === 'Digylog' ? 11 : c); let day = dated ? null : '';
    s.getRange(2, 1, s.getLastRow() - 1, w).getValues().forEach(r => {
      if (!r[c - 1]) { if (!dated) return; if (r[0] instanceof Date) { day = null; return; }
        const m = String(r[0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) day = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); return; }
      if (dated && day === null) return;
      const p = daPh_(r[c - 1]); if (p) fn(p, day, daS_(r[10]));
    });
  };
  scan('Livrée', 5, 1, (p, d) => (idx[p] = idx[p] || []).push({ day: d, rank: 9, label: 'Livrée ✅', liv: 1 }));
  scan('Etat finale', 5, 'k', (p, d, k) => { if (k) { const f = fin(k); add(p, d, f[0], f[1]); idx[p][idx[p].length - 1].ef = 1; if (f[0] === 8) ret(p, d); } });
  scan('Retournée', 5, 1, (p, d) => add(p, d, 8, 'Retournée ❌'));
  scan('Annulée Digylog', 5, 1, (p, d) => add(p, d, 8, 'Annulée ❌'));
  scan('Annulé', 6, 1, (p, d) => add(p, d, 5, '⛔ Annulé (ma khrjatch)'));
  scan('Pas de réponses', 6, 1, (p, d) => add(p, d, 5, '📵 Pas de réponse (ma khrjatch)'));
  scan('Fake', 6, 1, (p, d) => add(p, d, 5, '⚠️ Fake'));
  scan('Digylog', 5, 0, (p, d, k) => { const f = fin(k); add(p, '', f[0], f[1]); });
  scan('Send', 6, 0, p => add(p, '', 4, '📤 F Send'));
  scan('Orders', 6, 0, p => add(p, '', 3, '📥 F Orders'));
  ['Retournée', 'Annulée Digylog'].forEach(n => { const s = ns.getSheetByName(n); if (s && s.getLastRow() > 1) s.getRange(2, 5, s.getLastRow() - 1, 1).getValues().forEach(r => { const p = daPh_(r[0]); if (p) ret(p, ''); }); });   // had joj ma fihomch dates
  return idx;
}
function daRet_(p, last) {
  const x = RET[p]; if (!x) return ''; const n = Math.max(x.d.length, x.u), d = x.d.sort()[x.d.length - 1] || '', t = n > 1 ? 'Ma khdach ' + n + ' commandes' : 'Ma khdach commande';
  return d && (!last || d > last) ? t + (n > 1 ? ', akher wa7da f ' : ' f ') + d.split('-').reverse().join('/') : t + ' 9bel';
}
function daStatut() {
  const idx = daIndex_(), lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const cf = daSh_(DA.CF), l = cf.getLastRow(), now = Utilities.formatDate(new Date(), DA.TZ, 'dd/MM HH:mm');
    if (l >= C0) {
      const d = cf.getRange(C0, 1, l - C0 + 1, 11).getValues();
      const of = {}; d.forEach(r => { const p = daPh_(r[5]); if (p && daIs_(r[8], '✅')) (of[p] = of[p] || []).push(daF_(r[0], 'yyyy-MM-dd')); });   // iyam dyal commandes dyal kol nmra
      const nth = {};
      cf.getRange(C0, 10, d.length, 2).setValues(d.map(r => {
        const p = daPh_(r[5]); if (!p || !daIs_(r[8], '✅')) return [r[9], r[10]];
        const day = daF_(r[0], 'yyyy-MM-dd'), k = p + day, j = nth[k] = (nth[k] === undefined ? -1 : nth[k]) + 1, h = daSt_(idx[p] || [], day, of[p], j);
        return [h ? h.label : '❓ Ma tl9atch f NEW SHEET', now];
      }));
    }
    try { daNewCl_(daSh_(DA.CL)); } catch (e) { console.error('daNewCl: ' + e); }
    const drop = daBlock_(daSh_(DA.CL), idx); daQueue_(); daWork_(daSh_(DA.AP), 0, -1, false, drop);   // chi wa7ed f l'100 ta7 lih commande / tlivrat lih: kaykhrej
  } finally { lock.releaseLock(); }
}
// Status dyal commande WA7DA: mn sters dyalha f Etat finale (mn nharha 7tal nhar l commande li morha dyal nefs l client), machi b nmra bo7dha.
// (client b joj commandes: l9dima tlivrat lyouma -> l jdida ma takhodch "Livrée"). j = ch7al mn commande 9bel menha f nefs nhar.
function daSt_(L, day, days, j) {
  const top = a => a.sort((x, y) => y.rank - x.rank), nx = days.filter(d => d > day).sort()[0] || '9999', ef = top(L.filter(x => x.ef && x.day >= day && x.day < nx));
  if (ef.length) return ef[j] || ef[0];
  const old = L.some(x => x.ef);                                     // mazal ma dkhlat l Etat finale: "Livrée" li kayna dyal commande khra
  return top(L.filter(x => (x.day === '' || x.day >= day) && !x.ef && !(old && x.rank > 7)))[0];
}
// Clients jdad: tlivrat lihom (Etat finale), fat RECENT yom, w mazal ma kayninch f Clients -> kaytzado te7t
function daNewCl_(cl) {
  const s = SpreadsheetApp.openById(DA.NEW).getSheetByName('Etat finale'); if (!s || s.getLastRow() < 5) return 0;
  const lim = Utilities.formatDate(new Date(Date.now() - DA.RECENT * 864e5), DA.TZ, 'yyyy-MM-dd'), last = cl.getLastRow(), have = new Set(cl.getRange(1, K.ph, last, 1).getValues().map(r => daPh_(r[0]))), m = {}; let day = '';
  s.getRange(2, 1, s.getLastRow() - 1, 12).getValues().forEach(r => {
    if (!r[4]) { const x = r[0] instanceof Date ? 0 : String(r[0]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (x) day = x[3] + '-' + ('0' + x[2]).slice(-2) + '-' + ('0' + x[1]).slice(-2); return; }
    const p = daPh_(r[4]); if (!/^[5-8]/.test(p) || have.has(p) || !/^livr/i.test(daS_(r[10]))) return;
    const o = m[p] = m[p] || { n: 0, d: '' }; if (day > o.d) o.d = day;
    if (/ta3wid/i.test(daS_(r[11])) || /^\s*(🧩|🔄)/.test(daS_(r[1])) || Number(r[7]) === 0) return;   // ta3wid / échange: machi chra
    o.n++; o.r = r;
  });
  const out = Object.keys(m).filter(p => m[p].n && m[p].d < lim).map(p => {
    const x = m[p], r = x.r, o = Array(KW).fill(''), t = v => daTxt_(daS_(v).replace(/\s+/g, ' '));
    o[K.ph - 1] = "'0" + p; o[K.name - 1] = t(r[3]); o[K.city - 1] = t(r[6]); o[K.adr - 1] = t(r[5]); o[K.lastProd - 1] = t(r[1]); o[K.n - 1] = x.n;
    o[K.lastDate - 1] = x.d ? Utilities.parseDate(x.d, DA.TZ, 'yyyy-MM-dd') : ''; o[K.type - 1] = daType_(x.n); o[K.src - 1] = 'NEW SHEET'; return o;
  });
  if (!out.length) return 0;
  const need = last + out.length - cl.getMaxRows(); if (need > 0) cl.insertRowsAfter(cl.getMaxRows(), need);
  const rg = cl.getRange(last + 1, 1, out.length, KW), ex = cl.getRange(last, 1, 1, KW);
  ex.copyTo(rg, SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); ex.copyTo(rg, SpreadsheetApp.CopyPasteType.PASTE_DATA_VALIDATION, false);
  cl.getRange(last + 1, K.ph, out.length, 1).setNumberFormat('@'); rg.setValues(out); SpreadsheetApp.flush();
  console.log('Clients jdad: ' + out.length); return out.length;
}
// "Commande daba" + akher livraison w ch7al chra mn onglet Livrée. Kayrje3 nmari li khasshom ma ykounouch f Appels.
function daBlock_(cl, idx) {
  const last = cl.getLastRow(), out = new Set(); if (last < 2) return out;
  const lim = Utilities.formatDate(new Date(Date.now() - DA.RECENT * 864e5), DA.TZ, 'yyyy-MM-dd');
  const rg = cl.getRange(2, K.n, last - 1, 3), info = rg.getValues(), busy = [], rt = [];
  cl.getRange(2, K.ph, last - 1, 1).getValues().forEach((r, i) => {
    const p = daPh_(r[0]), h = idx[p] || [], a = h.find(x => x.day === '' && x.rank < 8);
    const days = Array.from(new Set(h.filter(x => x.rank === 9 && x.day).map(x => x.day))).sort(), l = days[days.length - 1] || '', now = h.some(x => x.rank === 9 && x.day === '');
    if (l) { const d = Utilities.parseDate(l, DA.TZ, 'yyyy-MM-dd'); if (!(info[i][1] instanceof Date) || info[i][1] < d) info[i][1] = d; }
    const n = h.filter(x => x.liv).length; if (n > (Number(info[i][0]) || 0)) { info[i][0] = n; info[i][2] = daType_(n); }
    const b = a ? a.label : now ? 'Tlivrat had liyam' : l && l >= lim ? 'Tlivrat ' + l.split('-').reverse().join('/') : '';
    if (b) out.add(p); busy.push([b]); rt.push([daRet_(p, daF_(info[i][1], 'yyyy-MM-dd'))]);
  });
  rg.setValues(info); cl.getRange(2, K.busy, last - 1, 1).setValues(busy); cl.getRange(2, K.ret, last - 1, 1).setValues(rt);
  return out;
}

// ---------- API dyal l'app /data/ ----------
// PIN kayt2kked menno backend dyal Commandes (nefs PIN, nefs 9fel); kay3ti "token" mwe99e3 b DW_KEY (metadata dyal had l fichier, ma katbanch f sheet).
function daKey_() {
  const ss = SpreadsheetApp.getActive(), m = ss.getDeveloperMetadata().find(x => x.getKey() === 'DW_KEY'); if (m) return m.getValue();
  const k = Utilities.getUuid() + Utilities.getUuid(); ss.addDeveloperMetadata('DW_KEY', k, SpreadsheetApp.DeveloperMetadataVisibility.DOCUMENT); return k;
}
function daUser_(t) {                             // "smiya|admin|exp.sig"
  const i = String(t || '').lastIndexOf('.'); if (i < 1) return null;
  const b = String(t).slice(0, i), c = CacheService.getScriptCache(); let k = c.get('k'); if (!k) { k = daKey_(); c.put('k', k, 21600); }
  if (Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(b, k)) !== String(t).slice(i + 1)) return null;
  const x = b.split('|'); return Number(x[2]) > Date.now() ? { name: decodeURIComponent(x[0]), admin: x[1] === '1' } : null;
}
function doGet() { return daJson_({ ok: true }); }
function doPost(e) {
  let p = {}; try { p = JSON.parse(e.postData.contents); } catch (x) {}
  try { return daJson_(daApi_(p)); } catch (x) { console.error(x); return daJson_({ ok: false, err: 'srv' }); }
}
function daJson_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function daApi_(p) {
  const u = daUser_(p.t); if (!u) return { ok: false, err: 'token' }; const me = daMe_(u.name);
  const lk = fn => { const l = LockService.getScriptLock(); if (!l.tryLock(25000)) return { ok: false, err: 'busy' }; try { return fn(); } finally { l.releaseLock(); } };
  if (p.action === 'list') return Object.assign({ ok: true, name: u.name, admin: u.admin, rows: daRows_(me), cmds: daCmds_(me), day: daCount_(me) }, p.v ? { villes: daSh_(DA.VI).getRange(1, 1, Math.max(1, daSh_(DA.VI).getLastRow()), 1).getValues().map(r => daS_(r[0])).filter(Boolean) } : {});
  if (p.action === 'chk') return daCheck_(p.ps, lk, me);
  if (p.action === 'stats') return u.admin ? daStatsApp_(p.d, p.w) : { ok: false, err: 'admin' };
  if (p.action === 'save') return lk(() => { const r = daAppSave_(p, me); if (r.ok && !daTwice_(u, p)) daLog_(u, p.p, p.nat); return r; });
  if (p.action === 'wa') return lk(() => { const r = daAppWa_(daPh_(p.p)); if (r.ok) daLog_(u, p.p, 'WhatsApp'); return r; });
  if (p.action === 'day') return Object.assign({ ok: true }, daDayList_(me));
  if (p.action === 'find') return daFind_(p.p);
  if (p.action === 'new') return lk(() => daAppNew_(p, u));
  if (p.action === 'cmd') return lk(() => daAppCmd_(p, me));
  if (p.action === 'send') { daEnvoyer(me); return { ok: true, cmds: daCmds_(me) }; }
  return { ok: false, err: 'action' };
}
// Wach chi client f l'100 dar commande daba (Facebook, Mariam...)? 9raya dyal Orders / Send / Digylog mrra wa7da l l'100 kamlin, 20 s f memoire.
function daBusyNow_() {
  const c = CacheService.getScriptCache(); let j = c.get('busy');
  if (!j) { j = JSON.stringify(daBusy_(SpreadsheetApp.openById(DA.NEW))); c.put('busy', j, 20); c.put('busyL', j, 7200); }   // busyL: daNext_ (7ta mn onEdit) ma kay3tich client 3ndo commande
  return JSON.parse(j);
}
function daCheck_(ps, lk, me) {
  const B = daBusyNow_(), gone = {}, sh = daSh_(DA.AP), ph = x => daPh_(x);
  (Array.isArray(ps) ? ps.slice(0, 200) : []).map(ph).forEach(p => { if (p && B[p]) gone[p] = B[p]; });
  const drop = sh.getRange(A0, A.ph, DA.N, 1).getValues().map(r => ph(r[0])).filter(p => p && B[p]);
  let next = [];
  if (drop.length) { const r = lk(() => { daWork_(sh, 0, -1, false, new Set(drop)); return { n: NEXT.filter(o => o.own === me).map(daNew_) }; }); next = r.n || []; }
  return { ok: true, gone: gone, next: next };
}
function daItem_(p, name, city, type, lp, n, ld, adr, hist, wa, ret) { return { p: p, n: daS_(name), c: daS_(city), ty: daS_(type), lp: daS_(lp), k: Number(n) || 0, ld: daF_(ld), a: daS_(adr), h: daS_(hist), w: wa ? 1 : 0, rt: daS_(ret) }; }
function daRows_(me) {
  return daSh_(DA.AP).getRange(A0 + daAt_(DA.USERS.indexOf(me)), 1, DA.PS[DA.USERS.indexOf(me)], AW).getValues().filter(v => daPh_(v[A.ph - 1]) && !daS_(v[A.nat - 1]))
    .map(v => daItem_(daPh_(v[A.ph - 1]), daS_(v[A.who - 1]).split('\n')[0], v[A.city - 1], v[A.type - 1], v[A.lastProd - 1], v[A.n - 1], v[A.lastDate - 1], v[A.adr - 1], v[A.hist - 1], v[A.wa - 1] === true, v[A.ret - 1]));
}
function daNew_(o) { const v = o.v; return daItem_(daPh_(v[K.ph - 1]), v[K.name - 1] || 'Bla smiya', v[K.city - 1], v[K.type - 1], v[K.lastProd - 1], v[K.n - 1], v[K.lastDate - 1], v[K.adr2 - 1] || v[K.adr - 1], v[K.hist - 1], v[K.wa - 1] === '✅', v[K.ret - 1]); }
// Natija "WhatsApp, ntsenna jawab" = appel (b7al ay natija). Bouton WhatsApp bo7do machi appel.
function daLogRows_(max) { const lg = daSh_(LOG), l = lg ? lg.getLastRow() : 0; if (l < 2) return []; const n = max ? Math.min(l - 1, max) : l - 1; return lg.getRange(l - n + 1, 1, n, 4).getValues(); }
function daCount_(me) {                            // n = appels, ok = ga3 l commandes, m = manual (mn ok). Taux = (ok - m) / n
  const cl = daSh_(DA.CL), t = daF_(daToday_()), o = { n: 0, ok: 0, m: 0 }, man = {}, mine = {}, LG = daLogRows_(900);
  LG.forEach(r => { if (r[3] === 'Manual' && r[0] instanceof Date && daF_(r[0]) === t) { man[daPh_(r[2])] = 1; if (daMe_(r[1]) === me) mine[daPh_(r[2])] = 1; } });
  const N = cl.getLastRow() - 1, hit = [], t0 = daToday_().getTime(); cl.getRange(2, K.nat, N, 2).getValues().forEach((r, i) => { const k = daKind_(r[0]); if (r[1] instanceof Date && r[1].getTime() >= t0 && k !== 'snd') hit.push([i, k]); });
  const who = hit.length ? cl.getRange(2, K.who, N, 1).getValues() : null, ph = hit.length ? cl.getRange(2, K.ph, N, 1).getValues() : null;
  hit.forEach(h => { const p = daPh_(ph[h[0]][0]); if (daMe_(who[h[0]][0]) !== me || man[p]) return; o.n++; if (h[1] === 'ok') o.ok++; });
  o.m = Object.keys(mine).length; o.ok += o.m; return o;
}
function daAppSave_(p, me) {
  const ph = daPh_(p.p), nat = Object.keys(DA.NAT).find(k => k === p.nat), s = (x, n) => daS_(x).slice(0, n || 300);
  if (!ph || !nat) return { ok: false, err: 'bad' };
  const rap = /^\d{4}-\d{2}-\d{2}$/.test(p.rap || '') ? Utilities.parseDate(p.rap, DA.TZ, 'yyyy-MM-dd') : '';
  const set = v => {
    v[A.nat - 1] = nat; v[A.note - 1] = s(p.note); v[A.rap - 1] = daIs_(nat, DA.RAP) ? rap : '';
    v[A.prod - 1] = daIs_(nat, DA.OK) ? s(p.prod) : ''; v[A.prix - 1] = daIs_(nat, DA.OK) && Number(p.prix) > 0 ? Number(p.prix) : '';
    if (s(p.adr2)) v[A.adr2 - 1] = s(p.adr2); if (s(p.city, 60)) v[A.city - 1] = s(p.city, 60);
  };
  const chk = Array(AW).fill(''); chk[A.ph - 1] = ph; set(chk); if (!daDone_(chk)) return { ok: false, err: 'na9sa' };
  CMT = p.cmt === undefined ? null : s(p.cmt);
  daWork_(daSh_(DA.AP), 0, -1, false, null, { p: ph, set: set, who: me }, p.o);
  return { ok: true, next: NEXT.filter(o => o.own === me).map(daNew_) };
}
function daAppWa_(p) {
  if (!p) return { ok: false, err: 'bad' };
  const sh = daSh_(DA.AP), i = sh.getRange(A0, A.ph, DA.N, 1).getValues().findIndex(r => daPh_(r[0]) === p), o = daGet_(daSh_(DA.CL), p, i < 0 ? 0 : Number(sh.getRange(A0 + i, A.row).getValue()));
  if (i >= 0) sh.getRange(A0 + i, A.wa).setValue(true);
  if (o) daSh_(DA.CL).getRange(o.r, K.wa).setValue('✅');
  return { ok: true };
}
// commandes: li mazal ma mchaw + dyal had 14 yom
function daCmds_(me) {
  const sh = daSh_(DA.CF), last = sh.getLastRow(); if (last < C0) return [];
  const lim = Date.now() - 14 * 864e5;
  return sh.getRange(C0, 1, last - C0 + 1, 12).getValues().filter(r => daPh_(r[5]) && (!me || !daOf_(r[11]) || daOf_(r[11]) === me) && (!daIs_(r[8], '✅') || (r[0] instanceof Date && r[0].getTime() > lim)))
    .map(r => ({ d: daF_(r[0]), m: daS_(r[1]), n: daS_(r[2]), x: daS_(r[3]), r: r[4], p: daPh_(r[5]), c: daS_(r[6]), a: daS_(r[7]), e: daS_(r[8]), s: daS_(r[9]) }));
}
// ➕ commande manual (client sonna, WhatsApp...). Client deja f Clients -> natija dyalo Commande w kaykhrej mn l'100.
function daFind_(x) {
  const p = daPh_(x); if (!/^[5-8]/.test(p)) return { ok: false, err: 'bad' };
  const o = daGet_(daSh_(DA.CL), p, 0), v = o && o.v, c = daCmds_().find(z => z.p === p && !daIs_(z.e, '✅'));
  return { ok: true, p: p, c: v ? { n: daS_(v[K.name - 1]), c: daS_(v[K.city - 1]), a: daS_(v[K.adr2 - 1] || v[K.adr - 1]), k: Number(v[K.n - 1]) || 0, ld: daF_(v[K.lastDate - 1]) } : null, busy: c ? 'Commandes (mazal ma tsiftat)' : daBusyNow_()[p] || '' };
}
function daAppNew_(p, u) {
  const me = daMe_(u.name), ph = daPh_(p.p), f = p.f || {}, s = x => daS_(x).slice(0, 300), r = Number(f.r);
  if (!/^[5-8]/.test(ph) || !s(f.n) || !s(f.x) || !(r > 0) || !s(f.c) || !s(f.a)) return { ok: false, err: 'na9sa' };
  const cf = daSh_(DA.CF), t = daToday_(), day = daF_(t), l = cf.getLastRow(), d = l < C0 ? [] : cf.getRange(C0, 1, l - C0 + 1, 9).getValues();
  const x = d.find(z => daPh_(z[5]) === ph && (!daIs_(z[8], '✅') || daF_(z[0]) === day));
  if (x) return daS_(x[3]) === s(f.x) && Number(x[4]) === r && daF_(x[0]) === day ? { ok: true, cmds: daCmds_(me) } : daIs_(x[8], '✅') ? daAdd_(cf, ph, f, r, t, u, s) : { ok: false, err: 'dup', cmds: daCmds_(me) };
  return daAdd_(cf, ph, f, r, t, u, s);
}
function daAdd_(cf, ph, f, r, t, u, s) {
  const me = daMe_(u.name);
  const o = daGet_(daSh_(DA.CL), ph, 0);
  if (o) daAppSave_({ p: ph, nat: Object.keys(DA.NAT)[0], prod: f.x, prix: r, note: '', cmt: f.m, city: f.c, adr2: f.a, o: o }, me);
  const i = o ? cf.getRange(C0, 6, Math.min(5, Math.max(1, cf.getLastRow() - C0 + 1)), 9 - 5).getValues().findIndex(z => daPh_(z[0]) === ph && !daIs_(z[3], '✅')) : -1;
  if (i < 0) cf.insertRowBefore(C0);
  cf.getRange(C0 + Math.max(0, i), 1, 1, 9).setValues([[t, daTxt_(s(f.m)), daTxt_(s(f.n)), daTxt_(s(f.x)), r, "'0" + ph, daTxt_(s(f.c)), daTxt_(s(f.a)), '']]);
  cf.getRange(C0 + Math.max(0, i), 12).setValue('Data ' + me);
  daLog_(u, ph, 'Manual');
  return { ok: true, cmds: daCmds_(me) };
}
function daAppCmd_(p, me) {                           // sli7 / mse7 commande li mazal ma mchat
  const sh = daSh_(DA.CF), last = sh.getLastRow(), ph = daPh_(p.p); if (!ph || last < C0) return { ok: false, err: 'bad' };
  const i = sh.getRange(C0, 1, last - C0 + 1, 9).getValues().findIndex(r => daPh_(r[5]) === ph && daF_(r[0]) === p.d && !daIs_(r[8], '✅'));
  if (i < 0) return { ok: false, err: 'mchat', cmds: daCmds_(me) };
  const r = C0 + i, f = p.f || {}, s = x => daTxt_(daS_(x).slice(0, 300));
  sh.getRange(r, 2, 1, 4).setValues([[s(f.m), s(f.n), s(f.x), Number(f.r) > 0 ? Number(f.r) : '']]);
  sh.getRange(r, 7, 1, 3).setValues([[s(f.c), s(f.a), p.force ? 'OK' : '']]);
  return { ok: true, cmds: daCmds_(me) };
}
// Lyoum: ga3 l'appels dyal lyoum + had 7 iyam
function daDayList_(me) {
  const cl = daSh_(DA.CL), v = cl.getRange(2, 1, cl.getLastRow() - 1, KW).getValues(), t = daF_(daToday_()), D = {}, items = [], LG = daLogRows_(3000), man = {};
  LG.forEach(r => { if (r[3] === 'Manual' && r[0] instanceof Date) man[daPh_(r[2]) + daF_(r[0], 'yyyy-MM-dd')] = 1; });
  const lim = Date.now() - 7 * 864e5;
  v.forEach(r => {
    const d = r[K.date - 1]; if (!(d instanceof Date) || d.getTime() < lim || daMe_(r[K.who - 1]) !== me) return;
    const k = daF_(d, 'yyyy-MM-dd'), x = D[k] = D[k] || { n: 0, ok: 0 }; const pk = daPh_(r[0]) + k, m = man[pk] ? 1 : 0; if (!m) x.n++; if (!m && daIs_(r[K.nat - 1], DA.OK)) x.ok++;
    if (daF_(d) === t) items.push({ m: m, p: daPh_(r[0]), n: daS_(r[1]), c: daS_(r[2]), nat: daS_(r[K.nat - 1]), prod: daS_(r[K.prod - 1]), prix: r[K.prix - 1], note: daS_(r[K.note - 1]), rap: r[K.rap - 1] instanceof Date ? daF_(r[K.rap - 1], 'yyyy-MM-dd') : '' });
  });
  // manual: mn _Log (y9der l client ma ykounch f Clients)
  const sn = {}, C = {}; daCmds_(me).forEach(c => { C[c.p] = C[c.p] || c; });
  LG.forEach(r => {
    if (r[3] !== 'Manual' || !(r[0] instanceof Date) || r[0].getTime() < lim || daMe_(r[1]) !== me) return; const p = daPh_(r[2]), k = daF_(r[0], 'yyyy-MM-dd'); if (sn[p + k]) return; sn[p + k] = 1;
    const x = D[k] = D[k] || { n: 0, ok: 0 }; x.ok++; x.m = (x.m || 0) + 1;
    if (daF_(r[0]) === t && C[p] && !items.some(z => z.p === p)) items.push({ m: 1, nc: 1, p: p, n: C[p].n, c: C[p].c, nat: 'Commande ✅', prod: C[p].x, prix: C[p].r, note: '', rap: '' });
  });
  return { items: items, days: Object.keys(D).sort().reverse().map(k => ({ d: k, n: D[k].n, ok: D[k].ok, m: D[k].m || 0 })) };
}

// ---------- Analyse (admin) ----------
// _Log: chkoun, imta (sa3a). Clients fih ghir nhar, donc sa3a kattban ghir l khedma mn l app.
const LOG = '_Log';
// Internet t9il: l'app kat3awd tsift nafs natija (wakha weslat). Nafs l'client + nafs natija f 10 d9aye9, wla nafs l'envoi (at) = merra we7da f l'compteur
function daTwice_(u, p) {
  try {
    const C = CacheService.getScriptCache(), k = 'sv|' + u.name + '|' + daPh_(p.p) + '|' + p.nat + '|' + (p.at || ''), was = p.at && C.get(k);
    if (p.at) C.put(k, '1', 21600);
    if (was) return true;
    const now = Date.now();
    return daLogRows_(60).some(r => r[1] === u.name && daPh_(r[2]) === daPh_(p.p) && r[3] === p.nat && r[0] instanceof Date && now - r[0].getTime() < 6e5);
  } catch (x) { console.error(x); return false; }
}
function daLog_(u, p, what) {
  try {
    const ss = SpreadsheetApp.getActive(); let sh = ss.getSheetByName(LOG);
    if (!sh) { sh = ss.insertSheet(LOG, ss.getSheets().length); sh.appendRow(['Imta', 'Chkoun', 'Nmra', 'Chno']); sh.hideSheet(); }
    sh.appendRow([new Date(), u.name, "'0" + daPh_(p), what]);
  } catch (x) { console.error(x); }
}
function daKind_(n) { const k = [['ok', 'Commande'], ['pdr', 'Pas de réponse'], ['rap', 'À rappeler'], ['sat', 'Satisfait'], ['non', 'Pas intéressé'], ['err', 'Numéro erroné'], ['stop', 'Ne plus appeler'], ['wa', DA.WA], ['snd', 'Sender']].find(x => daIs_(n, x[1])); return k ? k[0] : 'aut'; }
// livraison dyal commandes Data: DATA V (Khrjat + Commandes) w Confirmés
function daLiv_() {
  const L = [], add = (sh, r0, o) => { if (!sh || sh.getLastRow() < r0) return; sh.getRange(r0, 1, sh.getLastRow() - r0 + 1, Math.min(12, sh.getMaxColumns())).getValues().forEach(r => { const p = daPh_(r[5]), m = daS_(r[0]).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/), d = r[0] instanceof Date ? daF_(r[0], 'yyyy-MM-dd') : m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; if (p) L.push({ p: p, d: d, r: Number(r[4]) || 0, s: daS_(r[9]), n: daS_(r[2]), x: daS_(r[3]), c: daS_(r[6]), o: o || daOf_(r[11]) || DA.USERS[0] }); }); };
  add(daSh_(DA.CF), C0);
  try { const o = SpreadsheetApp.openById(DA.DATAV); add(o.getSheetByName('Khrjat'), 2, DA.USERS[0]); add(o.getSheetByName('Commandes'), 2, DA.USERS[0]); } catch (x) { console.error(x); }
  return L;
}
function daStatsApp_(day, w) {                    // w: Sana / Mariam / Zineb / khawi = kamlin
  const who = DA.USERS.find(x => x === w) || '', is = n => !who || daMe_(n) === who;
  const today = daF_(daToday_(), 'yyyy-MM-dd'); day = /^\d{4}-\d{2}-\d{2}$/.test(day || '') ? day : today;
  const cl = daSh_(DA.CL), v = cl.getRange(2, 1, cl.getLastRow() - 1, KW).getValues(), D = {}, items = [], all = { n: 0, ok: 0, dh: 0, k: {} }, S = {}, left = { new_: 0, rap: 0, pdr: 0, busy: 0, all: v.length };
  const t0 = daToday_(), okP = {}, lg = daSh_(LOG), LG = lg && lg.getLastRow() > 1 ? lg.getRange(2, 1, lg.getLastRow() - 1, 4).getValues() : [], by = {}, man = {}, notS = {};
  LG.forEach(r => { if (r[3] === 'Manual' && r[0] instanceof Date) (is(r[1]) ? man : notS)[daPh_(r[2]) + daF_(r[0], 'yyyy-MM-dd')] = 1; });
  LG.forEach(r => { if (r[0] instanceof Date && r[3] !== 'WhatsApp' && r[3] !== 'Manual') by[daPh_(r[2]) + daF_(r[0], 'yyyy-MM-dd')] = r[1]; });   // chkoun 3ayyet (li ma kaynch f _Log = khedma l9dima dyal Sana)
  v.forEach(r => {
    const nat = daS_(r[K.nat - 1]), dt = r[K.date - 1], cur = dt instanceof Date ? daF_(dt, 'yyyy-MM-dd') : '', src = /Coliix/.test(r[K.src - 1]) ? 'Coliix' : daS_(r[K.src - 1]) || 'DATA V';
    const x = S[src] = S[src] || { a: 0, n: 0, ok: 0 }; x.a++; if (nat && is(r[K.who - 1]) && daKind_(nat) !== 'snd') { x.n++; if (daKind_(nat) === 'ok') x.ok++; }
    if (daS_(r[K.busy - 1])) left.busy++; else if (!nat) left.new_++; else if (daIs_(nat, DA.PDR)) left.pdr++;
    if (is(r[K.who - 1]) && (daIs_(nat, DA.RAP) || daIs_(nat, DA.WA)) && (!(r[K.rap - 1] instanceof Date) || r[K.rap - 1] <= t0)) left.rap++;
    const seen = {};
    const call = (d, n, note, isCur) => {
      if (seen[d]) return; seen[d] = 1; const k = daKind_(n); if (k === 'snd' || !is(by[daPh_(r[0]) + d] || (isCur && r[K.who - 1]) || DA.USERS[0]) || man[daPh_(r[0]) + d] || notS[daPh_(r[0]) + d]) return; if (k === 'ok') okP[daPh_(r[0])] = 1; const c1 = 1, dh = isCur && k === 'ok' ? Number(r[K.prix - 1]) || 0 : 0;
      all.n += c1; all.k[k] = (all.k[k] || 0) + 1; if (k === 'ok') { all.ok++; all.dh += dh; }
      if (!d) return; const y = D[d] = D[d] || { n: 0, ok: 0, dh: 0, k: {} }; y.n += c1; y.k[k] = (y.k[k] || 0) + 1; if (k === 'ok') { y.ok++; y.dh += dh; }
      if (d === day) items.push({ p: daPh_(r[0]), n: daS_(r[1]), c: daS_(r[2]), k: k, note: note, x: isCur ? daS_(r[K.prod - 1]) : '', r: dh || '', rap: isCur && (k === 'rap' || k === 'wa') && r[K.rap - 1] instanceof Date ? daF_(r[K.rap - 1]) : '' });
    };
    if (nat) call(cur, nat, daS_(r[K.note - 1]), true);
    daS_(r[K.hist - 1]).split('\n').forEach(l => { const m = l.match(/^(\d\d)\/(\d\d)\/(\d{4}) (.+)$/); if (m) { const i = m[4].indexOf(': '); call(m[3] + '-' + m[2] + '-' + m[1], i < 0 ? m[4] : m[4].slice(0, i), i < 0 ? '' : m[4].slice(i + 2), false); } });
  });
  // sa3a + chkoun + WhatsApp dyal dak nhar
  const H = {}, U = {}, seen = {}, waAll = {}; let wa = 0;
  LG.forEach(r => {
    const u = daS_(r[1]); if (!(r[0] instanceof Date) || !is(u) || daF_(r[0], 'yyyy-MM-dd') !== day) return; const p = daPh_(r[2]), h = daF_(r[0], 'HH:mm');
    if (r[3] === 'Manual') return;
    if (r[3] === 'WhatsApp') { if (!waAll[p]) { waAll[p] = 1; wa++; } return; }
    const z = U[u] = U[u] || { n: 0, ok: 0, a: h, b: h, P: {} }; z.b = h; if (!z.P[p]) { z.P[p] = 1; z.n++; } seen[p] = [h, u];
  });
  const L = daLiv_().filter(x => is(x.o) && !notS[x.p + x.d]), M = L.filter(x => !okP[x.p] || man[x.p + x.d]), st = x => /^Livr/.test(x) ? 'l' : /❌/.test(x) ? 'r' : /🚚/.test(x) ? 't' : 'w';
  items.forEach(x => { const q = seen[x.p]; if (q) { x.t = q[0]; x.u = q[1]; H[q[0].slice(0, 2)] = (H[q[0].slice(0, 2)] || 0) + 1; if (x.k === 'ok') U[q[1]].ok++; } if (waAll[x.p]) x.w = 1; if (x.k === 'ok') { const l = L.find(z => z.p === x.p && z.d >= day); if (l) x.l = l.s; } });
  items.sort((a, b) => (b.t || '') < (a.t || '') ? -1 : 1);
  Object.keys(U).forEach(u => delete U[u].P);
  const liv = L.reduce((o, x) => { const k = st(x.s); o[k]++; if (k === 'l') o.dh += x.r; return o; }, { l: 0, r: 0, t: 0, w: 0, dh: 0 });
  M.forEach(x => { if (!x.d) return; const y = D[x.d] = D[x.d] || { n: 0, ok: 0, dh: 0, k: {} }; y.m = (y.m || 0) + 1; y.md = (y.md || 0) + x.r; });
  const days = Object.keys(D).sort().reverse().slice(0, 45).map(k => Object.assign({ d: k }, D[k]));
  return { ok: true, who: who, today: today, d: day, items: items, day: D[day] || { n: 0, ok: 0, dh: 0, k: {} }, hours: H, users: U, wa: wa, days: days, all: all, src: S, left: left, liv: liv, man: { n: M.length, dh: M.reduce((a, x) => a + x.r, 0) }, dayM: M.filter(x => x.d === day).map(x => ({ p: x.p, n: x.n, c: x.c, x: x.x, r: x.r, l: x.s })), at: Utilities.formatDate(new Date(), DA.TZ, 'HH:mm') };
}

// ---------- SETUP ----------
function daSetup() {
  const ss = SpreadsheetApp.getActive();
  if (ss.getSpreadsheetLocale() !== 'fr_FR') ss.setSpreadsheetLocale('fr_FR'); if (ss.getSpreadsheetTimeZone() !== DA.TZ) ss.setSpreadsheetTimeZone(DA.TZ);
  let cl = ss.getSheetByName(DA.CL);
  if (!cl) { cl = ss.getSheets()[0]; cl.setName(DA.CL); }
  [DA.AP, DA.CF, DA.RA, DA.PR, DA.PI, DA.VI, DA.QU].forEach(n => { if (!ss.getSheetByName(n)) ss.insertSheet(n, ss.getSheets().length); });
  const vi = ss.getSheetByName(DA.VI);
  if (vi.getLastRow() < 2) {
    const v = SpreadsheetApp.openById(DA.NEW).getRangeByName('ListeVilles').getValues().filter(r => daS_(r[0])).map(r => [r[0]]);
    vi.getRange(1, 1, v.length, 1).setValues(v); vi.hideSheet();
  }
  if (cl.getLastRow() < 2) daImport_(cl);
  if (PropertiesService.getDocumentProperties().getProperty('dates') !== '1') { daFixDates_(cl); PropertiesService.getDocumentProperties().setProperty('dates', '1'); }
  daBlock_(cl, daIndex_());
  SpreadsheetApp.flush();
  daReset_(DA.AP, () => daS_(daSh_(DA.AP).getRange(A0 - 1, A.ph).getValue()) === '_tel');
  daReset_(DA.CF, () => daS_(daSh_(DA.CF).getRange(3, 1).getValue()) === 'Date' && daSh_(DA.CF).isRowHiddenByUser(4));
  if (PropertiesService.getDocumentProperties().getProperty('look') !== '2') { daLookClients_(cl); PropertiesService.getDocumentProperties().setProperty('look', '2'); SpreadsheetApp.flush(); }
  daLookAppels_(); daLookConf_(); daLookTabs_();
  [DA.AP, DA.CF, DA.RA, DA.PR, DA.PI, DA.CL].forEach((n, i) => { ss.setActiveSheet(ss.getSheetByName(n)); ss.moveActiveSheet(i + 1); });
  ss.setActiveSheet(ss.getSheetByName(DA.AP));
  daSh_(DA.QU).hideSheet(); daQueue_(); SpreadsheetApp.flush();
  if (!daS_(daSh_(DA.AP).getRange(A0, A.ph).getValue())) daRefresh();
  daKey_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('daBouton').forSpreadsheet(ss).onEdit().create();
  ScriptApp.newTrigger('daStatut').timeBased().everyHours(2).create();
  Logger.log('Wajda. Clients: ' + (cl.getLastRow() - 1));
}

// dates bla sa3a (31/07 00:00), bach TODAY() y7seb s7i7
function daFixDates_(cl) {
  const n = cl.getLastRow() - 1;
  [K.lastDate, K.date, K.rap].forEach(c => { const g = cl.getRange(2, c, n, 1); g.setValues(g.getValues().map(r => [r[0] instanceof Date ? daDay_(r[0]) : r[0]])); });
}
// tartib l9dim dyal l'onglet -> ybda mn jdid (ghir ila mazal ma fih walou)
function daReset_(name, ok) {
  if (ok()) return; const sh = daSh_(name);
  sh.setFrozenRows(0); sh.setFrozenColumns(0); sh.clear(); sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearDataValidations(); sh.clearConditionalFormatRules();
}
// ---------- design: b7al sheet dyal Retour (kohli #0d2a49, dhebi #f1a441, cream #fff8eb, Montserrat) ----------
const T = { navy: '#0d2a49', gold: '#f1a441', cream: '#fff8eb', orange: '#d87219', green: '#268c4c', font: 'Montserrat' };
function daTop_(sh, title, w, froz) {               // ster 1: titre. Colonne mjammda bo7dha (merge ma kaydouzch 3liha)
  sh.setHiddenGridlines(true);
  sh.getRange(1, 1, 1, w).breakApart().setBackground(T.navy).setFontColor(T.gold).setFontFamily(T.font).setFontWeight('bold').setVerticalAlignment('middle').setHorizontalAlignment('center');
  if (froz) { sh.getRange('A1').setValue('🐝 WIDYAN').setFontSize(13); sh.getRange(1, 2, 1, Math.min(w - 1, 3)).merge().setValue(title).setFontSize(16); }
  else sh.getRange(1, 1, 1, w).merge().setValue('🐝 WIDYAN LJANNA: ' + title).setFontSize(16);
  sh.setRowHeight(1, 44);
}
function daBody_(rg, size) {
  rg.getSheet().getBandings().forEach(b => b.remove());
  rg.setFontFamily(T.font).setFontSize(size).setFontColor(T.navy).setVerticalAlignment('middle').setHorizontalAlignment('center').setBorder(false, false, false, false, false, false);
  rg.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false).setFirstRowColor('#ffffff').setSecondRowColor(T.cream);
}
function daBar_(rg) { rg.setBackground(T.cream).setFontFamily(T.font).setFontColor(T.navy).setFontWeight('bold').setFontSize(11).setVerticalAlignment('middle').setHorizontalAlignment('center').setWrap(true); }

function daType_(n, coliix) { return n >= 3 ? '⭐ Fidèle (3+)' : n === 2 ? '🔁 Chra 2 marrat' : n === 1 ? '1 commande' : coliix ? 'Coliix' : ''; }
function daImport_(cl) {
  const seen = new Set(), out = [], rest = [], date = v => v instanceof Date && !isNaN(v) ? v : (m => m ? new Date(+m[3], +m[2] - 1, +m[1]) : '')(String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/));
  const v = SpreadsheetApp.openById(DA.DATAV).getSheetByName('Clients').getDataRange().getValues();
  v.slice(1).forEach(r => {
    const p = daPh_(r[1]); if (!p || seen.has(p)) return; seen.add(p);
    const nat = daIs_(r[9], 'Satisfait') ? 'Satisfait - pas maintenant' : daS_(r[9]), co = r[0] === 'Coliix', n = Number(r[6]) || 0, dc = date(r[8]), o = Array(K_HEAD.length).fill('');
    o[K.ph - 1] = "'0" + p; o[K.name - 1] = daTxt_(r[2]); o[K.city - 1] = daTxt_(r[3]); o[K.adr - 1] = daTxt_(r[4]); o[K.lastProd - 1] = daTxt_(r[5]); o[K.n - 1] = n || ''; o[K.lastDate - 1] = date(r[7]);
    o[K.type - 1] = daType_(n, co); o[K.nat - 1] = nat; o[K.date - 1] = dc; o[K.prod - 1] = daTxt_(r[10]); o[K.prix - 1] = r[11]; o[K.note - 1] = daTxt_(r[13]);
    o[K.rap - 1] = date(r[14]); o[K.adr2 - 1] = daTxt_(r[12]); o[K.src - 1] = co ? 'DATA V (Coliix)' : 'DATA V';
    o[K.hist - 1] = nat || daS_(r[13]) ? daTxt_([daF_(dc), nat].filter(Boolean).join(' ') + (daS_(r[13]) ? ': ' + daS_(r[13]) : '')) : '';
    (co ? rest : out).push(o);
  });
  const fake = new Set(SpreadsheetApp.openById(DA.NEW).getSheetByName('Fake').getDataRange().getValues().map(r => daPh_(r[5])).filter(Boolean)), m = {};
  SpreadsheetApp.openById(DA.MARYAM).getSheetByName('suivi').getDataRange().getValues().slice(1).forEach(r => {
    const p = daPh_(r[5]); if (!p || seen.has(p) || fake.has(p) || !/^[5-8]/.test(p) || !/تم توصيل|خروج طلابية/.test(String(r[9]))) return;
    const x = m[p] = m[p] || { n: 0 }; x.n++; x.r = r;
  });
  Object.keys(m).sort((a, b) => m[b].n - m[a].n).forEach(p => {
    const r = m[p].r, o = Array(K_HEAD.length).fill('');
    o[K.ph - 1] = "'0" + p; o[K.name - 1] = daTxt_(r[2]); o[K.city - 1] = daTxt_(r[6]); o[K.adr - 1] = daTxt_(r[7]); o[K.lastProd - 1] = daTxt_(r[3]); o[K.n - 1] = m[p].n; o[K.lastDate - 1] = date(r[11]);
    o[K.type - 1] = daType_(m[p].n); o[K.src - 1] = 'Maryam'; out.push(o);
  });
  const all = out.concat(rest), need = all.length + 1 - cl.getMaxRows();
  if (need > 0) cl.insertRowsAfter(cl.getMaxRows(), need);
  if (cl.getMaxColumns() < K_HEAD.length) cl.insertColumnsAfter(cl.getMaxColumns(), K_HEAD.length - cl.getMaxColumns());
  cl.getRange(1, 1, 1, K_HEAD.length).setValues([K_HEAD]);
  cl.getRange(2, K.ph, all.length, 1).setNumberFormat('@');
  for (let i = 0; i < all.length; i += 4000) { const b = all.slice(i, i + 4000); cl.getRange(2 + i, 1, b.length, K_HEAD.length).setValues(b); }
}

function daVilles_() { return SpreadsheetApp.newDataValidation().requireValueInRange(daSh_(DA.VI).getRange('A:A'), true).setAllowInvalid(true).build(); }
function daNatVal_() { return SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(DA.NAT), true).setAllowInvalid(false).build(); }
function daDateVal_() { return SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build(); }
function daNatRules_(col, r0, rg) { return Object.keys(DA.NAT).map(k => { const b = k.replace(/ [^A-Za-zÀ-ÿ)]+$/, ''); return SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(fx_('=LEFT($' + col + r0 + ',' + b.length + ')="' + b + '"')).setBackground(DA.NAT[k]).setRanges([rg]).build(); }); }
function daHead_(rg, bg) { rg.setBackground(bg || T.gold).setFontColor(bg === T.navy ? T.gold : T.navy).setFontFamily(T.font).setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('middle').setWrap(true).setFontSize(11); }

function daLookClients_(cl) {
  const n = cl.getLastRow() - 1, w = K_HEAD.length;
  daHead_(cl.getRange(1, 1, 1, w)); cl.setHiddenGridlines(true); cl.setFrozenRows(1); cl.setFrozenColumns(2); cl.setRowHeight(1, 38);
  daBody_(cl.getRange(2, 1, n, w), 10); cl.getRange(2, 1, n, w).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
  [K.lastDate, K.date, K.rap].forEach(c => cl.getRange(2, c, n, 1).setNumberFormat('dd/MM/yyyy'));
  cl.getRange(2, K.nat, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(DA.NAT), true).setAllowInvalid(true).build());
  [110, 150, 120, 200, 190, 90, 110, 130, 190, 110, 190, 70, 200, 100, 180, 170, 80, 120, 260].forEach((x, i) => cl.setColumnWidth(i + 1, x));
  cl.setConditionalFormatRules(daNatRules_('I', 2, cl.getRange(2, K.nat, n, 1)));
  if (!cl.getFilter()) cl.getRange(1, 1, n + 1, w).createFilter();
  cl.setTabColor(T.navy);
  if (!cl.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) cl.protect().setDescription('Clients: kat3ammer bo7dha mn Appels').setWarningOnly(true);
}
function daLookAppels_() {
  const sh = daSh_(DA.AP), n = DA.N;
  if (sh.getMaxRows() > A0 + n - 1) sh.deleteRows(A0 + n, sh.getMaxRows() - (A0 + n - 1));
  if (sh.getMaxRows() < A0 + n - 1) sh.insertRowsAfter(sh.getMaxRows(), A0 + n - 1 - sh.getMaxRows());
  if (sh.getMaxColumns() < AW) sh.insertColumnsAfter(sh.getMaxColumns(), AW - sh.getMaxColumns());
  if (sh.getMaxColumns() > AW) sh.deleteColumns(AW + 1, sh.getMaxColumns() - AW);
  daTop_(sh, '📞 Appels', AW, true); daBar_(sh.getRange(2, 1, 1, AW));
  sh.getRange('B2').insertCheckboxes().setFontSize(20).setFontColor(T.orange); sh.getRange('C2').setValue('⬅️ REFRESH');
  sh.getRange('D2').setFormula(fx_('="✅ Commandes lyoum: "&COUNTIFS(Clients!J:J,TODAY(),Clients!I:I,"Commande*")')).setFontColor(T.green);
  sh.getRange(3, 1, 1, AW).setValues([A_HEAD]); daHead_(sh.getRange(3, 1, 1, AW)); daHead_(sh.getRange(3, A.nat, 1, A.city - A.nat + 1), T.navy);
  sh.setFrozenRows(3); sh.setFrozenColumns(1); sh.setRowHeight(2, 38); sh.setRowHeight(3, 36); sh.setRowHeights(A0, n, 58);
  const all = sh.getRange(A0, 1, n, AW);
  daBody_(all, 12); all.setWrap(true);
  sh.getRange(A0, A.who, n, 1).setFontWeight('bold'); sh.getRange(A0, A.tel, n, 1).setFontWeight('bold').setFontSize(13).setFontColor(T.orange); sh.getRange(A0, A.hist, n, 1).setFontSize(10).setHorizontalAlignment('left');
  [A.lastProd, A.adr].forEach(c => sh.getRange(A0, c, n, 1).setFontSize(10));
  [A.rap, A.lastDate].forEach(c => sh.getRange(A0, c, n, 1).setNumberFormat('dd/MM/yyyy')); sh.getRange(A0, A.ph, n, 1).setNumberFormat('@');
  sh.getRange(A0, A.nat, n, 1).setDataValidation(daNatVal_()); sh.getRange(A0, A.rap, n, 1).setDataValidation(daDateVal_());
  sh.getRange(A0, A.prod, n, 1).clearDataValidations();   // Produit: ktaba 7orra, bla dropdown
  sh.getRange(A0, A.city, n, 1).setDataValidation(daVilles_()); sh.getRange(A0, A.wa, n, 1).insertCheckboxes();
  [125, 132, 175, 190, 70, 180, 115, 180, 130, 125, 190, 75, 110, 190, 240, 115, 90, 90, 60, 230].forEach((x, i) => sh.setColumnWidth(i + 1, x));
  sh.hideColumns(A.ph, 2); sh.showColumns(A.ret); sh.getRange(A0, A.ret, n, 1).setFontColor('#c2332b').setFontWeight('bold').setFontSize(11); sh.setTabColor(T.gold);
  const need = (f, c) => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(fx_(f)).setBackground('#ff6d01').setRanges([sh.getRange(A0, c, n, 1)]).build();
  sh.setConditionalFormatRules([
    need('=AND(LEFT($C4,8)="Commande",$D4="")', A.prod), need('=AND(LEFT($C4,8)="Commande",$E4="")', A.prix),
    need('=AND(LEFT($C4,10)="À rappeler",$G4="")', A.rap), need('=AND(LEFT($C4,5)="Autre",$F4="")', A.note),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(fx_('=AND($Q4=TRUE,$C4="")')).setBackground('#b7e1cd').setRanges([sh.getRange(A0, A.tel, n, 1), sh.getRange(A0, A.wa, n, 1)]).build(),
  ].concat(daNatRules_('C', A0, all)));
  daLigne_(sh);
}
// 👉 Ligne fin wa9fa lbnt: nmra dyal ster mkhebbya f S2, A2 = link lih (dima bayna), smiya w nmra b dhebi
function daLigne_(sh) {
  if (!(Number(sh.getRange(2, A.row).getValue()) >= A0)) sh.getRange(2, A.row).setValue(A0);
  sh.getRange('A2').setFormula(fx_('=HYPERLINK("#gid=' + sh.getSheetId() + '&range=B"&$S$2,"👉 Ligne "&$S$2)')).setFontSize(13).setFontColor(T.orange);
  sh.getRange('F2').setFormula(fx_('="Lyoum: "&COUNTIF(Clients!J:J,TODAY())&" appels"'));
  const me = SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=ROW()=$S$2').setBackground(T.gold).setFontColor(T.navy).setRanges([sh.getRange(A0, A.who, DA.N, 2)]).build();
  sh.setConditionalFormatRules([me].concat(sh.getConditionalFormatRules().filter(r => !(r.getBooleanCondition() && String(r.getBooleanCondition().getCriteriaValues()[0]).indexOf('ROW()=') >= 0))));
}
// Mise à jour khfifa: 7iyed colonne 📞 (ma khdmatch f iPhone) + sarout dyal l'app
function daMaj() {
  const sh = daSh_(DA.AP), lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    if (daS_(sh.getRange(3, 3).getValue()) === 'Appel') { sh.deleteColumn(3); sh.setColumnWidth(2, 132); sh.getRange(3, 2).setValue('📞 Nmra'); }
    daLigne_(sh); daKey_();
    // natija jdida: listes, lwan, Rappels
    const cl = daSh_(DA.CL), n = cl.getLastRow() - 1;
    sh.getRange(A0, A.nat, DA.N, 1).setDataValidation(daNatVal_());
    cl.getRange(2, K.nat, n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(Object.keys(DA.NAT), true).setAllowInvalid(true).build());
    cl.setConditionalFormatRules(daNatRules_('I', 2, cl.getRange(2, K.nat, n, 1)));
    if (!sh.getConditionalFormatRules().some(r => r.getBooleanCondition() && String(r.getBooleanCondition().getCriteriaValues()[0]).indexOf('"WhatsApp"') > 0)) sh.setConditionalFormatRules(sh.getConditionalFormatRules().concat(daNatRules_('C', A0, sh.getRange(A0, 1, DA.N, AW)).filter(r => String(r.getBooleanCondition().getCriteriaValues()[0]).indexOf('"WhatsApp"') > 0)));
    const ra = daSh_(DA.RA).getRange('A3'), f = ra.getFormula(); if (f && f.indexOf("'WhatsApp'") < 0) ra.setFormula(f.replace("I starts with 'À rappeler'", "I starts with 'À rappeler' or I starts with 'WhatsApp'"));
  } finally { lock.releaseLock(); }
  Logger.log('ok ' + (daKey_() ? 'key' : ''));
}
// 26/12: colonne "Retour" (client ma khdach l colis). Run mrra wa7da.
function daRetour() {
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const cl = daSh_(DA.CL), n = cl.getLastRow(), ap = daSh_(DA.AP);
    if (daS_(cl.getRange(1, K.ret).getValue()) !== 'Retour') { cl.getRange(1, K.hist, n, 1).copyTo(cl.getRange(1, K.ret, n, 1), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); cl.getRange(1, K.ret).setValue('Retour'); cl.setColumnWidth(K.ret, 260); }
    daBlock_(cl, daIndex_()); daLookAppels_(); SpreadsheetApp.flush();
    const m = {}; cl.getRange(2, 1, n - 1, KW).getValues().forEach(r => { if (r[K.ret - 1]) m[daPh_(r[0])] = r[K.ret - 1]; });
    const v = ap.getRange(A0, A.ph, DA.N, 1).getValues().map(r => [m[daPh_(r[0])] || '']); ap.getRange(A0, A.ret, DA.N, 1).setValues(v); daQueue_();
    Logger.log('Clients: ' + Object.keys(m).length + ', f Appels: ' + v.filter(r => r[0]).length);
  } finally { lock.releaseLock(); }
}
function daLookConf_() {
  const sh = daSh_(DA.CF);
  daTop_(sh, '✅ Commandes confirmées', 12, false); daBar_(sh.getRange(2, 1, 1, 12));
  sh.getRange('A2').setValue('📤 ENVOYER ➡️').setFontColor(T.green); sh.getRange('B2').insertCheckboxes().setFontSize(20).setFontColor(T.green);
  sh.getRange('C2').setFormula(fx_('=COUNTIFS(F4:F,"0*",I4:I,"<>✅*")&" mazal ma mchaw"')).setFontColor(T.orange);
  sh.getRange(3, 1, 1, 12).setValues([C_HEAD]); daHead_(sh.getRange(3, 1, 1, 12));
  sh.setFrozenRows(3); sh.setRowHeight(2, 42); sh.setTabColor(T.green);
  const n = sh.getMaxRows() - 3, all = sh.getRange(4, 1, n, 12); sh.hideRows(4);
  daBody_(all, 11); all.setWrap(true);
  sh.getRange(4, 1, n, 1).setNumberFormat('dd/MM/yyyy'); sh.getRange(4, 6, n, 1).setNumberFormat('@'); sh.getRange(4, 7, n, 1).setDataValidation(daVilles_());
  [130, 150, 140, 200, 70, 110, 130, 220, 170, 190, 95, 120].forEach((x, i) => sh.setColumnWidth(i + 1, x));
  const R = (f, bg) => SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(fx_(f)).setBackground(bg).setRanges([all]).build();
  const wc = (n, bg) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Data ' + n).setBackground(bg).setBold(true).setRanges([sh.getRange(4, 12, n0, 1)]).build(), n0 = n;
  sh.setConditionalFormatRules([wc('Sana', '#cfe2f3'), wc('Mariam', '#f4cfe0'), wc('Zineb', '#d9d2e9'), R('=LEFT($J4,4)="Livr"', '#b6d7a8'), R('=ISNUMBER(SEARCH("❌",$J4))', '#ea9999'), R('=ISNUMBER(SEARCH("🚚",$J4))', '#cfe2f3'), R('=ISNUMBER(SEARCH("⚠️",$I4))', '#ffe599'), R('=LEFT($I4,1)="✅"', '#e2f0d9')]);
}
function daLookTabs_() {
  const H = ['Client', 'Nmra', 'Mdina', 'Rappel', 'Date appel', 'Natija', 'Note', 'Akher produit'], q = 'select B,A,C,N,J,I,M,E where ';
  [[DA.RA, q + "I starts with 'À rappeler' or I starts with 'WhatsApp' order by N", T.gold], [DA.PR, q + "I starts with 'Pas de réponse' order by J desc", T.navy],
    [DA.PI, q + "I starts with 'Pas intéressé' or I starts with 'Satisfait' or I starts with 'Ne plus' or I starts with 'Numéro' or I starts with 'Autre' order by J desc", '#cc0000']].forEach(([n, f, c]) => {
    const sh = daSh_(n); sh.setFrozenColumns(0); if (daS_(sh.getRange('A1').getValue()) === 'Client') sh.clear(); daTop_(sh, n, 8, false);
    sh.getRange(2, 1, 1, 8).setValues([H]); daHead_(sh.getRange(2, 1, 1, 8)); sh.setFrozenRows(2); daBody_(sh.getRange(3, 1, sh.getMaxRows() - 2, 8), 11);
    sh.getRange('A3').setFormula(fx_('=IFERROR(QUERY(Clients!A2:S,"' + f + '",0),"Walo")'));
    sh.getRange('D3:E').setNumberFormat('dd/MM/yyyy'); sh.getRange('A3:H').setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP);
    [140, 110, 120, 100, 100, 190, 230, 200].forEach((x, i) => sh.setColumnWidth(i + 1, x)); sh.setTabColor(c);
    if (!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).length) sh.protect().setDescription('Formule, ghir l chouf').setWarningOnly(true);
  });
}
