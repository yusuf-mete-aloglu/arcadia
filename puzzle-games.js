(() => {
  "use strict";

  const styles = `
    .puzzle-game {
      --puzzle-ink: #f4f2ff;
      --puzzle-muted: #c1bbd9;
      --puzzle-accent: #baf0c5;
      display: grid;
      justify-items: center;
      gap: 14px;
      width: min(100%, 440px);
      margin: auto;
      color: var(--puzzle-ink);
      color-scheme: dark;
    }
    .puzzle-game .puzzle-status {
      margin: 0;
      min-height: 2.6em;
      display: grid;
      place-items: center;
      line-height: 1.35;
      text-align: center;
      color: var(--puzzle-muted);
      font-weight: 650;
      font-size: .9rem;
    }
    .puzzle-game .puzzle-grid {
      display: grid;
      width: 100%;
      gap: 7px;
      grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    }
    .puzzle-game .puzzle-cell, .puzzle-game .puzzle-toggle {
      background: #222039;
      color: var(--puzzle-ink);
      border: 1px solid #484265;
      border-radius: 10px;
      padding: 0;
      font: inherit;
      font-weight: 800;
      appearance: none;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    .puzzle-game .puzzle-cell {
      aspect-ratio: 1;
      display: grid;
      place-items: center;
      min-width: 0;
      font-size: clamp(1rem, 5vw, 2.2rem);
      line-height: 1;
    }
    .puzzle-game .puzzle-cell:focus-visible,
    .puzzle-game .puzzle-toggle:focus-visible {
      outline: 2px solid #e5d2ff;
      outline-offset: 2px;
      z-index: 1;
    }
    .puzzle-game .puzzle-cell:enabled:hover,
    .puzzle-game .puzzle-toggle:hover { border-color: #ba9cff; }
    .puzzle-game .puzzle-cell:disabled { cursor: default; opacity: 1; }
    .puzzle-game .puzzle-cell[data-state="open"] { background: #3b2e5c; }
    .puzzle-game .puzzle-cell[data-state="match"] {
      background: #163d36;
      border-color: #427967;
      color: var(--puzzle-accent);
    }
    .puzzle-game .puzzle-cell[data-state="hidden"] { color: #ba9cff; }
    .puzzle-game .puzzle-cell[data-mark="O"] { color: #ffc18b; }
    .puzzle-game .puzzle-cell[data-mark="X"] { color: #baf0c5; }
    .puzzle-game .puzzle-grid.puzzle-tic { max-width: 320px; }
    .puzzle-game .puzzle-tic .puzzle-cell { font-size: clamp(2rem, 10vw, 4rem); }
    .puzzle-game .puzzle-grid.puzzle-mines { gap: 3px; }
    .puzzle-game .puzzle-mines .puzzle-cell {
      border-radius: 5px;
      font-size: clamp(.78rem, 3.5vw, 1.25rem);
    }
    .puzzle-game .puzzle-cell[data-state="safe"] { background: #151528; }
    .puzzle-game .puzzle-cell[data-state="mine"] {
      background: #6f304c;
      color: #ffdee9;
    }
    .puzzle-game .puzzle-cell[data-state="flag"] { color: #ffe38f; }
    .puzzle-game .puzzle-toggle { padding: 8px 12px; font-size: .85rem; }
    .puzzle-game .puzzle-toggle[aria-pressed="true"] {
      background: #513d68;
      border-color: #ba9cff;
    }
  `;

  function makeBoard(container, columns, cellCount, variant) {
    const root = document.createElement("section");
    root.className = "puzzle-game";
    const sheet = document.createElement("style");
    sheet.textContent = styles;
    const status = document.createElement("p");
    status.className = "puzzle-status";
    status.setAttribute("role", "status");
    const grid = document.createElement("div");
    grid.className = "puzzle-grid " + variant;
    grid.style.setProperty("--columns", columns);
    const cells = Array.from({ length: cellCount }, () => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "puzzle-cell";
      grid.append(cell);
      return cell;
    });
    root.append(sheet, status, grid);
    container.append(root);
    return { root, status, cells, grid };
  }

  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }

  function memory(container, api) {
    const icons = [
      ["☀", "Güneş"], ["☾", "Ay"], ["★", "Yıldız"], ["✿", "Çiçek"],
      ["♫", "Nota"], ["◆", "Elmas"], ["☁", "Bulut"], ["⚡", "Şimşek"]
    ];
    const deck = shuffle([...icons, ...icons]);
    const { root, status, cells } = makeBoard(container, 4, deck.length, "puzzle-memory");
    let first = null;
    let pairs = 0;
    let tries = 0;
    let timer = null;
    status.textContent = "Aynı simgeyi taşıyan iki kartı bul.";

    function show(index, state) {
      const cell = cells[index];
      const [symbol, label] = deck[index];
      cell.dataset.state = state;
      cell.textContent = state === "hidden" ? "?" : symbol;
      const name = state === "hidden" ? "kapalı" : label;
      cell.setAttribute("aria-label", `Kart ${index + 1}, ${name}`);
      cell.disabled = state === "match";
    }

    cells.forEach((cell, index) => {
      show(index, "hidden");
      cell.onclick = () => {
        if (timer !== null || index === first) return;
        show(index, "open");
        if (first === null) {
          first = index;
          return;
        }

        tries++;
        const previous = first;
        first = null;
        if (deck[index] === deck[previous]) {
          show(index, "match");
          show(previous, "match");
          pairs++;
          api.score(pairs === icons.length ? 100 + Math.max(0, 32 - tries) : pairs * 10);
          if (pairs === icons.length) api.win?.();
          status.textContent = pairs === icons.length
            ? `Kazandın! Tüm çiftleri ${tries} denemede buldun.`
            : `${pairs} / ${icons.length} çift bulundu · ${tries} deneme`;
        } else {
          status.textContent = `${pairs} / ${icons.length} çift bulundu · ${tries} deneme`;
          timer = setTimeout(() => {
            show(index, "hidden");
            show(previous, "hidden");
            timer = null;
          }, 650);
        }
      };
    });

    return () => {
      clearTimeout(timer);
      root.remove();
    };
  }

  const winningLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  function winningLine(board, mark) {
    return winningLines.find(line => line.every(index => board[index] === mark));
  }

  function ticTacToe(container, api) {
    const { root, status, cells } = makeBoard(container, 3, 9, "puzzle-tic");
    const board = Array(9).fill("");
    let timer = null;
    let result = "";
    let matched = [];

    function render() {
      cells.forEach((cell, index) => {
        cell.textContent = board[index];
        cell.dataset.mark = board[index];
        cell.dataset.state = matched.includes(index) ? "match" : "";
        cell.disabled = Boolean(result || board[index] || timer !== null);
        cell.setAttribute("aria-label", `Kare ${index + 1}, ${board[index] || "boş"}`);
      });
      const messages = {
        X: "Kazandın! Üç X'i hizaladın.",
        O: "Bilgisayar kazandı.",
        draw: "Berabere!",
      };
      status.textContent = messages[result] || (timer !== null ? "Bilgisayar oynuyor…" : "Sıra sende. Bir kareye X koy.");
    }

    function place(index, mark) {
      board[index] = mark;
      matched = winningLine(board, mark) || [];
      if (matched.length) {
        result = mark;
        if (mark === "X") {
          api.score(100);
          api.win?.();
        }
      } else if (board.every(Boolean)) {
        result = "draw";
        api.score(25);
      }
    }

    function computerMove() {
      timer = null;
      const empty = board.flatMap((mark, index) => mark ? [] : [index]);
      const immediateWin = mark => empty.find(index => {
        const trial = board.slice();
        trial[index] = mark;
        return winningLine(trial, mark);
      });
      const choice = immediateWin("O") ?? immediateWin("X");
      const random = empty[Math.floor(Math.random() * empty.length)];
      place(choice ?? random, "O");
      render();
    }

    cells.forEach((cell, index) => {
      cell.onclick = () => {
        if (result || timer !== null || board[index]) return;
        place(index, "X");
        if (!result) timer = setTimeout(computerMove, 280);
        render();
      };
    });
    render();

    return () => {
      clearTimeout(timer);
      root.remove();
    };
  }

  function minesweeper(container, api) {
    const size = 8;
    const mineCount = 10;
    const cellCount = size * size;
    const { root, status, cells, grid } = makeBoard(container, size, cellCount, "puzzle-mines");
    const mines = new Set();
    const open = new Set();
    const flags = new Set();
    const toggle = document.createElement("button");
    toggle.className = "puzzle-toggle";
    toggle.type = "button";
    toggle.textContent = "⚑ Bayrak modu";
    toggle.setAttribute("aria-pressed", "false");
    root.insertBefore(toggle, grid);
    let placed = false;
    let flagMode = false;
    let result = "";

    function neighbors(index) {
      const row = Math.floor(index / size);
      const column = index % size;
      const adjacent = [];
      for (let y = Math.max(0, row - 1); y <= Math.min(size - 1, row + 1); y++) {
        for (let x = Math.max(0, column - 1); x <= Math.min(size - 1, column + 1); x++) {
          const other = y * size + x;
          if (other !== index) adjacent.push(other);
        }
      }
      return adjacent;
    }

    function placeMines(first) {
      const safe = new Set([first, ...neighbors(first)]);
      const choices = Array.from(cells.keys()).filter(index => !safe.has(index));
      shuffle(choices).slice(0, mineCount).forEach(index => mines.add(index));
      placed = true;
    }

    function nearbyMines(index) {
      return neighbors(index).filter(other => mines.has(other)).length;
    }

    function render() {
      status.textContent = result || `${mineCount - flags.size} bayrak kaldı · Güvenli kareleri aç.`;
      cells.forEach((cell, index) => {
        let state = "covered";
        let symbol = "";
        let description = "kapalı";
        if (result && mines.has(index)) {
          state = "mine";
          symbol = "✹";
          description = "mayın";
        } else if (open.has(index)) {
          state = "safe";
          const count = nearbyMines(index);
          symbol = count ? String(count) : "";
          description = count ? `yakında ${count} mayın` : "boş";
        } else if (flags.has(index)) {
          state = "flag";
          symbol = "⚑";
          description = "bayraklı";
        }
        cell.textContent = symbol;
        cell.dataset.state = state;
        cell.disabled = Boolean(result) || open.has(index);
        cell.setAttribute("aria-label", `Satır ${Math.floor(index / size) + 1}, sütun ${index % size + 1}, ${description}`);
      });
    }

    function flag(index) {
      if (open.has(index) || result) return;
      if (flags.has(index)) flags.delete(index);
      else if (flags.size < mineCount) flags.add(index);
      render();
    }

    function reveal(index) {
      if (flags.has(index) || open.has(index) || result) return;
      if (!placed) placeMines(index);
      if (mines.has(index)) {
        result = "Mayına bastın! Yeniden deneyebilirsin.";
        render();
        return;
      }
      const pending = [index];
      while (pending.length) {
        const next = pending.pop();
        if (open.has(next) || flags.has(next)) continue;
        open.add(next);
        if (!nearbyMines(next)) pending.push(...neighbors(next));
      }
      if (open.size === cellCount - mineCount) {
        result = "Kazandın! Tüm güvenli kareleri açtın.";
        api.win?.();
      }
      api.score(open.size);
      render();
    }

    toggle.onclick = () => {
      flagMode = !flagMode;
      toggle.setAttribute("aria-pressed", String(flagMode));
    };
    cells.forEach((cell, index) => {
      cell.onclick = () => {
        if (flagMode) flag(index);
        else reveal(index);
      };
      cell.oncontextmenu = event => {
        event.preventDefault();
        flag(index);
      };
    });
    render();

    return () => root.remove();
  }

  window.PuzzleGames = [
    { id: "memory", name: "Hafıza Kartları", description: "Kartları çevir ve aynı simgeleri eşleştir.", icon: "♣", category: "Bulmaca", mount: memory },
    { id: "tic-tac-toe", name: "XOX", description: "Bilgisayara karşı üç X'i sıraya diz.", icon: "×", category: "Bulmaca", mount: ticTacToe },
    { id: "minesweeper", name: "Mayın Tarlası", description: "Bayraklarla mayınları işaretle ve güvenli kareleri aç.", icon: "⚑", category: "Bulmaca", mount: minesweeper }
  ];
})();
