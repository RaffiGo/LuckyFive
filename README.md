# Lucky Five: Walzenspiel als Progressive Web App

Reine statische Dateien, kein Build nötig.

- Lokal testen: `python3 -m http.server` in diesem Ordner, dann http://localhost:8000 öffnen.
- Aufs Handy: Ordner auf einen Webspace mit HTTPS legen (z. B. GitHub Pages, Netlify) und die Adresse im Handy öffnen.
  - Android/Chrome: „Als App installieren“ im Spielmenü.
  - iPhone/Safari: Teilen, dann „Zum Home-Bildschirm“.
- Punkte, Zeit, Ziele: oben in `logic.js`.
- Nach jeder Änderung `VERSION` in `sw.js` erhöhen, sonst zeigt das Handy die alte Fassung.
