/* ===== 8-bit Pixel Pet Room System ===== */
const PR_THEMES = [
  { id: "wood", name: "經典木屋", cost: 0, wall: "#f5e6c8", wall2: "#ecd7b0", trim: "#8b633d", floor1: "#d6a874", floor2: "#c89762", win: "#8ecae6" },
  { id: "temple", name: "孔廟紅牆", cost: 6, wall: "#c95b4e", wall2: "#b44a3e", trim: "#5c2a1f", floor1: "#cbd5e1", floor2: "#b8c5d6", win: "#ffe8a3" },
  { id: "bamboo", name: "竹林書齋", cost: 8, wall: "#d9ebd4", wall2: "#c3deb9", trim: "#567d46", floor1: "#d4b996", floor2: "#c2a580", win: "#b8e994" },
  { id: "night", name: "星空夜閣", cost: 10, wall: "#2b3a67", wall2: "#222f55", trim: "#1a2238", floor1: "#495867", floor2: "#3b4754", win: "#141b2d" }
];

const PR_FURNITURE = [
  { id: "rug", name: "紅金地毯", icon: "🟥", cost: 0, x: 100, y: 158, w: 120, h: 42 },
  { id: "desk", name: "書案筆墨", icon: "📚", cost: 4, x: 22, y: 124, w: 68, h: 48 },
  { id: "bed", name: "暖暖寵物窩", icon: "🛏️", cost: 5, x: 230, y: 146, w: 64, h: 36 },
  { id: "plant", name: "翠竹盆栽", icon: "🎋", cost: 3, x: 256, y: 106, w: 34, h: 52 },
  { id: "lantern", name: "吉祥紅燈籠", icon: "🏮", cost: 4, x: 148, y: 18, w: 26, h: 34 },
  { id: "scroll", name: "孔廟卷軸", icon: "📜", cost: 5, x: 192, y: 38, w: 42, h: 54 },
  { id: "bowl", name: "美食飼料碗", icon: "🥣", cost: 2, x: 46, y: 186, w: 36, h: 20 },
  { id: "toy", name: "毛線球", icon: "🧶", cost: 3, x: 210, y: 192, w: 26, h: 22 }
];
/* 上傳 assets/furniture/代號.png 即可換圖示或新增家具 */
Object.entries(ASSETS.furniture).forEach(([id, a]) => {
  const old = PR_FURNITURE.find(f => f.id === id);
  if (old) old.img = a.src;
  else PR_FURNITURE.push({ id, name: a.name, icon: "🎁", cost: a.cost, img: a.src });
});

let prState = {
  raf: null,
  tab: "theme",
  tick: 0,
  pet: { x: 160, y: 170, tx: 160, ty: 170, dir: 1, action: "idle", actionTimer: 0 },
  particles: []
};

const prPetImgCache = {};

function getPrPetImage(petInfo) {
  if (!petInfo) return null;
  // 優先使用 PET_CATALOG 的 src，否則嘗試對應 assets/pets/{id}.webp
  const src = petInfo.src || (typeof PETS_FOLDER !== "undefined" ? `${PETS_FOLDER}/${encodeURIComponent(petInfo.id)}.webp` : `assets/pets/${encodeURIComponent(petInfo.id)}.webp`);
  if (!prPetImgCache[src]) {
    const img = new Image();
    img.src = src;
    prPetImgCache[src] = img;
  }
  const cached = prPetImgCache[src];
  return (cached && cached.complete && cached.naturalWidth > 0) ? cached : null;
}

function ensurePetRoomData() {
  if (!progress) return;
  if (!progress.pets) progress.pets = [];
  if (!progress.activePet || !progress.pets.includes(progress.activePet)) {
    progress.activePet = progress.pets[0] || null;
  }
  if (!progress.petRoom) {
    progress.petRoom = {
      theme: "wood",
      ownedThemes: ["wood"],
      placedFurn: ["rug"],
      ownedFurn: ["rug"],
      spentStars: 0,
      stats: {}
    };
  }
  const pr = progress.petRoom;
  if (!pr.stats) pr.stats = {};
  if (typeof pr.spentStars !== "number") pr.spentStars = 0;
  progress.pets.forEach(id => {
    if (!pr.stats[id]) {
      pr.stats[id] = { lv: 1, exp: 0, hunger: 80, happy: 85, clean: 90 };
    }
  });
}

function starBalance() {
  if (isDev()) return 9999; // 測試帳號：星星無限
  return Math.max(0, (progress.stars || 0) + (progress.vocStars || 0) - (progress.petRoom?.spentStars || 0));
}
function starText() { return isDev() ? "∞" : starBalance(); }

function getAvailableStars() {
  ensurePetRoomData();
  return starBalance();
}

function openPetRoom() {
  if (!progress) { toast("請先登入冒險島！"); return; }
  if (!(progress.pets || []).length) { toast("還沒有寵物，先通關並挑戰加碼遊戲吧！"); return; }
  ensurePetRoomData();
  prDecay();
  prState.studyKey = null;
  $("prQuiz").classList.add("hidden");
  show("petRoomView");
  renderPetRoomUI();
  save();
  initPetRoomCanvas();
}

function closePetRoom() {
  if (prState.raf) { cancelAnimationFrame(prState.raf); prState.raf = null; }
  backHome();
}

function switchDecoTab(tab) {
  prState.tab = tab;
  $("prTabTheme").classList.toggle("active", tab === "theme");
  $("prTabFurn").classList.toggle("active", tab === "furn");
  renderDecoGrid();
}

function renderPetRoomUI() {
  ensurePetRoomData();
  const pr = progress.petRoom;
  const activeId = progress.activePet;
  const pInfo = PET_CATALOG.find(p => p.id === activeId) || { id: activeId, name: "小夥伴", emoji: "🐱" };
  const st = pr.stats[activeId];

  $("prStars").textContent = starText();
  $("prCoins").textContent = (progress.stars || 0) + (progress.vocStars || 0);
  $("prActiveName").textContent = pInfo.name;
  $("prLevelBadge").textContent = "Lv." + st.lv;
  $("prPetCount").textContent = `${progress.pets.length}/${PET_CATALOG.length}`;

  const needExp = st.lv * 100;
  const expPct = Math.min(100, Math.round((st.exp / needExp) * 100));
  $("prExpText").textContent = `EXP ${st.exp}/${needExp}`;
  $("prBarHunger").style.width = st.hunger + "%"; $("prValHunger").textContent = st.hunger;
  $("prBarHappy").style.width = st.happy + "%";   $("prValHappy").textContent = st.happy;
  $("prBarClean").style.width = st.clean + "%";   $("prValClean").textContent = st.clean;
  $("prBarExp").style.width = expPct + "%";       $("prValExp").textContent = expPct + "%";

  let mood = "心情很好，正在房間裡散步～";
  if (st.hunger <= 0) mood = "餓到沒力氣出戰了，先到商店買食物吧！";
  else if (st.hunger < 35) mood = "肚子有點餓了，快來餵食吧！";
  else if (st.clean < 35) mood = "好像有點髒了，洗個澡會更開心！";
  else if (st.happy < 35) mood = "想跟你一起玩耍或摸摸頭～";
  $("prMoodText").textContent = mood;

  $("prPetSelect").innerHTML = progress.pets.map(id => {
  const info = PET_CATALOG.find(x => x.id === id) || { id, name: id, emoji: "🐾" };
  const isAct = id === activeId;
  const stageNow = petStageOf(id), artNow = PET_STAGE_ART[id]?.[stageNow] || PET_OWN_ART[id]?.[stageNow] || info.src;
  const iconHtml = artNow
    ? `<img src="${artNow}" alt="${info.name}" style="width:22px;height:22px;object-fit:contain;image-rendering:pixelated;">`
    : (petForm(info, stageNow) || "🌟");
  return `<button class="pr-pet-chip ${isAct ? "active" : ""}" onclick="switchRoomPet('${id}')">${iconHtml} ${info.name}</button>`;
}).join("");

  renderDecoGrid();
  renderPetRoomExtras();
}

function switchRoomPet(id) {
  if (!progress.pets.includes(id)) return;
  petSfx("select");
  progress.activePet = id;
  ensurePetRoomData();
  save();
  spawnPrParticles(prState.pet.x, prState.pet.y - 24, "✨", 6);
  renderPetRoomUI();
}

function renderDecoGrid() {
  const pr = progress.petRoom;
  const avail = getAvailableStars();
  if (prState.tab === "theme") {
    $("prDecoGrid").innerHTML = PR_THEMES.map(t => {
      const owned = pr.ownedThemes.includes(t.id);
      const active = pr.theme === t.id;
      return `<button class="pr-deco-item ${active ? "placed" : ""}" onclick="selectOrBuyTheme('${t.id}')">
        <div class="d-top"><span>${t.name}</span><span>${active ? "✓使用中" : (owned ? "套用" : "")}</span></div>
        <div class="d-cost">${owned ? "已擁有" : `需要 ${t.cost} ★ ${avail < t.cost ? "(不足)" : ""}`}</div>
        <div class="fx-tag">使用時：${fxText(THEME_FX[t.id])}</div>
      </button>`;
    }).join("");
  } else {
    $("prDecoGrid").innerHTML = PR_FURNITURE.map(f => {
      const owned = pr.ownedFurn.includes(f.id);
      const placed = pr.placedFurn.includes(f.id);
      return `<button class="pr-deco-item ${placed ? "placed" : ""}" onclick="toggleOrBuyFurn('${f.id}')">
        <div class="d-top"><span>${f.img ? `<img src="${f.img}" alt="" style="width:1.6em;height:1.6em;object-fit:contain;vertical-align:middle">` : f.icon} ${f.name}</span><span>${placed ? "✓已擺放" : (owned ? "擺放" : "")}</span></div>
        <div class="d-cost">${owned ? (placed ? "點擊收起" : "點擊擺上") : `需要 ${f.cost} ★ ${avail < f.cost ? "(不足)" : ""}`}</div>
        <div class="fx-tag">全隊：${fxText(FURN_FX[f.id])}</div>
      </button>`;
    }).join("");
  }
}

function selectOrBuyTheme(id) {
  const t = PR_THEMES.find(x => x.id === id);
  if (!t) return;
  const pr = progress.petRoom;
  if (!pr.ownedThemes.includes(id)) {
    if (getAvailableStars() < t.cost) { toast("可用星星不足，先去闖關賺星星吧！"); return; }
    pr.spentStars += t.cost;
    pr.ownedThemes.push(id);
    toast(`解鎖主題：${t.name}！-${t.cost} ★`);
  }
  pr.theme = id;
  petSfx("coin"); save();
  spawnPrParticles(160, 80, "✨", 8);
  renderPetRoomUI();
}

function toggleOrBuyFurn(id) {
  const f = PR_FURNITURE.find(x => x.id === id);
  if (!f) return;
  const pr = progress.petRoom;
  if (!pr.ownedFurn.includes(id)) {
    if (getAvailableStars() < f.cost) { toast("可用星星不足，先去闖關賺星星吧！"); return; }
    pr.spentStars += f.cost;
    pr.ownedFurn.push(id);
    pr.placedFurn.push(id);
    toast(`購買並擺放：${f.name}！-${f.cost} ★`);
  } else {
    if (pr.placedFurn.includes(id)) {
      pr.placedFurn = pr.placedFurn.filter(x => x !== id);
      toast(`已收起：${f.name}`);
    } else {
      pr.placedFurn.push(id);
      toast(`已擺放：${f.name}`);
    }
  }
  petSfx("coin"); save();
  spawnPrParticles(f.x + f.w / 2, f.y + f.h / 2, "✨", 6);
  renderPetRoomUI();
}

/* 每日次數與任務（跟著玩家，不跟寵物，換寵物也不能刷） */
const PR_LIMIT = { play: 3, bath: 2, study: 5 };
/* ---------- 寵物音效（即時合成，可開關，設定會記住） ---------- */
let petMuted = store.l.getItem("cq_pet_sfx") === "off";
/* 每個音：[延遲秒, 起始頻率, 結束頻率, 長度, 音量, 波形] */
const PET_SOUNDS = {
  select: [[0,660,990,.09,.15,"triangle"]],
  eat: [[0,300,180,.07,.2,"square"],[.11,320,190,.07,.2,"square"],[.22,520,780,.12,.14]],
  play: [[0,523,784,.1,.16,"triangle"],[.1,659,988,.1,.16,"triangle"],[.2,784,1175,.16,.16,"triangle"]],
  bath: [[0,600,1400,.09,.12],[.08,800,1700,.08,.1],[.18,500,1300,.1,.12],[.27,900,1900,.08,.1]],
  pat: [[0,700,1100,.12,.15],[.1,900,1400,.14,.13]],
  coin: [[0,988,988,.08,.12,"square"],[.08,1319,1319,.2,.12,"square"]],
  correct: [[0,784,784,.1,.18,"triangle"],[.09,1175,1175,.18,.18,"triangle"]],
  wrong: [[0,240,120,.25,.14,"square"]],
  levelup: [[0,523,523,.1,.18,"triangle"],[.1,659,659,.1,.18,"triangle"],[.2,784,784,.1,.18,"triangle"],[.3,1047,1047,.32,.2,"triangle"]],
  reward: [[0,880,880,.1,.15,"triangle"],[.1,1109,1109,.1,.15,"triangle"],[.2,1319,1760,.3,.16,"triangle"]],
  encounter: [[0,196,392,.14,.12,"square"],[.16,196,392,.14,.12,"square"],[.32,294,587,.28,.13,"square"]],
  swing: [[0,500,200,.12,.12,"triangle"]],
  impact: [[0,180,60,.18,.3]],
  crit: [[0,220,50,.25,.35],[0,1400,500,.14,.14,"square"]],
  fire: [[0,160,620,.3,.12,"sawtooth"]],
  water: [[0,900,250,.3,.18],[.08,1100,350,.25,.12]],
  grass: [[0,1200,600,.14,.14,"triangle"],[.1,1000,500,.16,.12,"triangle"]],
  ultra: [[0,110,880,.5,.14,"sawtooth"],[.12,220,1320,.45,.12,"square"]],
  guard: [[0,1500,1400,.09,.14,"square"],[.05,750,740,.28,.14,"triangle"]],
  heal: [[0,523,1047,.25,.14],[.14,659,1319,.3,.14]],
  charge: [[0,100,300,.55,.14,"sawtooth"]],
  swap: [[0,400,900,.14,.14,"triangle"]],
  throw: [[0,350,1100,.4,.12]],
  wobble: [[0,420,300,.09,.18,"triangle"]],
  escape: [[0,700,200,.3,.14,"square"]],
  win: [[0,784,784,.12,.16,"triangle"],[.12,988,988,.12,.16,"triangle"],[.24,1319,1319,.12,.16,"triangle"],[.38,1568,1568,.4,.18,"triangle"]],
  lose: [[0,392,370,.22,.16,"triangle"],[.24,330,310,.22,.16,"triangle"],[.48,262,196,.5,.16,"triangle"]]
};
function petSfx(kind, delay = 0) {
  if (petMuted || !PET_SOUNDS[kind] || !arcAudio()) return;
  try {
    const t = arcAC.currentTime + delay;
    PET_SOUNDS[kind].forEach(([at, f1, f2, dur, vol, type]) => arcTone(t + at, f1, f2, dur, vol, type));
  } catch (e) {}
}
function syncPetSfxButtons() {
  document.querySelectorAll(".pet-sfx-btn").forEach(b => {
    b.textContent = petMuted ? "🔇 寵物音效：關" : "🔊 寵物音效：開";
    b.setAttribute("aria-pressed", String(!petMuted));
  });
}
function togglePetSfx() {
  petMuted = !petMuted;
  try { store.l.setItem("cq_pet_sfx", petMuted ? "off" : "on"); } catch (e) {}
  syncPetSfxButtons();
  petSfx("select");
}
syncPetSfxButtons();

function prToday() {
  const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const pr = progress.petRoom;
  if (!pr.daily || pr.daily.d !== day) pr.daily = { d: day, feed: 0, play: 0, bath: 0, study: 0, pat: 0, done: false };
  return pr.daily;
}

/* 依離開時間讓狀態慢慢下降（飽食度可降到 0，歸零無法出戰；心情與清潔最低 20） */
function prDecay() {
  const now = Date.now();
  Object.values(progress.petRoom.stats).forEach(st => {
    if (!st.ts) { st.ts = now; return; }
    const h = Math.floor((now - st.ts) / 3600000);
    if (h < 1) return;
    const drop = (v, rate, min = 20) => Math.min(v, Math.max(min, v - h * rate));
    st.hunger = drop(st.hunger, 2, 0);
    st.happy = drop(st.happy, 1);
    st.clean = drop(st.clean, 1);
    st.ts += h * 3600000;
  });
}

function prGainExp(st, exp) {
  st.exp += exp;
  if (st.lv >= petCap() && st.exp >= st.lv * 100) { st.exp = st.lv * 100 - 1; toast(`寵物已達上限 Lv.${petCap()}，提升冒險家階級即可繼續成長`); }
  while (st.lv < petCap() && st.exp >= st.lv * 100) {
    st.exp -= st.lv * 100;
    st.lv += 1;
    petGrow(petIdOf(st), st);
    spawnPrParticles(prState.pet.x, prState.pet.y - 30, "🎉", 10);
    if (!battleSettling) petSfx("levelup", .2); // 對戰結算時由動畫播放
    toast(`🎉 恭喜！寵物升級到 Lv.${st.lv}！`);
  }
}

function prCheckTasks(st) {
  const d = prToday();
  if (d.done || !(d.feed && d.play && d.bath && d.study)) return;
  d.done = true;
  petSfx("reward", .4);
  showDrop("🏅 今日任務全部完成！EXP +50");
  prGainExp(st, 50);
}

function petCareAction(type) {
  ensurePetRoomData();
  const pr = progress.petRoom;
  const st = pr.stats[progress.activePet];
  const d = prToday();
  if (!isDev() && PR_LIMIT[type] && d[type] >= PR_LIMIT[type]) { toast("今天的次數用完了，明天再來吧！"); return; }

  if (type === "study") { openPetStudy(); return; }
  if (type === "feed") { feedPet("rice"); return; }
  if (type === "play") {
    st.happy = Math.min(100, st.happy + 25);
    st.hunger = Math.max(0, st.hunger - 8);
    prState.pet.action = "jump";
    prState.pet.actionTimer = 40;
    spawnPrParticles(prState.pet.x, prState.pet.y - 24, "💖", 6);
    petSfx("play");
    toast("玩得好開心！心情值 +25");
  } else if (type === "bath") {
    if (st.clean >= 100) { toast("寵物現在很乾淨喔！"); return; }
    st.clean = Math.min(100, st.clean + 35);
    st.happy = Math.min(100, st.happy + 5);
    spawnPrParticles(prState.pet.x, prState.pet.y - 18, "🫧", 7);
    petSfx("bath");
    toast("洗得香噴噴！清潔度 +35");
  }
  d[type]++;
  prCheckTasks(st);
  save();
  renderPetRoomUI();
}

/* 食物：購買後立即餵給目前的寵物 */
const PR_FOODS = [
  { id: "free", icon: "🌾", name: "每日免費飼料", cost: 0, hunger: 30, happy: 0, exp: 0, daily: true },
  { id: "cracker", icon: "🍪", name: "小餅乾", cost: 1, hunger: 15, happy: 5, exp: 10 },
  { id: "rice", icon: "🍙", name: "飯糰", cost: 2, hunger: 30, happy: 10, exp: 25 },
  { id: "fish", icon: "🐟", name: "烤魚", cost: 3, hunger: 50, happy: 15, exp: 35 },
  { id: "feast", icon: "🍱", name: "孔府大餐", cost: 5, hunger: 100, happy: 25, exp: 60 }
];

function feedPet(id) {
  ensurePetRoomData();
  const f = PR_FOODS.find(x => x.id === id);
  if (!f) return;
  const pr = progress.petRoom, st = pr.stats[progress.activePet], d = prToday();
  if (f.daily && d.freeFood && !isDev()) { toast("今天的免費飼料領過了，明天再來！"); return; }
  if (st.hunger >= 100) { toast("寵物已經吃飽了！"); return; }
  if (getAvailableStars() < f.cost) { toast(`${f.name}需要 ${f.cost} 顆可用星星喔！`); return; }
  pr.spentStars += f.cost;
  st.hunger = Math.min(100, st.hunger + f.hunger);
  st.happy = Math.min(100, st.happy + f.happy);
  spawnPrParticles(prState.pet.x, prState.pet.y - 20, f.icon, 5);
  petSfx("eat");
  toast(f.daily ? `吃了${f.name}！飽食度 +${f.hunger}` : `吃了${f.name}！-${f.cost} ★、飽食度 +${f.hunger}、EXP +${f.exp}`);
  prGainExp(st, f.exp);
  if (f.daily) d.freeFood = true;
  d.feed++;
  prCheckTasks(st);
  save();
  renderPetRoomUI();
}

/* 讀書：答一題單字，答對才有 EXP；答錯會進殭屍谷 */
function openPetStudy() {
  const box = $("prQuiz");
  if (!box.classList.contains("hidden")) return; // 題目未答完不能換題
  const k = prState.studyKey ?? Math.floor(Math.random() * WORDS.length);
  prState.studyKey = k;
  const w = WORDS[k], opts = shuffle([w.en, ...pickEnglishOther(w.en, 3, w)]);
  box.innerHTML = `<b>📖 ${w.zh}</b><div class="pr-opts">${opts.map(() => '<button type="button" class="secondary"></button>').join("")}</div>`;
  box.querySelectorAll("button").forEach((b, i) => { b.textContent = opts[i]; b.dataset.ok = opts[i] === w.en ? 1 : 0; b.onclick = () => answerPetStudy(k, opts[i]); });
  box.classList.remove("hidden");
  const list = box.querySelector(".pr-opts");
  startAnswerTimer(list, answerSeconds(w.zh + opts.join("")), () => answerPetStudy(k, null));
  tryHint(progress.activePet, list);
}

function answerPetStudy(k, choice) {
  stopAnswerTimer();
  const d = prToday();
  const box = $("prQuiz");
  box.classList.add("hidden");
  prState.studyKey = null;
  if (!isDev() && d.study >= PR_LIMIT.study) return;
  d.study++;
  const st = progress.petRoom.stats[progress.activePet];
  if (choice === WORDS[k].en) {
    petTrain();
    st.hunger = Math.max(0, st.hunger - 10);
    st.clean = Math.max(10, st.clean - 5);
    spawnPrParticles(prState.pet.x, prState.pet.y - 24, "⭐", 6);
    petSfx("correct");
    toast("答對了！EXP +40");
    prGainExp(st, 40);
  } else {
    progress.wrong[k] = { need: 2 };
    if (!progress.everWrong) progress.everWrong = {};
    progress.everWrong[k] = true;
    petSfx("wrong");
    speak(WORDS[k].en);
    toast(`${choice === null ? "⏰ 時間到！" : ""}正確是 ${WORDS[k].en}，已加入錯題殭屍谷`);
  }
  prCheckTasks(st);
  save();
  renderPetRoomUI();
}

