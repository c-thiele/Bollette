// Ricostruisce le righe di testo di un PDF (oggetto pdf.js già aperto).
export async function righePdf(doc, maxPagine = 12) {
  const out = [];
  for (let p = 1; p <= Math.min(doc.numPages, maxPagine); p++) {
    const page = await doc.getPage(p);
    const items = (await page.getTextContent()).items
      .filter(i => i.str && i.str.trim())
      .map(i => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[3]) || 8 }))
      .sort((a, b) => b.y - a.y || a.x - b.x);
    const righe = [];
    for (const it of items) {
      const r = righe.find(r => Math.abs(r.y - it.y) <= 2.5);
      if (r) r.it.push(it); else righe.push({ y: it.y, it: [it] });
    }
    for (const r of righe) {
      r.it.sort((a, b) => a.x - b.x);
      let s = '', fine = null;
      for (const i of r.it) {
        if (fine !== null) s += i.x - fine > 14 ? '  ' : (i.x - fine > 0.8 ? ' ' : '');
        s += i.str ?? i.s; fine = i.x + i.w;
      }
      out.push(s.trim());
    }
    out.push('');
  }
  return out.join('\n');
}
