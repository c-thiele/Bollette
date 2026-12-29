// Salvataggio su MEGA. La nuova app usa un file suo: quello della vecchia app viene solo letto.
import { S, imposta, normalizza, vuoto, UTZ } from './dati.js';
const FILE = 'bollette-v2.json', VECCHIO = 'bollette.json';
const KS = 'bollette2_sessione', KC = 'bollette2_copia', KV = 'bollette_cred', KU = 'bollette2_uscito';
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } }, del: k => { try { localStorage.removeItem(k); } catch { } } };
let st = null, occupato = false, coda = Promise.resolve();
export const haDati = d => UTZ.some(u => d[u].b.length || Object.keys(d[u].c).length);
export const collegato = () => !!st;
export const haSessione = () => !!(ls.get(KS) || (ls.get(KV) && !ls.get(KU)));
export function copiaLocale() { try { const c = ls.get(KC); if (c) { imposta(normalizza(JSON.parse(c))); return true; } } catch { } return false; }
const salvaCopia = () => ls.set(KC, JSON.stringify(S));
const errSessione = e => /ESID|EBLOCKED|\(-1[56]\)/.test(e && e.message || '');

async function ricarica() {
  // si riparte da un elenco pulito: megajs altrimenti può "perdere" file già visti
  st.files = {}; st.root = null; st.api.removeAllListeners?.('sc');
  await st.reload(true);
  if (!st.root) throw new Error('elenco dei file MEGA non disponibile');
  st.status = 'ready';
}
const elenco = nome => (st.root.children || []).filter(f => !f.directory && f.name === nome).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
async function scarica(nome) {
  const f = elenco(nome)[0];
  return f ? JSON.parse(new TextDecoder().decode(await f.downloadBuffer())) : null;
}
async function carica(d) {
  const vecchi = elenco(FILE);
  await st.upload({ name: FILE }, JSON.stringify(d)).complete;
  for (const f of vecchi) { try { await f.delete(); } catch { } }
}
export async function accedi(email, password, ricorda) {
  const s = await new window.mega.Storage({ email, password, autoload: false }).ready;
  st = s; ls.del(KU);
  if (ricorda) { const j = s.toJSON(); delete j.options.password; ls.set(KS, JSON.stringify(j)); }
}
// Ritorna false se serve un nuovo accesso
export async function riprendi() {
  if (st) return true;
  const j = ls.get(KS);
  if (j) { try { st = window.mega.Storage.fromJSON(JSON.parse(j)); return true; } catch { ls.del(KS); } }
  const v = ls.get(KV); // accesso già ricordato dalla vecchia app
  if (v && !ls.get(KU)) { const { e, p } = JSON.parse(v); await accedi(e, p, true); return true; }
  return false;
}
function inFila(fn) { const p = coda.then(fn); coda = p.catch(() => { }); return p; }
export const sincronizza = () => inFila(async () => {
  try { await ricarica(); } catch (e) { if (errSessione(e)) { ls.del(KS); st = null; e.sessione = true; } throw e; }
  const d = await scarica(FILE);
  if (d) { imposta(normalizza(d)); salvaCopia(); return {}; }
  const v = await scarica(VECCHIO);
  if (v) { const n = normalizza(v); await carica(n); imposta(n); salvaCopia(); return { copiate: UTZ.reduce((s, u) => s + n[u].b.length, 0) }; }
  if (haDati(S)) { await carica(S); return {}; }
  return { vuoto: true };
});
// Rilegge MEGA, applica la modifica, salva
export async function modifica(fn, demo) {
  if (occupato) throw new Error('è già in corso un salvataggio');
  occupato = true;
  try {
    if (demo) { const d = normalizza(JSON.parse(JSON.stringify(S))); fn(d); imposta(d); return; }
    if (!st) throw new Error('non sei collegato a MEGA. Controlla la connessione e premi Aggiorna');
    await inFila(async () => {
      try { await ricarica(); } catch (e) { if (errSessione(e)) throw new Error('la sessione MEGA è scaduta. Esci e accedi di nuovo'); throw e; }
      const r = await scarica(FILE), d = normalizza(r || JSON.parse(JSON.stringify(S)));
      fn(d); await carica(d); imposta(d); salvaCopia();
    });
  } finally { occupato = false; }
}
export async function dallaVecchia() {
  if (!st) throw new Error('non sei collegato a MEGA');
  const v = await inFila(async () => { await ricarica(); return scarica(VECCHIO); });
  if (!v) throw new Error('su MEGA non ho trovato i dati della vecchia app');
  return normalizza(v);
}
export function esci() { ls.del(KS); ls.del(KC); ls.set(KU, '1'); try { st?.close(); } catch { } st = null; imposta(vuoto()); }
