# Bollette casa, nuova versione

App web installabile, senza passaggi di compilazione: basta pubblicare la cartella.

- `js/lettura.js`: riconosce la bolletta (luce, gas, acqua) e ne estrae i dati dal testo del PDF
- `js/pdf-testo.js`: ricostruisce le righe di testo del PDF
- `js/dati.js`: struttura dati, calcoli, migrazione dalla vecchia app
- `js/archivio.js`: salvataggio su MEGA (`bollette-v2.json`; il vecchio `bollette.json` viene solo letto)
- `js/app.js`, `app.css`: interfaccia
- `sw.js`: uso senza rete. Se cambi un file in `vendor/`, aumenta il numero in `V`
- `vendor/`: Chart.js 4 (MIT), megajs 1.3.10 (MIT), pdf.js 4.10.38 (Apache 2.0), Archivo (OFL)
