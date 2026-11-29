/* ==========================================================================
   Chef Whack! — Logika Aplikasi & Permainan Terpusat
   Mendeteksi halaman aktif melalui atribut data-page pada elemen <body>.
   ========================================================================== */

/**
 * Kunci penyimpanan localStorage yang digunakan aplikasi.
 */
const STORAGE_KEYS = {
  ACTIVE_USER: "chef_active_user",
  LEADERBOARD: "chef_leaderboard",
};

/**
 * Konfigurasi tingkat kesulitan untuk halaman permainan.
 */
const LEVEL_CONFIG = {
  Easy: {
    pans: 2,
    gridClass: "grid-easy",
    showDuration: 1800, // 1,8 detik
    spawnInterval: 1200, // Jeda kemunculan santai
    burntChance: 0.3, // Peluang makanan gosong 30%
    badgeClass: "level-easy",
  },
  Medium: {
    pans: 4,
    gridClass: "grid-medium",
    showDuration: 1200, // 1,2 detik
    spawnInterval: 850, // Jeda kemunculan sedang
    burntChance: 0.4, // Peluang makanan gosong 40%
    badgeClass: "level-medium",
  },
  Hard: {
    pans: 6,
    gridClass: "grid-hard",
    showDuration: 850, // 0,85 detik
    spawnInterval: 620, // Jeda kemunculan cepat
    burntChance: 0.5, // Peluang makanan gosong 50%
    badgeClass: "level-hard",
  },
};

const GAME_DURATION_SECONDS = 45;
const MAX_LIVES = 3;
const POINTS_PER_HIT = 10;

/**
 * Aset ilustrasi vektor SVG kustom yang terpusat.
 * Struktur ini memudahkan penggantian ke gambar PNG lokal di masa mendatang.
 */
const ASSETS = {
  chefHat: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" width="38" height="38">
      <path d="M18 30C12.5 30 9 25.5 9 20.5C9 15.2 13.4 11 18.8 11C20.5 11 22.1 11.4 23.5 12.2C25.4 9.1 28.5 7 32 7C35.5 7 38.6 9.1 40.5 12.2C41.9 11.4 43.5 11 45.2 11C50.6 11 55 15.2 55 20.5C55 25.5 51.5 30 46 30H18Z" fill="#FFFFFF" stroke="#EA580C" stroke-width="3" stroke-linejoin="round"/>
      <rect x="17" y="30" width="30" height="14" rx="3" fill="#FFF8F0" stroke="#EA580C" stroke-width="3"/>
      <path d="M24 35V39M32 34V40M40 35V39" stroke="#EA580C" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M16 49H48" stroke="#C2410C" stroke-width="3.5" stroke-linecap="round"/>
    </svg>
  `,
  heartFull: `
    <svg viewBox="0 0 24 24" fill="#DC2626" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  `,
  heartEmpty: `
    <svg viewBox="0 0 24 24" fill="#D6D3D1" xmlns="http://www.w3.org/2000/svg">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
    </svg>
  `,
  trophy: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" width="40" height="40">
      <path d="M20 14H44V28C44 34.6 38.6 40 32 40C25.4 40 20 34.6 20 28V14Z" fill="#FBBF24" stroke="#16A34A" stroke-width="3"/>
      <path d="M20 18H13C13 24.5 15.8 28 20 28M44 18H51C51 24.5 48.2 28 44 28" stroke="#16A34A" stroke-width="3" stroke-linecap="round"/>
      <path d="M32 40V50M23 50H41" stroke="#16A34A" stroke-width="3.5" stroke-linecap="round"/>
    </svg>
  `,
  burntPanIcon: `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" width="40" height="40">
      <circle cx="32" cy="34" r="18" fill="#44403C" stroke="#DC2626" stroke-width="3"/>
      <path d="M25 29L30 34M30 29L25 34M34 29L39 34M39 29L34 34" stroke="#FCA5A5" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M26 41C28 38.5 36 38.5 38 41" stroke="#FCA5A5" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M24 12C22 9 25 6 24 4M32 11C30 8 33 5 32 3M40 12C38 9 41 6 40 4" stroke="#DC2626" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
  `,
  medals: {
    1: `
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 3H13L14 10H10L8 3Z" fill="#EA580C"/>
        <path d="M20 3H15L14 10H18L20 3Z" fill="#C2410C"/>
        <circle cx="14" cy="17" r="8" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
        <text x="14" y="20.5" text-anchor="middle" font-size="10" font-weight="700" fill="#713F12">1</text>
      </svg>
    `,
    2: `
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 3H13L14 10H10L8 3Z" fill="#EA580C"/>
        <path d="M20 3H15L14 10H18L20 3Z" fill="#C2410C"/>
        <circle cx="14" cy="17" r="8" fill="#E7E5E4" stroke="#78716C" stroke-width="2"/>
        <text x="14" y="20.5" text-anchor="middle" font-size="10" font-weight="700" fill="#292524">2</text>
      </svg>
    `,
    3: `
      <svg viewBox="0 0 28 28" width="24" height="24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M8 3H13L14 10H10L8 3Z" fill="#EA580C"/>
        <path d="M20 3H15L14 10H18L20 3Z" fill="#C2410C"/>
        <circle cx="14" cy="17" r="8" fill="#FDBA74" stroke="#C2410C" stroke-width="2"/>
        <text x="14" y="20.5" text-anchor="middle" font-size="10" font-weight="700" fill="#431407">3</text>
      </svg>
    `,
  },
  foods: [
    {
      id: "burger",
      name: "Burger",
      fresh: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Roti atas -->
          <path d="M18 46C18 26 32 18 50 18C68 18 82 26 82 46H18Z" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
          <!-- Wijen -->
          <ellipse cx="38" cy="29" rx="3" ry="1.8" fill="#FEF3C7"/>
          <ellipse cx="52" cy="25" rx="3" ry="1.8" fill="#FEF3C7"/>
          <ellipse cx="64" cy="31" rx="3" ry="1.8" fill="#FEF3C7"/>
          <ellipse cx="45" cy="36" rx="3" ry="1.8" fill="#FEF3C7"/>
          <!-- Selada segar -->
          <path d="M14 48C20 43 28 53 34 48C40 43 46 53 52 48C58 43 64 53 70 48C76 43 82 52 86 48C87 54 83 57 78 56H22C16 57 13 53 14 48Z" fill="#22C55E" stroke="#15803D" stroke-width="2.5"/>
          <!-- Keju leleh -->
          <path d="M20 55H80L72 64L58 58L44 65L28 58L20 55Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2"/>
          <!-- Daging patty -->
          <rect x="17" y="59" width="66" height="14" rx="7" fill="#7C2D12" stroke="#431407" stroke-width="3"/>
          <!-- Roti bawah -->
          <path d="M20 73H80V79C80 83.5 76 86 71 86H29C24 86 20 83.5 20 79V73Z" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
        </svg>
      `,
      burnt: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Asap gosong -->
          <path d="M33 17C30 12 35 8 32 4M50 15C47 10 52 6 49 2M67 17C64 12 69 8 66 4" stroke="#A8A29E" stroke-width="3" stroke-linecap="round" fill="none"/>
          <!-- Roti atas gosong -->
          <path d="M18 48C18 28 32 21 50 21C68 21 82 28 82 48H18Z" fill="#3F3F46" stroke="#18181B" stroke-width="3"/>
          <!-- Bercak jamur hijau kusam -->
          <circle cx="37" cy="34" r="4" fill="#657E53"/>
          <circle cx="62" cy="36" r="5" fill="#4D6B43"/>
          <!-- Selada layu kusam -->
          <path d="M14 50C20 46 28 55 34 50C40 46 46 55 52 50C58 46 64 55 70 50C76 46 82 54 86 50C86 56 82 58 78 57H22C16 58 14 54 14 50Z" fill="#4D6B43" stroke="#2F4229" stroke-width="2.5"/>
          <!-- Patty gosong -->
          <rect x="17" y="58" width="66" height="14" rx="7" fill="#1C1917" stroke="#09090B" stroke-width="3"/>
          <!-- Roti bawah gosong -->
          <path d="M20 72H80V79C80 83.5 76 86 71 86H29C24 86 20 83.5 20 79V72Z" fill="#27272A" stroke="#09090B" stroke-width="3"/>
        </svg>
      `,
    },
    {
      id: "egg",
      name: "Telur Mata Sapi",
      fresh: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Putih telur bergelombang -->
          <path d="M26 32C34 18 56 16 70 25C84 34 88 55 79 70C70 84 48 87 31 80C15 73 12 52 20 39C22 36 24 34 26 32Z" fill="#FFFFFF" stroke="#E7E5E4" stroke-width="3"/>
          <!-- Bayangan lembut putih telur -->
          <path d="M24 67C32 78 55 82 72 70" stroke="#F5F5F4" stroke-width="4" stroke-linecap="round" fill="none"/>
          <!-- Kuning telur cerah -->
          <circle cx="51" cy="52" r="18" fill="#FACC15" stroke="#EA580C" stroke-width="2.5"/>
          <!-- Kilau kuning telur -->
          <ellipse cx="45" cy="45" rx="5" ry="3" transform="rotate(-25 45 45)" fill="#FEF08A"/>
        </svg>
      `,
      burnt: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Asap busuk -->
          <path d="M35 18C32 13 37 9 34 5M53 16C50 11 55 7 52 3M68 19C65 14 70 10 67 6" stroke="#A8A29E" stroke-width="3" stroke-linecap="round" fill="none"/>
          <!-- Putih telur gosong di tepi -->
          <path d="M26 34C34 20 56 18 70 27C84 36 88 57 79 72C70 86 48 88 31 81C15 74 12 54 20 41C22 38 24 36 26 34Z" fill="#52524D" stroke="#27272A" stroke-width="4"/>
          <!-- Kuning telur hijau kusam/busuk -->
          <circle cx="51" cy="54" r="17" fill="#657E53" stroke="#36472B" stroke-width="2.5"/>
          <!-- Retakan & bercak gelap -->
          <path d="M44 48L56 58M56 47L45 59" stroke="#2F3B27" stroke-width="2.5" stroke-linecap="round"/>
        </svg>
      `,
    },
    {
      id: "donut",
      name: "Donat",
      fresh: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Adonan donat keemasan -->
          <circle cx="50" cy="52" r="34" fill="#F59E0B" stroke="#92400E" stroke-width="3"/>
          <!-- Lapisan glasir stroberi -->
          <path d="M18 48C20 30 34 19 50 19C66 19 80 30 82 48C82 54 77 58 72 55C67 52 63 60 56 58C49 56 45 62 39 58C33 54 28 59 23 55C19 53 18 50 18 48Z" fill="#FB7185" stroke="#E11D48" stroke-width="2.5"/>
          <!-- Lubang tengah donat -->
          <circle cx="50" cy="52" r="11" fill="#292524" stroke="#92400E" stroke-width="3"/>
          <!-- Meses warna-warni -->
          <rect x="31" y="33" width="7" height="3" rx="1.5" transform="rotate(-25 31 33)" fill="#FEF08A"/>
          <rect x="48" y="27" width="7" height="3" rx="1.5" transform="rotate(18 48 27)" fill="#FFFFFF"/>
          <rect x="63" y="34" width="7" height="3" rx="1.5" transform="rotate(35 63 34)" fill="#86EFAC"/>
          <rect x="26" y="45" width="7" height="3" rx="1.5" transform="rotate(15 26 45)" fill="#93C5FD"/>
          <rect x="66" y="46" width="7" height="3" rx="1.5" transform="rotate(-20 66 46)" fill="#FEF08A"/>
        </svg>
      `,
      burnt: `
        <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <!-- Asap gosong -->
          <path d="M35 16C32 11 37 7 34 3M52 14C49 9 54 5 51 1M67 16C64 11 69 7 66 3" stroke="#A8A29E" stroke-width="3" stroke-linecap="round" fill="none"/>
          <!-- Donat hangus -->
          <circle cx="50" cy="54" r="33" fill="#27272A" stroke="#09090B" stroke-width="3"/>
          <!-- Glasir busuk kehijauan -->
          <path d="M19 50C21 32 35 22 50 22C65 22 79 32 81 50C81 56 76 59 71 56C66 54 62 61 56 59C49 57 45 63 39 59C33 56 28 60 23 56C20 54 19 52 19 50Z" fill="#526947" stroke="#2F3D28" stroke-width="2.5"/>
          <!-- Lubang donat -->
          <circle cx="50" cy="54" r="11" fill="#1C1917" stroke="#09090B" stroke-width="3"/>
          <!-- Bercak kusam -->
          <circle cx="36" cy="38" r="3" fill="#3B4D32"/>
          <circle cx="62" cy="40" r="3.5" fill="#3B4D32"/>
        </svg>
      `,
    },
  ],
};

/* ==========================================================================
   Audio Engine (Web Audio API — 100% Tanpa File Eksternal)
   ========================================================================== */
let audioCtx = null;

/**
 * Mengambil atau membuat instance AudioContext secara aman.
 */
function getAudioContext() {
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Memainkan efek suara berdasarkan jenis kejadian permainan.
 * @param {"fresh"|"burnt"|"finish"|"gameover"} type
 */
function playSound(type) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  if (type === "fresh") {
    // Nada tinggi ceria (arpeggio singkat) saat menangkap makanan matang
    const notes = [587.33, 880]; // D5 -> A5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);

      gain.gain.setValueAtTime(0.001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.06 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.17);
    });
  } else if (type === "burnt") {
    // Nada rendah buzz saat mengklik makanan gosong/busuk
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(95, now + 0.22);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === "finish") {
    // Melodi kemenangan saat waktu habis dan nyawa masih tersisa
    const melody = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    melody.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);

      gain.gain.setValueAtTime(0.001, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.22, now + idx * 0.1 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.26);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.28);
    });
  } else if (type === "gameover") {
    // Melodi menurun saat nyawa habis (Game Over)
    const melody = [329.63, 293.66, 220.0]; // E4 - D4 - A3
    melody.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.15, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.24);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    });
  }
}

/* ==========================================================================
   Utilitas localStorage
   ========================================================================== */

/**
 * Mengambil data pemain yang sedang aktif login dari localStorage.
 * @returns {{username: string, level: string}|null}
 */
function getActiveUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_USER);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      typeof parsed.username !== "string" ||
      !parsed.username.trim() ||
      !LEVEL_CONFIG[parsed.level]
    ) {
      return null;
    }
    return {
      username: parsed.username.trim(),
      level: parsed.level,
    };
  } catch {
    return null;
  }
}

/**
 * Menyimpan hasil permainan ke papan peringkat di localStorage,
 * lalu mengurutkannya dari skor tertinggi ke terendah.
 * @param {{username: string, level: string, score: number}} entry
 */
function saveToLeaderboard(entry) {
  let list = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
    list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) list = [];
  } catch {
    list = [];
  }

  list.push({
    username: entry.username,
    level: entry.level,
    score: Number(entry.score) || 0,
    timestamp: Date.now(),
  });

  // Urutkan skor tertinggi ke terendah (skor sama: entri terbaru lebih atas)
  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.timestamp || 0) - (a.timestamp || 0);
  });

  localStorage.setItem(STORAGE_KEYS.LEADERBOARD, JSON.stringify(list));
}

/* ==========================================================================
   Inisialisasi Halaman Login (index.html)
   ========================================================================== */
function initLoginPage() {
  const brandIcon = document.getElementById("login-brand-icon");
  if (brandIcon) brandIcon.innerHTML = ASSETS.chefHat;

  const form = document.getElementById("login-form");
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const levelSelect = document.getElementById("level");
  const errorBox = document.getElementById("login-error");

  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const level = levelSelect.value;

    // Validasi input wajib
    if (!username || !password.trim()) {
      errorBox.textContent = "Username dan password wajib diisi sebelum memasak.";
      errorBox.hidden = false;
      return;
    }

    if (!LEVEL_CONFIG[level]) {
      errorBox.textContent = "Pilih tingkat kesulitan yang valid.";
      errorBox.hidden = false;
      return;
    }

    errorBox.hidden = true;

    // Simpan sesi pemain aktif ke localStorage dan arahkan ke game.html
    localStorage.setItem(
      STORAGE_KEYS.ACTIVE_USER,
      JSON.stringify({ username, level })
    );
    window.location.href = "game.html";
  });
}

/* ==========================================================================
   Inisialisasi Halaman Permainan (game.html)
   ========================================================================== */
function initGamePage() {
  // Proteksi halaman: wajib login terlebih dahulu
  const activeUser = getActiveUser();
  if (!activeUser) {
    window.location.replace("index.html");
    return;
  }

  const config = LEVEL_CONFIG[activeUser.level];

  // Elemen DOM utama
  const hudBrandIcon = document.getElementById("hud-brand-icon");
  const hudUsername = document.getElementById("hud-username");
  const hudLevel = document.getElementById("hud-level");
  const hudHearts = document.getElementById("hud-hearts");
  const hudTimer = document.getElementById("hud-timer");
  const hudScore = document.getElementById("hud-score");
  const panGrid = document.getElementById("pan-grid");

  // Elemen Modal Hasil
  const resultModal = document.getElementById("result-modal");
  const modalIcon = document.getElementById("modal-icon");
  const modalTitle = document.getElementById("modal-title");
  const modalSubtitle = document.getElementById("modal-subtitle");
  const modalFinalScore = document.getElementById("modal-final-score");
  const btnPlayAgain = document.getElementById("btn-play-again");

  if (hudBrandIcon) hudBrandIcon.innerHTML = ASSETS.chefHat;
  hudUsername.textContent = activeUser.username;
  hudLevel.textContent = activeUser.level;
  hudLevel.className = `level-badge ${config.badgeClass}`;

  // Status permainan
  let score = 0;
  let lives = MAX_LIVES;
  let timeLeft = GAME_DURATION_SECONDS;
  let isGameRunning = false;
  let timerIntervalId = null;
  let spawnTimeoutId = null;
  let pans = [];

  /**
   * Merender ulang 3 ikon hati sesuai sisa nyawa.
   */
  function renderHearts() {
    hudHearts.innerHTML = "";
    for (let i = 0; i < MAX_LIVES; i++) {
      const span = document.createElement("span");
      span.className = `heart-icon ${i >= lives ? "heart-lost" : ""}`;
      span.innerHTML = i < lives ? ASSETS.heartFull : ASSETS.heartEmpty;
      hudHearts.appendChild(span);
    }
  }

  /**
   * Memperbarui angka skor dan sisa waktu pada HUD.
   */
  function updateHud() {
    hudScore.textContent = String(score);
    hudTimer.textContent = `${timeLeft}s`;
    hudTimer.classList.toggle("timer-warning", timeLeft <= 10 && timeLeft > 0);
    renderHearts();
  }

  /**
   * Menampilkan teks melayang (+10 / -1 Darah) di atas wajan.
   */
  function showFloatingText(panSlot, text, typeClass) {
    const badge = document.createElement("span");
    badge.className = `floating-text ${typeClass}`;
    badge.textContent = text;
    panSlot.appendChild(badge);
    setTimeout(() => badge.remove(), 750);
  }

  /**
   * Menyembunyikan makanan dari wajan dengan animasi turun.
   */
  function hidePanFood(pan) {
    clearTimeout(pan.hideTimeout);
    pan.hideTimeout = null;
    pan.foodBtn.classList.remove("is-visible");

    // Beri jeda sesuai durasi transisi CSS (220ms) sebelum slot siap dipakai lagi
    clearTimeout(pan.resetTimeout);
    pan.resetTimeout = setTimeout(() => {
      pan.active = false;
      pan.clicked = false;
    }, 230);
  }

  /**
   * Memunculkan makanan acak (matang atau gosong) pada satu wajan yang kosong.
   */
  function spawnRandomFood() {
    if (!isGameRunning) return;

    const freePans = pans.filter((p) => !p.active);
    if (freePans.length > 0) {
      const chosenPan = freePans[Math.floor(Math.random() * freePans.length)];
      const foodData =
        ASSETS.foods[Math.floor(Math.random() * ASSETS.foods.length)];
      const isBurnt = Math.random() < config.burntChance;

      chosenPan.active = true;
      chosenPan.clicked = false;
      chosenPan.isBurnt = isBurnt;
      chosenPan.foodBtn.innerHTML = isBurnt ? foodData.burnt : foodData.fresh;
      chosenPan.foodBtn.setAttribute(
        "aria-label",
        isBurnt ? `${foodData.name} gosong` : `${foodData.name} matang`
      );

      // Paksa reflow singkat agar transisi translateY selalu berjalan mulus
      void chosenPan.foodBtn.offsetWidth;
      chosenPan.foodBtn.classList.add("is-visible");

      chosenPan.hideTimeout = setTimeout(() => {
        if (chosenPan.active) {
          hidePanFood(chosenPan);
        }
      }, config.showDuration);
    }

    // Jadwalkan kemunculan berikutnya selama permainan masih berlangsung
    spawnTimeoutId = setTimeout(spawnRandomFood, config.spawnInterval);
  }

  /**
   * Menangani klik pemain pada makanan di dalam wajan.
   */
  function handleFoodClick(pan) {
    // Kunci klik mencegah double-click dihitung dua kali pada satu kemunculan
    if (!isGameRunning || !pan.active || pan.clicked) return;
    pan.clicked = true;

    if (!pan.isBurnt) {
      score += POINTS_PER_HIT;
      playSound("fresh");
      showFloatingText(pan.slot, `+${POINTS_PER_HIT}`, "text-plus");
      pan.slot.classList.add("pan-success");
      setTimeout(() => pan.slot.classList.remove("pan-success"), 280);
      updateHud();
      hidePanFood(pan);
    } else {
      lives = Math.max(0, lives - 1);
      playSound("burnt");
      showFloatingText(pan.slot, "-1 Darah", "text-minus");

      // Memicu ulang animasi getar & kilatan merah pada wajan
      pan.slot.classList.remove("pan-shake");
      void pan.slot.offsetWidth;
      pan.slot.classList.add("pan-shake");
      setTimeout(() => pan.slot.classList.remove("pan-shake"), 420);

      updateHud();
      hidePanFood(pan);

      // Game Over seketika jika 3 nyawa habis
      if (lives <= 0) {
        endGame(false);
      }
    }
  }

  /**
   * Membangun elemen DOM grid wajan sesuai jumlah pada level terpilih.
   */
  function buildPanGrid() {
    panGrid.innerHTML = "";
    panGrid.className = `pan-grid ${config.gridClass}`;
    pans = [];

    for (let i = 0; i < config.pans; i++) {
      const slot = document.createElement("div");
      slot.className = "pan-slot";

      const handle = document.createElement("div");
      handle.className = "pan-handle";
      handle.setAttribute("aria-hidden", "true");

      const body = document.createElement("div");
      body.className = "pan-body";

      const foodBtn = document.createElement("button");
      foodBtn.type = "button";
      foodBtn.className = "food-item";

      body.appendChild(foodBtn);
      slot.appendChild(handle);
      slot.appendChild(body);
      panGrid.appendChild(slot);

      const panObj = {
        slot,
        foodBtn,
        active: false,
        clicked: false,
        isBurnt: false,
        hideTimeout: null,
        resetTimeout: null,
      };

      foodBtn.addEventListener("click", () => handleFoodClick(panObj));
      pans.push(panObj);
    }
  }

  /**
   * Menghentikan seluruh timer dan kemunculan makanan aktif.
   */
  function clearAllTimers() {
    clearInterval(timerIntervalId);
    timerIntervalId = null;
    clearTimeout(spawnTimeoutId);
    spawnTimeoutId = null;

    pans.forEach((pan) => {
      clearTimeout(pan.hideTimeout);
      clearTimeout(pan.resetTimeout);
      pan.hideTimeout = null;
      pan.resetTimeout = null;
      pan.active = false;
      pan.clicked = false;
      pan.foodBtn.classList.remove("is-visible");
    });
  }

  /**
   * Mengakhiri sesi permainan, menyimpan skor ke leaderboard, dan menampilkan modal.
   * @param {boolean} isFinish - true jika waktu habis (Finish), false jika nyawa habis (Game Over)
   */
  function endGame(isFinish) {
    if (!isGameRunning) return;
    isGameRunning = false;
    clearAllTimers();

    // Simpan skor otomatis ke localStorage (chef_leaderboard)
    saveToLeaderboard({
      username: activeUser.username,
      level: activeUser.level,
      score,
    });

    // Atur konten modal Finish atau Game Over
    modalIcon.className = `modal-icon ${isFinish ? "is-finish" : "is-gameover"}`;
    modalIcon.innerHTML = isFinish ? ASSETS.trophy : ASSETS.burntPanIcon;

    modalTitle.textContent = isFinish ? "Finish!" : "Game Over!";
    modalTitle.className = `modal-title ${isFinish ? "is-finish" : "is-gameover"}`;

    modalSubtitle.textContent = isFinish
      ? "Waktu habis! Kamu berhasil menjaga dapur tetap aman."
      : "Waduh! 3 nyawa habis karena terlalu banyak makanan gosong.";

    modalFinalScore.textContent = String(score);
    resultModal.hidden = false;

    playSound(isFinish ? "finish" : "gameover");
  }

  /**
   * Memulai atau mengulang sesi permainan dari awal.
   */
  function startGame() {
    clearAllTimers();
    resultModal.hidden = true;

    score = 0;
    lives = MAX_LIVES;
    timeLeft = GAME_DURATION_SECONDS;
    isGameRunning = true;

    updateHud();

    // Mulai hitung mundur 45 detik
    timerIntervalId = setInterval(() => {
      timeLeft -= 1;
      updateHud();

      if (timeLeft <= 0) {
        endGame(true);
      }
    }, 1000);

    // Kemunculan pertama sedikit cepat agar pemain langsung beraksi
    spawnTimeoutId = setTimeout(spawnRandomFood, 350);
  }

  btnPlayAgain.addEventListener("click", startGame);

  buildPanGrid();
  startGame();
}

/* ==========================================================================
   Inisialisasi Halaman Leaderboard (leaderboard.html)
   ========================================================================== */
function initLeaderboardPage() {
  const brandIcon = document.getElementById("leaderboard-brand-icon");
  if (brandIcon) brandIcon.innerHTML = ASSETS.chefHat;

  const activeUser = getActiveUser();
  const btnBackGame = document.getElementById("btn-back-game");
  const tbody = document.getElementById("leaderboard-body");
  const emptyState = document.getElementById("leaderboard-empty");
  const tableWrapper = document.querySelector(".table-responsive");

  // Tampilkan tombol kembali ke game hanya jika pemain sudah login
  if (activeUser && btnBackGame) {
    btnBackGame.hidden = false;
  }

  let scores = [];
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.LEADERBOARD);
    scores = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(scores)) scores = [];
  } catch {
    scores = [];
  }

  // Pastikan data selalu terurut dari skor tertinggi ke terendah
  scores.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.timestamp || 0) - (a.timestamp || 0);
  });

  if (scores.length === 0) {
    if (tableWrapper) tableWrapper.hidden = true;
    if (emptyState) emptyState.hidden = false;
    return;
  }

  if (tableWrapper) tableWrapper.hidden = false;
  if (emptyState) emptyState.hidden = true;
  tbody.innerHTML = "";

  scores.forEach((entry, index) => {
    const rank = index + 1;
    const isCurrentUser =
      activeUser &&
      entry.username &&
      entry.username.toLowerCase() === activeUser.username.toLowerCase();

    const tr = document.createElement("tr");
    if (isCurrentUser) {
      tr.className = "row-active-user";
    }

    // Kolom Peringkat (medali untuk top 3)
    const tdRank = document.createElement("td");
    const rankSpan = document.createElement("span");
    rankSpan.className = "rank-cell";
    if (ASSETS.medals[rank]) {
      rankSpan.innerHTML = `${ASSETS.medals[rank]}<span>#${rank}</span>`;
    } else {
      rankSpan.textContent = `#${rank}`;
    }
    tdRank.appendChild(rankSpan);

    // Kolom Username
    const tdUser = document.createElement("td");
    const userStrong = document.createElement("strong");
    userStrong.textContent = entry.username || "Chef";
    tdUser.appendChild(userStrong);
    if (isCurrentUser) {
      const tag = document.createElement("span");
      tag.className = "active-tag";
      tag.textContent = "Anda";
      tdUser.appendChild(tag);
    }

    // Kolom Level
    const tdLevel = document.createElement("td");
    const levelCfg = LEVEL_CONFIG[entry.level] || LEVEL_CONFIG.Easy;
    const levelBadge = document.createElement("span");
    levelBadge.className = `level-badge ${levelCfg.badgeClass}`;
    levelBadge.textContent = entry.level || "Easy";
    tdLevel.appendChild(levelBadge);

    // Kolom Skor
    const tdScore = document.createElement("td");
    tdScore.className = "col-score";
    tdScore.textContent = String(entry.score ?? 0);

    tr.appendChild(tdRank);
    tr.appendChild(tdUser);
    tr.appendChild(tdLevel);
    tr.appendChild(tdScore);
    tbody.appendChild(tr);
  });
}

/* ==========================================================================
   Router Halaman Berdasarkan Atribut data-page pada <body>
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  if (page === "login") {
    initLoginPage();
  } else if (page === "game") {
    initGamePage();
  } else if (page === "leaderboard") {
    initLeaderboardPage();
  }
});
