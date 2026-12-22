(() => {
  'use strict';

  const style = document.createElement('style');
  style.textContent = `
    .cp-game{max-width:520px;margin:auto;padding:12px;color:#eef5ff;text-align:center}
    .cp-game button{background:#a9eeda;color:#182738;border:0;border-radius:12px;min-height:44px;padding:8px 16px;font:inherit;font-weight:800}
    .cp-game button:disabled{opacity:.5;cursor:default}
    .cp-game button:focus-visible,.cp-game input:focus-visible{outline:3px solid #c8b7ff;outline-offset:3px}
    .cp-game .cp-status{font-weight:750;line-height:1.4;min-height:2.8em;margin:8px 0 12px;display:grid;place-items:center}
    .cp-game .cp-actions,.cp-game .cp-aim{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
    .cp-game .cp-secondary{background:#303958;color:#edf3ff}
    .cp-game .cp-table,.cp-game canvas{background:#16253d;border:1px solid #344661;border-radius:16px}
    .cp-game .cp-table{padding:12px;margin-bottom:10px}
    .cp-game .cp-table h3{font-size:1rem;margin:5px 0 8px}
    .cp-game .cp-hand{display:flex;justify-content:center;gap:6px;min-height:62px;flex-wrap:wrap}
    .cp-game .cp-hand + h3{margin-top:14px}
    .cp-game .cp-card{width:43px;aspect-ratio:.7;background:#f4f6ff;color:#222747;display:grid;place-content:center;border-radius:8px;border:1px solid #cdd5e8;font-weight:850;line-height:1.1;font-size:1.05rem}
    .cp-game .cp-card[data-red]{color:#a92443}
    .cp-game .cp-card[data-hidden]{background:repeating-linear-gradient(45deg,#3b3a74 0 7px,#5656a2 8px 14px);border-color:#8c8ec9;color:#f6f1ff}
    .cp-game canvas{display:block;width:100%;height:auto;margin:auto;max-width:405px}
    .cp-game .cp-aim{margin:9px auto;max-width:405px;gap:8px}
    .cp-game .cp-aim input{accent-color:#a9eeda;flex:1;min-width:80px;max-width:260px;min-height:44px}
    .cp-game .cp-count{font-size:.88rem;color:#c2cfe6;font-weight:700}
  `;
  document.head.append(style);

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function button(text, onClick, className) {
    const element = node('button', className, text);
    element.type = 'button';
    element.addEventListener('click', onClick);
    return element;
  }

  function statusLine() {
    const status = node('p', 'cp-status');
    status.setAttribute('role', 'status');
    return status;
  }

  const suits = ['♠', '♥', '♣', '♦'];
  const faces = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  function shuffledDeck() {
    const deck = suits.flatMap(suit => faces.map(face => ({ suit, face })));
    for (let index = deck.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [deck[index], deck[swap]] = [deck[swap], deck[index]];
    }
    return deck;
  }

  function total(hand) {
    let points = 0;
    let aces = 0;
    for (const { face } of hand) {
      if (face === 'A') {
        points += 11;
        aces++;
      } else {
        points += Number(face) || 10;
      }
    }
    while (points > 21 && aces > 0) {
      points -= 10;
      aces--;
    }
    return points;
  }

  function renderHand(hand, target, concealSecond = false) {
    target.replaceChildren(...hand.map(({ suit, face }, index) => {
      const concealed = concealSecond && index === 1;
      const card = node('span', 'cp-card', concealed ? '?' : face + suit);
      card.toggleAttribute('data-hidden', concealed);
      card.toggleAttribute('data-red', !concealed && (suit === '♥' || suit === '♦'));
      if (concealed) card.setAttribute('aria-label', 'Kapalı kart');
      return card;
    }));
  }

  function mountCards(container, api) {
    const root = node('section', 'cp-game');
    const table = node('div', 'cp-table');
    const dealerLabel = node('h3');
    const dealerCards = node('div', 'cp-hand');
    const playerLabel = node('h3');
    const playerCards = node('div', 'cp-hand');
    const status = statusLine();
    let deck, dealer, player;
    let finished = false;
    let wins = 0;

    const draw = button('Kart çek', hit);
    const keep = button('Dur', stand);
    const replay = button('Yeni el', deal, 'cp-secondary');
    const actions = node('div', 'cp-actions');
    actions.append(draw, keep, replay);
    table.append(dealerLabel, dealerCards, playerLabel, playerCards);
    root.append(table, status, actions);
    container.append(root);

    function render(message) {
      dealerLabel.textContent = 'Rakip · ' + (finished ? total(dealer) : total(dealer.slice(0, 1)) + ' + ?');
      playerLabel.textContent = 'Sen · ' + total(player);
      renderHand(dealer, dealerCards, !finished);
      renderHand(player, playerCards);
      draw.disabled = keep.disabled = finished;
      replay.hidden = !finished;
      status.textContent = message;
    }

    function finish(message, won = false) {
      finished = true;
      if (won) api.score(++wins);
      render(message);
      replay.focus();
    }

    function hit() {
      if (finished) return;
      player.push(deck.pop());
      const points = total(player);
      if (points > 21) finish('21’i geçtin. Bu eli rakip aldı.');
      else if (points === 21) stand();
      else render('Bir kart daha çekebilir veya durabilirsin.');
    }

    function stand() {
      if (finished) return;
      while (total(dealer) < 17) dealer.push(deck.pop());
      const opponent = total(dealer);
      const points = total(player);
      if (opponent > 21 || points > opponent) finish('Bu eli kazandın!', true);
      else if (points === opponent) finish('Bu el berabere.');
      else finish('Bu eli rakip aldı.');
    }

    function deal() {
      deck = shuffledDeck();
      player = [deck.pop(), deck.pop()];
      dealer = [deck.pop(), deck.pop()];
      finished = false;
      render('21’i geçmeden rakibinden yüksek bir toplam yap.');
      if (total(player) === 21) stand();
    }

    api.score(0);
    deal();
    return () => root.remove();
  }

  const board = { width: 360, height: 304, floor: 261, lanes: 5, radius: 7, pegRadius: 5 };
  const pegs = Array.from({ length: 6 }, (_, row) =>
    Array.from({ length: row % 2 ? 6 : 5 }, (_, column) => ({
      x: (row % 2 ? 68 : 76) + column * 52,
      y: 62 + row * 29
    }))
  ).flat();

  const laneWidth = board.width / board.lanes;
  const ballStarts = Array.from({length: 37}, (_, index) => 18 + index * 9);
  const physicsStep = 1 / 120;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function newBall(position) {
    return { x: ballStarts[position], y: 20, vx: 0, vy: 10, age: 0 };
  }

  function advance(ball) {
    const { width, floor, radius, pegRadius } = board;
    ball.age += physicsStep;
    ball.vy += 910 * physicsStep;
    ball.x += ball.vx * physicsStep;
    ball.y += ball.vy * physicsStep;
    if (ball.x < radius || ball.x > width - radius) {
      ball.x = clamp(ball.x, radius, width - radius);
      ball.vx *= -.68;
    }

    const contact = radius + pegRadius;
    for (const peg of pegs) {
      const dx = ball.x - peg.x;
      const dy = ball.y - peg.y;
      const distance = Math.hypot(dx, dy);
      if (distance >= contact) continue;
      const nx = distance ? dx / distance : .1;
      const ny = distance ? dy / distance : -.99;
      ball.x = peg.x + nx * contact;
      ball.y = peg.y + ny * contact;
      const normalVelocity = ball.vx * nx + ball.vy * ny;
      if (normalVelocity < 0) {
        ball.vx -= 1.6 * normalVelocity * nx;
        ball.vy -= 1.6 * normalVelocity * ny;
        if (Math.abs(ball.vx) < 16) ball.vx += nx < 0 ? -32 : 32;
      }
    }
    if (ball.y + radius >= floor || ball.age >= 6) {
      return clamp(Math.floor(ball.x / laneWidth), 0, board.lanes - 1);
    }
    return null;
  }

  function mountBallPath(container, api) {
    const root = node('section', 'cp-game');
    const canvas = node('canvas');
    canvas.width = board.width;
    canvas.height = board.height;
    canvas.setAttribute('aria-label', 'Topun düşeceği beş bölmeli oyun alanı');
    const context = canvas.getContext('2d');
    const counter = node('div', 'cp-count');
    const status = statusLine();
    const controls = node('div', 'cp-aim');
    const aim = node('input');
    aim.type = 'range';
    aim.min = '0';
    aim.max = String(ballStarts.length - 1);
    aim.value = '18';
    aim.setAttribute('aria-label', 'Topun yatay konumu');
    const targets = [1, 3, 2];
    const maxAttempts = 9;
    let attempts = 0;
    let hits = 0;
    let ball = null;
    let finished = false;
    let frame = 0;
    let previousTime = 0;
    let accumulator = 0;

    const release = button('Topu bırak', drop);
    const restart = button('Tekrar oyna', reset, 'cp-secondary');
    restart.hidden = true;
    controls.append(aim, release, restart);
    root.append(counter, canvas, controls, status);
    container.append(root);
    aim.addEventListener('input', () => paint());

    function paint() {
      const { width, height, floor, radius, pegRadius } = board;
      context.clearRect(0, 0, width, height);
      context.fillStyle = '#15233a';
      context.fillRect(0, 0, width, height);
      for (const peg of pegs) {
        context.beginPath();
        context.arc(peg.x, peg.y, pegRadius, 0, Math.PI * 2);
        context.fillStyle = '#7a89b9';
        context.fill();
      }
      for (let lane = 0; lane < board.lanes; lane++) {
        const target = lane === targets[hits];
        context.fillStyle = target ? '#a9eeda' : '#303958';
        context.fillRect(lane * laneWidth + 2, floor, laneWidth - 4, height - floor - 3);
        context.fillStyle = target ? '#16273b' : '#e0eaff';
        context.font = target ? 'bold 14px system-ui' : 'bold 17px system-ui';
        context.textAlign = 'center';
        context.fillText(target ? 'Hedef ' + (lane + 1) : String(lane + 1), (lane + .5) * laneWidth, floor + 24);
      }
      if (finished) return;
      const point = ball || newBall(Number(aim.value));
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fillStyle = '#ffd893';
      context.fill();
    }

    function show(message) {
      counter.textContent = hits + ' / 3 hedef · ' + (maxAttempts - attempts) + ' top kaldı';
      status.textContent = message;
      aim.disabled = release.disabled = finished || Boolean(ball);
      restart.hidden = !finished;
      paint();
      if (finished) restart.focus();
    }

    function targetHint() {
      return 'Hedef ' + (targets[hits] + 1) + '. bölme. Konumu seç ve topu bırak.';
    }

    function reset() {
      attempts = hits = 0;
      finished = false;
      api.score(0);
      show(targetHint());
      aim.focus();
    }

    function land(lane) {
      ball = null;
      const hit = lane === targets[hits];
      if (hit) api.score(++hits);
      if (hits === targets.length) {
        finished = true;
        api.win?.();
        show('Üç hedefi de tutturdun!');
      } else if (attempts >= maxAttempts) {
        finished = true;
        show('Topların bitti. Bir tur daha deneyebilirsin.');
      } else {
        show((hit ? 'Hedefi tutturdun. ' : (lane + 1) + '. bölmeye düştü. ') + targetHint());
      }
    }

    function tick(time) {
      if (previousTime) accumulator += Math.min((time - previousTime) / 1000, .1);
      previousTime = time;
      while (accumulator >= physicsStep) {
        const lane = advance(ball);
        accumulator -= physicsStep;
        if (lane !== null) {
          land(lane);
          return;
        }
      }
      paint();
      frame = requestAnimationFrame(tick);
    }

    function drop() {
      if (finished || ball) return;
      attempts++;
      ball = newBall(Number(aim.value));
      previousTime = accumulator = 0;
      show('Top yolda…');
      frame = requestAnimationFrame(tick);
    }

    api.score(0);
    show(targetHint());
    return () => {
      cancelAnimationFrame(frame);
      root.remove();
    };
  }

  window.CardPhysicsGames = [
    { id: 'twenty-one', name: '21 Kart', description: '21’i geçmeden rakibinden yüksek bir toplam yap.', category: 'Zihin', controls: 'Kart çek veya dur. As, eline göre 1 ya da 11 sayılır.', mount: mountCards },
    { id: 'ball-path', name: 'Top Yolu', description: 'Topu engellerin arasından hedefe ulaştır.', category: 'Atari', controls: 'Sürgüyle topun konumunu ayarla. Dokuz top içinde üç hedefi tuttur.', mount: mountBallPath }
  ];
})();
