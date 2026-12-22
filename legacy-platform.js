const legacyGames = [...window.ExtraGames, ...window.ArcadeGames, ...window.PuzzleGames, ...window.MorePuzzles, ...window.MoreArcade, ...window.CardPhysicsGames];

(() => {
  const byId = id => document.getElementById(id);
  const dialog = byId('game');
  const surface = byId('gameSurface');
  const modes = byId('modes');
  const restart = byId('restart');
  const score = byId('score');
  const rewards = window.OyunRewards;
  let active, cleanup, count = 1, session = 0;
  function button(label, action) {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.onclick = action;
    return node;
  }
  function stop() {
    session++;
    if (cleanup) cleanup();
    cleanup = undefined;
    surface.replaceChildren();
  }
  function start(players) {
    stop();
    count = players;
    const token = session;
    const local = window.LocalMultiplayer?.[active.id];
    score.textContent = players === 1 ? 'Puan: 0' : '';
    restart.hidden = false;
    const api = {
      score(points) {
        if (token === session && players === 1) score.textContent = 'Puan: ' + points;
      },
      win() {
        if (token === session) rewards?.awardWin(active.id, Symbol('win'));
      },
      end() {}
    };
    surface.dataset.game = active.id;
    byId('gameHelp').textContent = players > 1
      ? local.controls || 'Aynı cihazı paylaşarak oynayın.'
      : active.controls || active.description;
    cleanup = (players > 1 ? local.mount(surface, api, players) : active.mount(surface, api)) || undefined;
  }
  function open(game) {
    active = game;
    byId('gameName').textContent = game.name;
    const local = window.LocalMultiplayer?.[game.id];
    modes.replaceChildren();
    dialog.showModal();
    if (!local) {
      start(1);
      return;
    }
    restart.hidden = true;
    score.textContent = '';
    byId('gameHelp').textContent = 'Kaç kişi oynayacak?';
    for (const players of [1, ...local.counts]) {
      modes.append(button(players + ' kişi', () => start(players)));
    }
  }
  dialog.addEventListener('close', stop);
  restart.onclick = () => start(count);
  for (const game of legacyGames) {
    const tile = document.createElement('article');
    const heading = document.createElement('h3');
    heading.textContent = game.name;
    const description = document.createElement('p');
    description.textContent = game.description;
    tile.append(heading, description, button('Oyna', () => open(game)));
    byId('games').append(tile);
  }
  if (!rewards) return;
  function renderShop() {
    byId('balance').textContent = rewards.balance() + ' jeton';
    byId('shop').replaceChildren(...rewards.catalog.map(skin => {
      const owned = rewards.owned().includes(skin.id);
      const equipped = rewards.selected() === skin.id;
      const label = equipped ? 'Kullanılıyor' : owned ? 'Kullan' : skin.price + ' jeton';
      const item = button(skin.name + ' · ' + label, () => {
        if (owned) rewards.equip(skin.id);
        else rewards.buy(skin.id);
      });
      item.disabled = equipped || (!owned && rewards.balance() < skin.price);
      return item;
    }));
  }
  rewards.subscribe(renderShop);
  renderShop();
})();
