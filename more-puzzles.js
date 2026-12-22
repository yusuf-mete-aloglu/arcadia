(() => {
  'use strict';

  const css = `
    .more-puzzle {
      color-scheme: dark;
      color: #f5f4ff;
      background: #1d1c31;
      border: 1px solid #403a5e;
      border-radius: 16px;
      display: grid;
      gap: 14px;
      margin-inline: auto;
      max-width: 440px;
      padding: clamp(14px, 4vw, 24px);
      text-align: center;
    }
    .more-puzzle p { margin: 0; }
    .more-puzzle button {
      background: #30284d;
      border: 1px solid #615481;
      border-radius: 8px;
      color: #f5f4ff;
      font-weight: 750;
      min-height: 42px;
      min-width: 0;
      padding: 7px;
    }
    .more-puzzle button:disabled { cursor: default; }
    .more-puzzle button:enabled:hover { border-color: #d9caff; }
    .more-puzzle button:focus-visible { outline: 2px solid #e1b8ff; outline-offset: 2px; }
    .more-puzzle .mp-status { color: #dad1f3; min-height: 2.5em; font-weight: 650; }
    .more-puzzle .mp-grid { display: grid; gap: 5px; grid-template-columns: repeat(var(--mp-cols), minmax(0, 1fr)); }
    .more-puzzle .mp-grid button { aspect-ratio: 1; min-height: 0; font-size: clamp(1rem, 5vw, 1.6rem); }
    .more-puzzle .mp-sudoku button:nth-child(4n + 2) { margin-right: 4px; }
    .more-puzzle .mp-sudoku button:nth-child(n + 5):nth-child(-n + 8) { margin-bottom: 4px; }
    .more-puzzle .mp-sudoku button[data-given] { background: #252438; color: #ccc1e8; border-color: #4c4565; }
    .more-puzzle .mp-sudoku button[data-conflict] { background: #7c3757; color: white; }
    .more-puzzle .mp-sudoku button[aria-pressed="true"] { outline: 2px solid #83e8f0; outline-offset: -3px; }
    .more-puzzle .mp-numbers { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; }
    .more-puzzle .mp-numbers button { padding-inline: 2px; }
    .more-puzzle .mp-letters { display: flex; gap: 5px; flex-wrap: wrap; justify-content: center; }
    .more-puzzle .mp-letters button { min-width: 31px; background: #473878; font-size: 1.1rem; }
    .more-puzzle .mp-letters button:disabled { opacity: .35; }
    .more-puzzle .mp-answer { border: 1px dashed #a288e0; border-radius: 8px; min-height: 42px; padding: 8px; color: #f2d9ff; font-size: 1.15rem; letter-spacing: .2em; }
    .more-puzzle .mp-actions { display: flex; justify-content: center; gap: 8px; flex-wrap: wrap; }
    .more-puzzle .mp-actions button { padding-inline: 12px; }
    .more-puzzle .mp-lights button { padding: 0; background: #29273e; color: #827c98; }
    .more-puzzle .mp-lights button[aria-pressed="true"] { background: #f4d67d; border-color: #ffecac; color: #4b301a; box-shadow: inset 0 0 14px #fff5bf; }
  `;

  function element(tag, className, label) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (label) node.textContent = label;
    return node;
  }

  function button(label, handler) {
    const node = element('button', '', label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  }

  function setup(container, initialMessage) {
    const root = element('section', 'more-puzzle');
    const style = element('style', '', css);
    const status = element('p', 'mp-status', initialMessage);
    status.setAttribute('role', 'status');
    root.append(style, status);
    container.append(root);
    return { root, status, cleanup: () => root.remove() };
  }

  function makeGrid(className, columns) {
    const grid = element('div', 'mp-grid ' + className);
    grid.style.setProperty('--mp-cols', columns);
    return grid;
  }

  function shuffled(items) {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [result[index], result[swap]] = [result[swap], result[index]];
    }
    return result;
  }

  const sudokuTemplates = [
    [1,0,0,4, 0,4,1,0, 2,0,0,3, 0,3,2,0],
    [0,2,0,4, 0,4,1,0, 2,0,4,0, 0,3,0,1],
    [1,0,3,0, 0,4,0,2, 2,0,4,0, 0,3,0,1]
  ];
  const sudokuUnits = [
    [0,1,2,3], [4,5,6,7], [8,9,10,11], [12,13,14,15],
    [0,4,8,12], [1,5,9,13], [2,6,10,14], [3,7,11,15],
    [0,1,4,5], [2,3,6,7], [8,9,12,13], [10,11,14,15]
  ];

  function sudoku(container, api) {
    const { root, status, cleanup } = setup(container, 'Boş bir kare seç ve 1–4 arasında bir sayı gir.');
    const grid = makeGrid('mp-sudoku', 4);
    const numbers = element('div', 'mp-numbers');
    const digits = shuffled([1, 2, 3, 4]);
    const template = sudokuTemplates[Math.floor(Math.random() * sudokuTemplates.length)];
    const given = template.map(value => value ? digits[value - 1] : 0);
    const values = [...given];
    let selected = -1;
    let moves = 0;
    let finished = false;

    const tiles = values.map((value, index) => {
      const tile = button('', () => {
        if (finished) return;
        selected = index;
        render();
      });
      if (value) tile.dataset.given = '';
      grid.append(tile);
      return tile;
    });

    [1, 2, 3, 4, 0].forEach(value => {
      numbers.append(button(value ? String(value) : 'Sil', () => enter(value)));
    });
    root.addEventListener('keydown', event => {
      if (/^[1-4]$/.test(event.key)) {
        event.preventDefault();
        enter(Number(event.key));
      } else if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        enter(0);
      }
    });

    function enter(value) {
      if (selected < 0 || finished || values[selected] === value) return;
      values[selected] = value;
      moves++;
      render();
    }

    function render() {
      const conflicts = new Set();
      for (const unit of sudokuUnits) {
        for (const index of unit) {
          if (values[index] && unit.some(other => other !== index && values[index] === values[other])) conflicts.add(index);
        }
      }
      finished = values.every(Boolean) && !conflicts.size;
      tiles.forEach((tile, index) => {
        tile.textContent = values[index] || '';
        tile.disabled = Boolean(given[index]) || finished;
        tile.setAttribute('aria-pressed', String(index === selected));
        const description = values[index] ? String(values[index]) : 'Boş';
        tile.setAttribute('aria-label', (Math.floor(index / 4) + 1) + '. satır, ' + (index % 4 + 1) + '. sütun. ' + description);
        if (conflicts.has(index)) tile.dataset.conflict = '';
        else delete tile.dataset.conflict;
      });
      for (const digit of numbers.children) digit.disabled = selected < 0 || finished;
      if (finished) {
        status.textContent = 'Çözdün! ' + moves + ' hamle.';
        api.score(Math.max(1, 100 - moves));
        api.win?.();
      } else if (conflicts.size) status.textContent = 'İşaretli karelerde aynı sayı tekrar ediyor.';
      else status.textContent = 'Her satır, sütun ve 2×2 bölge 1–4 sayılarını içermeli.';
    }

    root.append(grid, numbers);
    render();
    return cleanup;
  }

  const wordBank = [
    ['KİRAZ', 'Kırmızı, saplı bir meyve'],
    ['PUSULA', 'Yön bulmaya yarar'],
    ['ZEYTİN', 'Kahvaltıda da yenir, yağı da kullanılır'],
    ['KÖPRÜ', 'Bir engelin üzerinden geçiş sağlar'],
    ['YILDIZ', 'Gece gökyüzünde parlar'],
    ['ŞİMŞEK', 'Gök gürültüsünden önce görülür'],
    ['GÖLGE', 'Işık kesildiğinde oluşur'],
    ['PENGUEN', 'Uçamayan bir deniz kuşu'],
    ['ÇİLEK', 'Kırmızı, çekirdekleri dışta bir meyve'],
    ['ORMAN', 'Çok sayıda ağacın bulunduğu yer']
  ];

  function wordScramble(container, api) {
    const { root, status, cleanup } = setup(container, '');
    const letters = element('div', 'mp-letters');
    const answer = element('div', 'mp-answer', '—');
    const actions = element('div', 'mp-actions');
    const words = shuffled(wordBank);
    let round = 0;
    let score = 0;
    let wrong = 0;
    let picked = [];
    let letterButtons = [];
    let complete = false;

    const remove = button('Son harfi sil', () => {
      const last = picked.pop();
      if (last !== undefined) letterButtons[last].disabled = false;
      renderAnswer();
    });
    const check = button('Kontrol et', () => {
      if (currentAnswer() !== words[round][0]) {
        wrong++;
        status.textContent = 'Tekrar dene. ' + words[round][1] + '.';
        picked.forEach(index => { letterButtons[index].disabled = false; });
        picked = [];
        renderAnswer();
        letterButtons[0].focus();
        return;
      }
      complete = true;
      score += Math.max(1, 10 - wrong);
      api.score(score);
      status.textContent = 'Doğru! ' + words[round][0];
      next.hidden = round === words.length - 1;
      if (next.hidden) {
        status.textContent += '. Tüm kelimeleri buldun!';
        api.win?.();
      }
      renderAnswer();
      if (!next.hidden) next.focus();
    });
    const next = button('Sonraki kelime', () => {
      round++;
      loadWord();
      letterButtons[0].focus();
    });

    function currentAnswer() {
      return picked.map(index => letterButtons[index].textContent).join('');
    }

    function renderAnswer() {
      answer.textContent = currentAnswer() || '—';
      remove.disabled = complete || picked.length === 0;
      check.disabled = complete || picked.length !== letterButtons.length;
    }

    function loadWord() {
      const [word, hint] = words[round];
      const mixed = shuffled([...word]);
      if (mixed.join('') === word) mixed.push(mixed.shift());
      status.textContent = hint + '.';
      picked = [];
      wrong = 0;
      complete = false;
      letterButtons = mixed.map((letter, index) => button(letter, () => {
        picked.push(index);
        letterButtons[index].disabled = true;
        renderAnswer();
        const available = letterButtons.find(tile => !tile.disabled);
        (available || check).focus();
      }));
      letters.replaceChildren(...letterButtons);
      next.hidden = true;
      renderAnswer();
    }

    actions.append(remove, check, next);
    root.append(answer, letters, actions);
    loadWord();
    return cleanup;
  }

  const lightColumns = 4;
  const lightCount = lightColumns * lightColumns;
  function flipLight(values, index) {
    const row = Math.floor(index / lightColumns);
    const column = index % lightColumns;
    const adjacent = [[row, column], [row - 1, column], [row + 1, column], [row, column - 1], [row, column + 1]];
    for (const [y, x] of adjacent) {
      if (y >= 0 && y < lightColumns && x >= 0 && x < lightColumns) {
        const position = y * lightColumns + x;
        values[position] = !values[position];
      }
    }
  }

  function lights(container, api) {
    const { root, status, cleanup } = setup(container, '');
    const grid = makeGrid('mp-lights', lightColumns);
    const board = Array(lightCount).fill(false);
    const startingMoves = shuffled([...board.keys()]).slice(0, 5);
    startingMoves.forEach(index => flipLight(board, index));
    if (!board.some(Boolean)) flipLight(board, 0);
    let moves = 0;
    const tiles = board.map((_, index) => {
      const tile = button('', () => {
        moves++;
        flipLight(board, index);
        render();
      });
      grid.append(tile);
      return tile;
    });

    function render() {
      const lit = board.filter(Boolean).length;
      tiles.forEach((tile, index) => {
        const state = board[index] ? 'Açık' : 'Kapalı';
        tile.setAttribute('aria-label', (Math.floor(index / lightColumns) + 1) + '. satır, ' + (index % lightColumns + 1) + '. sütun. ' + state);
        tile.setAttribute('aria-pressed', String(board[index]));
        tile.textContent = board[index] ? '✦' : '·';
        tile.disabled = lit === 0;
      });
      if (lit) status.textContent = lit + ' ışık açık · ' + moves + ' hamle';
      else {
        status.textContent = 'Tüm ışıkları söndürdün! ' + moves + ' hamle.';
        api.score(Math.max(1, 100 - moves));
        api.win?.();
      }
    }

    root.append(grid);
    render();
    return cleanup;
  }

  window.MorePuzzles = [
    { id: 'mini-sudoku', name: 'Mini Sudoku', description: '1–4 sayılarını 4×4 tabloya yerleştir.', icon: '▦', category: 'Bulmaca', controls: 'Bir kareye dokun, alttan bir sayı seç. Her satırda, sütunda ve bölgede sayılar birer kez görünür.', mount: sudoku },
    { id: 'word-scramble', name: 'Kelime Karıştırmaca', description: 'İpucunu kullan, karışık harflerden kelimeyi bul.', icon: 'Aa', category: 'Zihin', controls: 'Harfleri sırayla seç ve cevabını kontrol et.', mount: wordScramble },
    { id: 'lights-out', name: 'Işıkları Söndür', description: 'Bir hamleyle komşu ışıkları da değiştir.', icon: '✦', category: 'Bulmaca', controls: 'Bir kareye dokununca kendisi ve yanındaki dört kare değişir. Bütün ışıkları söndür.', mount: lights }
  ];
})();
