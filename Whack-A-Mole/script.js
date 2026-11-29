/* ==========================================================================
   Chef Whack! - Logika Utama Permainan (Tanpa Audio Eksternal/Web Audio)
   Mendeteksi halaman aktif lewat atribut data-page pada <body>.
   ========================================================================== */
'use strict';

// Daftar aset gambar lokal (case-sensitive)
const ASSETS = {
  dish: 'Asset/02_dish_2.png',
  heart: 'Asset/image.png',
  foods: [
    { name: 'Bacon', src: 'Asset/13_bacon.png' },
    { name: 'Burger', src: 'Asset/15_burger.png' },
    { name: 'Burrito', src: 'Asset/18_burrito.png' }
  ]
};

const STORAGE_KEYS = {
  ACTIVE_USER: 'chef_active_user',
  LEADERBOARD: 'chef_leaderboard'
};

// Konfigurasi 3 level kesulitan (jumlah piring, durasi muncul, jeda, peluang gosong)
const LEVEL_CONFIG = {
  Easy:   { slots: 2, gridClass: 'grid-easy',   badgeClass: 'level-easy',   duration: 1800, minDelay: 1050, maxDelay: 1550, burntChance: 0.30 },
  Medium: { slots: 4, gridClass: 'grid-medium', badgeClass: 'level-medium', duration: 1200, minDelay: 720,  maxDelay: 1120, burntChance: 0.40 },
  Hard:   { slots: 6, gridClass: 'grid-hard',   badgeClass: 'level-hard',   duration: 850,  minDelay: 480,  maxDelay: 780,  burntChance: 0.50 }
};

const GAME_SECONDS = 45;
const MAX_LIVES = 3;

/* --- Utilitas LocalStorage --- */
function getActiveUser() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVE_USER));
    if (!data || typeof data.username !== 'string' || !data.username.trim()) return null;
    return { username: data.username.trim(), level: LEVEL_CONFIG[data.level] ? data.level : 'Easy' };
  } catch {
    return null;
  }
}

function getLeaderboard() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEYS.LEADERBOARD));
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

// Menyimpan skor akhir pemain ke localStorage (chef_leaderboard)
function saveToLeaderboard(entry) {
  const list = getLeaderboard();
  list.push({ ...entry, timestamp: Date.now() });
  localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(list));
}

function randomBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/* --- 1. Halaman Login (index.html) --- */
function initLoginPage() {
  const form = document.getElementById('login-form');
  const usernameEl = document.getElementById('username');
  const passwordEl = document.getElementById('password');
  const levelEl = document.getElementById('level');
  const errorEl = document.getElementById('login-error');
  if (!form) return;

  const saved = getActiveUser();
  if (saved) {
    usernameEl.value = saved.username;
    levelEl.value = saved.level;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = usernameEl.value.trim();
    const password = passwordEl.value.trim();
    const level = LEVEL_CONFIG[levelEl.value] ? levelEl.value : 'Easy';

    if (!username || !password) {
      errorEl.textContent = !username ? 'Username wajib diisi!' : 'Password wajib diisi!';
      errorEl.classList.remove('hidden');
      (!username ? usernameEl : passwordEl).focus();
      return;
    }

    errorEl.classList.add('hidden');
    localStorage.setItem(STORAGE_KEYS.ACTIVE_USER, JSON.stringify({ username, level }));
    window.location.href = 'game.html';
  });
}

/* --- 2. Halaman Game (game.html) --- */
function initGamePage() {
  const activeUser = getActiveUser();
  if (!activeUser) {
    window.location.replace('index.html');
    return;
  }

  const config = LEVEL_CONFIG[activeUser.level];
  const el = {
    username: document.getElementById('hud-username'),
    level: document.getElementById('hud-level'),
    lives: document.getElementById('hud-lives'),
    timer: document.getElementById('hud-timer'),
    score: document.getElementById('hud-score'),
    grid: document.getElementById('game-grid'),
    modal: document.getElementById('result-modal'),
    modalBadge: document.getElementById('modal-badge'),
    modalTitle: document.getElementById('modal-title'),
    modalSub: document.getElementById('modal-subtitle'),
    modalScore: document.getElementById('modal-score'),
    modalUser: document.getElementById('modal-username'),
    modalLevel: document.getElementById('modal-level'),
    modalLives: document.getElementById('modal-lives'),
    playAgain: document.getElementById('btn-play-again')
  };

  const state = {
    score: 0, lives: MAX_LIVES, timeLeft: GAME_SECONDS,
    isPlaying: false, saved: false, timerId: null, spawnId: null, slots: []
  };

  el.username.textContent = activeUser.username;
  el.level.textContent = activeUser.level;
  el.level.className = `level-badge ${config.badgeClass}`;

  buildGrid();
  startGame();
  el.playAgain.addEventListener('click', startGame);

  // Membuat slot piring (Asset/02_dish_2.png) dan tombol makanan tanpa teks/efek tambahan
  function buildGrid() {
    el.grid.innerHTML = '';
    el.grid.className = `game-grid ${config.gridClass}`;
    state.slots = [];

    for (let i = 0; i < config.slots; i++) {
      const slotEl = document.createElement('div');
      slotEl.className = 'plate-slot';

      const foodBtn = document.createElement('button');
      foodBtn.type = 'button';
      foodBtn.className = 'food-item';
      foodBtn.setAttribute('aria-label', 'Ketuk hidangan');

      const foodImg = document.createElement('img');
      foodImg.className = 'food-img pixel-art';
      foodBtn.appendChild(foodImg);

      const dishImg = document.createElement('img');
      dishImg.src = ASSETS.dish;
      dishImg.alt = 'Piring';
      dishImg.className = 'dish-img pixel-art';

      slotEl.append(foodBtn, dishImg);
      el.grid.appendChild(slotEl);

      const slot = { slotEl, foodImg, active: false, clicked: false, isBurnt: false, hideId: null };
      foodBtn.addEventListener('click', () => onFoodClick(slot));
      state.slots.push(slot);
    }
  }

  function startGame() {
    clearTimers();
    el.modal.classList.add('hidden');
    Object.assign(state, { score: 0, lives: MAX_LIVES, timeLeft: GAME_SECONDS, isPlaying: true, saved: false });
    state.slots.forEach(hideFood);
    renderHUD();

    state.timerId = setInterval(() => {
      if (!state.isPlaying) return;
      state.timeLeft = Math.max(0, state.timeLeft - 1);
      renderHUD();
      if (state.timeLeft === 0 && state.lives > 0) endGame('finish');
    }, 1000);

    scheduleSpawn(350);
  }

  // Render HUD: 3 ikon hati Minecraft (Asset/image.png), timer, dan skor
  function renderHUD() {
    el.score.textContent = state.score;
    el.timer.textContent = `${state.timeLeft}s`;
    el.timer.classList.toggle('timer-urgent', state.timeLeft <= 10);

    el.lives.innerHTML = '';
    for (let i = 0; i < MAX_LIVES; i++) {
      const lost = i >= state.lives;
      const heart = document.createElement('img');
      heart.src = ASSETS.heart;
      heart.alt = lost ? 'Darah kosong' : 'Darah penuh';
      heart.className = `heart-img pixel-art${lost ? ' heart-lost' : ''}${state.lives === 1 && !lost ? ' heart-low' : ''}`;
      el.lives.appendChild(heart);
    }
  }

  function scheduleSpawn(customDelay) {
    if (!state.isPlaying) return;
    const delay = customDelay ?? randomBetween(config.minDelay, config.maxDelay);
    state.spawnId = setTimeout(() => {
      if (!state.isPlaying) return;
      spawnFood();
      scheduleSpawn();
    }, delay);
  }

  // Memunculkan makanan matang/gosong (hanya saturasi & warna gelap untuk gosong)
  function spawnFood() {
    const idle = state.slots.filter((s) => !s.active);
    if (!idle.length) return;

    const slot = idle[Math.floor(Math.random() * idle.length)];
    const food = ASSETS.foods[Math.floor(Math.random() * ASSETS.foods.length)];
    slot.active = true;
    slot.clicked = false;
    slot.isBurnt = Math.random() < config.burntChance;

    slot.foodImg.src = food.src;
    slot.foodImg.alt = food.name;
    slot.foodImg.classList.toggle('food-burnt', slot.isBurnt);
    slot.slotEl.classList.add('is-active');

    slot.hideId = setTimeout(() => hideFood(slot), config.duration);
  }

  function onFoodClick(slot) {
    if (!state.isPlaying || !slot.active || slot.clicked) return;
    slot.clicked = true; // Kunci klik agar double-click tidak dihitung dua kali

    if (slot.isBurnt) {
      state.lives = Math.max(0, state.lives - 1);
      slot.slotEl.classList.remove('shake');
      void slot.slotEl.offsetWidth;
      slot.slotEl.classList.add('shake');
      setTimeout(() => slot.slotEl.classList.remove('shake'), 420);
      showFeedback(slot.slotEl, '-1 Darah', 'minus');
      hideFood(slot);
      renderHUD();
      if (state.lives <= 0) endGame('gameover');
    } else {
      state.score += 10;
      showFeedback(slot.slotEl, '+10', 'plus');
      hideFood(slot);
      renderHUD();
    }
  }

  function hideFood(slot) {
    clearTimeout(slot.hideId);
    slot.hideId = null;
    slot.active = false;
    slot.clicked = false;
    slot.slotEl.classList.remove('is-active');
  }

  function showFeedback(slotEl, text, type) {
    const span = document.createElement('span');
    span.className = `float-feedback ${type}`;
    span.textContent = text;
    slotEl.appendChild(span);
    setTimeout(() => span.remove(), 700);
  }

  function clearTimers() {
    clearInterval(state.timerId);
    clearTimeout(state.spawnId);
    state.timerId = state.spawnId = null;
    state.slots.forEach((s) => clearTimeout(s.hideId));
  }

  function endGame(status) {
    if (!state.isPlaying) return;
    state.isPlaying = false;
    clearTimers();
    state.slots.forEach(hideFood);

    const isOver = status === 'gameover';
    if (!state.saved) {
      state.saved = true;
      saveToLeaderboard({ username: activeUser.username, level: activeUser.level, score: state.score });
    }

    el.modalBadge.textContent = isOver ? '🔥' : '🎉';
    el.modalBadge.classList.toggle('is-gameover', isOver);
    el.modalTitle.textContent = isOver ? 'Game Over!' : 'Finish!';
    el.modalTitle.classList.toggle('is-gameover', isOver);
    el.modalSub.textContent = isOver
      ? 'Waduh! 3 darahmu habis sebelum waktu selesai.'
      : 'Waktu habis! Hidangan dapur berhasil diselamatkan.';
    el.modalScore.textContent = state.score;
    el.modalUser.textContent = activeUser.username;
    el.modalLevel.textContent = activeUser.level;
    el.modalLives.textContent = `${state.lives}/${MAX_LIVES}`;
    el.modal.classList.remove('hidden');
  }
}

/* --- 3. Halaman Leaderboard (leaderboard.html) --- */
function initLeaderboardPage() {
  const activeUser = getActiveUser();
  const tbody = document.getElementById('leaderboard-body');
  const emptyEl = document.getElementById('leaderboard-empty');
  const tableEl = document.querySelector('.leaderboard-table');
  const backBtn = document.getElementById('btn-back-game');
  const pillEl = document.getElementById('active-user-pill');
  if (!tbody) return;

  if (activeUser) {
    backBtn?.classList.remove('hidden');
    if (pillEl) {
      pillEl.textContent = `Chef Aktif: ${activeUser.username} (${activeUser.level})`;
      pillEl.classList.remove('hidden');
    }
  }

  const entries = getLeaderboard().sort((a, b) => (b.score - a.score) || ((b.timestamp || 0) - (a.timestamp || 0)));
  tbody.innerHTML = '';
  tableEl?.classList.toggle('hidden', entries.length === 0);
  emptyEl?.classList.toggle('hidden', entries.length > 0);

  const medals = ['🥇', '🥈', '🥉'];
  entries.forEach((entry, idx) => {
    const tr = document.createElement('tr');
    const isMe = activeUser && entry.username?.trim().toLowerCase() === activeUser.username.toLowerCase();
    if (isMe) tr.classList.add('row-active');

    const rankTd = document.createElement('td');
    rankTd.className = 'rank-cell';
    rankTd.textContent = idx < 3 ? `${medals[idx]} #${idx + 1}` : `#${idx + 1}`;

    const userTd = document.createElement('td');
    const wrap = document.createElement('div');
    wrap.className = 'player-name-cell';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = entry.username || 'Anonim';
    wrap.appendChild(nameSpan);
    if (isMe) {
      const tag = document.createElement('span');
      tag.className = 'you-tag';
      tag.textContent = 'Anda';
      wrap.appendChild(tag);
    }
    userTd.appendChild(wrap);

    const lvlKey = LEVEL_CONFIG[entry.level] ? entry.level : 'Easy';
    const lvlTd = document.createElement('td');
    const lvlSpan = document.createElement('span');
    lvlSpan.className = `level-badge ${LEVEL_CONFIG[lvlKey].badgeClass}`;
    lvlSpan.textContent = lvlKey;
    lvlTd.appendChild(lvlSpan);

    const scoreTd = document.createElement('td');
    scoreTd.className = 'score-cell';
    scoreTd.textContent = Number(entry.score) || 0;

    tr.append(rankTd, userTd, lvlTd, scoreTd);
    tbody.appendChild(tr);
  });
}

/* --- Router Halaman --- */
document.addEventListener('DOMContentLoaded', () => {
  const page = document.body.dataset.page;
  if (page === 'login') initLoginPage();
  else if (page === 'game') initGamePage();
  else if (page === 'leaderboard') initLeaderboardPage();
});
