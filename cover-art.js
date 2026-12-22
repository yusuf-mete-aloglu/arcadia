(() => {
  'use strict';

  const rect = (x, y, w, h, fill, radius = 0) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
  const circle = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const path = (d, fill, stroke = 'none', width = 1) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const type = (label, x, y, size, fill) =>
    `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" fill="${fill}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="850">${label}</text>`;
  const group = (transform, content) => `<g transform="${transform}">${content}</g>`;
  const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join('');
  const grid = (cols, rows, draw) => repeat(cols * rows, i => draw(i % cols, Math.floor(i / cols), i));

  const art = {
    '2048': ['#302557', '#493775', '#be9dff', () => group('rotate(-10 177 91)',
      rect(112, 24, 140, 141, '#21183d', 15) + rect(107, 19, 140, 141, '#a783ed', 15) +
      grid(2, 2, (x, y, i) => rect(114 + x * 65, 26 + y * 65, 61, 61, ['#f1d6af', '#e4b37e', '#f29d7b', '#f7c973'][i], 8) +
        type(['2', '8', '16', '32'][i], 145 + x * 65, 56 + y * 65, 31, '#3c2942')))],
    snake: ['#113830', '#22584b', '#71db9b', () =>
      rect(66, 28, 228, 128, '#173e35', 9) +
      path('M101 120h64q14 0 14-14V73q0-13 13-13h48', 'none', '#0d2824', 29) +
      path('M101 115h64q14 0 14-14V68q0-13 13-13h48', 'none', '#83e090', 25) +
      path('M103 115h63q13 0 13-13V69q0-13 13-13h45', 'none', '#b7f4a8', 4) +
      circle(243, 51, 2.6, '#153e31') + circle(243, 60, 2.6, '#153e31') +
      circle(121, 60, 9, '#f69777') + path('m119 51 5-5', 'none', '#fddbab', 2.5)],
    memory: ['#48243d', '#703e61', '#eea1bb', () =>
      group('rotate(-14 142 93)', rect(95, 44, 88, 107, '#231729', 10) + rect(91, 37, 88, 107, '#f0a9b9', 10) +
        rect(98, 44, 74, 93, '#682b55', 7) + path('m105 70 60 38m-60 0 60-38M135 49v81', 'none', '#b86e9b', 2)) +
      group('rotate(12 215 87)', rect(177, 39, 88, 111, '#271829', 10) + rect(172, 33, 88, 111, '#f7d8c7', 10) +
        path('m216 57 9 22 23 2-17 16 6 22-21-12-21 12 6-22-17-16 23-2z', '#984c7d'))],
    breakout: ['#63301e', '#8f4c27', '#f2ad6b', () =>
      grid(6, 3, (x, y) => rect(49 + x * 44 + (y % 2) * 9, 26 + y * 24, 39, 16, ['#f8d78d', '#efaa68', '#e3745a'][y], 3)) +
      path('m212 134 28-29m-39 26 18-19', 'none', '#eb9863', 3) + circle(247, 101, 8, '#fff1c1') +
      rect(104, 143, 93, 12, '#332124', 6) + rect(104, 139, 93, 11, '#ffcb74', 5)],
    'tic-tac-toe': ['#182c4b', '#284777', '#75a6ff', () =>
      group('rotate(8 180 90)', rect(112, 22, 136, 136, '#192b48', 13) +
        path('M157 30v120m45-120v120M120 67h120m-120 45h120', 'none', '#6b91bf', 3) +
        path('m127 36 20 21m0-21-20 21m70 69 20 21m0-21-20 21', 'none', '#a7e9da', 5) +
        `<circle cx="179" cy="89" r="13" fill="none" stroke="#f8bd85" stroke-width="5"/>`)],
    minesweeper: ['#242d44', '#3b4a69', '#a7bad7', () =>
      group('rotate(-9 179 90)', rect(114, 23, 142, 133, '#131c2f', 11) +
        grid(4, 4, (x, y, i) => rect(120 + x * 33, 29 + y * 31, 29, 27, [0, 1, 4, 5, 8].includes(i) ? '#b7c9d7' : '#5f7599', 3)) +
        type('1', 168, 74, 20, '#305b91') + type('2', 135, 105, 20, '#196d61') +
        path('M205 58v46m0-46 27 10-27 13', '#f3aa6b', '#f3aa6b', 4) + rect(195, 105, 22, 4, '#f3aa6b', 2))],
    pong: ['#113a44', '#185963', '#6ad3d1', () =>
      rect(61, 31, 238, 121, '#17353f', 11) + rect(68, 38, 224, 106, '#244950', 6) +
      repeat(9, i => rect(179, 46 + i * 11, 2, 5, '#91bdba', 1)) +
      rect(82, 53, 8, 42, '#8be2c6', 4) + rect(270, 91, 8, 41, '#f5b39c', 4) +
      path('m194 104 27-19', 'none', '#83bdb8', 2.5) + circle(224, 82, 7, '#f8efcd')],
    simon: ['#30253e', '#554260', '#bd9ada', () =>
      group('rotate(-10 180 90)', rect(105, 16, 150, 150, '#211c31', 32) +
        grid(2, 2, (x, y, i) => rect(114 + 68 * x, 25 + 68 * y, 64, 64, ['#df6a76', '#f7be75', '#62ac91', '#809be8'][i], 19)) +
        path('m192 38 35-4', 'none', '#ffe6b8', 3) + circle(179, 91, 15, '#22283b') + circle(179, 91, 4, '#e7c898'))],
    slide: ['#26315d', '#3d4d8a', '#a3b7ff', () =>
      group('rotate(9 182 89)', rect(112, 20, 136, 139, '#161e3c', 10) +
        grid(3, 3, (x, y, i) => rect(119 + x * 41, 28 + y * 41, 38, 38, i === 8 ? '#303a66' : '#aabcf0', 5) +
          (i < 8 ? type(i + 1, 138 + x * 41, 47 + y * 41, 21, '#23345e') : '')))],
    reaction: ['#194438', '#245c4d', '#76ddaa', () =>
      `<circle cx="181" cy="90" r="57" fill="#173e36" stroke="#8dd3a9" stroke-width="2"/><circle cx="181" cy="90" r="45" fill="none" stroke="#5c9983" stroke-width="1"/>` +
      path('M192 39l-40 52h28l-9 50 40-59h-29z', '#f6d78d') +
      path('M62 68h50m-38 18h32m140 7h34m-31 18h49', 'none', '#92d7b2', 3)],
    click: ['#522e39', '#783e50', '#f3a1ae', () =>
      group('rotate(-12 175 91)', rect(137, 24, 83, 132, '#39243d', 34) + rect(132, 20, 83, 132, '#edb6a9', 34) +
        path('M132 75h82m-42-53v53', 'none', '#ac6072', 2) + rect(168, 38, 10, 22, '#843f63', 5)) +
      path('m240 39 9-16m3 32 18-3m-17 18 16 9', 'none', '#ffe2aa', 4)],
    guess: ['#473056', '#613c71', '#deb1ed', () =>
      group('rotate(8 180 90)', rect(123, 28, 123, 124, '#382442', 14) + rect(118, 22, 123, 124, '#d2a4e4', 14) +
        rect(127, 31, 105, 105, '#ba80d7', 9) + type('?', 179, 84, 79, '#40234e')) +
      path('M66 80h35m-27 14h17m164-13h28m-35 15h25', 'none', '#9568a4', 2)],
    'mini-sudoku': ['#273349', '#424966', '#c4bbd4', () =>
      rect(113, 22, 134, 134, '#27354f', 8) +
      grid(4, 4, (x, y, i) => {
        const px = 120 + x * 30 + (x > 1 ? 1 : 0);
        const py = 29 + y * 30 + (y > 1 ? 1 : 0);
        const label = ['1', '', '3', '', '', '4', '', '2', '3', '', '4', '', '', '2', '', '1'][i];
        return rect(px, py, 28, 28, i === 9 ? '#f4bf74' : label ? '#d3cadc' : '#9da6b9', 3) +
          (label ? type(label, px + 14, py + 14, 18, '#384360') : '');
      })],
    'word-scramble': ['#523045', '#754358', '#ecb3b7', () =>
      group('rotate(-7 182 90)', repeat(5, i => {
        const x = 67 + 47 * i;
        const y = [68, 54, 65, 48, 59][i];
        return rect(x + 3, y + 5, 43, 62, '#462839', 6) +
          rect(x, y, 43, 62, i % 2 ? '#edaf9d' : '#f2d4a9', 6) +
          type(['K', 'E', 'L', 'İ', 'M'][i], x + 22, y + 31, 29, '#5b3447');
      }))],
    'lights-out': ['#1f384b', '#315a66', '#91c5c3', () =>
      group('rotate(7 181 91)', rect(110, 21, 140, 140, '#1c343d', 12) +
        grid(4, 4, (x, y, i) => rect(118 + x * 31, 29 + y * 31, 27, 27,
          [1, 4, 5, 6, 9, 15].includes(i) ? '#f4d489' : '#496774', 6)))],
    orbit: ['#1c254b', '#373565', '#aa9aea', () =>
      group('rotate(-18 181 90)', `<ellipse cx="181" cy="90" rx="105" ry="45" fill="none" stroke="#b39de9" stroke-width="1.4" opacity=".8"/><ellipse cx="181" cy="90" rx="80" ry="35" fill="none" stroke="#b39de9" stroke-width="1" opacity=".46"/>` +
        circle(180, 90, 35, '#ae9ae6') +
        path('M149 76q35 10 61-3m-65 20q38 9 68-4m-63 21q29 4 54-7', 'none', '#8072bb', 3) +
        path('m243 47 37 9-33 13 4-12z', '#f3cb92'))],
    mole: ['#4c3429', '#6e4b34', '#ce9f77', () =>
      `<ellipse cx="177" cy="130" rx="75" ry="20" fill="#402c2b"/><ellipse cx="177" cy="125" rx="64" ry="14" fill="#2d231f"/>` +
      path('M129 123c0-48 20-67 48-67s48 19 48 67c-24 10-70 10-96 0z', '#bd8c6c') +
      circle(149, 71, 13, '#bd8c6c') + circle(205, 71, 13, '#bd8c6c') +
      circle(159, 95, 4, '#432e36') + circle(195, 95, 4, '#432e36') +
      `<ellipse cx="177" cy="108" rx="12" ry="8" fill="#ecaa9b"/>` +
      path('m109 131 19 10m84 5 31-10', 'none', '#d3a27b', 3)],
    balloons: ['#532e48', '#794664', '#eca6bf', () =>
      path('M129 90l53 61m15-73-15 73m47-33-47 33', 'none', '#dbb8aa', 1.8) +
      `<ellipse cx="126" cy="65" rx="25" ry="34" fill="#e88497" transform="rotate(-15 126 65)"/><ellipse cx="197" cy="54" rx="25" ry="34" fill="#e5a565" transform="rotate(11 197 54)"/><ellipse cx="229" cy="89" rx="24" ry="32" fill="#a598da" transform="rotate(15 229 89)"/>` +
      path('M111 53q3-8 8-12m66 4q3-7 9-10m25 43q3-8 8-10', 'none', '#ffe5cf', 3)],
    'twenty-one': ['#513441', '#754658', '#e7bdb0', () =>
      group('rotate(-13 149 85)', rect(110, 35, 73, 109, '#38273c', 9) + rect(105, 28, 73, 109, '#f6dbc1', 9) +
        type('A', 124, 50, 22, '#a74464') + path('m142 72 17 20-17 20-17-20z', '#a74464')) +
      group('rotate(12 210 87)', rect(174, 36, 73, 109, '#3b243a', 9) + rect(169, 30, 73, 109, '#f8e5ca', 9) +
        type('K', 187, 50, 22, '#543652') + path('m204 71-15 16q-7 10 7 13 6 1 8-5 2 6 8 5 14-3 7-13zm0 24-7 15h14z', '#543652'))],
    'ball-path': ['#19364d', '#2d5570', '#8dc9d2', () =>
      rect(101, 23, 158, 133, '#152c42', 12) + rect(108, 30, 144, 119, '#294960', 6) +
      path('m134 43 28 24 37 27-25 19 13 20', 'none', '#ebaf72', 3) +
      grid(5, 3, (x, y) => circle(121 + x * 29 + (y % 2) * 7, 63 + y * 21, 4, '#9ac6cc')) +
      repeat(4, i => rect(135 + i * 29, 122, 2, 22, '#82aab8', 1)) +
      circle(135, 43, 8, '#ffdc9e') + rect(170, 144, 21, 3, '#edb277', 1)]
  };

  let coverNumber = 0;
  window.GameCoverArt = (id) => {
    const key = Object.hasOwn(art, id) ? id : '2048';
    const [base, edge, line, draw] = art[key];
    const prefix = 'game-cover-' + key + '-' + ++coverNumber;
    return `<svg class="cover-art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 180"
      preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${prefix}-color" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="${base}"/><stop offset="1" stop-color="${edge}"/>
        </linearGradient>
      </defs>
      <rect width="360" height="180" fill="url(#${prefix}-color)"/>
      <path d="M0 157 166 0h92L66 180H0z" fill="${line}" opacity=".06"/>
      <path d="M0 162h360m-360 6h360M0 16h360" fill="none" stroke="${line}" stroke-width="1" opacity=".16"/>
      ${draw()}
    </svg>`;
  };
})();
