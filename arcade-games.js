(() => {
  'use strict';

  const width = 480;
  const height = 320;
  const directions = {
    ArrowLeft: [-1, 0], a: [-1, 0],
    ArrowRight: [1, 0], d: [1, 0],
    ArrowUp: [0, -1], w: [0, -1],
    ArrowDown: [0, 1], s: [0, 1],
  };
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));

  function element(tag, text, style) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    Object.assign(node.style, style);
    return node;
  }

  function button(text) {
    const node = element('button', text, {
      border: '1px solid #41507a', borderRadius: '10px', color: '#f3f6ff',
      background: '#223059', padding: '9px 14px', font: 'inherit', cursor: 'pointer',
      touchAction: 'manipulation',
    });
    node.type = 'button';
    return node;
  }

  function mount(canvasGame, container, api) {
    const abort = new AbortController();
    const { signal } = abort;
    const wrapper = element('section', '', {
      width: 'min(100%, 600px)', marginInline: 'auto', textAlign: 'center', color: '#edf4ff',
    });
    const stage = element('div', '', {
      position: 'relative', borderRadius: '16px', overflow: 'hidden',
      border: '1px solid #344065', background: '#10172c',
    });
    const canvas = element('canvas', '', {
      width: '100%', height: 'auto', display: 'block', touchAction: 'none',
    });
    canvas.width = width;
    canvas.height = height;
    canvas.setAttribute('aria-label', canvasGame.name);
    const context = canvas.getContext('2d');
    const overlay = element('div', '', {
      position: 'absolute', inset: '0', background: '#0b1124d9', display: 'grid',
      placeContent: 'center', justifyItems: 'center', gap: '12px', padding: '8px',
    });
    const status = element('strong', canvasGame.name, { fontSize: 'clamp(20px, 5vw, 32px)' });
    status.setAttribute('role', 'status');
    const start = button('Başla');
    const help = element('p', canvasGame.controls, { margin: '12px 0 0', fontSize: '14px' });
    overlay.append(status, start);
    stage.append(canvas, overlay);
    wrapper.append(stage);
    container.append(wrapper);

    let running = false;
    let frame;
    let lastTime;
    let state;
    const pressed = new Set();
    let goalReached = false;
    function win() {
      if (goalReached) return;
      goalReached = true;
      api?.win?.();
    }
    const score = (value) => {
      api?.score?.(value);
      if (canvasGame.goal && value >= canvasGame.goal) win();
    };
    const finish = (message, won = false) => {
      if (won) win();
      running = false;
      status.textContent = message;
      start.textContent = 'Tekrar oyna';
      overlay.style.display = 'grid';
    };

    function draw() {
      context.fillStyle = '#10172c';
      context.fillRect(0, 0, width, height);
      canvasGame.draw(context, state);
    }

    function tick(time) {
      if (!running) return;
      const delta = lastTime === undefined ? 0 : Math.min((time - lastTime) / 1000, 0.035);
      lastTime = time;
      canvasGame.step(state, delta, pressed, score, finish);
      draw();
      if (running) frame = requestAnimationFrame(tick);
    }

    start.addEventListener('click', () => {
      state = canvasGame.create();
      lastTime = undefined;
      goalReached = false;
      pressed.clear();
      score(0);
      overlay.style.display = 'none';
      running = true;
      draw();
      frame = requestAnimationFrame(tick);
    }, { signal });

    const move = (direction) => {
      if (running) canvasGame.turn?.(state, direction);
    };
    window.addEventListener('keydown', (event) => {
      if (!running || event.metaKey || event.ctrlKey || event.altKey ||
          event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable="true"]')) return;
      const direction = directions[event.key.toLowerCase()] ?? directions[event.key];
      if (!direction) return;
      event.preventDefault();
      pressed.add(direction.toString());
      move(direction);
    }, { signal });
    window.addEventListener('keyup', (event) => {
      const direction = directions[event.key.toLowerCase()] ?? directions[event.key];
      if (direction) pressed.delete(direction.toString());
    }, { signal });
    window.addEventListener('blur', () => pressed.clear(), { signal });

    function point(event) {
      const bounds = canvas.getBoundingClientRect();
      return [(event.clientX - bounds.left) * width / bounds.width,
        (event.clientY - bounds.top) * height / bounds.height];
    }

    let firstPoint;
    let pointerId;
    function pointerMove(event) {
      if (!running || !canvasGame.point) return;
      if (event.pointerType === 'mouse' || pointerId === event.pointerId) {
        canvasGame.point(state, point(event));
      }
    }
    canvas.addEventListener('pointerdown', (event) => {
      if (!running || pointerId !== undefined) return;
      pointerId = event.pointerId;
      firstPoint = point(event);
      canvas.setPointerCapture(pointerId);
      pointerMove(event);
    }, { signal });
    canvas.addEventListener('pointermove', pointerMove, { signal });
    canvas.addEventListener('pointerup', (event) => {
      if (pointerId !== event.pointerId) return;
      pointerId = undefined;
      const [x, y] = point(event);
      const dx = x - firstPoint[0];
      const dy = y - firstPoint[1];
      if (canvasGame.turn && Math.max(Math.abs(dx), Math.abs(dy)) >= 18) {
        const direction = Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
        move(direction);
      }
    }, { signal });
    canvas.addEventListener('pointercancel', () => { pointerId = undefined; }, { signal });

    if (canvasGame.turn) {
      const pad = element('div', '', {
        display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px', marginTop: '12px',
      });
      for (const [key, glyph, label] of [
        ['ArrowLeft', '←', 'Sol'], ['ArrowUp', '↑', 'Yukarı'],
        ['ArrowDown', '↓', 'Aşağı'], ['ArrowRight', '→', 'Sağ'],
      ]) {
        const control = button(glyph);
        control.setAttribute('aria-label', label);
        control.addEventListener('click', () => move(directions[key]), { signal });
        pad.append(control);
      }
      wrapper.append(pad);
    }

    wrapper.append(help);
    state = canvasGame.create();
    draw();
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      abort.abort();
      wrapper.remove();
    };
  }

  const cellSize = 20;
  const columns = width / cellSize;
  const rows = height / cellSize;

  function foodFor(snake) {
    const available = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        if (!snake.some(([sx, sy]) => sx === x && sy === y)) available.push([x, y]);
      }
    }
    return available[Math.floor(Math.random() * available.length)];
  }

  const snake = {
    id: 'snake',
    name: 'Neon Yılan',
    goal: 8,
    description: 'Işıkları topla, kuyruğunu uzat ve duvarlardan kaç.',
    icon: '🐍',
    category: 'Atari',
    controls: 'Ok tuşları, ekrandaki düğmeler veya kaydırma ile yön değiştir. Hedefin 8 ışık toplamak.',
    create() {
      const body = [[8, 8], [7, 8], [6, 8]];
      return { body, direction: [1, 0], next: null, food: foodFor(body), elapsed: 0, points: 0 };
    },
    turn(state, direction) {
      if (!state.next && direction[0] * state.direction[0] + direction[1] * state.direction[1] === 0) {
        state.next = direction;
      }
    },
    step(state, delta, pressed, score, finish) {
      state.elapsed += delta;
      const interval = Math.max(0.062, 0.15 - state.points * 0.004);
      if (state.elapsed < interval) return;
      state.elapsed -= interval;
      if (state.next) state.direction = state.next;
      state.next = null;
      const [x, y] = state.body[0].map((value, axis) => value + state.direction[axis]);
      const eating = x === state.food[0] && y === state.food[1];
      const obstacle = state.body.length - (eating ? 0 : 1);
      if (x < 0 || x >= columns || y < 0 || y >= rows ||
          state.body.slice(0, obstacle).some(([sx, sy]) => x === sx && y === sy)) {
        finish('Oyun bitti');
        return;
      }
      state.body.unshift([x, y]);
      if (!eating) {
        state.body.pop();
        return;
      }
      score(++state.points);
      state.food = foodFor(state.body);
      if (!state.food) finish('Kazandın!', true);
    },
    draw(ctx, state) {
      ctx.fillStyle = '#273253';
      for (let x = 10; x < width; x += cellSize) {
        for (let y = 10; y < height; y += cellSize) ctx.fillRect(x, y, 1, 1);
      }
      state.body.forEach(([x, y], index) => {
        ctx.fillStyle = index ? '#24bd93' : '#9fffd2';
        ctx.fillRect(x * cellSize + 2, y * cellSize + 2, 16, 16);
      });
      if (!state.food) return;
      const [x, y] = state.food;
      ctx.fillStyle = '#ffa3eb';
      ctx.beginPath();
      ctx.arc(x * cellSize + 10, y * cellSize + 10, 6, 0, Math.PI * 2);
      ctx.fill();
    },
  };

  const ballRadius = 6;

  function ball(ctx, x, y, color = '#fff4da') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, ballRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  const brickWidth = 48;
  const brickHeight = 14;
  const paddleWidth = 82;
  const paddleY = height - 24;
  const bricks = {
    id: 'breakout',
    name: 'Tuğla Yağmuru',
    description: 'Topu sektir ve renkli tuğlaların hepsini temizle.',
    icon: '🧱',
    category: 'Atari',
    controls: 'Sol ve sağ okla, fareyle veya parmağını sürükleyerek raketi hareket ettir.',
    create() {
      const blocks = [];
      for (let row = 0; row < 5; row++) {
        for (let column = 0; column < 8; column++) {
          blocks.push({ x: 27 + column * 54, y: 30 + row * 20, row });
        }
      }
      return { blocks, paddle: width / 2, x: width / 2, y: height - 55, vx: 118, vy: -210, points: 0 };
    },
    point(state, [x]) {
      state.paddle = clamp(x, paddleWidth / 2, width - paddleWidth / 2);
    },
    step(state, delta, pressed, score, finish) {
      const turn = Number(pressed.has('1,0')) - Number(pressed.has('-1,0'));
      this.point(state, [state.paddle + turn * 340 * delta]);
      const oldX = state.x;
      const oldY = state.y;
      state.x += state.vx * delta;
      state.y += state.vy * delta;
      if (state.x < ballRadius || state.x > width - ballRadius) {
        state.x = clamp(state.x, ballRadius, width - ballRadius);
        state.vx *= -1;
      }
      if (state.y < ballRadius) {
        state.y = ballRadius;
        state.vy = Math.abs(state.vy);
      }
      if (state.vy > 0 && oldY + ballRadius <= paddleY && state.y + ballRadius >= paddleY &&
          Math.abs(state.x - state.paddle) <= paddleWidth / 2 + ballRadius) {
        state.y = paddleY - ballRadius;
        state.vx = clamp((state.x - state.paddle) / (paddleWidth / 2), -1, 1) * 225;
        state.vy = -Math.min(278, 210 + state.points * 1.5);
      }

      const hit = state.blocks.findIndex(({ x, y }) => state.x + ballRadius > x &&
        state.x - ballRadius < x + brickWidth && state.y + ballRadius > y &&
        state.y - ballRadius < y + brickHeight);
      if (hit !== -1) {
        const block = state.blocks[hit];
        if (oldX + ballRadius <= block.x || oldX - ballRadius >= block.x + brickWidth) {
          state.x = oldX;
          state.vx *= -1;
        } else {
          state.y = oldY;
          state.vy *= -1;
        }
        state.blocks.splice(hit, 1);
        score(++state.points);
        if (!state.blocks.length) finish('Tüm tuğlalar temizlendi!', true);
      }
      if (state.y - ballRadius > height) finish('Oyun bitti');
    },
    draw(ctx, state) {
      const colors = ['#ff8399', '#ffae82', '#f8d375', '#79e2bd', '#9b9fff'];
      for (const block of state.blocks) {
        ctx.fillStyle = colors[block.row];
        ctx.fillRect(block.x, block.y, brickWidth, brickHeight);
        ctx.fillStyle = '#ffffff4d';
        ctx.fillRect(block.x + 2, block.y + 2, brickWidth - 4, 2);
      }
      ctx.fillStyle = '#b4bfff';
      ctx.fillRect(state.paddle - paddleWidth / 2, paddleY, paddleWidth, 8);
      ball(ctx, state.x, state.y);
    },
  };

  const racketSize = 64;
  const playerX = 26;
  const rivalX = width - 35;
  const pong = {
    id: 'pong',
    name: 'Neon Raket',
    description: 'Bilgisayara karşı oyna. Yedi sayıya ilk ulaşan kazanır.',
    icon: '🏓',
    category: 'Atari',
    controls: 'Yukarı ve aşağı oklarıyla, fareyle veya parmağını sürükleyerek raketi yönet.',
    create() {
      return {
        player: height / 2, rival: height / 2, x: width / 2, y: height / 2,
        vx: -220, vy: 95, points: 0, opponent: 0, delay: 0.55,
      };
    },
    point(state, [, y]) {
      state.player = clamp(y, racketSize / 2, height - racketSize / 2);
    },
    step(state, delta, pressed, score, finish) {
      const turn = Number(pressed.has('0,1')) - Number(pressed.has('0,-1'));
      this.point(state, [0, state.player + turn * 335 * delta]);
      const target = state.vx > 0 ? state.y : height / 2;
      state.rival = clamp(state.rival + clamp(target - state.rival, -168 * delta, 168 * delta),
        racketSize / 2, height - racketSize / 2);

      if (state.delay > 0) {
        state.delay -= delta;
        return;
      }
      const oldX = state.x;
      state.x += state.vx * delta;
      state.y += state.vy * delta;
      if (state.y < ballRadius || state.y > height - ballRadius) {
        state.y = clamp(state.y, ballRadius, height - ballRadius);
        state.vy *= -1;
      }

      for (const [edge, center, direction] of [
        [playerX + 9 + ballRadius, state.player, 1], [rivalX - ballRadius, state.rival, -1],
      ]) {
        if (state.vx * direction < 0 && (oldX - edge) * direction >= 0 &&
            (state.x - edge) * direction <= 0 && Math.abs(state.y - center) < racketSize / 2 + ballRadius) {
          state.x = edge;
          state.vx = direction * Math.min(Math.abs(state.vx) + 20, 420);
          state.vy = clamp((state.y - center) / (racketSize / 2), -1, 1) * 235;
        }
      }

      if (state.x < -ballRadius || state.x > width + ballRadius) {
        const playerPoint = state.x > width;
        if (playerPoint) score(++state.points);
        else state.opponent++;
        if (state.points === 7 || state.opponent === 7) {
          finish(state.points === 7 ? 'Kazandın!' : 'Bilgisayar kazandı', state.points === 7);
          return;
        }
        Object.assign(state, {
          x: width / 2, y: height / 2, vx: playerPoint ? 220 : -220,
          vy: (Math.random() < 0.5 ? -1 : 1) * 105, delay: 0.65,
        });
      }
    },
    draw(ctx, state) {
      ctx.fillStyle = '#303a5d';
      for (let y = 10; y < height; y += 21) ctx.fillRect(width / 2 - 1, y, 2, 10);
      ctx.fillStyle = '#80f5cf';
      ctx.fillRect(playerX, state.player - racketSize / 2, 9, racketSize);
      ctx.fillStyle = '#ff9acd';
      ctx.fillRect(rivalX, state.rival - racketSize / 2, 9, racketSize);
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#80f5cf';
      ctx.fillText(state.points, width / 2 - 40, 34);
      ctx.fillStyle = '#ff9acd';
      ctx.fillText(state.opponent, width / 2 + 40, 34);
      ball(ctx, state.x, state.y, '#ebefff');
    },
  };

  window.ArcadeGames = [snake, bricks, pong].map((game) => ({
    id: game.id,
    name: game.name,
    description: game.description,
    icon: game.icon,
    category: game.category,
    controls: game.controls,
    mount: (container, api) => mount(game, container, api),
  }));
})();
