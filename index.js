// =========================
// DOM REFERENCES
// =========================

// WIN MODAL references
const winModal = document.getElementById("modalWin");
const winScoreEl = document.getElementById("winScore");
const winTimeEl = document.getElementById("winTime");
const winMovesEl = document.getElementById("winMoves");
const winCloseBtn = document.getElementById("winCloseBtn");
const modalOverlay = document.getElementById("modalOverlay");

const dashboardContainer = document.getElementById("dashboardContainer");
const gameContainer = document.getElementById("gameContainer");
const gameGrid = document.getElementById("gameGrid");

const startGameBtn = document.getElementById("startGameBtn");
const backToDashboardBtn = document.getElementById("backToDashboard");

const difficultyBtns = document.querySelectorAll(".difficulty-btn");
const displayGameMode = document.getElementById("displayGameMode");
const displayPlayerName = document.getElementById("displayPlayerName");

const gameMovesEl = document.getElementById("gameMoves");
const gameTimerEl = document.getElementById("gameTimer");

const totalGamesPlayedEl = document.getElementById("totalGamesPlayed");
const highestScoreValueEl = document.getElementById("highestScoreValue");
const bestScoreEasyEl = document.getElementById("bestScoreEasy");
const bestScoreMediumEl = document.getElementById("bestScoreMedium");
const bestScoreHardEl = document.getElementById("bestScoreHard");
const recentGamesSection = document.getElementById("recentGamesSection");

const hintShowAllBtn = document.getElementById("hintShowAll");
const hintHighlightPairBtn = document.getElementById("hintHighlightPair");
const hintAutoMatchBtn = document.getElementById("hintAutoMatch");


// EXTRA MODAL REFERENCES
const changeNameBtn = document.getElementById("changeNameBtn");
const howToPlayBtn = document.getElementById("howToPlayBtn");

const modalChangeName = document.getElementById("modalChangeName");
const modalGuide = document.getElementById("modalGuide");

const modalSaveNameBtn = document.getElementById("modalSaveNameBtn");
const modalPlayerNameInput = document.getElementById("modalPlayerNameInput");
const modalGuideCloseBtn = document.getElementById("modalGuideCloseBtn");

// =========================
// GLOBAL STATE
// =========================
let selectedMode = null; // "easy" | "medium" | "hard"
let totalPairs = 0;

let moves = 0;
let timerRunning = false;
let startTime = null;
let timerInterval = null;

let firstCard = null;
let secondCard = null;
let lockBoard = false;

let usedShowAll = false;
let usedHighlightPair = false;
let usedAutoMatch = false;

// =========================
// STORAGE KEYS
// =========================
const STORAGE_KEYS = {
  bestByMode: "mf_best_scores_by_mode",
  highestOverall: "mf_highest_overall_score",
  totalGames: "mf_total_games_played",
  recentGames: "mf_recent_games",
};

// =========================
// UTILITIES
// =========================
function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatTime(secondsTotal) {
  const m = Math.floor(secondsTotal / 60);
  const s = secondsTotal % 60;
  return `${m}:${pad2(s)}`;
}
function nowLocale() {
  return new Date().toLocaleString();
}
function capitalize(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}


function showLoading() {
  gameGrid.classList.add("loading-state");
  gameGrid.innerHTML = `
    <div class="loading">
      <span class="spinner"></span>
      <p>Loading</p>
    </div>
  `;
}



// =========================
// DASHBOARD RENDER
// =========================
function getBestScores() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.bestByMode) || "{}");
}
function setBestScores(data) {
  localStorage.setItem(STORAGE_KEYS.bestByMode, JSON.stringify(data));
}
function getHighestOverall() {
  return Number(localStorage.getItem(STORAGE_KEYS.highestOverall) || 0);
}
function setHighestOverall(score) {
  localStorage.setItem(STORAGE_KEYS.highestOverall, String(score));
}
function getTotalGamesPlayed() {
  return Number(localStorage.getItem(STORAGE_KEYS.totalGames) || 0);
}
function setTotalGamesPlayed(n) {
  localStorage.setItem(STORAGE_KEYS.totalGames, String(n));
}
function getRecentGames() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.recentGames) || "[]");
}
function pushRecentGame(entry) {
  const list = getRecentGames();
  list.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.recentGames, JSON.stringify(list.slice(0, 5)));
}

function renderDashboard() {
  totalGamesPlayedEl.textContent = getTotalGamesPlayed();
  highestScoreValueEl.textContent = getHighestOverall();

  const best = getBestScores();
  bestScoreEasyEl.textContent = best.easy ?? 0;
  bestScoreMediumEl.textContent = best.medium ?? 0;
  bestScoreHardEl.textContent = best.hard ?? 0;

  renderRecentGames();
}

function renderRecentGames() {
  const games = getRecentGames();
  recentGamesSection.innerHTML = `
    <h2>Recent Games</h2>
    ${games
      .map(
        (g) => `
      <div class="recent-game-row">
        <div class="recent-left">
          <span class="badge ${g.mode}">${capitalize(g.mode)}</span>
          <span class="date">${g.date}</span>
        </div>
        <div class="recent-right">
          <span class="stat">🏆 ${g.score}</span>
          <span class="stat">⏱ ${g.time}</span>
          <span class="stat">🧩 ${g.moves} Moves</span>
        </div>
      </div>
    `
      )
      .join("")}
  `;
}

// Initial render
renderDashboard();

// =========================
// DIFFICULTY SELECTION
// =========================
difficultyBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    difficultyBtns.forEach((b) => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedMode = btn.dataset.mode;
    displayGameMode.textContent = capitalize(selectedMode || "—");
  });
});

// =========================
// TIMER
// =========================
function startTimerOnce() {
  if (timerRunning) return;
  timerRunning = true;
  startTime = Date.now();
  timerInterval = setInterval(updateTimerDisplay, 1000);
  updateTimerDisplay();
}
function updateTimerDisplay() {
  if (!startTime) return;
  const elapsedMs = Date.now() - startTime;
  const seconds = Math.floor(elapsedMs / 1000);
  const minutes = Math.floor(seconds / 60);
  gameTimerEl.textContent = `${pad2(minutes)}:${pad2(seconds % 60)}`;
}
function getElapsedSeconds() {
  if (!startTime) return 0;
  return Math.floor((Date.now() - startTime) / 1000);
}
function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  timerRunning = false;
  startTime = null;
  gameTimerEl.textContent = "00:00";
}

// =========================
// MOVES
// =========================
function resetMoves() {
  moves = 0;
  gameMovesEl.textContent = "0";
}
function incMoves() {
  moves += 1;
  gameMovesEl.textContent = String(moves);
}

// =========================
// GAME NAVIGATION
// =========================
startGameBtn.addEventListener("click", () => {
  if (!selectedMode) {
    alert("Please select a difficulty mode first.");
    return;
  }
  dashboardContainer.classList.add("hidden");
  gameContainer.classList.remove("hidden");
  gameContainer.setAttribute("aria-hidden", "false");

  resetMoves();
  resetTimer();
  resetBoardState();
  resetHints();

  generateCards(selectedMode);
});

backToDashboardBtn.addEventListener("click", () => {
  returnToDashboard();
});

function returnToDashboard() {
  gameContainer.classList.add("hidden");
  gameContainer.setAttribute("aria-hidden", "true");
  dashboardContainer.classList.remove("hidden");

  gameGrid.innerHTML = "";
  resetMoves();
  resetTimer();
  resetBoardState();

  renderDashboard();
}

// =========================
// FETCH FOOD & DRINK EMOJIS
// =========================
async function fetchEmojis(limit = 20) {
  try {
    const res = await fetch(
      `https://emoji-api.com/categories/food-drink?access_key=a36663d76643ed055e77606d3bd93082280b3c8f`
    );
    const data = await res.json();

    return data.slice(0, limit).map(e => e.character);
  } catch (err) {
    console.error("Failed to fetch emojis", err);
    showErrorMessage("⚠️ Couldn’t load emojis. Using fallback set.");
    // fallback to static food list
    return ["🍎","🍌","🍇","🍓","🍒","🍍","🥝","🍑","🍉","🥥","🥕","🌽",
            "🥨","🍔","🍟","🍕","🍪","🍩","🍤","🍜"].slice(0, limit);
  }
}


function showErrorMessage(msg) {
  gameGrid.classList.add("loading-state");
  gameGrid.innerHTML = `
    <div class="loading">
      <p class="error-message" role="alert">${msg}</p>
    </div>
  `;
}




// =========================
// DECK GENERATION
// =========================
// Show loading centered in the grid
async function generateCards(mode) {
  showLoading();

  let columns = 4;
  if (mode === "easy") { totalPairs = 6; columns = 4; }
  else if (mode === "medium") { totalPairs = 8; columns = 4; }
  else if (mode === "hard") { totalPairs = 12; columns = 6; }

  const symbols = await fetchEmojis(totalPairs);
  const deck = shuffle([...symbols, ...symbols]);

  // Fade out any error message before showing cards
  const errorEl = gameGrid.querySelector(".error-message");
  if (errorEl) {
    errorEl.classList.add("fade-out");
    setTimeout(() => {
      gameGrid.classList.remove("loading-state");
      gameGrid.innerHTML = "";
      gameGrid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

      deck.forEach((symbol) => {
        const cardItem = document.createElement("div");
        cardItem.className = "card-item";
        cardItem.innerHTML = `
          <div class="card-inner" data-symbol="${symbol}">
            <div class="card-front">?</div>
            <div class="card-back">${symbol}</div>
          </div>
        `;
        gameGrid.appendChild(cardItem);
      });
    }, 1500); // wait for fade-out
  } else {
    // Normal flow if no error
    gameGrid.classList.remove("loading-state");
    gameGrid.innerHTML = "";
    gameGrid.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

    deck.forEach((symbol) => {
      const cardItem = document.createElement("div");
      cardItem.className = "card-item";
      cardItem.innerHTML = `
        <div class="card-inner" data-symbol="${symbol}">
          <div class="card-front">?</div>
          <div class="card-back">${symbol}</div>
        </div>
      `;
      gameGrid.appendChild(cardItem);
    });
  }
}





function shuffle(arr) {
  return arr
    .map((val) => ({ val, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ val }) => val);
}

// =========================
// BOARD / MATCH LOGIC
// =========================
function resetBoardState() {
  firstCard = null;
  secondCard = null;
  lockBoard = false;
}

function flipCard(el) {
  el.classList.add("flipped");
}
function unflipCard(el) {
  el.classList.remove("flipped");
}
function isMatch(a, b) {
  return a?.dataset.symbol === b?.dataset.symbol;
}
function allMatched() {
  const matchedCount = gameGrid.querySelectorAll(".card-inner.matched").length;
  return matchedCount === totalPairs * 2;
}

gameGrid.addEventListener("click", (e) => {
  const inner = e.target.closest(".card-inner");
  if (!inner || lockBoard) return;

  if (!timerRunning) startTimerOnce();

  if (inner.classList.contains("flipped") || inner.classList.contains("matched")) return;

  flipCard(inner);

  if (!firstCard) {
    firstCard = inner;
    return;
  }

  secondCard = inner;
  incMoves();
  lockBoard = true;

  if (isMatch(firstCard, secondCard)) {
    firstCard.classList.add("matched");
    secondCard.classList.add("matched");
    resetBoardState();

    if (allMatched()) {
      onWin();
    }
    return;
  }

  setTimeout(() => {
    unflipCard(firstCard);
    unflipCard(secondCard);
    resetBoardState();
  }, 700);
});

// =========================
// SCORING & WIN FLOW
// =========================
function baseScoreForMode(mode) {
  if (mode === "easy") return 6000;
  if (mode === "medium") return 8000;
  if (mode === "hard") return 10000;
  return 0;
}

function onWin() {
  clearInterval(timerInterval);
  timerRunning = false;

  const elapsedSeconds = getElapsedSeconds();
  const base = baseScoreForMode(selectedMode);
  const timeDeduction = elapsedSeconds * 2;
  const moveDeduction = moves * 10;
  const finalScore = Math.max(0, base - timeDeduction - moveDeduction);

  persistGameResult({
    mode: selectedMode,
    score: finalScore,
    timeSeconds: elapsedSeconds,
    moves,
    date: nowLocale(),
  });

  if (winModal) {
    winScoreEl.textContent = finalScore;
    winTimeEl.textContent = formatTime(elapsedSeconds);
    winMovesEl.textContent = moves;
    winModal.classList.remove("hidden");
    modalOverlay?.classList.remove("hidden");
  } else {
    returnToDashboard();
  }
}

function persistGameResult({ mode, score, timeSeconds, moves, date }) {
  const highest = getHighestOverall();
  if (score > highest) setHighestOverall(score);

  const best = getBestScores();
  const prevBest = best[mode] ?? 0;
  if (score > prevBest) {
    best[mode] = score;
    setBestScores(best);
  }

  const total = getTotalGamesPlayed() + 1;
  setTotalGamesPlayed(total);

  pushRecentGame({
    mode,
    score,
    time: formatTime(timeSeconds),
    moves,
    date,
  });
}

// =========================
// HINTS (one-time each)
// =========================
function resetHints() {
  usedShowAll = false;
  usedHighlightPair = false;
  usedAutoMatch = false;
}

hintShowAllBtn?.addEventListener("click", () => {
  if (usedShowAll) return;
  usedShowAll = true;

  if (!timerRunning) startTimerOnce();

  const inners = [...gameGrid.querySelectorAll(".card-inner")];
  const toFlipBack = [];

  inners.forEach((inner) => {
    if (!inner.classList.contains("matched") && !inner.classList.contains("flipped")) {
      flipCard(inner);
      toFlipBack.push(inner);
    }
  });

  setTimeout(() => {
    toFlipBack.forEach((inner) => unflipCard(inner));
  }, 2000);
});

hintHighlightPairBtn?.addEventListener("click", () => {
  if (usedHighlightPair) return;
  usedHighlightPair = true;

  if (!timerRunning) startTimerOnce();

  const candidates = [...gameGrid.querySelectorAll(".card-inner")].filter(
    (i) => !i.classList.contains("matched")
  );

  const map = new Map();
  for (const el of candidates) {
    const s = el.dataset.symbol;
    if (!map.has(s)) map.set(s, []);
    map.get(s).push(el);
  }

  let pair = null;
  for (const arr of map.values()) {
    if (arr.length >= 2) {
      pair = arr.slice(0, 2);
      break;
    }
  }
  if (!pair) return;

  pair.forEach((el) => el.classList.add("hint"));
  setTimeout(() => {
    pair.forEach((el) => el.classList.remove("hint"));
  }, 2000);
});

hintAutoMatchBtn?.addEventListener("click", () => {
  if (usedAutoMatch) return;
  usedAutoMatch = true;

  if (!timerRunning) startTimerOnce();

  const candidates = [...gameGrid.querySelectorAll(".card-inner")].filter(
    (i) => !i.classList.contains("matched")
  );

  const map = new Map();
  for (const el of candidates) {
    const s = el.dataset.symbol;
    if (!map.has(s)) map.set(s, []);
    map.get(s).push(el);
  }

  let pair = null;
  for (const arr of map.values()) {
    if (arr.length >= 2) {
      pair = arr.slice(0, 2);
      break;
    }
  }
  if (!pair) return;

  pair.forEach((el) => flipCard(el));
  pair.forEach((el) => el.classList.add("matched"));

  incMoves();

  if (allMatched()) {
    onWin();
  }
});

// =========================
// WIN MODAL CLOSE
// =========================
if (winCloseBtn) {
  winCloseBtn.addEventListener("click", () => {
    winModal.classList.add("hidden");
    modalOverlay?.classList.add("hidden");
    returnToDashboard();
  });
}

// =========================
// CHANGE NAME MODAL
// =========================
changeNameBtn?.addEventListener("click", () => {
  modalChangeName.classList.remove("hidden");
  modalOverlay.classList.remove("hidden");
});

modalSaveNameBtn?.addEventListener("click", () => {
  const newName = modalPlayerNameInput.value.trim();
  if (newName) {
    displayPlayerName.textContent = newName;
    document.getElementById("dashboardGreeting").textContent = `Welcome back, ${newName}!`;
  }

  // Hide Enter Name modal
  modalChangeName.classList.add("hidden");

  // Show Guide modal immediately
  modalGuide.classList.remove("hidden");
  modalOverlay.classList.remove("hidden");
});

// =========================
// GUIDE MODAL
// =========================
howToPlayBtn?.addEventListener("click", () => {
  modalGuide.classList.remove("hidden");
  modalOverlay.classList.remove("hidden");
});

modalGuideCloseBtn?.addEventListener("click", () => {
  modalGuide.classList.add("hidden");
  modalOverlay.classList.add("hidden");
});




const neonColors = [
  "#ff4fd8", "#00ffd5", "#ffe066",
  "#ff4f00", "#00ff00", "#00aaff", "#aa00ff"
];

let bg = document.querySelector(".background-layer");
if (!bg) {
  bg = document.createElement("div");
  bg.className = "background-layer";
  document.body.prepend(bg);
}

function createCube() {
  const cube = document.createElement("div");
  cube.classList.add("cube");

  const color = neonColors[Math.floor(Math.random() * neonColors.length)];
  cube.style.color = color;       // for box-shadow via currentColor
  cube.style.borderColor = color;

  cube.style.left = Math.floor(Math.random() * window.innerWidth) + "px";

  const duration = 3 + Math.random() * 5; // 3–8s
  cube.style.animationDuration = duration + "s";

  const size = 8 + Math.random() * 12; // 8–20px
  cube.style.width = size + "px";
  cube.style.height = size + "px";

  bg.appendChild(cube);
  setTimeout(() => cube.remove(), duration * 1000 + 100);
}

const spawnIntervalMs = 300;
setInterval(createCube, spawnIntervalMs);

window.addEventListener("DOMContentLoaded", () => {
  // Show Enter Player Name modal on first load
  modalChangeName.classList.remove("hidden");
  modalOverlay.classList.remove("hidden");
});

modalPlayerNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault(); // prevent form submission or accidental reload
    modalSaveNameBtn.click(); // trigger the same save logic
  }
});
