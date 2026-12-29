// Struttura dati e calcoli. S = { v:2, L|G|A: { b:[bollette], c:{anno:[12 consumi]}, f:{anno:[12 fasce]} } }
import { mesiDaDate } from './lettura.js';
export { mesiDaDate };
export const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
export const MESIL = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const UTZ = ['L', 'G', 'A'];
export const UN = { L: 'Luce', G: 'Gas', A: 'Acqua' };
export const UNIT = { L: 'kWh', G: 'Smc', A: 'm³' };
export const VK = ['en', 'fix', 'on', 'alt', 'iva', 'rai'];
const VE = { en: 'Materia energia', fix: 'Quote fisse e trasporto', on: 'Oneri di sistema', alt: 'Altro e ricalcoli', iva: 'Imposte e IVA', rai: 'Canone RAI' };
export const VN = { L: VE, G: VE, A: { en: 'Acquedotto', fix: 'Quote fisse', on: 'Fognatura e depurazione', alt: 'Perequazione, altro e conguagli', iva: 'IVA', rai: 'Canone RAI' } };
export const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const fe = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const eur = v => fe.format(r2(v) || 0);
export const nf = (v, d = 0) => (+v).toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
export const nfc = v => nf(v, Number.isInteger(r2(v)) || Math.abs(v) >= 100 ? 0 : 1);
export const vuoto = () => ({ v: 2, L: { b: [], c: {}, f: {} }, G: { b: [], c: {}, f: {} }, A: { b: [], c: {}, f: {} } });
export const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const tot = b => r2(VK.reduce((s, k) => s + (+b[k] || 0), 0));

const testo = v => typeof v === 'string' ? v.slice(0, 60) : '';
const data = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
const numeri = o => { const r = {}; for (const k in o || {}) if (o[k] != null && isFinite(o[k])) r[k] = +o[k]; return r; };
// Accetta sia i dati della vecchia app sia quelli nuovi.
export function normalizza(d) {
  if (!d || !d.L || !d.G) throw new Error('questo file non contiene dati delle bollette');
  const o = vuoto();
  UTZ.forEach(u => {
    const s = d[u] || {}, visti = new Set();
    o[u].b = (s.b || []).map(r => Array.isArray(r) ? { y: r[0], m: r[1], n: r[2], en: r[3], fix: r[4], on: r[5], alt: r[6], iva: r[7], rai: r[8] } : r).map(r => {
      const b = { y: +r.y, m: +r.m, n: +r.n || 1 };
      if (!(b.y > 1990 && b.y < 2200 && b.m >= 1 && b.m <= 12)) throw new Error('una bolletta ha una data non valida');
      VK.forEach(k => b[k] = +r[k] || 0);
      b.id = testo(r.id) || `${u}-${b.y}-${b.m}`; while (visti.has(b.id)) b.id += 'x'; visti.add(b.id);
      if (r.cons != null && isFinite(r.cons)) b.cons = +r.cons;
      if (Array.isArray(r.fa) && r.fa.length === 3) b.fa = r.fa.map(Number);
      if (r.det) b.det = numeri(r.det);
      ['forn', 'num', 'nota'].forEach(k => { if (testo(r[k])) b[k] = testo(r[k]); });
      ['emessa', 'scad', 'dal', 'al'].forEach(k => { if (data(r[k])) b[k] = r[k]; });
      if (r.stimata) b.stimata = true;
      return b;
    });
    for (const y in s.c || {}) if (/^\d{4}$/.test(y)) o[u].c[y] = Array.from({ length: 12 }, (_, i) => { const v = (s.c[y] || [])[i]; return v == null || v === '' ? null : +v; });
    for (const y in s.f || {}) if (/^\d{4}$/.test(y)) o[u].f[y] = Array.from({ length: 12 }, (_, i) => { const v = (s.f[y] || [])[i]; return Array.isArray(v) && v.length === 3 ? v.map(Number) : null; });
  });
  return o;
}

export const mesiDi = b => Array.from({ length: b.n }, (_, k) => { const t = b.y * 12 + b.m - 1 - k; return [Math.floor(t / 12), t % 12 + 1]; });
const copre = (b, y, m) => mesiDi(b).some(x => x[0] == y && x[1] == m);
export function periodo(b, anno = true) {
  const p = mesiDi(b), a = p[p.length - 1];
  return (b.n > 1 ? MESI[a[1] - 1] + (anno && a[0] != b.y ? ' ' + a[0] : '') + '–' : '') + MESI[b.m - 1] + (anno ? ' ' + b.y : '');
}

export let S = vuoto();
let I = null;
export function imposta(d) { S = d; I = null; }
function indice() {
  if (I) return I;
  I = {};
  UTZ.forEach(u => {
    const c = {}, f = {};
    const metti = (o, y, m, v) => { (o[y] ||= Array(12).fill(null)); o[y][m - 1] = o[y][m - 1] == null ? v : Array.isArray(v) ? v.map((x, i) => x + o[y][m - 1][i]) : o[y][m - 1] + v; };
    for (const y in S[u].c) S[u].c[y].forEach((v, i) => { if (v != null) metti(c, y, i + 1, v); });
    const conFasce = new Set();
    S[u].b.forEach(b => mesiDi(b).forEach(([y, m]) => {
      if (b.cons != null) metti(c, y, m, b.cons / b.n);
      if (b.fa) { metti(f, y, m, b.fa.map(v => v / b.n)); conFasce.add(y + '-' + m); }
    }));
    for (const y in S[u].f) S[u].f[y].forEach((v, i) => { if (v && !conFasce.has(y + '-' + (i + 1))) metti(f, y, i + 1, v); });
    I[u] = { c, f };
  });
  return I;
}
export const cv = (y, m, u) => { const a = indice()[u].c[y]; return a && a[m - 1] != null ? a[m - 1] : null; };
export const fasce = (y, m) => { const a = indice().L.f[y]; return a ? a[m - 1] : null; };
export function consPer(b, u, d = S) {
  if (b.cons != null) return b.cons;
  return r2(mesiDi(b).reduce((s, [y, m]) => s + ((d[u].c[y] || [])[m - 1] || 0), 0));
}

// ---- modifiche (lavorano sull'oggetto d passato) ----
export function togli(d, u, id) {
  const b = d[u].b.find(x => x.id === id);
  if (!b) return;
  d[u].b = d[u].b.filter(x => x.id !== id);
  // le bollette della vecchia app hanno il consumo nella tabella mensile: va tolto con loro
  if (b.cons == null) mesiDi(b).forEach(([y, m]) => { if (d[u].c[y] && !d[u].b.some(x => x.cons == null && copre(x, y, m))) d[u].c[y][m - 1] = null; });
}
export function metti(d, u, rec, sostituisci, storico) {
  if (sostituisci) togli(d, u, sostituisci);
  if (rec.cons != null) mesiDi(rec).forEach(([y, m]) => { if (d[u].c[y] && !d[u].b.some(x => x.cons == null && copre(x, y, m))) d[u].c[y][m - 1] = null; });
  d[u].b.push(rec);
  (storico || []).forEach(x => {
    if (d[u].b.some(b => b.cons != null && copre(b, x.y, x.m))) return;
    const a = d[u].c[x.y] ||= Array(12).fill(null);
    if (a[x.m - 1] == null) a[x.m - 1] = x.c;
    if (x.f) { const f = d[u].f[x.y] ||= Array(12).fill(null); if (!f[x.m - 1]) f[x.m - 1] = x.f; }
  });
}
export const mesiMancanti = (u, st, rec) => (st || []).filter(x => cv(x.y, x.m, u) == null && !copre(rec, x.y, x.m));
// Bolletta già presente che potrebbe essere la stessa
export function simile(u, rec, escludi) {
  const T = tot(rec); let best = null, punti = 0;
  S[u].b.forEach(b => {
    if (b.id === escludi) return;
    const comuni = mesiDi(rec).filter(([y, m]) => copre(b, y, m)).length, dist = Math.abs(b.y * 12 + b.m - rec.y * 12 - rec.m), uguale = Math.abs(tot(b) - T) < .015;
    const stessa = (rec.num && b.num === rec.num) || (uguale && dist <= 1);
    const p = (rec.num && b.num === rec.num ? 100 : 0) + (uguale && dist <= 1 ? 50 : 0) + comuni;
    if (p > punti && !(rec.num && b.num && b.num !== rec.num && !comuni)) { punti = p; best = { b, stessa }; }
  });
  return best;
}

// ---- dalle voci scritte in bolletta alle sei categorie dei grafici ----
export function categorie(u, d) {
  const v = k => +d[k] || 0;
  if (u !== 'A') return { en: r2(v('venCons')), fix: r2(v('venFissa') + v('reteCons') + v('reteFissa') + v('retePot') - v('oneri')), on: r2(v('oneri')), alt: r2(v('altro')), iva: r2(v('imposte')), rai: u === 'L' ? r2(v('rai')) : 0 };
  // la restituzione degli acconti si divide in proporzione tra acquedotto e fognatura/depurazione
  const lordo = v('acq') + v('fog') + v('dep'), en = lordo ? r2(v('acq') + v('rest') * v('acq') / lordo) : 0;
  return { en, on: lordo ? r2(lordo + v('rest') - en) : 0, fix: r2(v('fissa')), alt: r2(v('pereq') + v('altro') + (lordo ? 0 : v('rest'))), iva: r2(v('imposte')), rai: 0 };
}

// ---- calcoli ----
export function anni() { const s = new Set(); UTZ.forEach(u => { S[u].b.forEach(b => s.add(b.y)); for (const y in indice()[u].c) if (indice()[u].c[y].some(v => v != null)) s.add(+y); }); return [...s].sort((a, b) => a - b); }
export const anniBollette = () => anni().filter(y => UTZ.some(u => S[u].b.some(b => b.y === y)));
export const usate = () => { const r = UTZ.filter(u => S[u].b.length); return r.length ? r : ['L', 'G']; };
export function ultimoMese(y, u) { let l = 0; for (let m = 1; m <= 12; m++) if (cv(y, m, u) != null) l = m; S[u].b.forEach(b => { if (b.y === y && b.m > l) l = b.m; }); return l; }
export const fatturatoFino = (y, u) => S[u].b.filter(b => b.y === y).reduce((m, b) => Math.max(m, b.m), 0);
export const spesa = (y, up, u) => r2(S[u].b.filter(b => b.y === y && b.m <= up).reduce((s, b) => s + tot(b), 0));
export function consumo(y, up, u) { let s = 0; for (let m = 1; m <= up; m++) s += cv(y, m, u) || 0; return s; }
export function costoUnita(y, u, up = 12) {
  const bs = S[u].b.filter(b => b.y === y && b.m <= up), c = bs.reduce((s, b) => s + consPer(b, u), 0), e = bs.reduce((s, b) => s + tot(b) - (b.rai || 0), 0);
  return c > 0 ? e / c : null;
}
export function spesaMesi(y, u) { const a = Array(12).fill(0); S[u].b.forEach(b => mesiDi(b).forEach(([yy, m]) => { if (yy === y) a[m - 1] += tot(b) / b.n; })); return a; }
export function stima(u) {
  const yb = anniBollette(); if (!yb.length) return null;
  const y = yb[yb.length - 1], lb = fatturatoFino(y, u), act = spesa(y, 12, u), mon = Array(12).fill(0), b0 = { u, y, lb, act, mon };
  if (lb >= 12) return { ...b0, est: act, lo: act, hi: act, fatto: true };
  const rem = []; for (let m = lb + 1; m <= 12; m++) rem.push(m);
  const refs = anni().filter(a => a < y && rem.every(m => cv(a, m, u) != null)).slice(-3);
  let uc = costoUnita(y, u), ucY = y;
  if (uc == null && refs.length) { ucY = refs[refs.length - 1]; uc = costoUnita(ucY, u); }
  if (!refs.length || uc == null) return { ...b0, no: true };
  const rai = u === 'L' ? refs.reduce((s, a) => s + S.L.b.filter(b => b.y === a && b.m > lb).reduce((x, b) => x + (b.rai || 0), 0), 0) / refs.length : 0;
  rem.forEach(m => mon[m - 1] = refs.reduce((s, a) => s + cv(a, m, u), 0) / refs.length * uc + rai / rem.length);
  const tc = refs.map(a => rem.reduce((s, m) => s + cv(a, m, u), 0));
  return { ...b0, refs, uc, ucY, rai, remC: tc.reduce((a, b) => a + b, 0) / tc.length, est: act + mon.reduce((a, b) => a + b, 0), lo: act + Math.min(...tc) * uc + rai, hi: act + Math.max(...tc) * uc + rai };
}

// ---- dati di esempio ----
export function esempio() {
  const d = vuoto(), sL = [95, 82, 74, 58, 55, 74, 104, 80, 70, 68, 80, 92], sG = [5, 4, 3, 3, 3, 2, 2, 1, 2, 2, 3, 4], oggi = 2026;
  for (let y = oggi - 3; y <= oggi; y++) for (let m = 1; m <= (y === oggi ? 10 : 12); m++) {
    const k = 1 + (oggi - y) * .05 + Math.sin(y * 7 + m * 3) * .08, c = r2(sL[m - 1] * k), g = Math.round(sG[m - 1] * k), p = .22 + .02 * (y % 3);
    d.L.b.push({ id: `L${y}${m}`, y, m, n: 1, cons: c, fa: [r2(c * .1), r2(c * .33), r2(c * .57)], en: r2(c * p), fix: 13.2, on: r2(c * .033), alt: 0, iva: r2((c * p + 14) * .1), rai: m <= 10 ? 9 : 0, forn: 'Esempio' });
    d.G.b.push({ id: `G${y}${m}`, y, m, n: 1, cons: g, en: r2(g * 1.02), fix: 10.4, on: -1.2, alt: 0, iva: 2.3, rai: 0, forn: 'Esempio' });
    if (m % 3 === 0) { const a = 4 + (y + m) % 3; d.A.b.push({ id: `A${y}${m}`, y, m, n: 3, cons: a, en: r2(a * .67), fix: 8.41, on: r2(a * 1.49), alt: r2(a * .1), iva: r2((a * 2.26 + 8.41) * .1), rai: 0, forn: 'Esempio' }); }
  }
  return d;
}
