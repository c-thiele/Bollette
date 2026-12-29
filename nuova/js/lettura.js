// Riconosce il tipo di bolletta e ne estrae i dati dal testo del PDF. Nessun accesso alla rete.
const MESI3 = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const FORNITORI = ['Sorgenia', 'Viacqua', 'Enel Energia', 'Servizio Elettrico Nazionale', 'Eni Plenitude', 'Plenitude', 'Edison', 'A2A', 'Hera', 'Iren', 'Acea', 'Octopus', 'Illumia', 'E.ON', 'Engie', 'AGSM AIM', 'NeN', 'Pulsee', 'Wekiwi', 'Dolomiti Energia', 'Alperia', 'Optima', 'Iberdrola'];
const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
export const num = s => parseFloat(String(s).replace(/\s/g, '').replace(/\./g, '').replace(',', '.'));
const NUM = '-?\\s?\\d[\\d.]*,\\d+';
const euro = riga => { const a = [...riga.matchAll(/(-?\s?\d[\d.]*,\d{2})\s?€(?!\s?\/)/g)]; return a.length ? num(a[a.length - 1][1]) : null; };
const iso = s => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s || ''); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const trova = (t, re) => { const m = re.exec(t); return m ? m[1] : null; };

export function tipoBolletta(t) {
  if (/servizio\s+gas\s+naturale/i.test(t)) return 'G';
  if (/servizio\s+energia\s+elettrica/i.test(t)) return 'L';
  if (/acquedotto/i.test(t) && /(fognatura|depurazione)/i.test(t)) return 'A';
  if (/\bPDR\b/.test(t) && /\bSmc\b/i.test(t)) return 'G';
  if (/\bPOD\b/.test(t) && /\bkWh\b/i.test(t)) return 'L';
  return null;
}

// Da due date al periodo in mesi: 14/07 - 13/10 vale Lug-Set (il mese conta se coperto per almeno metà).
export function mesiDaDate(dal, al) {
  const [y1, m1, g1] = dal.split('-').map(Number), [y2, m2, g2] = al.split('-').map(Number);
  let a = y1 * 12 + m1 - 1 + (g1 > 16 ? 1 : 0), b = y2 * 12 + m2 - 1 - (g2 < 15 ? 1 : 0);
  if (b < a) a = b = y2 * 12 + m2 - 1;
  return { y: Math.floor(b / 12), m: b % 12 + 1, n: b - a + 1 };
}

function periodoEnergia(t) {
  const riga = trova(t, /periodo di fatturazione:?\s+([^\n]+)/i);
  if (!riga) return null;
  const d = [...riga.matchAll(/\d{2}\/\d{2}\/\d{4}/g)].map(x => iso(x[0]));
  if (d.length >= 2) return mesiDaDate(d[0], d[1]);
  const mm = [...riga.matchAll(/(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)(?:\s+(\d{4}))?/gi)];
  if (!mm.length) return null;
  const mese = x => MESI3.indexOf(x[1].slice(0, 3).toLowerCase()) + 1;
  const f = mm[mm.length - 1], i = mm[0];
  if (!f[2]) return null;
  const y = +f[2], m = mese(f), yi = i[2] ? +i[2] : (mese(i) > m ? y - 1 : y);
  return { y, m, n: Math.max(1, (y * 12 + m) - (yi * 12 + mese(i)) + 1) };
}

function storico(t, u) {
  const righe = t.split('\n'), i = righe.findIndex(r => /^MESE\s+[A-Z]{3} \d{2}/.test(r));
  if (i < 0) return [];
  const mesi = [...righe[i].matchAll(/\b([A-Z]{3}) (\d{2})\b/g)].map(x => ({ y: 2000 + +x[2], m: MESI3.indexOf(x[1].toLowerCase()) + 1 }));
  if (!mesi.length || mesi.some(x => x.m < 1)) return [];
  const numeri = r => (r.match(/-?\d[\d.]*(?:,\d+)?/g) || []).map(num);
  const v = {};
  for (const r of righe.slice(i + 1, i + 12)) {
    if (/potenza/i.test(r)) break;
    const m = /^(F1|F2|F3|TOTALE)\s+(.*)$/.exec(r);
    const a = numeri(m ? m[2] : r);
    if (a.length !== mesi.length) continue;
    if (m) v[m[1]] = a; else if (u === 'G' && !/[a-z]{4}/i.test(r) && !v.TOTALE) v.TOTALE = a;
  }
  if (!v.TOTALE) return [];
  const fasce = u === 'L' && v.F1 && v.F2 && v.F3;
  return mesi.map((x, k) => ({ ...x, c: v.TOTALE[k], ...(fasce ? { f: [v.F1[k], v.F2[k], v.F3[k]] } : {}) }));
}

function energia(t, u) {
  const r = { u, det: {}, ...periodoEnergia(t) };
  r.num = trova(t, /N\.\s*fattura(?:\s+elettronica)?\s*:?\s*(\S+)/i) || '';
  r.emessa = iso(trova(t, /emessa il\s+(\d{2}\/\d{2}\/\d{4})/i));
  r.scad = iso(trova(t, /saldare entro[\s\S]{0,80}?(\d{2}\/\d{2}\/\d{4})/i) || trova(t, /scadenza[^\n]{0,30}?(\d{2}\/\d{2}\/\d{4})/i));
  const c = trova(t, new RegExp('consumo totale[^\\n]*?(' + NUM + '|\\d+)\\s*(?:kWh|Smc)', 'i'));
  if (c != null) r.cons = num(c);
  const eff = trova(t, /basata su consumi\s+(\w+)/i);
  if (eff) r.stimata = /stimat/i.test(eff);
  // scontrino dell'energia (formato unico ARERA)
  const righe = t.split('\n'), i0 = righe.findIndex(x => /^scontrino dell/i.test(x));
  const d = r.det, piu = (k, v) => { if (v != null) d[k] = r2((d[k] || 0) + v); };
  if (i0 >= 0) {
    let b = 'c', totVisto = false, raiDopo = 0;
    for (const x of righe.slice(i0 + 1, i0 + 60)) {
      const e = euro(x);
      if (/^totale da pagare/i.test(x)) break;
      if (/^totale bolletta/i.test(x)) { r.totale = e; totVisto = true; }
      else if (/^quota per consumi/i.test(x)) b = 'c';
      else if (/^quota fissa/i.test(x)) b = 'f';
      else if (/^di cui spesa per (la )?vendita/i.test(x)) piu(b === 'c' ? 'venCons' : 'venFissa', e);
      else if (/^di cui spesa per la rete/i.test(x)) piu(b === 'c' ? 'reteCons' : b === 'p' ? 'retePot' : 'reteFissa', e);
      else if (/^[\d,.]+\s*kW per/i.test(x)) b = 'p';
      else if (/^\d+\s+mes[ei]/i.test(x)) b = 'f';
      else if (e == null) continue;
      else if (/canone/i.test(x)) { piu('rai', e); if (totVisto) raiDopo += e; }
      else if (/^accise|^iva\b/i.test(x)) piu('imposte', e);
      else if (/^(altre partite|ricalcol|bonus|prodotti|servizi|interessi|arrotond|deposito|spese)/i.test(x)) piu('altro', e);
    }
    if (raiDopo && r.totale != null) r.totale = r2(r.totale + raiDopo);
  }
  const on = trova(t, new RegExp('totale oneri generali di sistema\\s+(' + NUM + ')', 'i'));
  if (on != null) d.oneri = num(on);
  if (r.totale == null) { const x = righe.find(x => /totale da pagare/i.test(x) && euro(x) != null); if (x) r.totale = euro(x); }
  if (u === 'L') {
    const f = [0, 0, 0]; let ok = false;
    for (const x of righe) {
      const m = /^[A-Z][a-z]{2}\s?-\s?\d{2}\s+\w+\s+(.*)$/.exec(x);
      const a = m && m[1].split(/\s+/).map(v => /\d/.test(v) ? num(v) : null);
      if (a && a.length >= 4 && a.slice(0, 3).every(v => v != null)) { ok = true; for (let k = 0; k < 3; k++) f[k] += a[k]; }
    }
    if (ok && (r.cons == null || Math.abs(f[0] + f[1] + f[2] - r.cons) < 1)) r.fa = f.map(v => Math.round(v * 10) / 10);
  }
  r.storico = storico(t, u);
  return r;
}

function acqua(t) {
  const r = { u: 'A', det: {} }, d = r.det;
  r.num = trova(t, /numero fattura:?\s*(\S+)/i) || '';
  r.emessa = iso(trova(t, /emissione fattura:?\s*(\d{2}\/\d{2}\/\d{4})/i));
  r.scad = iso(trova(t, /data di scadenza:?\s*(\d{2}\/\d{2}\/\d{4})/i));
  const p = /periodo di fatturazione:?\s*dal\s+(\d{2}\/\d{2}\/\d{4})\s+al\s+(\d{2}\/\d{2}\/\d{4})/i.exec(t);
  if (p) { r.dal = iso(p[1]); r.al = iso(p[2]); Object.assign(r, mesiDaDate(r.dal, r.al)); }
  const imp = nome => { const v = trova(t, new RegExp('(?:^|\\s)' + nome + '\\s+(-?\\d[\\d.]*,\\d{2})(?!\\d)', 'im')); return v == null ? null : num(v); };
  const campi = { fissa: 'quota fissa', acq: 'acquedotto', fog: 'fognatura', dep: 'depurazione', pereq: 'oneri di perequazione', rest: 'restituzione consumi stimati', imposte: 'IVA' };
  for (const k in campi) { const v = imp(campi[k]); if (v != null) d[k] = v; }
  const totv = imp('totale'), fat = imp('totale fattura');
  if (fat != null) r.totale = fat;
  if (totv != null && d.fissa != null) {
    const s = r2(['fissa', 'acq', 'fog', 'dep', 'pereq', 'rest'].reduce((a, k) => a + (d[k] || 0), 0));
    if (Math.abs(totv - s) >= .005) d.altro = r2(totv - s);
  }
  const somma = re => { const a = [...t.matchAll(re)].map(x => +x[1]); return a.length ? a.reduce((x, y) => x + y, 0) : null; };
  const ril = somma(/consumo rilevato dal [\d/]+ al [\d/]+\s+(-?\d+)/gi), sti = somma(/consumo stimato dal [\d/]+ al [\d/]+\s+(-?\d+)/gi), gia = somma(/consumo fatturato nelle bollette precedenti\s+(-?\d+)/gi);
  if (ril != null) d.ril = ril; if (sti != null) d.sti = sti; if (gia != null) d.gia = gia;
  const c = trova(t, /consumo da fatturare\s+(-?\d+)/i);
  if (c != null) r.cons = +c;
  r.stimata = !!sti;
  return r;
}

export function leggi(t) {
  const u = tipoBolletta(t);
  if (!u) return null;
  const r = u === 'A' ? acqua(t) : energia(t, u);
  const low = t.toLowerCase();
  r.forn = FORNITORI.find(f => low.includes(f.toLowerCase())) || '';
  return r;
}
