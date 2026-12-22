(() => {
  'use strict';

  const create = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };
  const button = (label, handler) => {
    const node = create('button', 'local-button', label);
    node.type = 'button';
    node.addEventListener('click', handler);
    return node;
  };
  const names = ['1. oyuncu', '2. oyuncu', '3. oyuncu', '4. oyuncu'];
  const styles = `
    .local-game{max-width:490px;margin:auto;color:var(--ink,#202138);text-align:center}
    .local-game .local-status{margin:0 0 12px;font-weight:750;min-height:24px}
    .local-game .local-scores{display:flex;justify-content:center;gap:7px;flex-wrap:wrap;margin-bottom:12px}
    .local-game .local-score{background:var(--accent-soft,#eee9ff);border:1px solid var(--line,#cfc4eb);border-radius:9px;padding:6px 9px;font-size:.86rem}
    .local-game .local-score[data-turn]{outline:2px solid var(--accent,#7143c5);outline-offset:1px}
    .local-game .local-grid{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:6px;width:min(100%,340px);margin:auto}
    .local-game .local-button{border:1px solid var(--line,#cfc4eb);border-radius:9px;background:var(--accent-soft,#eee9ff);color:inherit;min-height:44px;font-weight:750;padding:6px}
    .local-game .local-button:disabled{cursor:default}
    .local-game .local-grid .local-button,.local-game .local-tile{aspect-ratio:1;font-size:clamp(1.1rem,5vw,2.1rem);display:grid;place-items:center}
    .local-game .local-grid button[data-open]{background:#5d45ac;color:white}
    .local-game .local-grid button[data-found]{background:#27745f;color:white}
    .local-game .local-tile{background:var(--accent-soft,#eee9ff);border:1px solid var(--line,#cfc4eb);border-radius:9px;font-weight:850;min-width:0}
    .local-game .local-tile[data-value]:not([data-value="0"]){background:#dec9ff;color:#321c56}
    .local-game .local-tile[data-value="4"],.local-game .local-tile[data-value="16"],.local-game .local-tile[data-value="64"]{background:#ffd8a2!important;color:#4d2f0d!important}
    .local-game .local-arrows{display:flex;justify-content:center;gap:7px;margin-top:12px}
    .local-game .local-arrows button{min-width:44px}
    .local-game .local-canvas{width:100%;height:auto;display:block;border-radius:12px;touch-action:none;margin:0 auto 12px}
    .local-game .local-help{line-height:1.45;font-size:.9rem;margin:8px 0 0;color:var(--muted,#53536b)}
  `;

  function setup(container, count) {
    const root = create('section', 'local-game');
    const sheet = create('style', '', styles);
    const status = create('p', 'local-status');
    status.setAttribute('role', 'status');
    const scores = create('div', 'local-scores');
    const chips = names.slice(0, count).map(() => create('span', 'local-score'));
    scores.append(...chips);
    root.append(sheet, status, scores);
    container.append(root);
    return {
      root, status,
      scoreboard(values, turn = -1, labels = names) {
        chips.forEach((chip, index) => {
          chip.textContent = labels[index] + ' · ' + values[index];
          chip.toggleAttribute('data-turn', turn === index);
        });
      },
      remove: () => root.remove()
    };
  }

  function grid(root, columns, label) {
    const board = create('div', 'local-grid');
    board.style.setProperty('--columns', columns);
    board.setAttribute('aria-label', label);
    root.append(board);
    return board;
  }

  function leadingPlayers(scores) {
    const best = Math.max(...scores);
    return names.slice(0, scores.length).filter((_, index) => scores[index] === best);
  }

  function result(scores) {
    const winners = leadingPlayers(scores);
    return winners.length === 1 ? winners[0] + ' kazandı!' : 'Berabere!';
  }

  function mountXox(container, api, count) {
    const ui = setup(container, count);
    const board = grid(ui.root, 3, 'XOX tahtası');
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    const labels = ['1. oyuncu (X)', '2. oyuncu (O)'];
    const marks = ['X', 'O'];
    const values = Array(9).fill('');
    const points = [0, 0];
    let turn = 0;
    let done = false;
    const tiles = values.map((_, index) => button('', () => {
      if (done || values[index]) return;
      values[index] = marks[turn];
      const win = lines.find(line => line.every(cell => values[cell] === marks[turn]));
      if (win) {
        points[turn]++;
        ui.status.textContent = names[turn] + ' kazandı!';
        done = true;
        api?.win?.();
        win.forEach(cell => tiles[cell].setAttribute('data-found', ''));
      } else if (values.every(Boolean)) {
        ui.status.textContent = 'Berabere!';
        done = true;
      } else {
        turn = 1 - turn;
      }
      render();
    }));
    board.append(...tiles);
    function render() {
      if (!done) ui.status.textContent = 'Sıra ' + names[turn] + 'da · ' + marks[turn];
      tiles.forEach((tile, index) => {
        tile.textContent = values[index];
        tile.setAttribute('aria-label', (index + 1) + '. kare · ' + (values[index] || 'boş'));
        tile.disabled = done || !!values[index];
      });
      ui.scoreboard(points, done ? -1 : turn, labels);
    }
    render();
    return ui.remove;
  }

  function mountMemory(container, api, count) {
    const ui = setup(container, count);
    const board = grid(ui.root, 4, 'Hafıza kartları');
    const symbols = ['🍎', '🐢', '⚽', '🚀', '🍉', '⭐', '🎈', '🐱'];
    const cards = [...symbols, ...symbols];
    for (let index = cards.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [cards[index], cards[other]] = [cards[other], cards[index]];
    }
    const found = new Set();
    const scores = Array(count).fill(0);
    let open = [];
    let turn = 0;
    let timer;
    const tiles = cards.map((_, index) => button('', () => {
      if (open.length === 2 || found.has(index) || open.includes(index)) return;
      open.push(index);
      if (open.length === 2) {
        const [first, second] = open;
        if (cards[first] === cards[second]) {
          open.forEach(card => found.add(card));
          open = [];
          scores[turn]++;
          if (found.size === cards.length && leadingPlayers(scores).length === 1) api?.win?.();
          turn = (turn + 1) % count;
        } else {
          timer = setTimeout(() => {
            open = [];
            turn = (turn + 1) % count;
            render();
          }, 850);
        }
      }
      render();
    }));
    board.append(...tiles);
    ui.root.append(create('p', 'local-help', 'Sırayla iki kart açın. Eşini bulan bir puan alır.'));
    function render() {
      const done = found.size === cards.length;
      ui.status.textContent = done ? result(scores) : 'Sıra ' + names[turn] + 'da';
      ui.scoreboard(scores, done ? -1 : turn);
      tiles.forEach((tile, index) => {
        const matched = found.has(index);
        const revealed = open.includes(index);
        tile.textContent = matched || revealed ? cards[index] : '?';
        tile.toggleAttribute('data-open', revealed);
        tile.toggleAttribute('data-found', matched);
        tile.disabled = matched || revealed || open.length === 2;
        tile.setAttribute('aria-label', (index + 1) + '. kart · ' + (matched || revealed ? cards[index] : 'kapalı'));
      });
    }
    render();
    return () => { clearTimeout(timer); ui.remove(); };
  }

  function mountNumbers(container, api, count) {
    const ui = setup(container, count);
    const board = grid(ui.root, 4, 'Sayı taşları');
    const arrows = create('div', 'local-arrows');
    const cells = Array.from({length: 16}, () => create('div', 'local-tile'));
    const positions = Array(16).fill(0);
    const points = Array(count).fill(0);
    let turn = 0;
    let over = false;
    const keys = ['ArrowLeft', 'ArrowUp', 'ArrowDown', 'ArrowRight'];
    const controls = ['←', '↑', '↓', '→'].map((symbol, index) => button(symbol, () => move(index)));
    controls.forEach((control, index) => control.setAttribute('aria-label', ['Sol', 'Yukarı', 'Aşağı', 'Sağ'][index]));
    const lines = [
      (line, step) => line * 4 + step,
      (line, step) => step * 4 + line,
      (line, step) => (3 - step) * 4 + line,
      (line, step) => line * 4 + 3 - step
    ];
    board.append(...cells);
    arrows.append(...controls);
    ui.root.append(arrows, create('p', 'local-help', 'Oklarla taşları kaydırın. Birleşen taşlar puan kazandırır. Hamle kalmayınca en çok puanı alan kazanır.'));
    function spawn() {
      const empty = positions.map((value, index) => value ? -1 : index).filter(index => index >= 0);
      if (empty.length) positions[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < .9 ? 2 : 4;
    }
    function move(direction) {
      if (over) return;
      const before = [...positions];
      let gain = 0;
      for (let line = 0; line < 4; line++) {
        const indices = Array.from({length: 4}, (_, step) => lines[direction](line, step));
        const occupied = indices.map(index => before[index]).filter(Boolean);
        const merged = [];
        for (let index = 0; index < occupied.length; index++) {
          let value = occupied[index];
          if (value === occupied[index + 1]) {
            value *= 2;
            gain += value;
            index++;
          }
          merged.push(value);
        }
        indices.forEach((index, step) => { positions[index] = merged[step] || 0; });
      }
      if (positions.every((value, index) => value === before[index])) return;
      points[turn] += gain;
      spawn();
      over = !positions.some((value, index) => !value ||
        (index % 4 < 3 && value === positions[index + 1]) ||
        (index < 12 && value === positions[index + 4]));
      if (over && leadingPlayers(points).length === 1) api?.win?.();
      turn = (turn + 1) % count;
      render();
    }
    function render() {
      cells.forEach((cell, index) => {
        cell.textContent = positions[index] || '';
        cell.dataset.value = positions[index];
      });
      controls.forEach(control => { control.disabled = over; });
      ui.scoreboard(points, over ? -1 : turn);
      ui.status.textContent = over ? result(points) : 'Sıra ' + names[turn] + 'da';
    }
    const abort = new AbortController();
    window.addEventListener('keydown', event => {
      const direction = keys.indexOf(event.key);
      if (direction < 0 || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
      event.preventDefault();
      move(direction);
    }, {signal: abort.signal});
    spawn();
    spawn();
    render();
    return () => { abort.abort(); ui.remove(); };
  }

  function mountPong(container, api, count) {
    const ui = setup(container, count);
    const canvas = create('canvas', 'local-canvas');
    const width = canvas.width = 420;
    const height = canvas.height = 350;
    canvas.setAttribute('aria-label', 'İki kişilik raket sahası');
    const context = canvas.getContext('2d');
    const colors = ['#ffba91', '#8cf1c4'];
    const labels = ['1. oyuncu (üst)', '2. oyuncu (alt)'];
    const paddleWidth = 82;
    const paddleY = [21, height - 21];
    const paddleHalfHeight = 5;
    const radius = 6;
    const paddles = [width / 2, width / 2];
    const scores = [0, 0];
    const pressed = new Set();
    const touches = new Map();
    const abort = new AbortController();
    const signal = abort.signal;
    let frame = 0;
    let previous = 0;
    let hold = 0;
    let running = false;
    let ball;
    const start = button('Başla', () => {
      running = true;
      start.hidden = true;
      ui.status.textContent = 'İlk 5 puanı alan kazanır.';
      previous = 0;
      frame = requestAnimationFrame(loop);
    });
    ui.root.append(canvas, start, create('p', 'local-help',
      '1. oyuncu A ve D tuşlarını, 2. oyuncu ← ve → tuşlarını kullanır. Dokunmatik ekranda herkes kendi tarafında parmağını sağa sola sürükler.'));
    ui.status.textContent = 'Başla düğmesine basın.';
    ui.scoreboard(scores);
    function serve(direction) {
      ball = {x: width / 2, y: height / 2, vx: Math.random() < .5 ? -80 : 80, vy: 185 * direction};
      hold = .6;
    }
    function draw() {
      context.fillStyle = '#1b1d35';
      context.fillRect(0, 0, width, height);
      context.fillStyle = '#444661';
      for (let x = 0; x < width; x += 18) context.fillRect(x, height / 2 - 1, 10, 2);
      paddles.forEach((x, index) => {
        context.fillStyle = colors[index];
        context.fillRect(x - paddleWidth / 2, paddleY[index] - paddleHalfHeight, paddleWidth, paddleHalfHeight * 2);
      });
      context.fillStyle = '#fff7df';
      context.beginPath();
      context.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
      context.fill();
    }
    function place(index, x) {
      paddles[index] = Math.max(paddleWidth / 2, Math.min(width - paddleWidth / 2, x));
    }
    function point(index) {
      scores[index]++;
      ui.scoreboard(scores);
      if (scores[index] === 5) {
        api?.win?.();
        running = false;
        ui.status.textContent = names[index] + ' kazandı!';
        return;
      }
      ui.status.textContent = names[index] + ' bir puan aldı.';
      serve(index === 0 ? 1 : -1);
    }
    function loop(now) {
      if (!running) return;
      const dt = previous ? Math.min(.033, (now - previous) / 1000) : 0;
      previous = now;
      const movement = 285 * dt;
      if (pressed.has('a')) place(0, paddles[0] - movement);
      if (pressed.has('d')) place(0, paddles[0] + movement);
      if (pressed.has('ArrowLeft')) place(1, paddles[1] - movement);
      if (pressed.has('ArrowRight')) place(1, paddles[1] + movement);
      if (hold > 0) {
        hold -= dt;
      } else {
        const beforeY = ball.y;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x <= radius || ball.x >= width - radius) {
          ball.x = Math.max(radius, Math.min(width - radius, ball.x));
          ball.vx *= -1;
        }
        const side = ball.vy < 0 ? 0 : 1;
        const edge = paddleY[side] + (side === 0 ? radius + paddleHalfHeight : -radius - paddleHalfHeight);
        const crossed = side === 0 ? beforeY >= edge && ball.y <= edge : beforeY <= edge && ball.y >= edge;
        if (crossed && Math.abs(ball.x - paddles[side]) <= paddleWidth / 2 + radius) {
          ball.y = edge;
          ball.vy = (side === 0 ? 1 : -1) * Math.min(355, Math.abs(ball.vy) + 13);
          ball.vx = (ball.x - paddles[side]) * 4.5;
        }
        if (ball.y < -radius) point(1);
        if (ball.y > height + radius) point(0);
      }
      draw();
      if (running) frame = requestAnimationFrame(loop);
    }
    const key = event => event.key.length === 1 ? event.key.toLowerCase() : event.key;
    window.addEventListener('keydown', event => {
      const value = key(event);
      if (!running || !['a','d','ArrowLeft','ArrowRight'].includes(value)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      pressed.add(value);
    }, {signal});
    window.addEventListener('keyup', event => pressed.delete(key(event)), {signal});
    window.addEventListener('blur', () => pressed.clear(), {signal});
    canvas.addEventListener('pointerdown', event => {
      if (!running) return;
      const bounds = canvas.getBoundingClientRect();
      const index = event.clientY - bounds.top < bounds.height / 2 ? 0 : 1;
      if ([...touches.values()].includes(index)) return;
      touches.set(event.pointerId, index);
      canvas.setPointerCapture(event.pointerId);
      place(index, (event.clientX - bounds.left) * width / bounds.width);
    }, {signal});
    canvas.addEventListener('pointermove', event => {
      if (!touches.has(event.pointerId)) return;
      const bounds = canvas.getBoundingClientRect();
      place(touches.get(event.pointerId), (event.clientX - bounds.left) * width / bounds.width);
    }, {signal});
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, event => touches.delete(event.pointerId), {signal});
    }
    serve(1);
    draw();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      abort.abort();
      ui.remove();
    };
  }

  window.LocalMultiplayer = {
    'tic-tac-toe': {counts: [2], mount: mountXox, controls: 'Sırayla boş bir kare seçin. Üç işareti sıraya dizen kazanır.'},
    memory: {counts: [2, 3, 4], mount: mountMemory},
    '2048': {counts: [2, 3, 4], mount: mountNumbers},
    pong: {counts: [2], mount: mountPong}
  };
})();
