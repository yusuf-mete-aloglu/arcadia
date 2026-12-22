(() => {
  'use strict';

  const makeElement = (tag, className = '', text = '') => {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  };

  const css = `
    .more-arcade{background:#12162b;color:#f3f5ff;border-radius:16px;padding:12px;text-align:center}
    .more-arcade button{font:inherit;font-weight:750;touch-action:manipulation}
    .more-arcade .start,.more-arcade .direction{border-radius:9px;background:#aeb7ff;color:#25234b;padding:9px 16px}
    .more-arcade .status{min-height:1.5em;margin:9px 0;color:#e0deff;font-size:.9rem}
    .more-arcade .field{position:relative;overflow:hidden;max-width:440px;margin:auto;border-radius:12px;background:#202640}
    .more-arcade .holes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:330px;padding:8px}
    .more-arcade .hole{aspect-ratio:1.45;border-radius:12px;background:#352545;color:#fff;font-size:clamp(19px,6vw,36px);min-width:0}
    .more-arcade .hole.active{background:#a35947}
    .more-arcade .balloons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:330px;padding:8px}
    .more-arcade .balloon{aspect-ratio:1.4;border-radius:12px;background:#293357;font-size:clamp(25px,7vw,39px);color:#eaf0ff;min-width:0}
    .more-arcade .balloon[data-kind="safe"]{background:#185646}.more-arcade .balloon[data-kind="bad"]{background:#72304d}
    .more-arcade canvas{display:block;width:100%;height:auto;touch-action:none}
    .more-arcade .pad{display:flex;justify-content:center;align-items:center;gap:8px;margin:9px 0}
  `;
  if (!document.getElementById('more-arcade-styles')) {
    const stylesheet = makeElement('style', '', css);
    stylesheet.id = 'more-arcade-styles';
    document.head.append(stylesheet);
  }

  function setup(container, className, label) {
    const root = makeElement('section', 'more-arcade');
    const field = makeElement('div', 'field ' + className);
    field.setAttribute('aria-label', label);
    const status = makeElement('p', 'status', 'Başlamak için düğmeye bas.');
    status.setAttribute('role', 'status');
    const start = makeElement('button', 'start', 'Başla');
    start.type = 'button';
    root.append(field, status, start);
    container.append(root);
    return { root, field, status, start };
  }

  function mountMole(container, api) {
    const { root, field, status, start } = setup(container, 'holes', 'Dokuz köstebek yuvası');
    const holes = [];
    let active = -1;
    let score = 0;
    let running = false;
    let endsAt = 0;
    let turnTimer;
    let clockTimer;
    const clear = () => { clearTimeout(turnTimer); clearInterval(clockTimer); };
    function mark(index) {
      if (active >= 0) {
        holes[active].classList.remove('active');
        holes[active].textContent = '◌';
        holes[active].setAttribute('aria-label', 'Boş yuva ' + (active + 1));
      }
      active = index;
      if (active >= 0) {
        holes[active].classList.add('active');
        holes[active].textContent = '🐹';
        holes[active].setAttribute('aria-label', 'Köstebek ' + (active + 1));
      }
    }
    function next() {
      if (!running) return;
      const choices = holes.map((_, index) => index).filter(index => index !== active);
      mark(choices[Math.floor(Math.random() * choices.length)]);
      turnTimer = setTimeout(next, Math.max(420, 920 - score * 30));
    }
    holes.push(...Array.from({ length: 9 }, (_, index) => {
      const hole = makeElement('button', 'hole', '◌');
      hole.type = 'button';
      hole.setAttribute('aria-label', 'Boş yuva ' + (index + 1));
      hole.onclick = () => {
        if (!running || active !== index || performance.now() >= endsAt) return;
        api.score(++score);
        mark(-1);
        clearTimeout(turnTimer);
        turnTimer = setTimeout(next, 135);
      };
      return hole;
    }));
    field.append(...holes);
    function tick() {
      const remaining = Math.max(0, Math.ceil((endsAt - performance.now()) / 1000));
      status.textContent = remaining + ' sn kaldı · ' + score + ' köstebek';
      if (remaining > 0) return;
      clear();
      running = false;
      mark(-1);
      status.textContent = 'Süre doldu. ' + score + ' köstebek yakaladın.';
      if (score >= 12) api.win?.();
      start.textContent = 'Tekrar oyna';
      start.hidden = false;
    }
    start.onclick = () => {
      running = true;
      score = 0;
      api.score(0);
      endsAt = performance.now() + 20000;
      start.hidden = true;
      tick();
      next();
      clockTimer = setInterval(tick, 100);
    };
    return () => { clear(); root.remove(); };
  }

  function mountBalloons(container, api) {
    const { root, field, status, start } = setup(container, 'balloons', 'Balonlar');
    const buttons = [];
    let running = false;
    let score = 0;
    let round = 0;
    let target = -1;
    let penalty = -1;
    let timer;
    let nextTimer;

    function draw() {
      buttons.forEach((button, index) => {
        button.dataset.kind = index === target ? 'safe' : index === penalty ? 'bad' : 'empty';
        button.textContent = index === target ? '🎈' : index === penalty ? '✨' : '·';
        button.setAttribute('aria-label', (index === target ? 'Balon' : index === penalty ? 'Tuzak' : 'Boş') + ' ' + (index + 1));
      });
    }
    function advance() {
      if (!running) return;
      if (round === 15) {
        running = false;
        status.textContent = 'Tur bitti. ' + score + ' puan topladın.';
        if (score >= 18) api.win?.();
        start.textContent = 'Tekrar oyna';
        start.hidden = false;
        return;
      }
      round++;
      target = Math.floor(Math.random() * buttons.length);
      penalty = (target + 1 + Math.floor(Math.random() * (buttons.length - 1))) % buttons.length;
      status.textContent = round + ' / 15 · Balonu patlat';
      draw();
      timer = setTimeout(() => resolve('Süre doldu.'), Math.max(520, 1320 - round * 48));
    }
    function resolve(message) {
      clearTimeout(timer);
      target = -1;
      penalty = -1;
      status.textContent = message;
      draw();
      nextTimer = setTimeout(advance, 270);
    }
    buttons.push(...Array.from({ length: 6 }, (_, index) => {
      const button = makeElement('button', 'balloon');
      button.type = 'button';
      button.onclick = () => {
        if (!running) return;
        if (index === target) {
          score += 2;
          api.score(score);
          resolve('+2 puan');
        } else if (index === penalty) {
          score = Math.max(0, score - 1);
          api.score(score);
          resolve('Tuzağa bastın.');
        }
      };
      return button;
    }));
    field.append(...buttons);
    draw();
    start.onclick = () => {
      score = 0;
      round = 0;
      running = true;
      api.score(0);
      start.hidden = true;
      advance();
    };
    return () => { clearTimeout(timer); clearTimeout(nextTimer); root.remove(); };
  }

  function mountOrbit(container, api) {
    const { root, field, status, start } = setup(container, '', 'Yörünge oyun alanı');
    const canvas = makeElement('canvas');
    const width = canvas.width = 420;
    const height = canvas.height = 255;
    const context = canvas.getContext('2d');
    const playerY = height - 28;
    const playerRadius = 10;
    const pad = makeElement('div', 'pad');
    const left = makeElement('button', 'direction', '◀ Sol');
    const right = makeElement('button', 'direction', 'Sağ ▶');
    const abort = new AbortController();
    const listener = { signal: abort.signal };
    const keys = new Set();
    left.type = right.type = 'button';
    field.append(canvas);
    pad.append(left, right);
    root.insertBefore(pad, status);
    let running = false;
    let frame;
    let lastTime = 0;
    let elapsed = 0;
    let nextObstacle = 0;
    let obstacles = [];
    let playerX = width / 2;
    let score = 0;

    const move = (x) => {
      playerX = Math.max(playerRadius, Math.min(width - playerRadius, x));
    };
    function draw() {
      context.fillStyle = '#151a32';
      context.fillRect(0, 0, width, height);
      context.fillStyle = '#5c648c';
      for (let i = 0; i < 30; i++) {
        context.fillRect((i * 173) % width, (i * 31 + elapsed * 21) % height, 2, 2);
      }
      for (const obstacle of obstacles) {
        context.fillStyle = '#f5939f';
        context.beginPath();
        context.arc(obstacle.x, obstacle.y, obstacle.radius, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = '#84f0db';
      context.beginPath();
      context.moveTo(playerX, playerY - 14);
      context.lineTo(playerX + 12, playerY + 11);
      context.lineTo(playerX, playerY + 6);
      context.lineTo(playerX - 12, playerY + 11);
      context.closePath();
      context.fill();
    }

    function tick(now) {
      if (!running) return;
      const step = lastTime ? Math.min(0.035, (now - lastTime) / 1000) : 0;
      lastTime = now;
      elapsed += step;
      const direction = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
      move(playerX + step * direction * 235);
      if (elapsed >= nextObstacle) {
        const radius = 10 + Math.random() * 11;
        obstacles.push({ x: radius + Math.random() * (width - 2 * radius), y: -radius, radius });
        nextObstacle = elapsed + Math.max(0.23, 0.72 - elapsed / 75);
      }
      for (const obstacle of obstacles) obstacle.y += (102 + Math.min(elapsed * 5, 180)) * step;
      obstacles = obstacles.filter(obstacle => obstacle.y - obstacle.radius <= height);
      const nextScore = Math.floor(elapsed * 10);
      if (score !== nextScore) {
        const survived = score < 150 && nextScore >= 150;
        api.score(score = nextScore);
        if (survived) {
          status.textContent = "15 saniyelik hedefi tamamladın!";
          api.win?.();
        }
      }
      draw();
      if (obstacles.some(obstacle => Math.hypot(playerX - obstacle.x, playerY - obstacle.y) < playerRadius + obstacle.radius)) {
        running = false;
        keys.clear();
        status.textContent = 'Meteor gemiye çarptı. ' + score + ' puan topladın.';
        start.textContent = 'Tekrar oyna';
        start.hidden = false;
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    const handleKey = (event, down) => {
      if (!running || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      if (down) keys.add(event.key);
      else keys.delete(event.key);
    };
    document.addEventListener('keydown', event => handleKey(event, true), listener);
    document.addEventListener('keyup', event => handleKey(event, false), listener);
    window.addEventListener('blur', () => keys.clear(), listener);
    function pointerMove(event) {
      if (!running || (event.type === 'pointermove' && !event.buttons)) return;
      const bounds = canvas.getBoundingClientRect();
      move((event.clientX - bounds.left) * width / bounds.width);
    }
    canvas.addEventListener('pointerdown', event => {
      canvas.setPointerCapture(event.pointerId);
      pointerMove(event);
    }, listener);
    canvas.addEventListener('pointermove', pointerMove, listener);
    [[left, 'ArrowLeft', -1], [right, 'ArrowRight', 1]].forEach(([button, key, direction]) => {
      button.addEventListener('pointerdown', event => {
        if (!running) return;
        button.setPointerCapture(event.pointerId);
        move(playerX + direction * 18);
        keys.add(key);
      }, listener);
      button.addEventListener('lostpointercapture', () => keys.delete(key), listener);
      button.onclick = event => {
        if (running && event.detail === 0) move(playerX + direction * 30);
      };
    });
    start.onclick = () => {
      score = elapsed = lastTime = nextObstacle = 0;
      obstacles = [];
      playerX = width / 2;
      keys.clear();
      api.score(0);
      status.textContent = 'Meteorların arasından geç.';
      start.hidden = true;
      running = true;
      canvas.focus();
      frame = requestAnimationFrame(tick);
    };
    canvas.tabIndex = 0;
    draw();
    return () => { abort.abort(); cancelAnimationFrame(frame); root.remove(); };
  }

  window.MoreArcade = [
    { id:'orbit', name:'Yörünge', description:'Gemiyi yönlendir, meteorlara çarpmadan ilerle.', icon:'🚀', category:'Atari', controls:'Sol ve sağ ok tuşlarını veya yön düğmelerini kullan. Oyun alanında parmağını sürükleyebilirsin. Hedefin 15 saniye dayanmak.', mount:mountOrbit },
    { id:'mole', name:'Köstebek Avı', description:'20 saniyede olabildiğince çok köstebek yakala.', icon:'🐹', category:'Refleks', controls:'Köstebek belirdiğinde yuvasına dokun. Hedefin 20 saniyede 12 köstebek.', mount:mountMole },
    { id:'balloons', name:'Balon Patlat', description:'Balonları yakala ve tuzaklardan kaçın.', icon:'🎈', category:'Refleks', controls:'Balon +2 puan, yıldızlı tuzak −1 puan. Hedefin 15 turda 18 puan.', mount:mountBalloons },
  ];
})();
