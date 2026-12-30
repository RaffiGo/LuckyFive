# Football Manager (C64, 1984) im Browser

Das Original läuft in einem C64-Emulator, dazu kommen Tasten fürs Handy, deutsche Hinweise und Speichern im Browser.

Dieser Ordner enthält nur den eigenen Code. Spieldiskette und Emulatorkern (enthält die C64-ROMs) liegen
aus Urheberrechtsgründen bewusst nicht im öffentlichen Repository.

Bauen (braucht Node und Playwright mit Chromium):

1. Emulatorkern: `npm pack c64-ready@4.1.0`, darin `package/dist/c64.wasm` (GPL).
2. Spiel: `SCG_Football_Manager.d64` von https://csdb.dk/release/?id=160473
3. `node build.mjs c64.wasm SCG_Football_Manager.d64 ziel.html`

Die Zieldatei ist eigenständig und braucht keine weiteren Dateien.
