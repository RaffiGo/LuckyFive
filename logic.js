// Spielregeln ohne Oberfläche: Symbole, Felder, Punkte, Ziele.
const Logic = (() => {
  // Reihenfolge auf der Walze, von oben nach unten.
  const SYMBOLS = ['hufeisen', 'mond', 'stern', 'herz', 'klee', 'krone'];
  const NAMES = { hufeisen: 'Hufeisen', mond: 'Mond', stern: 'Stern', herz: 'Herz', klee: 'Kleeblatt', krone: 'Krone' };

  const ROUNDS = 4;
  const ROUND_SECONDS = 90;
  const DRAWS = 2;             // Nachdrehen nach dem ersten Dreh
  const STEP = 1.2;            // +20 % Punkte je Runde
  const TARGETS = [220000, 275000, 345000, 430000];
  const FIRST = 1.3;           // Full House und fünf verschiedene gleich im ersten Dreh: +30 %
  const BONUS_SHARE = 0.2;     // Bonus bei erreichtem Ziel: 20 % des Ziels

  // Vier und fünf gleiche zählen im Symbolfeld so viel wie in den Feldern „Vier gleiche“ und „Fünf gleiche“.
  const SAME = { 3: 25000, 4: 60000, 5: 120000 };
  const symbolField = s => ({ id: s, symbol: s, name: NAMES[s], base: SAME[3], score: c => SAME[c.of(s)] || 0 });
  // Reihenfolge = Anordnung rechts im Kombinationsfeld (zeilenweise, zwei Spalten).
  const FIELDS = [
    symbolField('klee'), symbolField('mond'),
    symbolField('herz'), symbolField('stern'),
    symbolField('krone'), symbolField('hufeisen'),
    { id: 'joker', name: 'Joker', base: 10000, score: () => 10000 },
    { id: 'paar', name: 'Ein Paar', base: 10000, score: c => c.max >= 2 ? 10000 : 0 },
    { id: 'full', first: true, name: 'Full House', base: 40000, score: c => c.max === 3 && c.kinds === 2 ? 40000 : 0 },
    { id: 'fuenfv', first: true, name: 'Fünf verschiedene', base: 45000, score: c => c.kinds === 5 ? 45000 : 0 },
    { id: 'vier', name: 'Vier gleiche', base: SAME[4], score: c => c.max >= 4 ? SAME[4] : 0 },
    { id: 'fuenf', name: 'Fünf gleiche', base: SAME[5], score: c => c.max === 5 ? SAME[5] : 0 },
  ];

  function count(hand) {
    const n = {};
    for (const s of hand) n[s] = (n[s] || 0) + 1;
    const v = Object.values(n);
    return { of: s => n[s] || 0, max: Math.max(...v), kinds: v.length };
  }
  const scale = (points, round) => Math.round(points * STEP ** (round - 1) / 100) * 100;
  const points = (field, hand, round, first) => scale(field.score(count(hand)) * (first && field.first ? FIRST : 1), round);
  // Alle freien Felder, die mit dieser Walzenstellung gewählt werden können: { id: Punkte }.
  // first = es ist noch der erste Dreh des Zugs.
  function options(hand, taken, round, first = false) {
    const out = {};
    for (const f of FIELDS) {
      if (f.id in taken) continue;
      const p = points(f, hand, round, first);
      if (p) out[f.id] = p;
    }
    return out;
  }
  const target = round => TARGETS[round - 1];
  const bonus = round => Math.round(target(round) * BONUS_SHARE / 1000) * 1000;
  const draw = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

  return { SYMBOLS, NAMES, FIELDS, SAME, ROUNDS, ROUND_SECONDS, DRAWS, scale, points, options, target, bonus, draw };
})();
if (typeof module !== 'undefined') module.exports = Logic;
