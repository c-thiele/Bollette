// Applica il tema prima che la pagina compaia. Scelta: "chiaro", "scuro" o vuoto (come il dispositivo).
(() => {
  const K = 'bollette2_tema', mq = matchMedia('(prefers-color-scheme: dark)');
  const scelta = () => { try { return localStorage.getItem(K) || ''; } catch { return window.__tema || ''; } };
  function applica() {
    const t = scelta() || (mq.matches ? 'scuro' : 'chiaro');
    document.documentElement.dataset.tema = t;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', t === 'scuro' ? '#0c131a' : '#f0f4f8');
    dispatchEvent(new Event('tema'));
  }
  window.tema = {
    scelta, attuale: () => document.documentElement.dataset.tema,
    imposta(v) { window.__tema = v; try { v ? localStorage.setItem(K, v) : localStorage.removeItem(K); } catch { } applica(); }
  };
  mq.addEventListener('change', applica); applica();
})();
