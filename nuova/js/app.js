import * as D from './dati.js';
import * as A from './archivio.js';
import { leggi, mesiDaDate } from './lettura.js';
import { righePdf } from './pdf-testo.js';
const { MESI, MESIL, UTZ, UN, UNIT, VK, VN, eur, nf, nfc, r2, tot, periodo, consPer } = D;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const lc = u => UN[u].toLowerCase();
const oggi = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const dataIt = s => s ? s.split('-').reverse().join('/') : '';
const IC = {
  casa: '<path d="M4 5h16v15H4zM4 10h16M9 3v4M15 3v4"/>', L: '<path d="M13 3 5 14h6l-1 7 8-11h-6z"/>', G: '<path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1.500-2 .5-6 2-9.500z"/>', A: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
  conf: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', elenco: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', piu: '<path d="M12 5v14M5 12h14"/>', imp: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>', sole: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>', luna: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', pdf: '<path d="M6 3h8l4 4v14H6zM14 3v4h4M12 18v-7M9 13.500 12 11l3 2.500"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const col = u => `--c:var(--${u});--ct:var(--${u}t)`;
const temaTondo = () => `<button class="tondo" data-az="tema" aria-label="Cambia tema chiaro o scuro" title="Cambia tema"><span class="se-scuro" style="line-height:0">${ic('sole')}</span><span class="se-chiaro" style="line-height:0">${ic('luna')}</span></button>`;
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };

let vista = 'casa', Y = new Date().getFullYear(), demo = false, stato = '', cumul = false, finoA = 0, utConf = 'L', filtroU = '', filtroY = '';
let nascosti = new Set(); try { nascosti = new Set(JSON.parse(ls.get('bollette_anni_off') || '[]').map(Number)); } catch { }
let grafici = [], anima = true, M = null, coda = [], codaTot = 0, installa = null;

let tAvv;
function avviso(t, err) { const e = $('avviso'); e.textContent = t; e.className = 'vis' + (err ? ' err' : ''); clearTimeout(tAvv); tAvv = setTimeout(() => e.className = err ? 'err' : '', err ? 8000 : 4000); }
function setStato(t) { stato = t; document.querySelectorAll('.stato').forEach(e => e.textContent = t); }
const ora = () => new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

// ---------- cornice ----------
function voce(v, icona, nome) { const u = UTZ.includes(v); return `<button class="voce" data-vai="${v}"${u ? ` data-u style="${col(v)}"` : ''}${vista === v ? ' aria-current="page"' : ''}>${ic(icona)}${nome}</button>`; }
function render() {
  grafici.forEach(g => g.destroy()); grafici = [];
  const r = $('radice');
  if (vista === 'ingresso') { r.innerHTML = vIngresso(); return; }
  const an = D.anni(); if (an.length && !an.includes(Y)) Y = an[an.length - 1];
  const viste = { casa: vCasa, conf: vConf, elenco: vElenco, aggiungi: vAggiungi, modulo: vModulo, imp: vImp };
  const [html, dopo] = (UTZ.includes(vista) ? () => vUtenza(vista) : viste[vista])();
  const mob = (v, i, n, x = '') => `<button data-vai="${v}" ${x}${vista === v ? ' aria-current="page"' : ''}>${ic(i)}${n}</button>`;
  r.innerHTML = `<div class="app"><nav class="lato" aria-label="Sezioni"><div class="marchio"><img src="icone/icona.svg" alt="">Bollette casa</div>
   <button class="tasto pr" data-vai="aggiungi">${ic('piu')}Aggiungi bolletta</button><div class="stacco"></div>
   ${voce('casa', 'casa', 'Riepilogo')}${UTZ.map(u => voce(u, u, UN[u])).join('')}${voce('conf', 'conf', 'Confronto anni')}${voce('elenco', 'elenco', 'Tutte le bollette')}${voce('imp', 'imp', 'Impostazioni')}
   <div class="fondo sec"><button class="tema" data-az="tema"><span class="se-chiaro" style="line-height:0">${ic('luna')}</span><span class="se-scuro" style="line-height:0">${ic('sole')}</span><span class="se-chiaro" style="color:var(--testo)">Tema scuro</span><span class="se-scuro" style="color:var(--testo)">Tema chiaro</span></button><div class="stato">${esc(stato)}</div></div></nav>
   <main><div class="cima"><div class="marchio"><img src="icone/icona.svg" alt="">Bollette casa</div>${temaTondo()}</div>${demo ? '<p class="esito no" style="margin:0 0 20px">Stai guardando dati di esempio: le modifiche non vengono salvate. <button class="tasto picc" data-az="fineDemo">Vai all\'accesso</button></p>' : ''}${html}</main>
   <nav class="barra" aria-label="Sezioni">${mob('casa', 'casa', 'Riepilogo')}${mob('conf', 'conf', 'Confronto')}${mob('aggiungi', 'piu', 'Aggiungi', 'class="piu"')}${mob('elenco', 'elenco', 'Bollette')}${mob('imp', 'imp', 'Impostaz.')}</nav></div>`;
  dopo?.();
}
function vai(v) { if (vista === 'modulo' && v !== 'modulo') { M = null; coda = []; } vista = v; anima = true; render(); scrollTo(0, 0); }

function vIngresso(err = '') {
  return `<div class="ingresso">${temaTondo()}<img src="icone/icona.svg" alt=""><h1>Bollette casa</h1><p class="sec" style="margin-top:6px">Accedi con l'account MEGA dedicato all'app.</p>
  <form id="fIngresso"><label>Email<input type="email" id="em" autocomplete="username" required></label><label>Password<input type="password" id="pw" autocomplete="current-password" required></label>
  <label class="sp"><input type="checkbox" id="ric" checked>Resta collegato su questo dispositivo</label><div class="err" id="errIng" role="alert">${esc(err)}</div><button class="tasto pr">Accedi</button></form>
  <button class="tasto lieve" data-az="demo" style="width:100%">Guarda l'app con dati di esempio</button></div>`;
}

// ---------- pezzi comuni ----------
function delta(c, p) { if (c == null || !p) return ''; const x = (c - p) / Math.abs(p) * 100; return `<span class="${x > 0 ? 'su' : 'giu'}">${x > 0 ? '+' : ''}${nf(x, 1)}%</span>`; }
const numero = (l, v, s = '') => `<div><div class="sec">${l}</div><div class="n">${v}</div><div class="sec">${s}</div></div>`;
const selAnno = () => { const a = D.anni(); return a.length ? `<select data-ch="anno" aria-label="Anno">${a.slice().reverse().map(y => `<option${y === Y ? ' selected' : ''}>${y}</option>`).join('')}</select>` : ''; };
const leg = v => `<div class="legenda">${v.map(([c, n]) => `<span><i class="q" style="--c:${c}"></i>${n}</span>`).join('')}</div>`;
const NCOL = 8;
function colAnno(y) { const a = D.anni(), i = a.length - 1 - a.indexOf(y); return i < NCOL ? `var(--v${i + 1})` : 'var(--spento)'; }
const risolvi = c => c.startsWith('var(') ? css(c.slice(4, -1)) : c;
const visibile = y => !nascosti.has(y);
const chips = a => a.length ? `<div class="anni" role="group" aria-label="Anni da confrontare">${a.map(y => `<button data-az="anno" data-y="${y}" aria-pressed="${visibile(y)}"><i class="q" style="--c:${colAnno(y)}"></i>${y}</button>`).join('')}<button data-az="anniTutti">Tutti</button><button data-az="anni3">Ultimi 3</button></div>` : '';
const schede = () => `<div class="gruppo schede">${UTZ.map(u => `<button data-vai="${u}" aria-pressed="${vista === u}">${UN[u]}</button>`).join('')}</div>`;
const nienteDati = t => `<div class="foglio vuoto"><p>${t}</p><button class="tasto pr" data-vai="aggiungi">Aggiungi bolletta</button></div>`;

// totale scritto sopra le colonne impilate
const totali = {
  id: 'totali', afterDatasetsDraw(ch, _, o) {
    if (!o.fmt) return;
    const { ctx } = ch, n = ch.data.labels.length; if (ch.chartArea.width / n < 46) return;
    ctx.save(); ctx.font = '600 13px Archivo, system-ui, sans-serif'; ctx.fillStyle = o.ink; ctx.textAlign = 'center';
    for (let i = 0; i < n; i++) {
      let t = 0, y = Infinity, x = 0, st = false;
      ch.data.datasets.forEach((d, k) => { const v = d.data[i], e = ch.getDatasetMeta(k).data[i]; if (v && e) { t += v; y = Math.min(y, e.y); x = e.x; if (d.chiaro) st = true; } });
      if (t) ctx.fillText((st ? '≈ ' : '') + o.fmt(t), x, y - 8);
    }
    ctx.restore();
  }
};
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
function velo(ctx, c, area) { const g = ctx.createLinearGradient(0, area.top, 0, area.bottom); g.addColorStop(0, c + '4d'); g.addColorStop(1, c + '00'); return g; }
function grafico(id, tipo, labels, datasets, fmt, x = {}) {
  const c = $(id); if (!c || !window.Chart) return;
  const ink = css('--testo2'), riga = css('--riga'), foglio = css('--foglio'), testo = css('--testo');
  Chart.defaults.font.family = 'Archivo, system-ui, sans-serif'; Chart.defaults.font.size = 13;
  const barre = tipo === 'bar';
  datasets.forEach(d => {
    const k = risolvi(d.col); d.borderColor = d.backgroundColor = k; d.pointBackgroundColor = k;
    if (barre) {
      if (d.chiaro) d.backgroundColor = k + '55';
      d.hoverBackgroundColor = d.backgroundColor; d.borderColor = foglio; d.borderWidth = x.stack ? 1 : 0; d.borderSkipped = false; d.borderRadius = x.stack ? 4 : { topLeft: 6, topRight: 6 }; d.maxBarThickness ??= x.stack ? 40 : 30;
    } else {
      if (!x.dritta) d.cubicInterpolationMode = 'monotone'; d.pointRadius ??= 0; d.pointHoverRadius = 5; d.pointHoverBorderWidth = 2; d.pointHoverBorderColor = foglio; d.borderWidth ??= 2; d.borderCapStyle = 'round'; d.pointBorderColor = foglio; d.pointBorderWidth = 2;
      if (d.area) { d.fill = 'origin'; d.backgroundColor = q => q.chart.chartArea ? velo(q.chart.ctx, k, q.chart.chartArea) : 'transparent'; if (!x.zero) d.fill = 'start'; }
    }
  });
  grafici.push(new Chart(c, {
    type: tipo, data: { labels, datasets }, plugins: [totali], options: {
      responsive: true, maintainAspectRatio: false, animation: anima && !quieto.matches ? { duration: 500, easing: 'easeOutCubic' } : false, interaction: { mode: 'index', intersect: false },
      layout: { padding: { top: x.totali ? 20 : 6 } },
      plugins: {
        legend: { display: false }, totali: { fmt: x.totali, ink: testo },
        tooltip: {
          filter: i => i.raw != null && !(x.stack && !i.raw), backgroundColor: foglio, titleColor: testo, bodyColor: testo, footerColor: testo, borderColor: riga, borderWidth: 1, padding: 12, cornerRadius: 10, caretSize: 0, caretPadding: 10, boxWidth: 10, boxHeight: 10, boxPadding: 5, bodySpacing: 5, titleMarginBottom: 8, itemSort: x.stack ? undefined : (a, b) => b.datasetIndex - a.datasetIndex,
          callbacks: { labelColor: i => { const q = risolvi(i.dataset.col) + (i.dataset.chiaro ? '55' : ''); return { backgroundColor: q, borderColor: q, borderRadius: 3 }; }, label: i => ' ' + i.dataset.label + ': ' + fmt(i.raw), footer: x.stack ? it => 'Totale: ' + fmt(it.reduce((s, i) => s + (i.raw || 0), 0)) : undefined }
        }
      },
      scales: { x: { stacked: !!x.stack, grid: { display: false }, border: { color: riga }, ticks: { color: ink, maxRotation: 0, autoSkip: true, autoSkipPadding: 6 } }, y: { stacked: !!x.stack, beginAtZero: barre || !!x.zero, border: { display: false }, grid: { color: riga, drawTicks: false }, ticks: { color: ink, padding: 8, maxTicksLimit: 6, callback: v => (x.asse || (q => (+q).toLocaleString('it-IT', { maximumFractionDigits: 2 })))(v) } } }
    }
  }));
}
const assEur = v => nf(v) + ' €';
const tela = (id, l) => `<div class="graf"><canvas id="${id}" role="img" aria-label="${esc(l)}"></canvas></div>`;

// ---------- riepilogo ----------
function quadro() {
  const adesso = new Date(), my = adesso.getFullYear(), mm = adesso.getMonth() + 1;
  let h = '<div class="t"><span></span>' + MESI.map((m, i) => `<span class="m${Y === my && i + 1 === mm ? ' ora' : ''}">${m}</span>`).join('') + '<span class="m" style="text-align:right">Totale</span>';
  let riga = 1;
  UTZ.forEach(u => {
    const bs = D.S[u].b.filter(b => D.mesiDi(b).some(x => x[0] === Y)).sort((a, b) => a.y - b.y || a.m - b.m);
    const inizio = ++riga, libero = [Array(13).fill(false)]; let celle = '';
    bs.forEach(b => {
      const mesi = D.mesiDi(b).filter(x => x[0] === Y).map(x => x[1]), a = Math.min(...mesi), z = Math.max(...mesi);
      let k = 0; for (; ; k++) { libero[k] ||= Array(13).fill(false); if (!libero[k].slice(a, z + 1).some(Boolean)) break; }
      for (let i = a; i <= z; i++) libero[k][i] = true;
      const c = consPer(b, u);
      celle += `<button class="b" data-az="apri" data-u="${u}" data-id="${esc(b.id)}" style="grid-column:${a + 1}/${z + 2};grid-row:${inizio + k}" title="${UN[u]}, ${periodo(b)}: ${eur(tot(b))}">${nf(tot(b), 2)} €<small>${c ? nfc(c) + ' ' + UNIT[u] : '&nbsp;'}</small></button>`;
    });
    for (let m = 1; m <= 12; m++) if (!libero[0][m]) { const passato = Y < my || m < mm; celle += passato ? `<button class="manca" data-az="nuova" data-u="${u}" data-m="${m}" style="grid-column:${m + 1};grid-row:${inizio}" aria-label="Aggiungi bolletta ${lc(u)} di ${MESIL[m - 1]} ${Y}" title="Nessuna bolletta: aggiungila">+</button>` : `<span class="manca" style="grid-column:${m + 1};grid-row:${inizio}"></span>`; }
    riga = inizio + libero.length - 1;
    const s = D.spesa(Y, 12, u), sp = D.spesa(Y - 1, D.ultimoMese(Y, u), u);
    h += `<div style="display:contents;${col(u)}"><button class="u" data-vai="${u}" style="grid-column:1;grid-row:${inizio}/${riga + 1}">${ic(u)}${UN[u]}</button>${celle}<div class="tt" style="grid-column:14;grid-row:${inizio}/${riga + 1}">${eur(s)}<small>${s ? delta(s, sp) : ''}</small></div></div>`;
  });
  return `<div class="quadro" tabindex="0" role="region" aria-label="Bollette del ${Y}, mese per mese">${h}</div></div>`;
}
function vCasa() {
  if (!A.haDati(D.S)) return [`<div class="testa"><h1>Riepilogo</h1></div>${A.collegato() || demo ? nienteDati('Non ci sono ancora bollette. Carica un PDF o inseriscine una a mano; se hai un backup, importalo dalle Impostazioni.') : '<div class="foglio vuoto">Sto leggendo i dati da MEGA…</div>'}`];
  const T = UTZ.reduce((s, u) => s + D.spesa(Y, 12, u), 0), P = UTZ.reduce((s, u) => s + D.spesa(Y - 1, D.ultimoMese(Y, u), u), 0);
  const scad = UTZ.flatMap(u => D.S[u].b.filter(b => b.scad >= oggi()).map(b => ({ u, b }))).sort((a, b) => a.b.scad.localeCompare(b.b.scad));
  const st = D.usate().map(u => D.stima(u)).filter(f => f && f.y === Y && !f.no), aperte = st.some(f => !f.fatto);
  const senza = D.usate().filter(u => !st.some(f => f.u === u));
  const an = D.anniBollette().slice(-8), lm = Math.max(...UTZ.map(u => D.ultimoMese(Y, u)));
  return [`<div class="testa"><h1>Riepilogo</h1>${selAnno()}</div>
  <section class="notte"><div><p>Spesi nel ${Y}${lm < 12 && lm ? ' fino a ' + MESIL[lm - 1] : ''}</p><p class="spesona">${eur(T)}</p>${P ? `<p class="sec">${delta(T, P)} sullo stesso periodo del ${Y - 1} (${eur(P)})</p>` : ''}${T > 0 ? `<div class="quote" aria-hidden="true">${UTZ.map(u => [u, D.spesa(Y, 12, u)]).filter(q => q[1] > 0).map(([u, v]) => `<i style="flex:${v};--c:var(--${u})"></i>`).join('')}</div>` : ''}</div>
  <div class="tre">${UTZ.map(u => { const s = D.spesa(Y, 12, u), a = D.spesaMesi(Y, u), mx = Math.max(...a, .01); return `<button data-vai="${u}" style="--c:var(--${u})"><span class="nome">${ic(u)}${UN[u]}</span><div class="n">${eur(s)}</div><div class="sec">${T > 0 ? nf(s / T * 100) + '%<span class="lungo"> della spesa</span>' : '&nbsp;'}</div><div class="colonnine" aria-hidden="true">${a.map(v => v > 0 ? `<i style="height:${Math.round(v / mx * 100)}%"></i>` : '<i class="no"></i>').join('')}</div></button>`; }).join('')}</div></section>
  <section class="foglio"><h2>Bollette del ${Y}, mese per mese</h2><p class="sec">Premi una bolletta per aprirla, o un + per aggiungere quella che manca.</p>${quadro()}</section>
  <div class="griglia" style="margin-top:16px"><section class="foglio g7"><h2>Spesa per anno</h2>${leg([...D.usate().map(u => [`var(--${u})`, UN[u]]), ...(aperte ? [['var(--spento)', 'tinta tenue: stima']] : [])])}${tela('gAnni', 'Spesa per anno divisa per utenza')}</section>
  <div class="g5" style="display:grid;gap:16px;align-content:start">${aperte ? `<section class="foglio"><h2>Stima a fine ${Y}</h2><ul class="elenco">${st.map(f => `<li><span><i class="q" style="--c:var(--${f.u})"></i> ${UN[f.u]}</span><span><b>${eur(f.est)}</b><br><span class="sec">${f.fatto ? 'anno completo' : 'tra ' + eur(f.lo) + ' e ' + eur(f.hi)}</span></span></li>`).join('')}${st.length > 1 ? `<li><b>Totale</b><b>${eur(st.reduce((s, f) => s + f.est, 0))}</b></li>` : ''}</ul>${senza.length ? `<p class="nota">Senza ${senza.map(lc).join(' e ')}: non ci sono abbastanza dati.</p>` : ''}</section>` : ''}
  ${scad.length ? `<section class="foglio"><h2>Prossime scadenze</h2><ul class="elenco">${scad.map(({ u, b }) => `<li><span><i class="q" style="--c:var(--${u})"></i> ${UN[u]}, ${periodo(b)}</span><span><b>${eur(tot(b))}</b><br><span class="sec">${dataIt(b.scad)}</span></span></li>`).join('')}</ul></section>` : ''}</div></div>`,
  () => { const q = document.querySelector('.quadro'), ult = q.querySelectorAll('.m')[Math.max(0, lm - 1)]; if (ult) q.scrollLeft = ult.offsetLeft + ult.offsetWidth - q.clientWidth + 8; grafico('gAnni', 'bar', an.map(String), D.usate().map(u => ({ label: UN[u], col: `var(--${u})`, data: an.map(y => D.spesa(y, 12, u)) })).concat(st.filter(f => !f.fatto).map(f => ({ label: UN[f.u] + ' (stima)', col: `var(--${f.u})`, chiaro: true, data: an.map(y => y === f.y ? r2(f.est - f.act) : null) }))), eur, { stack: true, asse: assEur, totali: v => nf(v) + ' €' }); }];
}

// ---------- utenza ----------
function tabella(lista, conU) {
  return `<div class="scorri"><table><thead><tr>${conU ? '<th>Utenza</th>' : ''}<th class="s">Periodo</th><th>Consumo</th><th>Totale</th><th>Costo per unità</th><th class="s">Fornitore</th><th></th></tr></thead><tbody>${lista.map(({ u, b }) => {
    const c = consPer(b, u), t = tot(b);
    return `<tr class="cl" data-az="apri" data-u="${u}" data-id="${esc(b.id)}">${conU ? `<td><i class="q" style="--c:var(--${u})"></i> ${UN[u]}</td>` : ''}<td class="s">${periodo(b)}</td><td>${c ? nfc(c) + ' ' + UNIT[u] + (b.stimata ? ' *' : '') : '-'}</td><td><b>${eur(t)}</b></td><td>${c > 0 ? nf((t - b.rai) / c, 3) + ' €' : '-'}</td><td class="s">${esc(b.forn || '')}</td><td><button class="tasto picc" data-az="apri" data-u="${u}" data-id="${esc(b.id)}">Modifica</button></td></tr>`;
  }).join('')}</tbody></table></div>${lista.some(x => x.b.stimata) ? '<p class="nota">* consumo in parte stimato dal fornitore</p>' : ''}`;
}
function vUtenza(u) {
  const testa = `<div class="testa"><div class="titolo" style="${col(u)}"><span>${ic(u)}</span><h1>${UN[u]}</h1></div>${selAnno()}<button class="tasto" data-az="nuova" data-u="${u}">${ic('piu')}Aggiungi</button></div>${schede()}`;
  const an = D.anni(), conC = an.filter(y => D.consumo(y, 12, u) > 0), yb = an.filter(y => D.S[u].b.some(b => b.y === y));
  if (!conC.length && !yb.length) return [testa + nienteDati(`Nessuna bolletta ${u === 'A' ? "dell'acqua" : u === 'G' ? 'del gas' : 'della luce'} registrata.`)];
  const lm = D.ultimoMese(Y, u), sp = D.spesa(Y, lm, u), spP = D.spesa(Y - 1, lm, u), c = D.consumo(Y, lm, u), cP = D.consumo(Y - 1, lm, u), uc = D.costoUnita(Y, u), ucP = D.costoUnita(Y - 1, u);
  const vs = d => d ? `${d} sul ${Y - 1}` : '', yv = conC.filter(visibile), vk = u === 'L' ? VK : VK.slice(0, 5), vcol = ['v1', 'v2', 'v3', 'v4', 'v5', 'v7'];
  const va = vk.map((k, i) => ({ n: VN[u][k], c: vcol[i], v: r2(D.S[u].b.filter(b => b.y === Y).reduce((s, b) => s + b[k], 0)) })).filter(q => Math.abs(q.v) >= .005).sort((a, b) => b.v - a.v), vm = Math.max(.01, ...va.map(q => q.v));
  const F = u === 'L' ? MESI.map((_, i) => D.fasce(Y, i + 1)) : [], haF = F.some(Boolean), Ft = [0, 1, 2].map(k => F.reduce((s, f) => s + (f ? f[k] : 0), 0)), Fs = Ft.reduce((a, b) => a + b, 0);
  const lista = D.S[u].b.filter(b => b.y === Y).sort((a, b) => a.m - b.m).map(b => ({ u, b }));
  const ucy = yb.filter(y => D.costoUnita(y, u) != null);
  return [`${testa}<div class="numeri">${numero('Spesa da inizio anno', eur(sp), vs(delta(sp, spP)))}${numero('Consumo da inizio anno', nfc(c) + ' ' + UNIT[u], vs(delta(c, cP)))}${numero('Costo medio per ' + UNIT[u], uc != null ? nf(uc, 3) + ' €' : '-', vs(delta(uc, ucP)) || (u === 'L' ? 'canone RAI escluso' : ''))}${numero('Spesa media al mese', lm ? eur(sp / lm) : '-', u === 'L' ? 'canone RAI incluso' : '')}</div>
  <div class="griglia"><section class="foglio g7"><h2>Consumo mensile</h2>${leg([[`var(--${u})`, Y], ['var(--ombraB)', Y - 1]])}${tela('g1', 'Consumo mensile')}</section>
  ${haF ? `<section class="foglio g5"><h2>Fasce orarie</h2>${leg([['var(--f1)', 'F1 ' + nf(Ft[0] / Fs * 100) + '%'], ['var(--f2)', 'F2 ' + nf(Ft[1] / Fs * 100) + '%'], ['var(--f3)', 'F3 ' + nf(Ft[2] / Fs * 100) + '%']])}${tela('gF', 'Consumo per fascia oraria')}</section>` : `<section class="foglio g5"><h2>Costo medio per ${UNIT[u]}</h2><p class="sec">${u === 'L' ? 'Tutte le voci, canone RAI escluso' : 'Tutte le voci comprese'}</p>${tela('g4', 'Costo medio per unità')}</section>`}
  <section class="foglio ${haF ? 'g7' : 'g12'}"><div class="riga tra"><h2>Consumi di tutti gli anni</h2><div class="gruppo"><button data-az="cumul" data-v="" aria-pressed="${!cumul}">Mese per mese</button><button data-az="cumul" data-v="1" aria-pressed="${cumul}">Cumulato</button></div></div><div style="margin-top:10px">${chips(conC)}</div>${tela('g2', 'Consumi mensili di tutti gli anni')}</section>${haF ? `<section class="foglio g5"><h2>Costo medio per ${UNIT[u]}</h2><p class="sec">${u === 'L' ? 'Tutte le voci, canone RAI escluso' : 'Tutte le voci comprese'}</p>${tela('g4', 'Costo medio per unità')}</section>` : ''}
  <section class="foglio g7"><h2>Spesa annua per voce</h2>${leg(vk.map((k, i) => [`var(--${vcol[i]})`, VN[u][k]]))}${tela('g3', 'Spesa annua per voce')}</section>
  <section class="foglio g5"><h2>Dove va la spesa del ${Y}</h2>${va.length ? `<ul class="voci">${va.map(q => `<li><div><span>${q.n}</span><b>${eur(q.v)}</b></div><div class="pista" style="--c:var(--${q.c})"><i style="width:${Math.max(0, q.v / vm * 100).toFixed(1)}%"></i></div></li>`).join('')}</ul>` : '<p class="sec">Nessuna bolletta in questo anno.</p>'}</section>
  <section class="foglio g12"><h2>Bollette del ${Y}</h2>${lista.length ? tabella(lista) : '<p class="sec">Nessuna bolletta in questo anno.</p>'}</section></div>`, () => {
    const q = v => nfc(v) + ' ' + UNIT[u];
    grafico('g1', 'bar', MESI, [{ label: String(Y - 1), col: 'var(--ombraB)', grouped: false, order: 2, barPercentage: .95, maxBarThickness: 46, data: MESI.map((_, i) => D.cv(Y - 1, i + 1, u)) }, { label: String(Y), col: `var(--${u})`, grouped: false, order: 1, barPercentage: .5, maxBarThickness: 24, data: MESI.map((_, i) => D.cv(Y, i + 1, u)) }], q);
    if (haF) grafico('gF', 'bar', MESI, [0, 1, 2].map(k => ({ label: 'F' + (k + 1), col: `var(--f${k + 1})`, data: F.map(f => f ? r2(f[k]) : null) })), q, { stack: true });
    grafico('g2', 'line', MESI, yv.map(y => { const l = D.ultimoMese(y, u); let run = 0; return { label: String(y), col: colAnno(y), borderWidth: y === Y ? 3.5 : 1.75, area: y === Y, order: y === Y ? 0 : 1, data: MESI.map((_, i) => { const v = D.cv(y, i + 1, u); if (!cumul) return v; run += v || 0; return i < l ? r2(run) : null; }) }; }), q, { zero: true });
    grafico('g3', 'bar', yb.map(String), vk.map((k, i) => ({ label: VN[u][k], col: `var(--${vcol[i]})`, data: yb.map(y => r2(D.S[u].b.filter(b => b.y === y).reduce((s, b) => s + b[k], 0))) })), eur, { stack: true, asse: assEur, totali: v => nf(v) + ' €' });
    grafico('g4', 'line', ucy.map(String), [{ label: UN[u], col: `var(--${u})`, pointRadius: 5, borderWidth: 3, area: true, data: ucy.map(y => D.costoUnita(y, u)) }], v => nf(v, 3) + ' €', { dritta: true, asse: v => nf(v, 2) + ' €' });
  }];
}

// ---------- confronto ----------
function autoFino() { const a = D.anniBollette(); return a.length ? Math.max(...D.usate().map(u => D.ultimoMese(a[a.length - 1], u))) || 12 : 12; }
const nomeFino = n => n === 12 ? 'anno intero' : 'gennaio–' + MESIL[n - 1];
function datiConf() { const up = finoA || autoFino(); return { up, righe: D.anniBollette().map(y => { const o = { y, c: {}, s: {}, uc: {}, t: 0 }; D.usate().forEach(u => { o.c[u] = D.consumo(y, up, u); o.s[u] = D.spesa(y, up, u); o.uc[u] = D.costoUnita(y, u, up); o.t += o.s[u]; }); return o; }) }; }
function vConf() {
  const UU = D.usate(), { up, righe } = datiConf(); if (!UU.includes(utConf)) utConf = UU[0];
  if (!righe.length) return [`<div class="testa"><h1>Confronto anni</h1></div>${nienteDati('Per confrontare gli anni serve almeno una bolletta.')}`];
  const per = Object.fromEntries(righe.map(r => [r.y, r])), R = righe.filter(r => visibile(r.y)), ly = righe[righe.length - 1].y, u = utConf;
  const F = UU.map(x => D.stima(x)), tutte = F.every(f => f && !f.no), aperta = tutte && F.some(f => !f.fatto) && visibile(ly);
  const note = F.filter(f => f && !f.no && !f.fatto).map(f => `<li><span><b>${UN[f.u]}</b>: ${f.lb ? eur(f.act) + ' già fatturati fino a ' + MESIL[f.lb - 1] : 'nessuna bolletta ancora'}; per i mesi mancanti ${nfc(f.remC)} ${UNIT[f.u]} (media ${f.refs.join(', ')}) a ${nf(f.uc, 3)} € per ${UNIT[f.u]}${f.rai > 0 ? ', più canone RAI ' + eur(f.rai) : ''}.</span><b>${eur(f.est)}</b></li>`).join('');
  const yh = D.anni().filter(y => visibile(y) && D.consumo(y, 12, u) > 0).reverse(), mx = Math.max(0, ...yh.flatMap(y => MESI.map((_, i) => D.cv(y, i + 1, u) || 0)));
  const mesi = [12, ...Array.from({ length: 11 }, (_, i) => i + 1)];
  return [`<div class="testa"><h1>Confronto anni</h1><label class="riga sec">Periodo <select data-ch="fino"><option value="0">Come l'anno in corso (${nomeFino(autoFino())})</option>${mesi.map(n => `<option value="${n}"${finoA === n ? ' selected' : ''}>${n === 12 ? 'Anno intero' : 'Gennaio–' + MESIL[n - 1]}</option>`).join('')}</select></label></div>
  <div style="margin-bottom:16px">${chips(righe.map(r => r.y))}</div>
  <div class="griglia"><section class="foglio g6"><h2>Spesa per anno</h2><p class="sec">${nomeFino(up)[0].toUpperCase() + nomeFino(up).slice(1)}</p>${leg([...UU.map(x => [`var(--${x})`, UN[x]]), ...(up === 12 && aperta ? [['var(--spento)', 'tinta tenue: stima']] : [])])}${tela('c1', 'Spesa per anno')}</section>
  <section class="foglio g6"><h2>Spesa cumulata</h2><p class="sec">Ogni bolletta è divisa sui mesi che copre${aperta ? '; tratteggio: stima ' + ly : ''}</p>${leg(R.map(r => [colAnno(r.y), r.y]))}${tela('c2', 'Spesa cumulata mese per mese')}</section>
  <section class="foglio g12"><div class="riga tra"><h2>Tabella</h2><button class="tasto picc" data-az="csv">Scarica per Excel</button></div><div class="scorri"><table><thead><tr><th>Anno</th>${UU.map(x => `<th>${UN[x]}</th><th>${UNIT[x]}</th><th>€/${UNIT[x]}</th>`).join('')}<th>Totale</th><th>Variazione</th></tr></thead><tbody>${R.slice().reverse().map(r => `<tr><td><b>${r.y}</b></td>${UU.map(x => `<td>${eur(r.s[x])}</td><td>${r.c[x] ? nfc(r.c[x]) : '-'}</td><td>${r.uc[x] != null ? nf(r.uc[x], 3) : '-'}</td>`).join('')}<td><b>${eur(r.t)}</b></td><td>${per[r.y - 1] ? delta(r.t, per[r.y - 1].t) : ''}</td></tr>`).join('')}</tbody></table></div></section>
  ${note ? `<section class="foglio g12"><h2>Come è calcolata la stima ${ly}</h2><ul class="elenco">${note}</ul><p class="nota">Non considera variazioni di prezzo future né conguagli.</p></section>` : ''}
  <section class="foglio g12"><div class="riga tra"><h2>Mappa dei consumi (${UNIT[u]})</h2><div class="gruppo">${UU.map(x => `<button data-az="utConf" data-u="${x}" aria-pressed="${x === u}">${UN[x]}</button>`).join('')}</div></div><div class="scorri"><table class="calore"><thead><tr><th></th>${MESI.map(m => `<th>${m}</th>`).join('')}<th>Totale</th></tr></thead><tbody>${yh.map(y => `<tr><td><b>${y}</b></td>${MESI.map((_, i) => { const v = D.cv(y, i + 1, u); return v == null ? '<td class="sec">-</td>' : `<td style="background:color-mix(in srgb,var(--${u}) ${Math.round(6 + 54 * (mx ? Math.max(v, 0) / mx : 0))}%,var(--foglio))">${nfc(v)}</td>`; }).join('')}<td><b>${nfc(D.consumo(y, 12, u))}</b></td></tr>`).join('')}</tbody></table></div></section></div>`, () => {
    const yl = R.map(r => r.y), ds = UU.map(x => ({ label: UN[x], col: `var(--${x})`, data: R.map(r => r2(r.s[x])) }));
    if (up === 12) F.forEach(f => { if (f && !f.no && !f.fatto) ds.push({ label: UN[f.u] + ' (stima)', col: `var(--${f.u})`, chiaro: true, data: yl.map(y => y === f.y ? r2(f.est - f.act) : null) }); });
    grafico('c1', 'bar', yl.map(String), ds, eur, { stack: true, asse: assEur, totali: v => nf(v) + ' €' });
    const l2 = yl.map(y => { const l = Math.max(...UU.map(x => D.ultimoMese(y, x))), a = UU.map(x => D.spesaMesi(y, x)); let run = 0; return { label: String(y), col: colAnno(y), borderWidth: y === ly ? 3.5 : 1.75, area: y === ly, data: MESI.map((_, i) => { run += a.reduce((s, q) => s + q[i], 0); return i < l ? r2(run) : null; }) }; });
    if (aperta) { const a = Object.fromEntries(F.map(f => [f.u, D.spesaMesi(ly, f.u)])), m0 = Math.max(1, Math.min(...F.map(f => f.lb))); let run = 0; l2.push({ label: 'Stima ' + ly, col: colAnno(ly), borderDash: [6, 4], data: MESI.map((_, i) => { F.forEach(f => run += i + 1 <= f.lb ? a[f.u][i] : f.mon[i]); return i + 1 >= m0 ? r2(run) : null; }) }); }
    grafico('c2', 'line', MESI, l2, eur, { asse: assEur, zero: true });
  }];
}

// ---------- elenco ----------
function vElenco() {
  const tutte = UTZ.flatMap(u => D.S[u].b.map(b => ({ u, b })));
  const l = tutte.filter(x => (!filtroU || x.u === filtroU) && (!filtroY || x.b.y === +filtroY)).sort((a, b) => b.b.y - a.b.y || b.b.m - a.b.m || a.u.localeCompare(b.u));
  if (!tutte.length) return [`<div class="testa"><h1>Tutte le bollette</h1></div>${nienteDati('Non ci sono ancora bollette.')}`];
  return [`<div class="testa"><h1>Tutte le bollette</h1><select data-ch="fu" aria-label="Utenza"><option value="">Tutte le utenze</option>${UTZ.map(u => `<option value="${u}"${u === filtroU ? ' selected' : ''}>${UN[u]}</option>`).join('')}</select><select data-ch="fy" aria-label="Anno"><option value="">Tutti gli anni</option>${D.anniBollette().reverse().map(y => `<option${y == filtroY ? ' selected' : ''}>${y}</option>`).join('')}</select></div>
  <section class="foglio"><p class="sec">${l.length} bollette, ${eur(l.reduce((s, x) => s + tot(x.b), 0))} in totale</p>${l.length ? tabella(l, true) : '<p class="vuoto">Nessuna bolletta con questi filtri.</p>'}</section>`];
}

// ---------- aggiunta ----------
function vAggiungi() {
  return [`<div class="testa"><h1>Aggiungi bolletta</h1></div><button class="zona" id="zona" data-az="scegliPdf">${ic('pdf')}<b>Carica il PDF della bolletta</b><span class="sec">Premi qui o trascina uno o più file. L'app legge i dati, poi li controlli tu.<br>Il PDF resta sul tuo dispositivo e non viene conservato.</span></button>
  <h2 style="margin-top:28px">Oppure inserisci i dati a mano</h2><div class="scelta">${[['L', 'Fasce F1, F2, F3 e scontrino dell\'energia'], ['G', 'Smc e scontrino dell\'energia'], ['A', 'Rilevato, stimato, acconti e servizi']].map(([u, t]) => `<button data-az="nuova" data-u="${u}" style="${col(u)}">${UN[u]}<span>${t}</span></button>`).join('')}</div>`];
}
// campi per tipo: [chiave, etichetta, spiegazione, opzioni]
const EN = u => [['venCons', 'Quota per consumi: vendita', '«di cui spesa per vendita»'], ['reteCons', 'Quota per consumi: rete e oneri', '«di cui spesa per la rete e gli oneri»', { s: 1 }], ['venFissa', 'Quota fissa: vendita', ''], ['reteFissa', 'Quota fissa: rete e oneri', '', { s: 1 }], ...(u === 'L' ? [['retePot', 'Quota potenza', 'riga «3,0 kW per 1 mese»', { s: 1 }]] : []), ['imposte', 'Accise e IVA', '', { s: 1 }], ...(u === 'L' ? [['rai', 'Canone RAI', 'di solito da gennaio a ottobre']] : []), ['altro', 'Altro e ricalcoli', 'conguagli, bonus, altre partite', { s: 1 }]];
const CAMPI = {
  L: EN('L'), G: EN('G'),
  A: [['fissa', 'Quota fissa', ''], ['acq', 'Acquedotto', ''], ['fog', 'Fognatura', ''], ['dep', 'Depurazione', ''], ['pereq', 'Oneri di perequazione', '', { s: 1 }], ['rest', 'Restituzione consumi stimati', 'acconti già pagati: va in negativo', { neg: 1 }], ['imposte', 'IVA', '', { s: 1 }], ['altro', 'Altro e arrotondamenti', '', { s: 1 }]]
};
const CONS = { L: [['f1', 'Fascia F1', ''], ['f2', 'Fascia F2', ''], ['f3', 'Fascia F3', ''], ['cons', 'Consumo totale', 'si calcola dalle fasce, se le scrivi']], G: [['cons', 'Consumo fatturato', '']], A: [['ril', 'Consumo rilevato', 'dalle letture del contatore'], ['sti', 'Consumo stimato', ''], ['gia', 'Già fatturato in precedenza', 'va in negativo', { neg: 1 }], ['cons', 'Consumo da fatturare', 'si calcola dalle righe sopra, se le scrivi']] };
const semplice = u => VK.filter(k => k !== 'rai' || u === 'L').map(k => [k, VN[u][k], '', { s: 1 }]);

function apriModulo(m) { M = { u: 'L', id: null, v: {}, totale: null, storico: null, dop: '', vecchia: false, ...m }; vista = 'modulo'; render(); scrollTo(0, 0); }
function moduloNuovo(u, y, m) {
  const d = new Date(); let mm = m || d.getMonth() || 12, yy = y || (m ? Y : d.getMonth() ? d.getFullYear() : d.getFullYear() - 1);
  const mie = D.S[u].b.slice().sort((a, b) => b.y - a.y || b.m - a.m)[0];
  apriModulo({ u, y: yy, m: mm, n: 1, dal: '', al: '', forn: mie?.forn || '' });
}
function moduloDa(u, id) {
  const b = D.S[u].b.find(x => x.id === id); if (!b) return;
  const c = consPer(b, u), v = b.det ? { ...b.det } : Object.fromEntries(VK.map(k => [k, b[k]]).filter(x => x[1]));
  if (b.fa) [v.f1, v.f2, v.f3] = b.fa;
  if (c || b.cons != null) v.cons = c;
  apriModulo({ u, id, y: b.y, m: b.m, n: b.n, dal: b.dal || '', al: b.al || '', v, vecchia: !b.det, forn: b.forn || '', num: b.num || '', emessa: b.emessa || '', scad: b.scad || '', stimata: b.stimata, totale: tot(b) });
}
const soldi = v => v == null ? '' : r2(v).toFixed(2).replace('.', ',');
const scrivi = v => v == null ? '' : String(r2(v)).replace('.', ',');
function valore(s) { s = String(s).trim().replace(/[\s€]/g, '').replace('−', '-'); if (!s) return null; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); const v = Number(s); return isFinite(v) ? v : NaN; }

function vModulo() {
  const u = M.u, riga = un => ([k, l, sp, o = {}]) => `<div class="vi"><label for="v_${k}">${l}${sp ? `<small>${sp}</small>` : ''}</label><div class="in">${o.s ? `<button type="button" class="segno" data-az="segno" data-k="${k}" aria-label="Cambia segno a ${esc(l)}">±</button>` : ''}<input type="text" inputmode="decimal" id="v_${k}" data-k="${k}"${o.neg ? ' data-neg' : ''} value="${un === '€' ? soldi(M.v[k]) : scrivi(M.v[k])}"><span class="un">${un}</span></div></div>`;
  const date = u === 'A' && !M.vecchia, campi = M.vecchia ? semplice(u) : CAMPI[u], cons = M.vecchia ? CONS[u].filter(c => c[0] === 'cons').map(c => [c[0], c[1], '']) : CONS[u];
  const manc = M.pdf && M.letti ? D.mesiMancanti(u, M.storico, M).length : 0;
  const titolo = M.id ? `Modifica bolletta ${lc(u)}` : M.pdf ? `Controlla la bolletta ${lc(u)}` : `Nuova bolletta ${lc(u)}`;
  return [`<div class="testa"><h1>${titolo}</h1>${codaTot > 1 && M.pdf ? `<span class="sec">${codaTot - coda.length} di ${codaTot}</span>` : ''}</div>
  ${M.pdf ? `<p class="esito" style="margin-top:0">${M.letti ? `Dati letti da <b>${esc(M.pdf)}</b>. Controlla che corrispondano e salva.` : `In <b>${esc(M.pdf)}</b> ho riconosciuto la bolletta ma non le singole voci: completale a mano.`}</p>` : ''}
  <form id="fModulo" class="modulo" novalidate><div><div id="doppia"></div>
  <fieldset><legend>Periodo</legend><div class="campi">${date ? `<label>Dal<input type="date" data-d="dal" value="${esc(M.dal)}"></label><label>Al<input type="date" data-d="al" value="${esc(M.al)}"></label>` : `<label>Ultimo mese<select data-d="m">${MESIL.map((m, i) => `<option value="${i + 1}"${M.m === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select></label><label>Anno<input type="number" data-d="y" min="2000" max="2100" value="${M.y}"></label><label>Mesi coperti<select data-d="n">${[...new Set([1, 2, 3, 4, 5, 6, 12, M.n])].sort((a, b) => a - b).map(n => `<option${n === M.n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`}</div><p class="nota" id="vale"></p></fieldset>
  <fieldset><legend>Consumi</legend><div>${cons.map(riga(UNIT[u])).join('')}</div></fieldset>
  <fieldset><legend>Importi</legend><div>${campi.map(riga('€')).join('')}${!M.vecchia && u !== 'A' ? `<div class="vi dentro"><label for="v_oneri">Di cui oneri generali di sistema<small>già compresi sopra; li trovi a pagina 4 e servono solo ai grafici</small></label><div class="in"><button type="button" class="segno" data-az="segno" data-k="oneri" aria-label="Cambia segno agli oneri">±</button><input type="text" inputmode="decimal" id="v_oneri" data-k="oneri" value="${soldi(M.v.oneri)}"><span class="un">€</span></div></div>` : ''}</div></fieldset>
  <fieldset><legend>Altri dati (facoltativi)</legend><div class="campi"><label>Fornitore<input type="text" data-d="forn" maxlength="60" value="${esc(M.forn)}"></label><label>Numero fattura<input type="text" data-d="num" maxlength="60" value="${esc(M.num)}"></label><label>Emessa il<input type="date" data-d="emessa" value="${esc(M.emessa)}"></label><label>Scadenza<input type="date" data-d="scad" value="${esc(M.scad)}"></label></div></fieldset></div>
  <aside class="scontrino" style="${col(u)}"><h2><i class="q"></i>${UN[u]}</h2><p class="sec" id="scPer"></p><dl id="scVoci"></dl>
  <label class="vi" style="margin-top:10px;border:0"><span style="flex:1">Totale scritto in bolletta</span><input type="text" inputmode="decimal" id="totBol" value="${soldi(M.totale)}" style="width:104px"></label><div id="esito"></div>
  ${manc ? `<p class="nota">La bolletta riporta anche lo storico: salvando completo ${manc === 1 ? 'un mese' : manc + ' mesi'} di consumi che mancava${manc === 1 ? '' : 'no'}.</p>` : ''}
  <div class="azioni"><button class="tasto pr" id="salva">${M.id ? 'Salva modifiche' : 'Salva bolletta'}</button><button type="button" class="tasto lieve" data-az="annulla">${coda.length ? 'Salta questa' : 'Annulla'}</button>${M.id ? '<button type="button" class="tasto lieve ko" data-az="elimina">Elimina bolletta</button>' : ''}</div></aside></form>`, aggiorna];
}
// legge il modulo: restituisce la bolletta o l'errore
function daModulo() {
  const u = M.u, v = {}; let err = '';
  document.querySelectorAll('#fModulo [data-k]').forEach(e => { if (e.tagName !== 'INPUT') return; let x = valore(e.value); const no = Number.isNaN(x); e.setAttribute('aria-invalid', no); if (no) { err = 'C\'è un numero scritto in modo non valido.'; x = null; } if (x != null && 'neg' in e.dataset) x = -Math.abs(x); if (x != null) v[e.dataset.k] = x; });
  document.querySelectorAll('#fModulo [data-d]').forEach(e => M[e.dataset.d] = ['y', 'm', 'n'].includes(e.dataset.d) ? +e.value : e.value.trim());
  const t = valore($('totBol').value); M.totale = Number.isNaN(t) ? null : t;
  let per = null;
  if (u === 'A' && !M.vecchia) { if (M.dal && M.al) { if (M.al < M.dal) err ||= 'La data finale viene prima di quella iniziale.'; else Object.assign(M, per = mesiDaDate(M.dal, M.al)); } else err ||= 'Inserisci le date del periodo.'; }
  else if (M.y >= 2000 && M.y <= 2100) per = { y: M.y, m: M.m, n: M.n }; else err ||= 'L\'anno non è valido.';
  let calc = null;
  if (!M.vecchia) { if (u === 'L' && [v.f1, v.f2, v.f3].some(x => x != null)) calc = r2((v.f1 || 0) + (v.f2 || 0) + (v.f3 || 0)); if (u === 'A' && [v.ril, v.sti, v.gia].some(x => x != null)) calc = r2((v.ril || 0) + (v.sti || 0) + (v.gia || 0)); }
  const cEl = $('v_cons'); cEl.readOnly = calc != null; if (calc != null) { cEl.value = scrivi(calc); v.cons = calc; }
  M.v = v;
  const cat = M.vecchia ? Object.fromEntries(VK.map(k => [k, r2(v[k] || 0)])) : D.categorie(u, v);
  const rec = { id: M.id || M.nid || (M.nid = D.nuovoId()), ...per, ...cat };
  if (v.cons != null) rec.cons = v.cons;
  if (!M.vecchia) { rec.det = Object.fromEntries(Object.entries(v).filter(([k]) => !['cons', 'f1', 'f2', 'f3'].includes(k))); if (u === 'L' && calc != null) rec.fa = [v.f1 || 0, v.f2 || 0, v.f3 || 0]; }
  ['forn', 'num', 'emessa', 'scad', ...(u === 'A' ? ['dal', 'al'] : [])].forEach(k => { if (M[k]) rec[k] = M[k]; });
  if (u === 'A' && !M.vecchia ? v.sti : M.stimata) rec.stimata = true;
  const campi = M.vecchia ? semplice(u) : CAMPI[u];
  if (!campi.some(([k]) => v[k])) err ||= 'Inserisci almeno un importo.';
  return { rec, per, err, v, campi };
}
function aggiorna() {
  const { rec, per, v, campi } = daModulo(), u = M.u, T = tot(rec), diff = M.totale != null ? r2(M.totale - T) : 0;
  $('scPer').textContent = per ? periodo(rec) + (rec.cons != null ? ', ' + nfc(rec.cons) + ' ' + UNIT[u] : '') : '';
  $('vale').textContent = per && (rec.n > 1 || (u === 'A' && !M.vecchia)) ? `Nei grafici vale per ${periodo(rec)}; il consumo viene diviso in parti uguali sui mesi.` : '';
  $('scVoci').innerHTML = campi.filter(([k]) => v[k]).map(([k, l]) => `<div><dt>${l}</dt><dd>${nf(v[k], 2)}</dd></div>`).join('') + `<div class="som"><dt>Totale</dt><dd>${eur(T)}</dd></div>`;
  const e = $('esito');
  e.className = M.totale == null || !T ? '' : 'esito ' + (diff ? 'no' : 'ok');
  e.innerHTML = M.totale == null || !T ? '' : diff ? `Le voci danno ${eur(Math.abs(diff))} ${diff > 0 ? 'in meno' : 'in più'} del totale.<br><button type="button" class="tasto picc" data-az="differenza" data-v="${diff}">Metti la differenza in «${M.vecchia ? VN[u].alt : 'Altro'}»</button>` : 'Le voci tornano con il totale.';
  // possibile doppione
  const s = per ? D.simile(u, rec, M.id) : null, k = s ? s.b.id : '';
  if (k !== M.dopId) { M.dopId = k; M.dop = s && s.stessa ? 'sost' : ''; }
  $('doppia').innerHTML = s ? `<div class="doppia" role="group" aria-label="Bolletta già presente"><b>C'è già una bolletta ${lc(u)} per ${periodo(s.b)}, da ${eur(tot(s.b))}.</b><label><input type="radio" name="dop" value="sost"${M.dop === 'sost' ? ' checked' : ''}><span>È la stessa: sostituiscila con questa</span></label><label><input type="radio" name="dop" value="due"${M.dop === 'due' ? ' checked' : ''}><span>È un'altra (per esempio un conguaglio): tienile tutte e due</span></label></div>` : '';
}
async function salvaModulo() {
  aggiorna(); const { rec, err } = daModulo(), u = M.u;
  if (err) { avviso(err, true); return; }
  if (M.dopId && !M.dop) { avviso('Scegli se sostituire la bolletta già presente o tenerle tutte e due.', true); $('doppia').scrollIntoView({ block: 'center' }); return; }
  const btn = $('salva'), id = M.id, sost = M.dop === 'sost' ? M.dopId : null, st = M.storico; btn.disabled = true; btn.textContent = 'Salvataggio…';
  try {
    await A.modifica(d => { if (id) D.togli(d, u, id); D.metti(d, u, rec, sost, st); }, demo);
    if (!demo) setStato('Salvato alle ' + ora());
    Y = rec.y; avviso(`Bolletta ${lc(u)} di ${periodo(rec)} salvata.`);
    if (coda.length) prossimo(); else vai(id ? 'elenco' : 'casa');
  } catch (e) { btn.disabled = false; btn.textContent = id ? 'Salva modifiche' : 'Salva bolletta'; avviso('Bolletta non salvata: ' + (e.message || e) + '.', true); }
}

// ---------- PDF ----------
let pdfjs;
async function testoPdf(file) {
  if (!pdfjs) { pdfjs = await import('../vendor/pdf.mjs'); pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.mjs', import.meta.url).href; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  try { return await righePdf(doc); } finally { doc.destroy(); }
}
function carica(files) {
  const pdf = [...files].filter(f => /pdf$/i.test(f.type) || /\.pdf$/i.test(f.name));
  if (!pdf.length) { avviso('Serve un file PDF. Per foto o altri formati inserisci i dati a mano.', true); return; }
  coda = pdf; codaTot = pdf.length; prossimo();
}
async function prossimo() {
  const f = coda.shift(); if (!f) { vai('casa'); return; }
  avviso('Leggo ' + f.name + '…');
  const salta = m => { avviso(m, true); if (coda.length) setTimeout(prossimo, 2500); else vai('aggiungi'); };
  let t; try { t = await testoPdf(f); } catch (e) { salta(e?.name === 'PasswordException' ? `${f.name} è protetto da password: inserisci i dati a mano.` : `Non riesco ad aprire ${f.name}: inserisci i dati a mano.`); return; }
  const r = leggi(t);
  if (!r) { salta(t.trim() ? `${f.name} non sembra una bolletta di luce, gas o acqua.` : `${f.name} è una scansione senza testo: inserisci i dati a mano.`); return; }
  $('avviso').className = '';
  const v = { ...r.det }; if (r.cons != null) v.cons = r.cons; if (r.fa) [v.f1, v.f2, v.f3] = r.fa;
  // se le fasce arrotondate non danno il totale esatto vince il totale della bolletta
  if (r.fa && r2(r.fa[0] + r.fa[1] + r.fa[2]) !== r.cons) v.f3 = r2(r.cons - r.fa[0] - r.fa[1]);
  const d = new Date(), letti = CAMPI[r.u].filter(([k]) => r.det[k]).length > 2;
  apriModulo({ u: r.u, y: r.y || d.getFullYear(), m: r.m || d.getMonth() + 1, n: r.n || 1, dal: r.dal || '', al: r.al || '', v, totale: r.totale, forn: r.forn, num: r.num, emessa: r.emessa, scad: r.scad, stimata: r.stimata, storico: r.storico, pdf: f.name, letti });
  if (!r.y) avviso('Non ho trovato il periodo: controllalo prima di salvare.', true);
}

// ---------- impostazioni ----------
function vImp() {
  const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const iOS = /iPad|iPhone/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return [`<div class="testa"><h1>Impostazioni</h1></div><div class="griglia"><section class="foglio g12"><div class="riga tra"><div><h2>Aspetto</h2><p class="sec">La scelta vale solo per questo dispositivo.</p></div><div class="gruppo">${[['chiaro', 'Chiaro'], ['scuro', 'Scuro'], ['', 'Come il dispositivo']].map(([v, n]) => `<button data-az="temaScelto" data-v="${v}" aria-pressed="${tema.scelta() === v}">${n}</button>`).join('')}</div></div></section><section class="foglio g6"><h2>App su questo dispositivo</h2>${inst ? '<p class="sec">L\'app è installata.</p>' : installa ? '<p class="sec" style="margin-bottom:12px">Avrai icona e finestra propria, e potrai consultarla senza rete.</p><button class="tasto pr" data-az="installa">Installa l\'app</button>' : `<p class="sec">${iOS ? 'In Safari premi Condividi, poi «Aggiungi alla schermata Home».' : 'Con Chrome o Edge: apri il menu del browser e scegli «Installa Bollette casa».'}</p>`}</section>
  <section class="foglio g6"><h2>Sincronizzazione</h2><p class="sec stato" style="margin-bottom:12px">${esc(stato)}</p><button class="tasto" data-az="aggiorna">Aggiorna da MEGA</button></section>
  <section class="foglio g6"><h2>Backup</h2><p class="sec" style="margin-bottom:12px">Il file contiene tutte le bollette e i consumi.</p><div class="riga"><button class="tasto" data-az="esporta">Esporta backup</button><button class="tasto" data-az="importa">Importa backup</button></div></section>
  <section class="foglio g6"><h2>Dati della vecchia app</h2><p class="sec" style="margin-bottom:12px">Questa app usa una copia separata. Se nel frattempo hai aggiunto bollette nella vecchia, puoi ricopiare tutto: i dati presenti qui vengono sostituiti.</p><button class="tasto" data-az="ricopia">Ricopia dalla vecchia app</button></section>
  <section class="foglio g12"><h2>Account</h2><p class="sec" style="margin-bottom:12px">Uscendo, l'accesso e la copia locale di questa app vengono tolti dal dispositivo. I dati su MEGA restano.</p><button class="tasto" data-az="esci">Esci</button></section></div>`];
}
function scaricaFile(t, nome, tipo) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function csv() {
  const UU = D.usate(), { up, righe } = datiConf(), f = (v, d) => v == null ? '' : Number(v).toFixed(d).replace('.', ',');
  const L = [['Anno', 'Periodo', ...UU.flatMap(u => [`${UN[u]} €`, `${UN[u]} ${UNIT[u]}`, `€/${UNIT[u]}`]), 'Totale €'], ...righe.filter(r => visibile(r.y)).map(r => [r.y, nomeFino(up), ...UU.flatMap(u => [f(r.s[u], 2), f(r.c[u], 1), f(r.uc[u], 4)]), f(r.t, 2)])];
  scaricaFile('\ufeff' + L.map(r => r.join(';')).join('\r\n'), `confronto-bollette-${oggi()}.csv`, 'text/csv;charset=utf-8');
}
async function sostituisciTutto(n, ok) { await A.modifica(d => UTZ.forEach(u => d[u] = n[u]), demo); render(); avviso(ok); }

async function sincro() {
  if (demo) return;
  try {
    setStato('Collegamento a MEGA…');
    if (!await A.riprendi()) { vista = 'ingresso'; render(); return; }
    setStato('Sincronizzazione…');
    const r = await A.sincronizza(); setStato('Sincronizzato alle ' + ora());
    if (vista !== 'modulo') render();
    if (r.copiate) avviso(`Ho copiato ${r.copiate} bollette dalla vecchia app.`);
  } catch (e) {
    if (e.sessione || /ENOENT|\(-9\)/.test(e.message)) { vista = 'ingresso'; render(); $('errIng').textContent = 'L\'accesso a MEGA è scaduto: entra di nuovo.'; return; }
    setStato('Senza collegamento: vedi l\'ultima copia salvata qui.');
    if (!A.haDati(D.S)) avviso('Non riesco a collegarmi a MEGA: ' + (e.message || e) + '.', true);
  }
}

const AZ = {
  tema() { tema.imposta(tema.attuale() === 'scuro' ? 'chiaro' : 'scuro'); }, temaScelto(e) { tema.imposta(e.dataset.v); },
  demo() { demo = true; D.imposta(D.esempio()); vista = 'casa'; setStato('Dati di esempio'); render(); },
  fineDemo() { demo = false; D.imposta(D.vuoto()); vista = 'ingresso'; render(); },
  anno(e) { const y = +e.dataset.y; nascosti.has(y) ? nascosti.delete(y) : nascosti.add(y); salvaAnni(); },
  anniTutti() { nascosti.clear(); salvaAnni(); }, anni3() { nascosti = new Set(D.anni().slice(0, -3)); salvaAnni(); },
  cumul(e) { cumul = !!e.dataset.v; tieni(); }, utConf(e) { utConf = e.dataset.u; tieni(); },
  apri(e) { moduloDa(e.dataset.u, e.dataset.id); }, nuova(e) { coda = []; codaTot = 0; moduloNuovo(e.dataset.u, e.dataset.m ? Y : 0, +e.dataset.m || 0); },
  scegliPdf() { $('filePdf').click(); },
  segno(e) { const i = $('v_' + e.dataset.k), v = valore(i.value); if (v) { i.value = soldi(-v); aggiorna(); } },
  differenza(e) { const i = $(M.vecchia ? 'v_alt' : 'v_altro'); i.value = soldi((valore(i.value) || 0) + +e.dataset.v); aggiorna(); },
  annulla() { if (coda.length) prossimo(); else vai(M.id ? 'elenco' : 'casa'); },
  async elimina(e) {
    const { u, id } = M, b = D.S[u].b.find(x => x.id === id); if (!b || !confirm(`Eliminare la bolletta ${lc(u)} di ${periodo(b)} (${eur(tot(b))}) e i suoi consumi?`)) return;
    e.disabled = true; try { await A.modifica(d => D.togli(d, u, id), demo); vai('elenco'); avviso('Bolletta eliminata.'); } catch (x) { e.disabled = false; avviso('Bolletta non eliminata: ' + x.message + '.', true); }
  },
  csv, esporta() { scaricaFile(JSON.stringify(D.S, null, 1), `bollette-backup-${oggi()}.json`, 'application/json'); }, importa() { $('fileBackup').click(); },
  async installa() { const p = installa; installa = null; await p.prompt(); await p.userChoice; render(); },
  aggiorna() { demo ? avviso('Con i dati di esempio non c\'è nulla da sincronizzare.') : sincro(); },
  async ricopia() { if (demo) return avviso('Non disponibile con i dati di esempio.'); try { const n = await A.dallaVecchia(); if (confirm(`Nella vecchia app ci sono ${UTZ.reduce((s, u) => s + n[u].b.length, 0)} bollette. Sostituire i dati di questa app?`)) await sostituisciTutto(n, 'Dati ricopiati dalla vecchia app.'); } catch (e) { avviso('Dati non ricopiati: ' + e.message + '.', true); } },
  esci() { if (demo) return AZ.fineDemo(); if (!confirm('Uscire? I dati su MEGA restano, la copia su questo dispositivo viene tolta.')) return; A.esci(); vista = 'ingresso'; render(); }
};
function tieni() { const y = scrollY; anima = false; render(); scrollTo(0, y); }
function salvaAnni() { ls.set('bollette_anni_off', JSON.stringify([...nascosti])); tieni(); }

document.addEventListener('click', e => { const v = e.target.closest('[data-vai]'); if (v) { vai(v.dataset.vai); return; } const a = e.target.closest('[data-az]'); if (a) AZ[a.dataset.az](a); });
document.addEventListener('input', e => { if (e.target.closest('#fModulo') && e.target.name !== 'dop') aggiorna(); });
document.addEventListener('change', e => {
  const t = e.target;
  if (t.name === 'dop') M.dop = t.value;
  else if (t.id === 'filePdf') { const f = [...t.files]; t.value = ''; if (f.length) carica(f); }
  else if (t.id === 'fileBackup') { const f = t.files[0]; t.value = ''; if (f) f.text().then(x => { const n = D.normalizza(JSON.parse(x)); if (!A.haDati(D.S) || confirm('Sostituire tutti i dati attuali con quelli del file?')) return sostituisciTutto(n, 'Backup importato.'); }).catch(x => avviso('Backup non importato: ' + (x instanceof SyntaxError ? 'il file non è leggibile' : x.message) + '.', true)); }
  else if (t.dataset.ch === 'anno') { Y = +t.value; tieni(); } else if (t.dataset.ch === 'fino') { finoA = +t.value; tieni(); }
  else if (t.dataset.ch === 'fu') { filtroU = t.value; render(); } else if (t.dataset.ch === 'fy') { filtroY = t.value; render(); }
});
document.addEventListener('submit', async e => {
  e.preventDefault();
  if (e.target.id === 'fModulo') { salvaModulo(); return; }
  const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Accesso in corso…'; $('errIng').textContent = '';
  try { await A.accedi($('em').value.trim(), $('pw').value, $('ric').checked); vista = 'casa'; render(); sincro(); }
  catch (x) { b.disabled = false; b.textContent = 'Accedi'; $('errIng').textContent = /ENOENT|\(-9\)|credential/i.test(x.message) ? 'Email o password non corrette.' : /EMFAREQUIRED|\(-26\)/.test(x.message) ? 'L\'account richiede la verifica in due passaggi, che l\'app non gestisce.' : 'Accesso non riuscito: controlla la connessione e riprova.'; }
});
// trascinamento dei PDF, in qualsiasi schermata tranne il modulo aperto
const conFile = e => vista !== 'ingresso' && vista !== 'modulo' && [...(e.dataTransfer?.types || [])].includes('Files');
document.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); if (conFile(e)) $('zona')?.classList.add('sopra'); });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) $('zona')?.classList.remove('sopra'); });
document.addEventListener('drop', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); $('zona')?.classList.remove('sopra'); if (conFile(e)) carica(e.dataTransfer.files); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installa = e; if (vista === 'imp') render(); });
// il modulo e l'accesso non si ridisegnano, per non perdere quello che stai scrivendo
addEventListener('tema', () => { if (vista !== 'modulo' && vista !== 'ingresso') tieni(); });

if (A.haSessione()) { A.copiaLocale(); vista = location.hash === '#aggiungi' ? 'aggiungi' : 'casa'; render(); sincro(); } else { vista = 'ingresso'; render(); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
