// 最初から入っている「おためし え」（SVGで描いたイラスト）
(function () {
  const W = 1200, H = 900;
  const wrap = (body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;

  // にじ と くも
  const rainbow = wrap(`
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#7fd3ff"/><stop offset="1" stop-color="#d9f4ff"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="900" fill="url(#sky)"/>
    <circle cx="1030" cy="150" r="90" fill="#ffd93b"/>
    <g stroke="#ffd93b" stroke-width="14" stroke-linecap="round">
      <line x1="1030" y1="20" x2="1030" y2="-10"/><line x1="900" y1="150" x2="870" y2="150"/>
      <line x1="938" y1="58" x2="918" y2="38"/><line x1="938" y1="242" x2="918" y2="262"/>
      <line x1="1122" y1="242" x2="1142" y2="262"/><line x1="1122" y1="58" x2="1142" y2="38"/>
    </g>
    <g fill="none" stroke-width="46">
      <path d="M120 820 A480 480 0 0 1 1080 820" stroke="#ff5b6e"/>
      <path d="M166 820 A434 434 0 0 1 1034 820" stroke="#ff9f43"/>
      <path d="M212 820 A388 388 0 0 1 988 820" stroke="#ffe14d"/>
      <path d="M258 820 A342 342 0 0 1 942 820" stroke="#5fd068"/>
      <path d="M304 820 A296 296 0 0 1 896 820" stroke="#4fb3ff"/>
      <path d="M350 820 A250 250 0 0 1 850 820" stroke="#a66bff"/>
    </g>
    <g fill="#fff">
      <circle cx="140" cy="790" r="80"/><circle cx="230" cy="760" r="100"/><circle cx="330" cy="800" r="75"/><rect x="60" y="800" width="340" height="100"/>
      <circle cx="870" cy="790" r="80"/><circle cx="970" cy="760" r="100"/><circle cx="1070" cy="800" r="80"/><rect x="790" y="800" width="360" height="100"/>
      <circle cx="300" cy="170" r="50"/><circle cx="360" cy="150" r="65"/><circle cx="425" cy="175" r="48"/><rect x="300" y="170" width="125" height="53"/>
    </g>
    <g fill="#ff8fb1">
      <circle cx="210" cy="760" r="10"/><circle cx="270" cy="760" r="10"/>
      <circle cx="950" cy="760" r="10"/><circle cx="1010" cy="760" r="10"/>
    </g>
    <g fill="#333"><circle cx="220" cy="740" r="8"/><circle cx="260" cy="740" r="8"/><circle cx="960" cy="740" r="8"/><circle cx="1000" cy="740" r="8"/></g>
    <path d="M228 772 Q240 784 252 772" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M968 772 Q980 784 992 772" stroke="#333" stroke-width="5" fill="none" stroke-linecap="round"/>
  `);

  // ねこ
  const cat = wrap(`
    <rect width="1200" height="900" fill="#ffe3ef"/>
    <g fill="#ffd0e3">
      <circle cx="100" cy="100" r="40"/><circle cx="1100" cy="120" r="55"/><circle cx="150" cy="780" r="60"/><circle cx="1080" cy="800" r="45"/>
    </g>
    <g fill="#ffb84d">
      <path d="M330 330 L360 90 L540 250 Z"/><path d="M870 330 L840 90 L660 250 Z"/>
      <ellipse cx="600" cy="500" rx="360" ry="320"/>
    </g>
    <g fill="#ff9ec4"><path d="M370 290 L385 150 L490 245 Z"/><path d="M830 290 L815 150 L710 245 Z"/></g>
    <g fill="#e8962e">
      <path d="M560 190 Q600 260 640 190 Q620 280 600 300 Q580 280 560 190Z"/>
    </g>
    <ellipse cx="600" cy="620" rx="170" ry="120" fill="#fff4e0"/>
    <g fill="#3a2a2a"><ellipse cx="460" cy="470" rx="44" ry="58"/><ellipse cx="740" cy="470" rx="44" ry="58"/></g>
    <g fill="#fff"><circle cx="475" cy="450" r="17"/><circle cx="755" cy="450" r="17"/><circle cx="450" cy="490" r="8"/><circle cx="730" cy="490" r="8"/></g>
    <path d="M580 560 L620 560 L600 585 Z" fill="#ff6f9c"/>
    <path d="M600 585 Q600 620 560 625 M600 585 Q600 620 640 625" stroke="#3a2a2a" stroke-width="7" fill="none" stroke-linecap="round"/>
    <g fill="#ff9ec4" opacity="0.7"><ellipse cx="380" cy="580" rx="50" ry="30"/><ellipse cx="820" cy="580" rx="50" ry="30"/></g>
    <g stroke="#3a2a2a" stroke-width="6" stroke-linecap="round">
      <line x1="300" y1="560" x2="180" y2="540"/><line x1="300" y1="600" x2="170" y2="610"/>
      <line x1="900" y1="560" x2="1020" y2="540"/><line x1="900" y1="600" x2="1030" y2="610"/>
    </g>
    <g transform="translate(760 220) rotate(20)">
      <path d="M0 0 L-70 -45 L-70 45 Z" fill="#ff4f8b"/><path d="M0 0 L70 -45 L70 45 Z" fill="#ff4f8b"/><circle r="22" fill="#ff7aa8"/>
    </g>
  `);

  // いちごケーキ
  const cake = wrap(`
    <rect width="1200" height="900" fill="#fff7d6"/>
    <g fill="#ffe9a8">
      <circle cx="150" cy="150" r="30"/><circle cx="1050" cy="200" r="40"/><circle cx="1000" cy="760" r="35"/><circle cx="200" cy="700" r="25"/>
    </g>
    <ellipse cx="600" cy="800" rx="420" ry="60" fill="#c9e9ff"/>
    <rect x="270" y="520" width="660" height="260" rx="30" fill="#fff"/>
    <rect x="270" y="600" width="660" height="40" fill="#ff9ec4"/>
    <rect x="270" y="690" width="660" height="40" fill="#ffd4e5"/>
    <path d="M270 540 Q310 600 350 540 Q390 600 430 540 Q470 600 510 540 Q550 600 590 540 Q630 600 670 540 Q710 600 750 540 Q790 600 830 540 Q870 600 910 540 L930 540 L930 520 L270 520Z" fill="#fff0f6"/>
    <rect x="330" y="330" width="540" height="200" rx="26" fill="#fff"/>
    <rect x="330" y="400" width="540" height="34" fill="#ff9ec4"/>
    <g>
      ${[380, 480, 580, 680, 780].map((x, i) => `
        <path d="M${x} ${300} q35 -10 50 30 q-15 55 -50 60 q-35 -5 -50 -60 q15 -40 50 -30z" fill="#ff3d5a" transform="translate(${20} 0)"/>
        <path d="M${x + 5} ${298} l15 -22 l15 22 l-15 -6z" fill="#4cbb4c" transform="translate(${0} 0)"/>
        <g fill="#ffe6a0"><circle cx="${x + 10}" cy="330" r="4"/><circle cx="${x + 30}" cy="345" r="4"/><circle cx="${x + 18}" cy="360" r="4"/></g>
      `).join('')}
    </g>
    <g>
      <rect x="590" y="150" width="20" height="120" rx="6" fill="#7fc8ff"/>
      <path d="M600 90 Q630 130 600 150 Q570 130 600 90Z" fill="#ffb02e"/>
      <path d="M600 112 Q612 132 600 142 Q588 132 600 112Z" fill="#fff07a"/>
    </g>
    <g fill="#ff6f9c">
      <path d="M140 420 c-20 -30 -60 -10 -40 25 l40 40 l40 -40 c20 -35 -20 -55 -40 -25z"/>
      <path d="M1060 420 c-20 -30 -60 -10 -40 25 l40 40 l40 -40 c20 -35 -20 -55 -40 -25z"/>
    </g>
  `);

  // おはなばたけ
  const flower = (x, y, s, petal, center) => `
    <g transform="translate(${x} ${y}) scale(${s})">
      <rect x="-6" y="0" width="12" height="160" fill="#3fae5a"/>
      <ellipse cx="-35" cy="100" rx="35" ry="14" fill="#5ccc6c" transform="rotate(-25 -35 100)"/>
      ${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="0" cy="-45" rx="28" ry="45" fill="${petal}" transform="rotate(${a})"/>`).join('')}
      <circle r="30" fill="${center}"/>
    </g>`;
  const garden = wrap(`
    <rect width="1200" height="900" fill="#c6efff"/>
    <rect y="560" width="1200" height="340" fill="#9be07f"/>
    <path d="M0 600 Q300 520 600 590 Q900 660 1200 570 L1200 900 L0 900Z" fill="#7fd36a"/>
    <circle cx="160" cy="140" r="80" fill="#fff27a"/>
    ${flower(180, 560, 1.2, '#ff7aa8', '#ffe14d')}
    ${flower(400, 620, 1.0, '#ffd93b', '#ff8a3d')}
    ${flower(620, 560, 1.3, '#b98bff', '#fff27a')}
    ${flower(850, 630, 1.0, '#ff5b6e', '#ffe14d')}
    ${flower(1050, 570, 1.2, '#59c7ff', '#fff')}
    <g transform="translate(820 240) rotate(-15)">
      <ellipse cx="-45" cy="-25" rx="50" ry="38" fill="#ffa1d0"/><ellipse cx="45" cy="-25" rx="50" ry="38" fill="#ffa1d0"/>
      <ellipse cx="-35" cy="30" rx="34" ry="26" fill="#ffc6e3"/><ellipse cx="35" cy="30" rx="34" ry="26" fill="#ffc6e3"/>
      <ellipse rx="12" ry="55" fill="#5a3d5c"/>
      <path d="M-5 -52 Q-25 -95 -40 -95 M5 -52 Q25 -95 40 -95" stroke="#5a3d5c" stroke-width="5" fill="none"/>
    </g>
    <g fill="#fff"><circle cx="500" cy="150" r="45"/><circle cx="560" cy="130" r="60"/><circle cx="620" cy="155" r="42"/><rect x="500" y="150" width="120" height="47"/></g>
  `);

  const toUrl = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);

  self.SAMPLE_IMAGES = [
    { id: 'sample-rainbow', name: 'にじ', url: toUrl(rainbow) },
    { id: 'sample-cat', name: 'ねこ', url: toUrl(cat) },
    { id: 'sample-cake', name: 'ケーキ', url: toUrl(cake) },
    { id: 'sample-garden', name: 'おはな', url: toUrl(garden) },
  ];
})();
