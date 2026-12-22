(() => {
  'use strict';

  const storageKey = 'oyun-kutusu-rewards';
  const winReward = 12;
  const catalog = [
    {
      id: 'classic',
      name: 'Klasik',
      description: 'Grafit ve limon yeşili.',
      price: 0,
      colors: ['#eaf3d7', '#a6d14f', '#405725']
    },
    {
      id: 'lagoon',
      name: 'Deniz Kıyısı',
      description: 'Turkuaz ve deniz mavisi.',
      price: 24,
      colors: ['#e4fcf6', '#49bcae', '#07687d']
    },
    {
      id: 'sunset',
      name: 'Gün Batımı',
      description: 'Şeftali ve gün batımı pembesi.',
      price: 48,
      colors: ['#fff1de', '#ff9b73', '#ae3b70']
    },
    {
      id: 'midnight',
      name: 'Yıldızlı Gece',
      description: 'Lacivert ve yıldız sarısı.',
      price: 72,
      colors: ['#e7edff', '#6076c3', '#f0cf71']
    }
  ].map(theme => Object.freeze({ ...theme, colors: Object.freeze(theme.colors) }));
  Object.freeze(catalog);

  const themesById = new Map(catalog.map(theme => [theme.id, theme]));
  const listeners = new Set();
  const awardedTokens = new Map();
  const defaultState = () => ({ balance: 0, owned: ['classic'], selected: 'classic' });

  function parseState(raw) {
    let saved;
    try { saved = JSON.parse(raw); } catch { return defaultState(); }
    if (!saved || typeof saved !== 'object') return defaultState();

    const unlocked = Array.isArray(saved.owned) ? saved.owned.filter(id => themesById.has(id)) : [];
    const owned = [...new Set(['classic', ...unlocked])];
    return {
      balance: Number.isSafeInteger(saved.balance) ? Math.max(0, saved.balance) : 0,
      owned,
      selected: owned.includes(saved.selected) ? saved.selected : 'classic'
    };
  }

  function loadState(fallback) {
    try { return parseState(window.localStorage.getItem(storageKey)); }
    catch { return fallback; }
  }

  let state = loadState(defaultState());
  let canPersist = true;
  function refreshState() {
    if (canPersist) state = loadState(state);
  }
  function updateSkin() {
    document.documentElement.dataset.skin = state.selected;
  }
  function publish() {
    updateSkin();
    for (const listener of listeners) listener();
  }
  function save(nextState) {
    state = nextState;
    if (canPersist) {
      try { window.localStorage.setItem(storageKey, JSON.stringify(nextState)); }
      catch { canPersist = false; }
    }
    publish();
  }

  function awardWin(gameId, sessionToken) {
    if (typeof gameId !== 'string' || !gameId || sessionToken == null) return 0;
    if (!awardedTokens.has(gameId)) awardedTokens.set(gameId, new Set());
    const tokens = awardedTokens.get(gameId);
    if (tokens.has(sessionToken)) return 0;
    tokens.add(sessionToken);
    refreshState();
    const balance = Math.min(Number.MAX_SAFE_INTEGER, state.balance + winReward);
    const awarded = balance - state.balance;
    if (awarded > 0) save({ ...state, balance });
    return awarded;
  }

  function buy(id) {
    refreshState();
    const theme = themesById.get(id);
    if (!theme || state.owned.includes(id) || state.balance < theme.price) return false;
    save({
      balance: state.balance - theme.price,
      owned: [...state.owned, id],
      selected: id
    });
    return true;
  }

  function equip(id) {
    refreshState();
    if (!state.owned.includes(id)) return false;
    if (state.selected !== id) save({ ...state, selected: id });
    return true;
  }

  window.addEventListener('storage', event => {
    if (!canPersist || (event.key !== storageKey && event.key !== null)) return;
    state = parseState(event.newValue);
    publish();
  });

  window.OyunRewards = Object.freeze({
    catalog,
    winReward,
    balance: () => state.balance,
    owned: () => [...state.owned],
    selected: () => state.selected,
    awardWin,
    buy,
    equip,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  });
  updateSkin();
})();
