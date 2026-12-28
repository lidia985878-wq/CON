/* ===== 技能樹：學習／遺忘（數值都在這裡調） ===== */
const MAX_ACTIVE = 3;        // 最多同時學會的主動招式
const SKILL_FORGET_COST = 1; // 遺忘一招要花的星星

/* active：對戰招式（energy 耗能、pow 威力）；fx：被動加成（同 gear.js 的項目） */
const SKILL_BRANCHES = [["atk", "⚔️ 猛攻"], ["def", "🛡️ 守護"], ["sup", "✨ 輔助"], ["elem", "🌈 屬性奧義"]];
const SKILLS = {
  a1: { branch: "atk", name: "🐾 爪擊連打", cost: 1, active: { energy: 1, pow: 28 }, desc: "高威力的無屬性攻擊" },
  a2: { branch: "atk", name: "🔥 鬥志", cost: 1, req: "a1", fx: { atk: 6 } },
  a3: { branch: "atk", name: "🎯 看穿弱點", cost: 2, req: "a2", fx: { crit: 8 } },
  a4: { branch: "atk", name: "💢 背水一戰", cost: 3, req: "a3", active: { energy: 2, pow: 38 }, desc: "HP 低於一半時傷害×1.5" },
  g1: { branch: "def", name: "💪 強健", cost: 1, fx: { hp: 8 } },
  g2: { branch: "def", name: "🧱 鐵壁", cost: 1, req: "g1", fx: { def: 6 } },
  g3: { branch: "def", name: "🌵 荊棘之盾", cost: 2, req: "g2", active: { energy: 1, pow: 0 }, desc: "減傷 60%，反彈受到傷害的八成" },
  g4: { branch: "def", name: "🕯️ 不屈", cost: 3, req: "g3", desc: "每場一次，倒下時保留 1 HP" },
  s1: { branch: "sup", name: "🌀 集氣", cost: 1, active: { energy: 0, pow: 0 }, desc: "能量 +2，不攻擊" },
  s2: { branch: "sup", name: "🌱 自癒", cost: 1, req: "s1", fx: { regen: 3 } },
  s3: { branch: "sup", name: "🧛 吸取之擊", cost: 2, req: "s2", active: { energy: 1, pow: 18 }, desc: "回復造成傷害的一半" },
  s4: { branch: "sup", name: "📚 博學", cost: 3, req: "s3", fx: { exp: 15, catch: 8 } },
  fire: { branch: "elem", name: "🌪️ 烈焰漩渦", cost: 3, lv: 10, type: "fire", active: { energy: 2, pow: 30 }, desc: "火屬性，附加灼傷 3 回合" },
  water: { branch: "elem", name: "❄️ 寒冰枷鎖", cost: 3, lv: 10, type: "water", active: { energy: 2, pow: 26 }, desc: "水屬性，弱化對手 3 回合" },
  grass: { branch: "elem", name: "🌿 藤蔓纏繞", cost: 3, lv: 10, type: "grass", active: { energy: 2, pow: 26 }, desc: "草屬性，讓對手破甲 2 回合" }
};

Object.entries(SKILLS).forEach(([k, s]) => { if (s.active) MOVE[k] = { cost: s.active.energy, pow: s.active.pow }; });

const skillPoints = lv => 1 + Math.floor(lv / 2); // Lv.1＝1 點、Lv.10＝6 點、Lv.20＝11 點
const learned = id => (progress?.petRoom?.stats?.[id]?.skills || []).filter(k => SKILLS[k]);
const hasSkill = (id, k) => learned(id).includes(k);
const pointsLeft = id => skillPoints(statOf(id).lv) - learned(id).reduce((n, k) => n + SKILLS[k].cost, 0);
const activeSkills = id => learned(id).filter(k => SKILLS[k].active);
const skillDesc = s => s.desc || fxText(s.fx);

/* 不能學的原因；可以學回傳空字串 */
function learnBlock(id, k) {
  const s = SKILLS[k];
  if (s.active && activeSkills(id).length >= MAX_ACTIVE) return "招式欄已滿，先遺忘一招";
  if (isDev()) return "";
  if (s.req && !hasSkill(id, s.req)) return `先學「${SKILLS[s.req].name}」`;
  if (s.lv && statOf(id).lv < s.lv) return `需要 Lv.${s.lv}`;
  if (pointsLeft(id) < s.cost) return "技能點不足";
  return "";
}
function learnSkill(id, k) {
  if (hasSkill(id, k) || learnBlock(id, k)) return;
  statOf(id).skills = [...learned(id), k];
  petSfx("levelup"); save(); renderSkills(id);
  toast(`${monInfo(id).name} 學會了 ${SKILLS[k].name}！`);
}
function forgetSkill(id, k) {
  if (!hasSkill(id, k)) return;
  const child = learned(id).find(x => SKILLS[x].req === k);
  if (child && !isDev()) { toast(`要先遺忘「${SKILLS[child].name}」`); return; }
  const cost = isDev() ? 0 : SKILL_FORGET_COST;
  if (starBalance() < cost) { toast("可用星星不足"); return; }
  if (!confirm(`花 ${cost} ★ 遺忘「${SKILLS[k].name}」？技能點會退還。`)) return;
  progress.petRoom.spentStars += cost;
  statOf(id).skills = learned(id).filter(x => x !== k);
  petSfx("coin"); save(); renderSkills(id);
}

function openSkills(id = progress?.activePet) {
  if (!progress || !(progress.pets || []).length) { toast("還沒有寵物，先通關並挑戰加碼遊戲吧！"); return; }
  ensurePetRoomData();
  renderSkills(id && progress.pets.includes(id) ? id : progress.pets[0]);
  show("otherView");
}
function renderSkills(id) {
  const st = statOf(id), p = monInfo(id), type = monType(id);
  const node = k => {
    const s = SKILLS[k], on = hasSkill(id, k), why = on ? "" : learnBlock(id, k);
    return `<div class="sk-node ${on ? "on" : why ? "off" : ""}" data-kind="${s.active ? "active" : "passive"}">
      <b>${s.name}</b><small>${s.active ? `主動｜耗能 ${s.active.energy}${s.active.pow ? `｜威力 ${s.active.pow}` : ""}` : "被動"}</small><p>${skillDesc(s)}</p>
      <button type="button" class="${on ? "secondary" : "gold"}" data-${on ? "forget" : "learn"}="${k}" ${why ? "disabled" : ""}>${on ? `遺忘（${isDev() ? 0 : SKILL_FORGET_COST}★）` : why || `學習（${isDev() ? 0 : s.cost} 點）`}</button></div>`;
  };
  $("otherView").innerHTML = `<h2>🌳 技能樹</h2>
    <div class="sk-pets">${progress.pets.map(x => `<button type="button" class="pr-pet-chip ${x === id ? "active" : ""}" data-pet="${x}">${monInfo(x).name}</button>`).join("")}</div>
    <div class="sk-head" data-type="${type}"><span class="sk-face">${monFace(p, monStage(st.lv), wearOf(id))}</span>
      <div><b>${p.name}</b><br><small>Lv.${st.lv}｜${MON_TYPES[type]}</small></div>
      <span class="sk-stat">技能點<b>${isDev() ? "∞" : `${pointsLeft(id)}／${skillPoints(st.lv)}`}</b></span>
      <span class="sk-stat">招式欄<b>${activeSkills(id).length}／${MAX_ACTIVE}</b></span></div>
    <p class="muted">每升 2 級多 1 點。撞擊、防禦、屬性技、破甲、調息與必殺技是基本招式，不占招式欄。可用星星：${starText()} ★</p>
    <div class="sk-tree">${SKILL_BRANCHES.map(([b, label]) => `<section><h3>${label}</h3>${Object.keys(SKILLS).filter(k => SKILLS[k].branch === b && (!SKILLS[k].type || SKILLS[k].type === type)).map(node).join("")}</section>`).join("")}</div>
    <div class="actions" style="justify-content:center;margin-top:12px"><button type="button" class="secondary" onclick="openTeam()">👥 隊伍編輯</button><button class="secondary" onclick="openPetRoom()">回寵物房間</button></div>`;
  const view = $("otherView");
  view.querySelectorAll("[data-pet]").forEach(b => b.onclick = () => { petSfx("select"); renderSkills(b.dataset.pet); });
  view.querySelectorAll("[data-learn]").forEach(b => b.onclick = () => learnSkill(id, b.dataset.learn));
  view.querySelectorAll("[data-forget]").forEach(b => b.onclick = () => forgetSkill(id, b.dataset.forget));
}
