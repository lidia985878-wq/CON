/* ===== 飾品、家具、房間主題的對戰效果（數值都在這裡調） =====
   atk 傷害%、def 減傷%、hp 最大 HP%、crit 暴擊率%、catch 邀請成功率%、
   exp 對戰經驗%、regen 每回合回復最大 HP 的%、energy 開場能量 */
const ACC_FX = {                       // 飾品：只加給穿戴的那一隻
  cat_ears: { crit: 4 }, angel_halo: { regen: 4 }, maid_headband: { exp: 10 }, devil_horns: { atk: 8, def: -4 },
  hat: { catch: 6 }, crown: { atk: 4, def: 4, hp: 4 }, bow: { hp: 8 }, glasses: { crit: 6 },
  scarf: { def: 7 }, star: { crit: 3, catch: 4 }, flower: { regen: 3 }, book: { exp: 8 }
};
const FURN_FX = {                      // 家具：擺出來才生效，全隊共享
  rug: { hp: 3 }, desk: { exp: 8 }, bed: { hp: 7 }, plant: { regen: 2 },
  lantern: { atk: 5 }, scroll: { crit: 4 }, bowl: { def: 4 }, toy: { catch: 5 }
};
const THEME_FX = { wood: { hp: 2 }, temple: { atk: 4 }, bamboo: { def: 4 }, night: { energy: 1 } }; // 使用中的主題
const FX_LABEL = { atk: "傷害", def: "減傷", hp: "HP", crit: "暴擊", catch: "邀請", exp: "經驗", regen: "每回合回復", energy: "開場能量" };
const FX_CAP = { def: 25, regen: 8, crit: 25 };

const fxText = fx => Object.entries(fx || {}).filter(([, v]) => v)
  .map(([k, v]) => `${FX_LABEL[k]} ${v > 0 ? "+" : ""}${v}${k === "energy" ? "" : "%"}`).join("、") || "無";
function sumFx(list) {
  const out = Object.fromEntries(Object.keys(FX_LABEL).map(k => [k, 0]));
  list.forEach(fx => Object.entries(fx || {}).forEach(([k, v]) => out[k] += v));
  Object.entries(FX_CAP).forEach(([k, max]) => out[k] = Math.min(max, out[k]));
  return out;
}
const roomFx = () => [THEME_FX[progress?.petRoom?.theme], ...(progress?.petRoom?.placedFurn || []).map(id => FURN_FX[id])];
/* 這隻寵物實際吃到的加成＝身上的飾品＋房間＋被動技能 */
const gearOf = id => sumFx([...Object.values(wearOf(id)).map(a => ACC_FX[a]), ...roomFx(), ...learned(id).map(k => SKILLS[k].fx)]);
