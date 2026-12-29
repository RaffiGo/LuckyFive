// Alle Grafiken als SVG: leuchtende Walzensymbole, einfarbige Zeichen und der Neon-Schriftzug.
const Art = (() => {
  const starPts = (R, r) => Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R;
    return (50 + q * Math.cos(a)).toFixed(1) + ' ' + (53 + q * Math.sin(a)).toFixed(1);
  }).join('L');
  const STAR = `M${starPts(36, 20)}Z`;
  const MOON = 'M40 9A42 42 0 1 0 91 61A37 37 0 1 1 40 9Z';
  const SHOE = 'M28 15C8 48 16 86 50 86C84 86 92 48 72 15';
  const HEART = 'M50 91C12 60 4 43 7 28C12 8 38 5 50 27C62 5 88 8 93 28C96 43 88 60 50 91Z';
  const LEAF = 'M50 51C31 41 22 13 38 7C45 5 50 10 50 16C50 10 55 5 62 7C78 13 69 41 50 51Z';
  const CROWN = 'M20 65L7 29Q18 45 27 42Q33 35 30 20Q39 37 50 35Q61 37 70 20Q67 35 73 42Q82 45 93 29L80 65Z';
  const four = f => [0, 90, 180, 270].map(a => `<g transform="rotate(${a} 50 50)">${f}</g>`).join('');
  const lin = (id, a, b, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const dots = (y, xs, r, f) => xs.map(x => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');

  // glow = Farbe des Leuchtens, svg = Inhalt in einer 100x100-Fläche
  const SYM = {
    stern: { glow: '#19b8ff', svg: `<defs>${lin('s', '#8fe6ff', '#2fb4f4', '#1487dd')}<clipPath id="sc"><path d="${STAR}"/></clipPath></defs>
      <path d="${STAR}" fill="none" stroke="#1ba9f2" stroke-width="24" stroke-linejoin="round"/>
      <path d="${STAR}" fill="#fff" stroke="#fff" stroke-width="18" stroke-linejoin="round"/>
      <path d="${STAR}" fill="url(#s)" stroke="#0b63b8" stroke-width="6" stroke-linejoin="round"/>
      <path d="${STAR}" fill="url(#s)" stroke="#39bbf6" stroke-width="3" stroke-linejoin="round"/>
      <g clip-path="url(#sc)"><path d="M0 0H100V46Q50 66 0 46Z" fill="#fff" opacity=".28"/></g>` },
    mond: { glow: '#ffd000', svg: `<defs>${lin('m', '#fff58a', '#ffe02a', '#ffc400')}<clipPath id="mc"><path d="${MOON}"/></clipPath></defs>
      <path d="${MOON}" fill="url(#m)" stroke="#c96a00" stroke-width="2" stroke-linejoin="round"/>
      <g clip-path="url(#mc)"><path d="M40 9A37 37 0 1 0 91 61" fill="none" stroke="#e08a00" stroke-width="9" opacity=".45"/>
      <path d="M31 21A40 40 0 0 0 19 66" fill="none" stroke="#fffbd0" stroke-width="7" stroke-linecap="round" opacity=".9"/></g>` },
    hufeisen: { glow: '#ff25c4', svg: `<g fill="none" stroke-linecap="round">
      <path d="${SHOE}" stroke="#ff2ec8" stroke-width="25"/><path d="${SHOE}" stroke="#fff" stroke-width="19"/>
      <path d="${SHOE}" stroke="#cfc6e6" stroke-width="8"/><path d="${SHOE}" stroke="#f7f3ff" stroke-width="5"/>
      <path d="${SHOE}" stroke="#6b5a92" stroke-width="5" stroke-linecap="butt" stroke-dasharray="3.5 17" stroke-dashoffset="-14"/></g>
      <g fill="#fff" stroke="#ff2ec8" stroke-width="2.5"><rect x="15" y="4" width="25" height="15" rx="5" transform="rotate(24 28 12)"/><rect x="60" y="4" width="25" height="15" rx="5" transform="rotate(-24 72 12)"/></g>` },
    herz: { glow: '#ff1a1a', svg: `<defs>${lin('h', '#ff5a4d', '#ee1414', '#9c0007')}</defs>
      <path d="${HEART}" fill="url(#h)" stroke="#ff3b30" stroke-width="2.5"/>
      <path d="M50 86C82 60 90 44 88 30" fill="none" stroke="#6d0005" stroke-width="5" stroke-linecap="round" opacity=".45"/>
      <ellipse cx="29" cy="30" rx="13" ry="10" transform="rotate(-32 29 30)" fill="#fff" opacity=".9"/>
      <path d="M62 24Q72 15 82 24" fill="none" stroke="#ffb3a8" stroke-width="4" stroke-linecap="round"/>` },
    klee: { glow: '#2dff3a', svg: `<defs>${lin('k', '#8dea72', '#2fae2c', '#0f7418')}</defs>
      ${four(`<path d="${LEAF}" fill="#35ff3f" stroke="#35ff3f" stroke-width="8" stroke-linejoin="round"/>`)}
      ${four(`<path d="${LEAF}" fill="#0a5212" stroke="#0a5212" stroke-width="3" stroke-linejoin="round"/>`)}
      ${four(`<path d="${LEAF}" fill="url(#k)"/><path d="M50 48V20" stroke="#0c6416" stroke-width="2" opacity=".6"/>`)}
      <path d="M35 14Q29 21 35 32" fill="none" stroke="#eaffe0" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M71 35Q82 28 89 38" fill="none" stroke="#eaffe0" stroke-width="4" stroke-linecap="round" opacity=".6"/>` },
    krone: { glow: '#ff9d00', svg: `<defs>${lin('c', '#fff1a0', '#f4ae2c', '#a75300')}</defs>
      <g stroke="#ffc02e" stroke-width="2.5" stroke-linejoin="round" fill="url(#c)"><path d="${CROWN}"/>
      <path d="M50 35C40 30 41 20 50 20C59 20 60 30 50 35Z"/><path d="M47 20V15H42V10H47V5H53V10H58V15H53V20Z"/>
      <circle cx="7" cy="27" r="4.5"/><circle cx="30" cy="18" r="4.5"/><circle cx="70" cy="18" r="4.5"/><circle cx="93" cy="27" r="4.5"/>
      <rect x="18" y="67" width="64" height="10" rx="3"/><rect x="19" y="80" width="62" height="12" rx="4"/></g>
      ${dots(86, [28, 39, 50, 61, 72], 2.6, '#a01616')}${dots(72, [28, 39, 50, 61, 72], 1.8, '#fff6c4')}
      <path d="M50 42L56 51L50 60L44 51Z" fill="#d6202a" stroke="#7c3a00" stroke-width="1.5"/>${dots(53, [30, 70], 4, '#c81b2b')}` },
  };
  const svg = (inner, box = '0 0 100 100', extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" ${extra}>${inner}</svg>`;

  // Jedes farbige SVG braucht eigene Verlaufs-IDs, wenn es mehrfach in der Seite steht.
  let uid = 0;
  const symbol = name => {
    const p = 'g' + (++uid);
    return svg(SYM[name].svg.replace(/id="(\w+)"/g, `id="${p}$1"`).replace(/url\(#(\w+)\)/g, `url(#${p}$1)`), '-12 -12 124 124', 'aria-hidden="true"');
  };
  const MONO = {
    stern: `<path d="${STAR}" stroke="currentColor" stroke-width="16" stroke-linejoin="round" fill="currentColor"/>`,
    mond: `<path d="${MOON}" fill="currentColor"/>`,
    hufeisen: `<path d="${SHOE}" fill="none" stroke="currentColor" stroke-width="19" stroke-linecap="round"/>`,
    herz: `<path d="${HEART}" fill="currentColor"/>`,
    klee: four(`<path d="${LEAF}" fill="currentColor"/>`),
    krone: `<g fill="currentColor"><path d="${CROWN}"/><path d="M50 36C38 30 41 20 47 20V15H42V10H47V5H53V10H58V15H53V20C59 20 62 30 50 36Z"/><circle cx="7" cy="27" r="5"/><circle cx="30" cy="18" r="5"/><circle cx="70" cy="18" r="5"/><circle cx="93" cy="27" r="5"/><rect x="18" y="69" width="64" height="9" rx="3"/><rect x="18" y="82" width="64" height="11" rx="4"/></g>`,
    dreieck: '<path d="M50 12L94 88H6Z" fill="currentColor"/>',
    kreis: '<circle cx="50" cy="50" r="40" fill="currentColor"/>',
    quadrat: '<rect x="13" y="13" width="74" height="74" fill="currentColor"/>',
    raute: '<path d="M50 4L92 50L50 96L8 50Z" fill="currentColor"/>',
    fuenfeck: '<path d="M50 7L94 40L77 92H23L6 40Z" fill="currentColor"/>',
    plus: '<path d="M40 18H60V40H82V60H60V82H40V60H18V40H40Z" fill="currentColor"/>',
    joker: `<g fill="currentColor"><path d="M28 58C22 40 14 38 8 50C2 30 20 14 38 30C42 14 50 6 50 6S58 14 62 30C80 14 98 30 92 50C86 38 78 40 72 58Q50 48 28 58Z"/><circle cx="8" cy="55" r="6"/><circle cx="92" cy="55" r="6"/><circle cx="50" cy="6" r="6"/><path d="M30 63Q50 53 70 63C70 84 60 95 50 95S30 84 30 63Z"/></g><g fill="none" stroke="var(--hole)" stroke-width="4" stroke-linecap="round"><path d="M41 69V70M59 69V70M40 80Q50 88 60 80"/></g>`,
  };
  const mono = name => svg(MONO[name], '0 0 100 100', 'class="mono" aria-hidden="true"');
  const ICONS = { joker: ['joker'], paar: ['dreieck', 'dreieck'], full: ['dreieck', 'dreieck', 'dreieck', 'plus', 'kreis', 'kreis'],
    fuenfv: ['fuenfeck', 'quadrat', 'dreieck', 'kreis', 'raute'], vier: Array(4).fill('dreieck'), fuenf: Array(5).fill('dreieck') };
  const fieldIcons = f => (f.symbol ? Array(3).fill(f.symbol) : ICONS[f.id]).map(mono).join('');

  const LETTERS = [[0, 'M0 0V60H27'], [50, 'M0 0V40A18 20 0 0 0 36 40V0'], [110, 'M38 11C27 -7 0 0 0 30S27 67 38 49'],
    [172, 'M0 0V60M33 0L1 33M11 24L35 60'], [226, 'M0 0L18 30L36 0M18 30V60'],
    [298, 'M29 0H0V60M0 29H23'], [350, 'M0 0V60'], [373, 'M0 0L19 60L38 0'], [434, 'M30 0H0V60H30M0 29H24']];
  const word = LETTERS.map(([x, d]) => `<path transform="translate(${x} 0)" d="${d}"/>`).join('');
  const logo = () => svg(`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#ff2aa6" stroke-width="17">${word}</g><g stroke="#ffe3f5" stroke-width="12">${word}</g><g stroke="#ff4db8" stroke-width="7.5">${word}</g><g stroke="#4a1080" stroke-width="4.5">${word}</g></g>`,
    '-12 -12 488 84', 'class="logo" role="img" aria-label="Lucky Five"');

  // Symbol samt Leuchten einmal vorab auf ein Canvas zeichnen, die Walzen kopieren nur noch.
  function raster(name, px) {
    return new Promise((ok, fail) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = Math.ceil(px * 1.36);
        const g = c.getContext('2d'), o = (c.width - px) / 2;
        g.shadowColor = SYM[name].glow; g.shadowBlur = px * 0.13; g.drawImage(img, o, o, px, px);
        g.shadowBlur = 0; g.drawImage(img, o, o, px, px);
        ok(c);
      };
      img.onerror = fail;
      img.src = 'data:image/svg+xml,' + encodeURIComponent(svg(SYM[name].svg, '-3 -3 106 106', 'width="300" height="300"'));
    });
  }
  const coin = svg(`<circle cx="50" cy="50" r="48" fill="#b86a00"/><circle cx="50" cy="48" r="46" fill="#ffc928"/><circle cx="50" cy="48" r="36" fill="#f5a60a" stroke="#fff0a0" stroke-width="4"/>
    <path d="M64 28H42L39 45C48 39 65 41 65 55C65 71 44 74 35 63" fill="none" stroke="#fff6c4" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 34A36 36 0 0 1 34 16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>`);
  return { coin, symbol, mono, fieldIcons, logo, raster };
})();
