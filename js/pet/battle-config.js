/* ===== 屬性、進化、招式、對戰、圖鑑 ===== */
const MON_TYPES = { fire: "🔥火", water: "💧水", grass: "🌿草" };
const MON_BEATS = { fire: "grass", grass: "water", water: "fire" };
const MON_TYPE_OF = { cat: "fire", fox: "fire", dragon: "fire", chick: "fire", dog: "water", panda: "grass", rabbit: "grass", frog: "water", owl: "grass", hamster: "grass", 張HF: "water", qilin: "grass", suzaku: "fire", xuanwu: "water", koi: "water", baihu: "fire", bamboo: "grass", 施YH: "grass", 許CL: "fire", 許TJ: "grass", 何CC: "fire", 李YT: "water", 劉KY: "grass", 唐PH: "water", 張HF花: "water", 張CC: "water", 陳TK: "fire", 廖CC: "fire", 謝ML: "grass", 李HH: "fire", 郭PW: "fire" };
const MON_SKILL = { fire: "火花衝擊", water: "水波衝擊", grass: "葉刃衝擊" };
const BATTLE_LIMIT = 5;
const WILD_RARE_CHANCE = 0.19; // 每場遇到稀有寵物的機率
const WILD_LV_RANGE = [-2, 1]; // 野生寵物等級：出戰寵物等級 -2 ～ +1（最低 Lv.1）
const DAILY_BALLS = 5;   // 每日免費邀請球（所有對戰場次共用，隔天重置、不累積）
const BALL_PRICE = 3;    // 加購一顆邀請球所需星星
const CATCH_BASE = 0;    // 邀請基本成功率

const freeBalls = () => Math.max(0, DAILY_BALLS - (prToday().balls || 0));
const ballCount = () => isDev() ? Infinity : freeBalls() + (progress.petRoom.extraBalls || 0);
const ballText = () => isDev() ? "∞" : ballCount();

/* 先扣當日免費球，用完才扣加購球 */
function useBall() {
  if (isDev()) return;
  const d = prToday();
  if (freeBalls() > 0) d.balls = (d.balls || 0) + 1;
  else progress.petRoom.extraBalls--;
}

function buyBall() {
  ensurePetRoomData();
  if (getAvailableStars() < BALL_PRICE) { toast("可用星星不足，先去闖關賺星星吧！"); return; }
  const pr = progress.petRoom;
  pr.spentStars += BALL_PRICE;
  pr.extraBalls = (pr.extraBalls || 0) + 1;
  petSfx("coin");
  save();
  renderPetRoomUI();
  toast(`購買邀請球 ×1！-${BALL_PRICE} ★`);
}
let battle = null, battleSettling = false;
const monType = id => MON_TYPE_OF[id] || Object.keys(MON_TYPES)[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 3];
const STAGE2_LV = 10, STAGE3_LV = 20; // 成長期、完全體解鎖等級
const monStage = lv => lv >= STAGE3_LV ? 3 : lv >= STAGE2_LV ? 2 : 1;
const monStageName = lv => ["幼年期", "成長期", "完全體"][monStage(lv) - 1];
const monHp = lv => 60 + lv * 10 + monStage(lv) * 10;
const monInfo = id => PET_CATALOG.find(p => p.id === id) || { id, name: id, emoji: "🐾" };
const monFace = (p, stage = 1, wear = {}) => petIconHTML(p, wear, stage);

