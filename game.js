/* ==========================================
   GAME.JS: LOGIC & STATE MANAGEMENT (UPDATED - MAX STATE & HIGH DETAIL)
   ========================================== */

// Định nghĩa hệ thống số định dạng lớn kiểu Tycoon (K, M, B, T, Aa, Bb, ...)
const SUFFIXES = ["", "K", "M", "B", "T", "Aa", "Bb", "Cc", "Dd", "Ee", "Ff", "Gg", "Hh", "Ii", "Jj"];

function formatNumber(num) {
  if (num === 0) return "0";
  if (num < 1000) return num.toFixed(0);
  const exponent = Math.floor(Math.log10(num) / 3);
  const tier = Math.min(exponent, SUFFIXES.length - 1);
  const scaled = num / Math.pow(10, tier * 3);
  
  const dec = scaled < 10 ? 2 : 1;
  return scaled.toFixed(dec) + SUFFIXES[tier];
}

// ==========================================
// CẤU HÌNH NHẠC VÀ ÂM THANH (WEB AUDIO API)
// ==========================================
class SoundSynth {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.bgmInterval = null;
    this.bgmStep = 0;
    this.bgmTempo = 240; // BPM
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn("Trình duyệt không hỗ trợ Web Audio API:", e);
    }
  }

  toggle() {
    this.init();
    if (!this.ctx) return false;

    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.enabled = !this.enabled;
    if (this.enabled) {
      this.startBGM();
      this.playUnlockSound();
    } else {
      this.stopBGM();
    }
    return this.enabled;
  }

  playClickSound() {
    if (!this.enabled || !this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    const now = this.ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(1000, now + 0.08);
    
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
    
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playCoinSound() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    
    const playNote = (freq, delay, duration) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + delay);
      
      gain.gain.setValueAtTime(0.08, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
      
      osc.start(now + delay);
      osc.stop(now + delay + duration);
    };

    playNote(987.77, 0, 0.12); // B5
    playNote(1318.51, 0.06, 0.2); // E6
  }

  playLevelUpSound() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + index * 0.07);
      
      gain.gain.setValueAtTime(0.1, now + index * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.07 + 0.15);
      
      osc.start(now + index * 0.07);
      osc.stop(now + index * 0.07 + 0.15);
    });
  }

  playUnlockSound() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const delay = i * 0.05;
      const freq = 1500 + Math.random() * 800;
      
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.04, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.1);
      
      osc.start(now + delay);
      osc.stop(now + delay + 0.1);
    }
  }

  startBGM() {
    if (this.bgmInterval) return;
    
    const progressions = [
      [261.63, 329.63, 392.00, 523.25], // C4, E4, G4, C5
      [220.00, 261.63, 329.63, 440.00], // A3, C4, E4, A4
      [174.61, 220.00, 261.63, 349.23], // F3, A3, C4, F4
      [196.00, 246.94, 293.66, 392.00]  // G3, B3, D4, G4
    ];

    this.bgmStep = 0;
    const stepDuration = 60 / this.bgmTempo;
    
    this.bgmInterval = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      
      const chordIndex = Math.floor(this.bgmStep / 8) % progressions.length;
      const chord = progressions[chordIndex];
      const notePattern = [0, 1, 2, 3, 2, 1, 0, 1];
      const noteIndex = notePattern[this.bgmStep % 8];
      const freq = chord[noteIndex];

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + stepDuration * 0.95);
      
      osc.start(now);
      osc.stop(now + stepDuration);
      
      this.bgmStep++;
    }, stepDuration * 1000);
  }

  stopBGM() {
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

const AudioSystem = new SoundSynth();

// ==========================================
// THIẾT LẬP TRẠNG THÁI GAME (GAME STATE)
// KHỞI ĐẦU MAX CẤP: 999.9B Vàng, 9999 Hạt Vàng, Lv.100 cả 3 Tầng, Đã thuê Quản lý
// ==========================================
const DEFAULT_STATE = {
  gold: 999900000000, // Khởi đầu 999.9B Vàng
  gem: 9999,          // Khởi đầu 9999 Hạt Vàng
  boostActive: false,
  boostTimeLeft: 0,
  totalItemsShipped: [0, 0, 0],
  activeMult: "1",
  floors: {
    1: {
      unlocked: true,
      level: 100, // Bắt đầu Lv. 100
      baseCost: 10,
      baseRate: 1,
      speed: 2.0,
      managerHired: true, // Tự động hóa sẵn
      managerCost: 5,
      progress: 0,
      isWorking: false
    },
    2: {
      unlocked: true, // Mở khóa sẵn
      level: 100, // Bắt đầu Lv. 100
      baseCost: 120,
      baseRate: 12,
      speed: 3.5,
      managerHired: true, // Tự động hóa sẵn
      managerCost: 15,
      progress: 0,
      isWorking: false
    },
    3: {
      unlocked: true, // Mở khóa sẵn
      level: 100, // Bắt đầu Lv. 100
      baseCost: 1000,
      baseRate: 150,
      speed: 5.0,
      managerHired: true, // Tự động hóa sẵn
      managerCost: 50,
      progress: 0,
      isWorking: false
    }
  },
  quests: [
    { id: 1, type: "gold", target: 50000000, current: 0, desc: "Kiếm 50M Vàng", reward: 15, completed: false },
    { id: 2, type: "level", floor: 1, target: 120, current: 100, desc: "Nâng Tầng 1 lên Lv.120", reward: 20, completed: false },
    { id: 3, type: "ship", floor: 3, target: 30, current: 0, desc: "Thu hoạch 30 SP Tầng 3", reward: 25, completed: false }
  ],
  questPoolIndex: 4
};

let gameState = JSON.parse(JSON.stringify(DEFAULT_STATE));

// Danh sách các nhiệm vụ ngẫu nhiên
const QUEST_TEMPLATES = [
  { type: "gold", targetMultiplier: 8, desc: "Kiếm {val} Vàng", reward: 15 },
  { type: "level", floor: 1, targetAdd: 20, desc: "Nâng Tầng 1 thêm {val} cấp", reward: 20 },
  { type: "level", floor: 2, targetAdd: 20, desc: "Nâng Tầng 2 thêm {val} cấp", reward: 25 },
  { type: "level", floor: 3, targetAdd: 20, desc: "Nâng Tầng 3 thêm {val} cấp", reward: 30 },
  { type: "ship", floor: 1, targetAdd: 50, desc: "Thu hoạch {val} sản phẩm Tầng 1", reward: 15 },
  { type: "ship", floor: 2, targetAdd: 40, desc: "Thu hoạch {val} sản phẩm Tầng 2", reward: 20 },
  { type: "ship", floor: 3, targetAdd: 30, desc: "Thu hoạch {val} sản phẩm Tầng 3", reward: 25 }
];

// SVGs sản phẩm
const SVG_SEED = `<svg viewBox="0 0 30 30" class="factory-item-svg">
  <path d="M15 3 C20 10 25 18 20 25 C15 29 10 29 5 25 C0 18 10 10 15 3 Z" fill="#8d6e63" stroke="#4a3423" stroke-width="2"/>
  <path d="M15 6 C17 12 21 17 18 22 C15 25 12 25 9 22 C6 17 11 12 15 6 Z" fill="#fff9c4"/>
</svg>`;

const SVG_BREAD = `<svg viewBox="0 0 30 30" class="factory-item-svg">
  <circle cx="8" cy="10" r="5" fill="#e0a96d" stroke="#4a3423" stroke-width="2"/>
  <circle cx="22" cy="10" r="5" fill="#e0a96d" stroke="#4a3423" stroke-width="2"/>
  <circle cx="15" cy="18" r="10" fill="#e0a96d" stroke="#4a3423" stroke-width="2"/>
  <circle cx="15" cy="18" r="7" fill="#fff9c4"/>
  <circle cx="12" cy="16" r="1.5" fill="#4a3423"/>
  <circle cx="18" cy="16" r="1.5" fill="#4a3423"/>
  <path d="M14 19 Q15 20 16 19" stroke="#4a3423" stroke-width="1.5" fill="none"/>
</svg>`;

const SVG_BOX = `<svg viewBox="0 0 32 32" class="factory-item-svg">
  <rect x="3" y="10" width="26" height="19" fill="#ab47bc" stroke="#4a3423" stroke-width="2" rx="3"/>
  <rect x="1" y="6" width="30" height="6" fill="#ba68c8" stroke="#4a3423" stroke-width="2" rx="2"/>
  <rect x="13" y="6" width="6" height="23" fill="#ff4081"/>
  <rect x="3" y="12" width="26" height="4" fill="#ff4081"/>
  <path d="M11 6 C9 1 14 1 16 6 C18 1 23 1 21 6 Z" fill="#ff4081" stroke="#4a3423" stroke-width="2"/>
</svg>`;

// ==========================================
// VẼ WORKSTATIONS & HAMSTERS DỰA TRÊN LEVEL VỚI PHỤ KIỆN
// ==========================================
function getHamsterSVG(floorId, workerIndex) {
  const colors = [
    { body: "#e0a96d", belly: "#fff9c4", ear: "#ff8a80" }, // Vàng cam
    { body: "#b0bec5", belly: "#eceff1", ear: "#f8bbd0" }, // Xám trắng
    { body: "#a1887f", belly: "#d7ccc8", ear: "#ff8a80" }  // Nâu nhạt
  ];
  const c = colors[workerIndex % colors.length];
  const isFacingLeft = (floorId === 2);
  const transform = isFacingLeft ? "scaleX(-1)" : "";

  // Bản vẽ các phụ kiện SVG độc đáo
  const hatHTML = `
    <!-- Mũ bảo hộ màu vàng hoặc mũ đầu bếp đỏ tùy theo tầng -->
    <path class="hamster-hat" d="M 30 18 Q 40 8 50 18 C 53 18 50 25 40 25 C 30 25 27 18 30 18 Z" fill="${floorId === 2 ? '#e53935' : '#ffb300'}" stroke="#4a3423" stroke-width="2"/>
    <ellipse cx="40" cy="13" r="3.5" fill="${floorId === 2 ? '#ffffff' : '#fff8e1'}"/>
  `;

  const glassesHTML = `
    <!-- Mắt kính tròn trí thức siêu ngầu -->
    <circle class="hamster-glasses" cx="33" cy="34" r="7.5" stroke="#ff3d00" stroke-width="2.5" fill="none"/>
    <circle class="hamster-glasses" cx="47" cy="34" r="7.5" stroke="#ff3d00" stroke-width="2.5" fill="none"/>
    <line class="hamster-glasses" x1="40.5" y1="34" x2="39.5" y2="34" stroke="#ff3d00" stroke-width="2.5"/>
  `;

  const bowHTML = `
    <!-- Nơ cổ màu hồng ngọt ngào -->
    <path class="hamster-bow" d="M 31 43 L 40 46 L 31 49 Z" fill="#e91e63" stroke="#4a3423" stroke-width="1.5"/>
    <path class="hamster-bow" d="M 49 43 L 40 46 L 49 49 Z" fill="#e91e63" stroke="#4a3423" stroke-width="1.5"/>
    <circle cx="40" cy="46" r="3.5" fill="#ffffff" stroke="#4a3423" stroke-width="1"/>
  `;

  // Gán phụ kiện sinh động theo số thứ tự của thợ hamster
  let accessoryHTML = "";
  if (workerIndex === 0) {
    accessoryHTML = hatHTML;
  } else if (workerIndex === 1) {
    accessoryHTML = glassesHTML;
  } else if (workerIndex === 2) {
    accessoryHTML = bowHTML;
  }

  return `
    <svg class="hamster-svg breathing" id="hamster-${floorId}-${workerIndex}" viewBox="0 0 80 80" style="transform: ${transform}">
      <!-- Chân sau -->
      <ellipse cx="25" cy="68" r="6" rx="8" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>
      <ellipse cx="55" cy="68" r="6" rx="8" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>
      
      <!-- Đuôi -->
      <circle cx="20" cy="58" r="5" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>

      <!-- Thân -->
      <ellipse cx="40" cy="48" r="24" rx="20" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>
      
      <!-- Bụng trắng -->
      <ellipse cx="40" cy="52" r="16" rx="12" fill="${c.belly}"/>

      <!-- Tai -->
      <circle cx="26" cy="24" r="8" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>
      <circle cx="26" cy="24" r="5" fill="${c.ear}"/>
      <circle cx="54" cy="24" r="8" fill="${c.body}" stroke="#4a3423" stroke-width="2"/>
      <circle cx="54" cy="24" r="5" fill="${c.ear}"/>

      <!-- Mắt -->
      <circle cx="34" cy="34" r="3" fill="#4a3423"/>
      <circle cx="46" cy="34" r="3" fill="#4a3423"/>
      <!-- Ánh mắt long lanh -->
      <circle cx="35" cy="33" r="1" fill="#ffffff"/>
      <circle cx="47" cy="33" r="1" fill="#ffffff"/>

      <!-- Má hồng đáng yêu -->
      <circle cx="28" cy="40" r="4.5" fill="#ff8a80" opacity="0.6"/>
      <circle cx="52" cy="40" r="4.5" fill="#ff8a80" opacity="0.6"/>

      <!-- Mũi & miệng -->
      <path d="M38 38 L42 38 Q40 40 38 38" fill="#ff8a80" stroke="#4a3423" stroke-width="1.5"/>
      <path d="M37 42 Q40 44 43 42" stroke="#4a3423" stroke-width="1.5" fill="none"/>

      <!-- Tay -->
      <g class="hamster-hands">
        <ellipse cx="30" cy="52" r="4" rx="6" fill="${c.body}" stroke="#4a3423" stroke-width="2" class="left-hand"/>
        <ellipse cx="50" cy="52" r="4" rx="6" fill="${c.body}" stroke="#4a3423" stroke-width="2" class="right-hand"/>
      </g>

      <!-- PHẦN PHỤ KIỆN RIÊNG BIỆT -->
      ${accessoryHTML}
    </svg>
  `;
}

// Tính số lượng công nhân hiển thị dựa trên Level
function getWorkerCount(floorId, level, unlocked) {
  if (!unlocked || level === 0) return 0;
  if (level < 10) return 1;
  if (level < 50) return 2;
  return 3;
}

function updateWorkstations(floorId) {
  const container = document.getElementById(`workstations-${floorId}`);
  if (!container) return;

  const floor = gameState.floors[floorId];
  const count = getWorkerCount(floorId, floor.level, floor.unlocked);
  
  const currentCount = container.children.length;
  if (currentCount === count) return;

  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const ws = document.createElement("div");
    ws.className = "workstation";
    
    let progressBarHTML = "";
    if (i === 0) {
      progressBarHTML = `
        <div class="work-progress-bg">
          <div class="work-progress-fill" id="f${floorId}-progress-bar"></div>
        </div>
        <div class="work-progress-auto-icon" id="f${floorId}-auto-icon">AUTO</div>
      `;
    }

    ws.innerHTML = `
      ${progressBarHTML}
      ${getHamsterSVG(floorId, i)}
      <div class="desk"></div>
    `;

    ws.addEventListener("click", (e) => {
      triggerManualWork(floorId);
      e.stopPropagation();
    });

    container.appendChild(ws);
  }
}

// Kích hoạt làm việc thủ công bằng click
function triggerManualWork(floorId) {
  const floor = gameState.floors[floorId];
  if (!floor.unlocked || floor.isWorking || floor.managerHired) return;
  
  AudioSystem.playClickSound();
  startWorkCycle(floorId);
}

// Bắt đầu chu kỳ sản xuất
function startWorkCycle(floorId) {
  const floor = gameState.floors[floorId];
  floor.isWorking = true;
  floor.progress = 0;

  const hamsters = document.querySelectorAll(`#workstations-${floorId} .hamster-svg`);
  hamsters.forEach(hamster => {
    hamster.classList.remove("breathing");
    hamster.classList.add("working");
  });
}

// ==========================================
// CÁC HÀM TÍNH TOÁN KINH TẾ (COSTS & RATES)
// ==========================================

function getFloorRate(floorId, level) {
  if (level === 0) return 0;
  const floor = gameState.floors[floorId];
  
  const multiplier = Math.pow(1.08, Math.floor(level / 10));
  let rate = floor.baseRate * level * multiplier;
  
  if (gameState.boostActive) {
    rate *= 2;
  }
  return Math.floor(rate);
}

function getUpgradeCost(floorId, level, multiplier) {
  const floor = gameState.floors[floorId];
  
  if (level === 0) {
    return { cost: floor.baseCost, levels: 1 };
  }

  const costMultiplier = 1.15;
  const getSingleCost = (lvl) => Math.floor(floor.baseCost * Math.pow(costMultiplier, lvl));

  if (multiplier === "1") {
    return { cost: getSingleCost(level), levels: 1 };
  }

  if (multiplier === "10") {
    let totalCost = 0;
    for (let i = 0; i < 10; i++) {
      totalCost += getSingleCost(level + i);
    }
    return { cost: totalCost, levels: 10 };
  }

  if (multiplier === "max") {
    let totalCost = 0;
    let levelsToBuy = 0;
    let tempGold = gameState.gold;

    while (true) {
      const nextCost = getSingleCost(level + levelsToBuy);
      if (tempGold >= nextCost && levelsToBuy < 100) {
        tempGold -= nextCost;
        totalCost += nextCost;
        levelsToBuy++;
      } else {
        break;
      }
    }

    if (levelsToBuy === 0) {
      return { cost: getSingleCost(level), levels: 1 };
    }
    return { cost: totalCost, levels: levelsToBuy };
  }
}

// ==========================================
// CẬP NHẬT GIAO DIỆN (UI RENDER)
// ==========================================
function updateUI() {
  document.getElementById("gold-value").innerText = formatNumber(gameState.gold);
  document.getElementById("gem-value").innerText = formatNumber(gameState.gem);

  for (let floorId = 1; floorId <= 3; floorId++) {
    const floor = gameState.floors[floorId];
    
    updateWorkstations(floorId);

    const levelLabel = document.getElementById(`f${floorId}-level`);
    const rateLabel = document.getElementById(`f${floorId}-rate`);
    const speedLabel = document.getElementById(`f${floorId}-speed`);
    const upgradeBtn = document.getElementById(`f${floorId}-upgrade`);
    const upgradeText = upgradeBtn.querySelector(".upgrade-cost-text");
    const upgradeVal = upgradeBtn.querySelector(".upgrade-cost-val");
    
    if (floor.unlocked) {
      levelLabel.innerText = `Lv.${floor.level}`;
      rateLabel.innerText = `+${formatNumber(getFloorRate(floorId, floor.level))} Vàng`;
      speedLabel.innerText = `${floor.speed.toFixed(1)}s`;
    } else {
      levelLabel.innerText = `Chưa mở`;
      rateLabel.innerText = `+0 Vàng`;
      speedLabel.innerText = `${floor.speed.toFixed(1)}s`;
    }

    const upgradeInfo = getUpgradeCost(floorId, floor.level, gameState.activeMult);
    const canAfford = (gameState.gold >= upgradeInfo.cost);

    if (floor.level === 0) {
      upgradeText.innerText = "Mở Khóa";
      upgradeVal.innerText = `${formatNumber(upgradeInfo.cost)} 🪙`;
    } else {
      upgradeText.innerText = `Nâng +${upgradeInfo.levels}`;
      upgradeVal.innerText = `${formatNumber(upgradeInfo.cost)} 🪙`;
    }

    if (canAfford) {
      upgradeBtn.classList.remove("disabled");
      upgradeBtn.disabled = false;
    } else {
      upgradeBtn.classList.add("disabled");
      upgradeBtn.disabled = true;
    }

    const managerCard = document.getElementById(`f${floorId}-manager`);
    const hireBtn = document.getElementById(`f${floorId}-hire`);
    const mgrBadge = document.getElementById(`f${floorId}-mgr-badge`);

    if (floor.unlocked) {
      managerCard.classList.remove("locked");
      if (floor.managerHired) {
        hireBtn.innerText = "Đã Thuê 🧑‍💼";
        hireBtn.classList.add("disabled");
        hireBtn.disabled = true;
        mgrBadge.classList.remove("locked");
        mgrBadge.innerText = "Auto";
      } else {
        hireBtn.innerText = `Thuê: ${floor.managerCost} 🌻`;
        if (gameState.gem >= floor.managerCost) {
          hireBtn.classList.remove("disabled");
          hireBtn.disabled = false;
        } else {
          hireBtn.classList.add("disabled");
          hireBtn.disabled = true;
        }
        mgrBadge.classList.add("locked");
        mgrBadge.innerText = "Tắt";
      }
    } else {
      managerCard.classList.add("locked");
      hireBtn.innerText = `Thuê: ${floor.managerCost} 🌻`;
      hireBtn.classList.add("disabled");
      hireBtn.disabled = true;
      mgrBadge.classList.add("locked");
      mgrBadge.innerText = "Khóa";
    }

    const autoIcon = document.getElementById(`f${floorId}-auto-icon`);
    if (autoIcon) {
      if (floor.managerHired) {
        autoIcon.classList.add("active");
      } else {
        autoIcon.classList.remove("active");
      }
    }
  }

  renderQuests();
}

function renderQuests() {
  const container = document.getElementById("quests-container");
  if (!container) return;

  container.innerHTML = "";
  gameState.quests.forEach(quest => {
    const pct = Math.min(100, (quest.current / quest.target) * 100);
    const div = document.createElement("div");
    div.className = `quest-item ${quest.completed ? "completed" : ""}`;
    
    let rewardIcon = "🌻";
    
    div.innerHTML = `
      <div style="display:flex; justify-content:space-between; font-weight:700;">
        <span>${quest.desc}</span>
        <span style="color:#e65100;">+${quest.reward}${rewardIcon}</span>
      </div>
      <div style="font-size:9px; color:#6d4c41; margin-top:2px;">
        Tiến trình: ${formatNumber(quest.current)} / ${formatNumber(quest.target)}
      </div>
      <div class="quest-progress-bg">
        <div class="quest-progress-fill" style="width: ${pct}%"></div>
      </div>
    `;

    if (quest.completed) {
      div.style.cursor = "pointer";
      div.title = "Click để nhận thưởng!";
      div.addEventListener("click", () => {
        claimQuestReward(quest.id);
      });
    }

    container.appendChild(div);
  });
}

// ==========================================
// LOGIC NHIỆM VỤ (QUESTS MANAGEMENT)
// ==========================================

function claimQuestReward(questId) {
  const idx = gameState.quests.findIndex(q => q.id === questId);
  if (idx === -1 || !gameState.quests[idx].completed) return;

  const quest = gameState.quests[idx];
  
  gameState.gem += quest.reward;
  AudioSystem.playLevelUpSound();

  spawnFloatingText(`+${quest.reward} Hạt Vàng 🌻`, window.innerWidth / 2, 80);

  gameState.quests[idx] = generateNewQuest();
  
  saveGame();
  updateUI();
}

function generateNewQuest() {
  const template = QUEST_TEMPLATES[Math.floor(Math.random() * QUEST_TEMPLATES.length)];
  const questId = gameState.questPoolIndex++;
  
  let quest = {
    id: questId,
    type: template.type,
    reward: template.reward,
    completed: false
  };

  if (template.type === "gold") {
    const totalRate = getFloorRate(1, gameState.floors[1].level) + 
                      getFloorRate(2, gameState.floors[2].level) + 
                      getFloorRate(3, gameState.floors[3].level);
    const target = Math.max(1000000, Math.floor(totalRate * 60 * (1 + Math.random())));
    quest.target = target;
    quest.current = 0;
    quest.desc = template.desc.replace("{val}", formatNumber(target));
    quest.reward = Math.max(5, Math.floor(Math.log10(target) * 3));
  } 
  else if (template.type === "level") {
    const floorId = template.floor;
    const floor = gameState.floors[floorId];
    if (!floor.unlocked) {
      quest.type = "gold";
      quest.target = 50000000;
      quest.current = 0;
      quest.desc = "Kiếm 50M Vàng";
      quest.reward = 15;
    } else {
      const target = floor.level + template.targetAdd;
      quest.floor = floorId;
      quest.target = target;
      quest.current = floor.level;
      quest.desc = `Nâng Tầng ${floorId} lên Lv.${target}`;
      quest.reward = Math.floor(template.reward + target/10);
    }
  } 
  else if (template.type === "ship") {
    const floorId = template.floor;
    const floor = gameState.floors[floorId];
    if (!floor.unlocked) {
      quest.type = "gold";
      quest.target = 50000000;
      quest.current = 0;
      quest.desc = "Kiếm 50M Vàng";
      quest.reward = 15;
    } else {
      const target = template.targetAdd;
      quest.floor = floorId;
      quest.target = target;
      quest.current = 0;
      quest.desc = `Thu hoạch ${target} SP Tầng ${floorId}`;
      quest.reward = template.reward;
    }
  } 

  return quest;
}

function trackQuestProgress(type, arg1, value) {
  gameState.quests.forEach(quest => {
    if (quest.completed) return;

    if (quest.type === "gold" && type === "gold_earn") {
      quest.current += value;
      if (quest.current >= quest.target) {
        quest.current = quest.target;
        quest.completed = true;
      }
    } 
    else if (quest.type === "level" && type === "level_up" && quest.floor === arg1) {
      quest.current = value;
      if (quest.current >= quest.target) {
        quest.completed = true;
      }
    } 
    else if (quest.type === "ship" && type === "ship_item" && quest.floor === arg1) {
      quest.current += value;
      if (quest.current >= quest.target) {
        quest.current = quest.target;
        quest.completed = true;
      }
    }
  });
}

// ==========================================
// HIỆU ỨNG TIỀN VÀNG BAY (FLOATING TEXT EFFECT)
// ==========================================
function spawnFloatingText(text, x, y) {
  const factoryScreen = document.querySelector(".game-container");
  if (!factoryScreen) return;

  const floatDiv = document.createElement("div");
  floatDiv.className = "floating-text";
  floatDiv.innerText = text;
  
  const bounds = factoryScreen.getBoundingClientRect();
  const relX = x - bounds.left;
  const relY = y - bounds.top;

  floatDiv.style.left = `${relX}px`;
  floatDiv.style.top = `${relY}px`;

  factoryScreen.appendChild(floatDiv);

  floatDiv.addEventListener("animationend", () => {
    floatDiv.remove();
  });
}

// ==========================================
// SPAWN VÀ DI CHUYỂN SẢN PHẨM TRÊN BĂNG CHUYỀN
// ==========================================
function spawnItemOnBelt(floorId) {
  const container = document.getElementById(`items-${floorId}`);
  if (!container) return;

  const item = document.createElement("div");
  
  const isSlideRight = (floorId !== 2);
  item.className = `factory-item ${isSlideRight ? "sliding-r" : "sliding-l"}`;

  if (floorId === 1) {
    item.innerHTML = SVG_SEED;
  } else if (floorId === 2) {
    item.innerHTML = SVG_BREAD;
  } else {
    item.innerHTML = SVG_BOX;
  }

  container.appendChild(item);

  item.addEventListener("animationend", () => {
    handleItemDelivered(floorId);
    item.remove();
  });
}

// Nhận tiền thưởng khi sản phẩm chạy đến cuối băng chuyền
function handleItemDelivered(floorId) {
  const floor = gameState.floors[floorId];
  const rate = getFloorRate(floorId, floor.level);
  
  gameState.gold += rate;
  trackQuestProgress("gold_earn", null, rate);
  gameState.totalItemsShipped[floorId - 1]++;
  trackQuestProgress("ship_item", floorId, 1);

  AudioSystem.playCoinSound();

  const belt = document.getElementById(`belt-${floorId}`);
  if (belt) {
    const rect = belt.getBoundingClientRect();
    const x = (floorId !== 2) ? rect.right - 60 : rect.left + 60;
    const y = rect.top - 20;
    spawnFloatingText(`+${formatNumber(rate)}`, x, y);
  }

  if (floorId === 3) {
    const truck = document.querySelector(".shipping-truck");
    if (truck) {
      truck.classList.add("loading");
      setTimeout(() => truck.classList.remove("loading"), 400);
      
      if (gameState.totalItemsShipped[2] % 5 === 0) {
        truck.classList.add("delivering");
        setTimeout(() => truck.classList.remove("delivering"), 2000);
      }
    }
  }

  updateUI();
}

// ==========================================
// HỆ THỐNG VÒNG LẶP STATE TICKING (EVERY 50MS)
// ==========================================
let lastTickTime = Date.now();

function gameTick() {
  const now = Date.now();
  const dt = (now - lastTickTime) / 1000;
  lastTickTime = now;

  if (gameState.boostActive) {
    gameState.boostTimeLeft -= dt;
    const boostBtn = document.getElementById("btn-boost");
    const boostTimer = document.getElementById("boost-timer");
    const boostVignette = document.getElementById("boost-vignette");
    
    if (gameState.boostTimeLeft <= 0) {
      gameState.boostActive = false;
      gameState.boostTimeLeft = 0;
      boostBtn.classList.remove("active");
      boostVignette.classList.remove("active");
      boostTimer.innerText = "Sẵn sàng";
      updateUI();
    } else {
      boostTimer.innerText = `${Math.ceil(gameState.boostTimeLeft)}s`;
    }
  }

  for (let floorId = 1; floorId <= 3; floorId++) {
    const floor = gameState.floors[floorId];

    if (!floor.unlocked) continue;

    if (floor.managerHired && !floor.isWorking) {
      startWorkCycle(floorId);
    }

    if (floor.isWorking) {
      const cycleSpeed = floor.speed;
      floor.progress += (dt / cycleSpeed) * 100;

      const progressBar = document.getElementById(`f${floorId}-progress-bar`);
      if (progressBar) {
        progressBar.style.width = `${Math.min(100, floor.progress)}%`;
      }

      if (floor.progress >= 100) {
        floor.progress = 0;
        floor.isWorking = false;

        spawnItemOnBelt(floorId);

        if (!floor.managerHired) {
          const hamsters = document.querySelectorAll(`#workstations-${floorId} .hamster-svg`);
          hamsters.forEach(hamster => {
            hamster.classList.remove("working");
            hamster.classList.add("breathing");
          });
        }
      }
    }
  }
}

// ==========================================
// HÀNH ĐỘNG NÂNG CẤP & MỞ KHÓA TẦNG & THUÊ MGR
// ==========================================
function buyUpgrade(floorId) {
  const floor = gameState.floors[floorId];
  const upgradeInfo = getUpgradeCost(floorId, floor.level, gameState.activeMult);
  
  if (gameState.gold < upgradeInfo.cost) return;

  gameState.gold -= upgradeInfo.cost;

  if (floor.level === 0) {
    floor.unlocked = true;
    floor.level = 1;
    AudioSystem.playUnlockSound();
    
    setTimeout(() => {
      const hamsters = document.querySelectorAll(`#workstations-${floorId} .hamster-svg`);
      hamsters.forEach(h => h.classList.add("happy"));
      setTimeout(() => hamsters.forEach(h => h.classList.remove("happy")), 600);
    }, 100);
  } else {
    floor.level += upgradeInfo.levels;
    AudioSystem.playLevelUpSound();

    const hamsters = document.querySelectorAll(`#workstations-${floorId} .hamster-svg`);
    hamsters.forEach(h => {
      h.classList.add("happy");
      setTimeout(() => h.classList.remove("happy"), 600);
    });
  }

  trackQuestProgress("level_up", floorId, floor.level);

  saveGame();
  updateUI();
}

function hireManager(floorId) {
  const floor = gameState.floors[floorId];
  if (!floor.unlocked || floor.managerHired || gameState.gem < floor.managerCost) return;

  gameState.gem -= floor.managerCost;
  floor.managerHired = true;

  AudioSystem.playUnlockSound();

  saveGame();
  updateUI();
}

function activateBoost() {
  if (gameState.boostActive) return;

  if (gameState.gem >= 2) {
    gameState.gem -= 2;
  }

  gameState.boostActive = true;
  gameState.boostTimeLeft = 30.0;

  const boostBtn = document.getElementById("btn-boost");
  boostBtn.classList.add("active");

  const boostVignette = document.getElementById("boost-vignette");
  if (boostVignette) {
    boostVignette.classList.add("active");
  }

  AudioSystem.playUnlockSound();
  
  const btnRect = boostBtn.getBoundingClientRect();
  spawnFloatingText("BOOST TỐC ĐỘ X2! ⚡", btnRect.left + 50, btnRect.top - 20);

  updateUI();
}

// ==========================================
// HỆ THỐNG LƯU TRỮ VÀ KHỞI ĐỘNG (SAVE & LOAD)
// ==========================================
const SAVE_KEY = "HamsterFactoryTycoon_SaveState";

function saveGame() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(gameState));
}

function loadGame() {
  const saved = localStorage.getItem(SAVE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      gameState = Object.assign({}, DEFAULT_STATE, parsed);
      
      // BẮT BUỘC ÉP BUỘC TRẠNG THÁI MAX CẤP ĐỂ GHI ĐÈ LÊN SAVE CŨ CỦA TRÌNH DUYỆT
      if (gameState.gold < 900000000000) {
        gameState.gold = 999900000000;
      }
      if (gameState.gem < 9999) {
        gameState.gem = 9999;
      }
      for (let fId = 1; fId <= 3; fId++) {
        if (!gameState.floors[fId]) {
          gameState.floors[fId] = JSON.parse(JSON.stringify(DEFAULT_STATE.floors[fId]));
        }
        if (gameState.floors[fId].level < 100) {
          gameState.floors[fId].level = 100;
          gameState.floors[fId].unlocked = true;
          gameState.floors[fId].managerHired = true;
        }
      }
      saveGame(); // Lưu lại ngay để cập nhật vĩnh viễn
      
      for (let f in gameState.floors) {
        gameState.floors[f].isWorking = false;
        gameState.floors[f].progress = 0;
      }
      gameState.boostActive = false;
      gameState.boostTimeLeft = 0;
    } catch (e) {
      console.warn("Lỗi đọc dữ liệu save cũ, khởi động lại trạng thái max mặc định:", e);
      gameState = JSON.parse(JSON.stringify(DEFAULT_STATE));
      saveGame();
    }
  } else {
    gameState = JSON.parse(JSON.stringify(DEFAULT_STATE));
    saveGame();
  }
}

function resetGame() {
  if (confirm("Bạn có chắc chắn muốn chơi lại từ đầu? Mọi tiến trình sẽ bị xóa.")) {
    localStorage.removeItem(SAVE_KEY);
    gameState = JSON.parse(JSON.stringify(DEFAULT_STATE));
    AudioSystem.playClickSound();
    saveGame();
    updateUI();
  }
}

// ==========================================
// KHỞI TẠO BẮT ĐẦU GAME
// ==========================================
window.addEventListener("DOMContentLoaded", () => {
  loadGame();

  for (let floorId = 1; floorId <= 3; floorId++) {
    document.getElementById(`f${floorId}-upgrade`).addEventListener("click", () => buyUpgrade(floorId));
    document.getElementById(`f${floorId}-hire`).addEventListener("click", () => hireManager(floorId));
  }

  const multButtons = document.querySelectorAll(".btn-mult");
  multButtons.forEach(btn => {
    btn.addEventListener("click", (e) => {
      const parentPanel = btn.closest(".floor-panel");
      const floorMults = parentPanel.querySelectorAll(".btn-mult");
      floorMults.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");

      gameState.activeMult = btn.dataset.mult;
      AudioSystem.playClickSound();
      updateUI();
    });
  });

  document.getElementById("btn-boost").addEventListener("click", activateBoost);

  document.getElementById("btn-save").addEventListener("click", () => {
    saveGame();
    AudioSystem.playClickSound();
    const btnRect = document.getElementById("btn-save").getBoundingClientRect();
    spawnFloatingText("Đã Lưu Game! 💾", btnRect.left, btnRect.top - 20);
  });

  document.getElementById("btn-reset").addEventListener("click", resetGame);

  const audioBtn = document.getElementById("btn-audio");
  const audioIndicator = document.getElementById("audio-indicator");
  
  audioBtn.addEventListener("click", () => {
    const isEnabled = AudioSystem.toggle();
    if (isEnabled) {
      audioBtn.innerText = "🔊";
      audioIndicator.querySelector("span").innerText = "Nhạc: BẬT";
      audioIndicator.classList.add("active");
      setTimeout(() => audioIndicator.classList.remove("active"), 2000);
    } else {
      audioBtn.innerText = "🔇";
      audioIndicator.querySelector("span").innerText = "Nhạc: TẮT";
      audioIndicator.classList.add("active");
      setTimeout(() => audioIndicator.classList.remove("active"), 2000);
    }
  });

  updateUI();

  setInterval(gameTick, 50);

  setInterval(saveGame, 15000);
});
