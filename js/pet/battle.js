/* 進化路線：[名稱, 說明] */
const MON_PATHS = { power: ["⚔️猛攻", "傷害提高"], guard: ["🛡️守護", "HP 提高、防禦更穩"], swift: ["💨靈巧", "開場能量 +1、更易邀請夥伴"] };
const MON_EFFECT = { fire: "灼傷：持續扣血", water: "弱化：對手攻擊降低", grass: "吸取：回復 HP" };
const MOVE = { hit: { cost: 0, pow: 14 }, skill: { cost: 1, pow: 22 }, guard: { cost: 0, pow: 0 }, ultra: { cost: 3, pow: 42 }, pierce: { cost: 1, pow: 16 }, heal: { cost: 2, pow: 0 } };
/* 必殺技：[名稱, 說明]，依屬性不同 */
const ULTRA = { fire: ["🌋 爆炎衝天", "對手灼傷中傷害×1.5"], water: ["🌊 滄海怒濤", "弱化3回合並打斷蓄力"], grass: ["🌳 森林恩賜", "全隊回復25% HP"] };
const monMult = (a, d) => MON_BEATS[a] === d ? 1.5 : MON_BEATS[d] === a ? 0.67 : 1;
const pathPower = st => monStage(st.lv) === 3 ? 2 : 1; // 完全體：路線加成更強
const monMaxHp = st => Math.round(monHp(st.lv) * (st.path === "guard" ? 1 + 0.2 * pathPower(st) : 1) * (1 + petStat(petIdOf(st), "chinese") / 100) * (1 + gearOf(petIdOf(st)).hp / 100));
const statOf = id => progress.petRoom.stats[id] || (progress.petRoom.stats[id] = { lv: 1, exp: 0, hunger: 80, happy: 85, clean: 90 });
const fighter = id => { const st = statOf(id); return { id, st, hp: monMaxHp(st), max: monMaxHp(st), used: false }; };

/* ===== 野生隊伍：三隻一隊，稀有寵物只會排第三 ===== */
const WILD_TEAM = { size: 3, hp: 0.65, atk: 0.68, ease: 0.02, exp: 0.6, skillRate: 0.4 }; // hp、atk：單隻倍率（疊在 FOE_TUNE 上），調高＝更難；ease：等級越高倍率收得越多，調高＝高等級更簡單
const pickOne = a => a[Math.floor(Math.random() * a.length)];

function pickWildTeam(ids) {
  const out = [];
  const draw = list => { const l = list.filter(p => !out.includes(p)); if (l.length) out.push(pickOne(l)); return l.length > 0; };
  const normal = PET_CATALOG.filter(p => !p.featured && !isRare(p.id) && !ids.includes(p.id));
  const fresh = normal.filter(p => !progress.pets.includes(p.id));
  while (out.length < WILD_TEAM.size - 1 && (draw(fresh) || draw(normal)));
  const rares = PET_CATALOG.filter(p => isRare(p.id) && !ids.includes(p.id) && (isDev() || !progress.pets.includes(p.id)));
  if (out.length === WILD_TEAM.size - 1) { // 前兩隻湊齊了，稀有才可能出現
    if (!(rares.length && Math.random() < WILD_RARE_CHANCE && draw(rares))) draw(fresh) || draw(normal);
  }
  return out;
}

/* 依等級隨機點技能樹；前置、等級、屬性、招式欄限制都和玩家相同 */
function wildSkills(id, lv) {
  const got = [];
  let points = skillPoints(lv);
  for (;;) {
    const can = Object.keys(SKILLS).filter(k => {
      const s = SKILLS[k];
      return k !== "s4" && !got.includes(k) && s.cost <= points && (!s.req || got.includes(s.req)) && (!s.lv || lv >= s.lv)
        && (!s.type || s.type === monType(id)) && (!s.active || got.filter(x => SKILLS[x].active).length < MAX_ACTIVE);
    });
    if (!can.length) return got;
    const k = pickOne(can);
    got.push(k); points -= SKILLS[k].cost;
  }
}

function makeWild(p, lv) {
  const wild = { hunger: 80, happy: 80, clean: 80 };
  for (let i = 1; i < lv; i++) petGrow(p.id, wild);
  const base = petBase(p.id).base;
  const stats = Object.fromEntries(PET_SUBJECTS.map(([k]) => [k, Math.max(0, Math.min(STAT_MAX, base[k] + (wild.grow?.[k] || 0)))]));
  const skills = wildSkills(p.id, lv), ease = 1 / (1 + WILD_TEAM.ease * (lv - 1));
  // 特質：Lv.1 一項、每 8 級多一項；強度每 10 級 +1（最高 3）
  const trait = {};
  shuffle(TRAITS.map(pickOne)).slice(0, Math.min(4, 1 + Math.floor(lv / 8))).forEach(([c]) => trait[c] = 1 + Math.floor(Math.random() * Math.min(3, 1 + Math.floor(lv / 10))));
  // 其他增益：Lv.5 起帶一件飾品、Lv.20 起兩件；Lv.10 起有進化路線
  const acc = shuffle(Object.keys(ACC_FX)).slice(0, lv >= 20 ? 2 : lv >= 5 ? 1 : 0);
  const path = monStage(lv) >= 2 ? pickOne(Object.keys(MON_PATHS)) : "";
  const fx = sumFx([...acc.map(a => ACC_FX[a]), ...skills.map(k => SKILLS[k].fx)]);
  const power = path ? pathPower({ lv }) : 0;
  if (path === "swift") fx.crit += 5 * power;
  const max = Math.round(monHp(lv) * (1 + stats.chinese / 100) * (1 + fx.hp / 100) * (path === "guard" ? 1 + 0.2 * power : 1) * FOE_TUNE.hp * WILD_TEAM.hp * ease);
  return { pet: p, lv, stats, grow: wild.grow || {}, skills, trait, acc, path, fx, ease, max, hp: max };
}

/* 把第 i 隻放上場 */
function loadFoe(b, i) {
  const w = b.foes[i];
  Object.assign(b, { fi: i, wild: w, foe: w.pet, lv: w.lv, foeStats: w.stats, foeGrow: w.grow, foeMax: w.max, foeHp: w.max,
    burn: 0, weak: 0, expose: 0, intent: "atk", foeSkill: "" });
}

function foeExtra(b) {
  const w = b.wild;
  const skills = w.skills.map(k => SKILLS[k].name).join("、");
  const traits = TRAITS.flat().filter(([c]) => w.trait[c]).map(([c, n]) => `${n}${w.trait[c]}`).join("、");
  const acc = w.acc.map(a => ACC_CATALOG.find(x => x.id === a)?.name || a).join("、");
  return (w.path ? "｜" + MON_PATHS[w.path][0] : "") + (b.burn ? "｜🔥灼傷" : "") + (b.weak ? "｜💧弱化" : "") + (b.expose ? "｜🔨破甲" : "")
    + statLine(k => b.foeStats[k]) + `<br><span class="fx-tag">技能：${skills || "無"}<br>特質：${traits || "無"}${acc ? "<br>飾品：" + acc : ""}</span>`;
}
const foeCardHTML = (b, hp) => monCardHTML("foe", b.foe, b.lv, monType(b.foe.id), hp, b.foeMax, foeExtra(b));
const foeDots = b => `野生隊伍 ${b.foes.map((w, i) => i < b.fi || w.hp <= 0 ? "✖️" : i === b.fi ? "🔴" : "⚪").join("")}`;

/* 對手受傷一律走這裡（不屈：每隻一次） */
function hitFoe(b, dmg) {
  b.foeHp = Math.max(0, b.foeHp - dmg);
  if (!b.foeHp && !b.wild.stood && b.wild.skills.includes("g4")) { b.foeHp = 1; b.wild.stood = true; b.log += `<br>🕯️ ${b.foe.name} 不屈！撐住了最後 1 HP。`; }
  return b.foeHp;
}
const wildExp = b => Math.round(b.beaten.reduce((n, lv) => n + 35 + lv * 5, 0) * WILD_TEAM.exp);

/* 目前這隻離場（打倒或邀請成功）：換下一隻，沒有了就結算 */
function nextFoe(msg, caught) {
  const b = battle;
  b.wild.hp = 0;
  b.beaten.push(b.lv);
  if (b.fi + 1 >= b.foes.length) { b.won = true; return endBattle(wildExp(b), caught ? msg : "🏆 打贏了整支野生隊伍！"); }
  if (!caught) b.fx.push({ t: "foeko" });
  loadFoe(b, b.fi + 1);
  b.log += `<br>${msg}<br>野生的 ${b.foe.name} 接著上場！`;
  b.fx.push({ t: "foe", html: foeCardHTML(b, b.foeHp), max: b.foeMax });
  renderBattle();
}

function startPetBattle() {
  ensurePetRoomData();
  const d = prToday();
  prDecay();
  const ids = battleTeamIds();
  if (!ids.length) { save(); renderPetRoomUI(); toast("隊伍餓到沒力氣了！先餵食才能出戰"); return; }
  if (!isDev() && (d.battle || 0) >= battleLimit()) { toast("今天的對戰次數用完了，明天再來！"); return; }
  const picks = pickWildTeam(ids);
  if (!picks.length) { toast("目前沒有可遇見的野生夥伴"); return; }
  const [lo, hi] = wildLvRange(teamLevel(ids)); // 依隊伍整體等級匹配
  const foes = picks.map(p => makeWild(p, lo + Math.floor(Math.random() * (hi - lo + 1))));
  d.battle = (d.battle || 0) + 1; // 出發就算一次，中途離開也不退
  save();
  const team = ids.map(fighter);
  team[0].used = true;
  battle = { team, cur: 0, foes, beaten: [], won: false, over: false,
    energy: Math.min(3, (team[0].st.path === "swift" ? 2 : 1) + (hasPerk(3) ? 1 : 0) + gearOf(team[0].id).energy), streak: 0, asked: 0, right: 0, turn: 0, history: [] };
  loadFoe(battle, 0);
  battle.log = `野生隊伍出現了！${battle.foe.name} 打頭陣。看準對手意圖再出招，答對才會成功。`;
  battle.fx = [];
  renderBattle();
  petSfx("encounter");
  if (!reducedMotion()) $("otherView").querySelectorAll(".mon .face").forEach((el, i) =>
    el.animate([{ transform: `translateX(${i ? 60 : -60}px) scale(.4)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 450, easing: "cubic-bezier(.2,1.4,.4,1)" }));
}

const reducedMotion = () => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const fxWait = ms => new Promise(r => setTimeout(r, ms));
const FX_ICON = { hit: "💥", pierce: "🔨", fire: "🔥", water: "💧", grass: "🍃" };

const hpTone = (hp, max) => hp / max > .5 ? "high" : hp / max > .2 ? "mid" : "low";
function monCardHTML(side, p, lv, type, hp, max, extra) {
  return `<div class="mon" data-side="${side}" data-type="${type}"><div class="face">${monFace(p, monStage(lv), side === "me" ? wearOf(p.id) : {})}</div><b>${p.name}</b><div>Lv.${lv}｜${monStageName(lv)}｜${MON_TYPES[type]}</div>
    <div class="pr-bar-track"><div class="pr-bar-fill" data-hp="${hpTone(hp, max)}" style="width:${Math.round(hp / max * 100)}%"></div></div><small>HP <span class="hpn">${hp}</span>/${max}${extra}</small></div>`;
}
const myCardHTML = (m, hp) => monCardHTML("me", monInfo(m.id), m.st.lv, monType(m.id), hp, m.max,
  (m.st.path ? "｜" + MON_PATHS[m.st.path][0] : "") + (m.burn ? "｜🔥灼傷" : "") + (m.weak ? "｜💧弱化" : "") + (m.expose ? "｜🔨破甲" : "") + statLine(k => petStat(m.id, k)) + `<br><span class="fx-tag">加成：${fxText(gearOf(m.id))}</span>`);

/* 只負責畫面與聲音：數值在播放前就已結算存檔，中途離開不影響結果 */
async function playBattleFx(b, events, stage) {
  const alive = () => battle === b && stage.isConnected && !$("otherView").classList.contains("hidden");
  const card = side => stage.querySelector(`[data-side="${side}"]`);
  const face = side => card(side).querySelector(".face");
  const center = side => { const a = stage.getBoundingClientRect(), r = face(side).getBoundingClientRect(); return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height / 2 }; };
  const sprite = (text, at, cls, frames, ms) => {
    const e = document.createElement("span");
    e.className = "fx-sprite " + cls; e.textContent = text;
    e.style.left = at.x + "px"; e.style.top = at.y + "px";
    stage.appendChild(e);
    e.animate(frames, { duration: ms, easing: "ease-out", fill: "forwards" });
    setTimeout(() => e.remove(), ms);
  };
  const at = (dx, dy, scale = 1) => `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})`;
  const float = (side, text, cls = "") => sprite(text, center(side), "fx-num " + cls,
    [{ transform: at(0, 0, .6), opacity: 0 }, { transform: at(0, -18, 1.25), opacity: 1, offset: .25 }, { transform: at(0, -52), opacity: 0 }], 900);
  const pop = (side, icon, ms = 600) => sprite(icon, center(side), "fx-big",
    [{ transform: at(0, 0, .3), opacity: 0 }, { transform: at(0, 0, 1.2), opacity: 1, offset: .35 }, { transform: at(0, 0, 1.5), opacity: 0 }], ms);
  const setHp = (side, hp) => {
    const max = side === "foe" ? foeMax : b.team[side === "me" ? meIdx : 0].max;
    card(side).querySelector(".pr-bar-fill").style.width = Math.round(hp / max * 100) + "%";
    card(side).querySelector(".hpn").textContent = hp;
    card(side).querySelector(".pr-bar-fill").dataset.hp = hpTone(hp, max);
  };
  const hurt = (side, ev) => {
    petSfx(ev.crit ? "crit" : "impact");
    face(side).animate([{ transform: "translateX(0)", filter: "none" }, { transform: "translateX(-10px)", filter: "brightness(2) sepia(1) hue-rotate(-50deg) saturate(5)" },
      { transform: "translateX(9px)" }, { transform: "translateX(-6px)" }, { transform: "translateX(0)", filter: "none" }], { duration: 420 });
    if (ev.crit) card(side).animate([{ transform: "scale(1)" }, { transform: "scale(1.06) rotate(1.5deg)" }, { transform: "scale(1)" }], { duration: 300 });
    float(side, (ev.crit ? "暴擊 " : "") + "-" + ev.dmg, ev.crit ? "crit" : "");
    setHp(side, ev.hp);
  };
  let meIdx = b.shown, foeMax = b.shownFoeMax;
  stage.scrollIntoView({ block: "nearest", behavior: "smooth" });

  for (const ev of events) {
    if (!alive()) return;
    if (window.BattleFX) await window.BattleFX.play(ev, stage);
    if (!alive()) return;
    if (ev.t === "atk") {
      const from = ev.side, to = from === "me" ? "foe" : "me", a = center(from), z = center(to);
      const dir = from === "me" ? 1 : -1, ultra = ev.style === "ultra" || ev.style === "burst";
      petSfx(ultra ? "ultra" : ev.elem || "swing");
      face(from).animate([{ transform: "translateX(0)" }, { transform: `translateX(${-10 * dir}px) scale(1.05)`, offset: .3 }, { transform: `translateX(${34 * dir}px) scale(1.15)`, offset: .65 }, { transform: "translateX(0)" }], { duration: 480 });
      const icon = FX_ICON[ev.style === "pierce" ? "pierce" : ev.elem || "hit"];
      for (let i = 0; i < (ultra ? 6 : 1); i++) {
        const dy = ultra ? (i - 2.5) * 14 : 0;
        setTimeout(() => alive() && sprite(icon, a, ultra ? "fx-big" : "fx-shot",
          [{ transform: at(0, 0, .6), opacity: 1 }, { transform: at((z.x - a.x) / 2, (z.y - a.y) / 2 - 30 + dy, 1.3), opacity: 1 }, { transform: at(z.x - a.x, z.y - a.y + dy), opacity: 1 }], 360), 150 + i * 55);
      }
      await fxWait(ultra ? 790 : 500);
      if (!alive()) return;
      pop(to, ultra ? "💫" : "💥", 450);
      hurt(to, ev);
      await fxWait(620);
    } else if (ev.t === "burn") {
      petSfx("impact"); pop("foe", "💥"); hurt("foe", ev); await fxWait(600);
    } else if (ev.t === "foeheal") {
      petSfx("heal"); pop("foe", "💚", 700); float("foe", "+" + ev.amt, "heal"); setHp("foe", ev.hp); await fxWait(600);
    } else if (ev.t === "selfburn") {
      petSfx("impact"); pop("me", "🔥"); hurt("me", ev); await fxWait(600);
    } else if (ev.t === "guard") {
      petSfx("guard"); pop("me", "🛡️", 800); await fxWait(550);
    } else if (ev.t === "focus") {
      petSfx("charge"); pop("me", "🌀", 800); await fxWait(600);
    } else if (ev.t === "heal") {
      petSfx("heal"); pop("me", ev.team ? "🌳" : "💚", 800); float("me", "+" + ev.amt, "heal"); setHp("me", ev.hp); await fxWait(700);
    } else if (ev.t === "miss") {
      petSfx("wrong"); float("me", "失敗！", "miss");
      face("me").animate([{ transform: "rotate(0)" }, { transform: "rotate(-14deg)" }, { transform: "rotate(10deg)" }, { transform: "rotate(0)" }], { duration: 450 });
      await fxWait(650);
    } else if (ev.t === "charge" || ev.t === "stun") {
      petSfx(ev.t === "charge" ? "charge" : "crit"); pop("foe", ev.t === "charge" ? "⚡" : "💫", 800);
      face("foe").animate([{ transform: "scale(1)" }, { transform: "scale(1.2)", filter: "drop-shadow(0 0 10px gold)" }, { transform: "scale(1)" }], { duration: 650 });
      await fxWait(700);
    } else if (ev.t === "ko") {
      face("me").animate([{ transform: "none", opacity: 1 }, { transform: "translateY(24px) rotate(80deg)", opacity: 0 }], { duration: 500, fill: "forwards" });
      await fxWait(600);
    } else if (ev.t === "foeko") {
      face("foe").animate([{ transform: "none", opacity: 1 }, { transform: "translateY(24px) rotate(80deg)", opacity: 0 }], { duration: 500, fill: "forwards" });
      await fxWait(600);
    } else if (ev.t === "foe") {
      petSfx("encounter");
      foeMax = ev.max;
      card("foe").outerHTML = ev.html;
      face("foe").animate([{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1 }, { transform: "scale(1)" }], { duration: 400 });
      await fxWait(600);
    } else if (ev.t === "swap") {
      petSfx("swap");
      meIdx = ev.idx;
      card("me").outerHTML = myCardHTML(b.team[ev.idx], ev.hp);
      face("me").animate([{ transform: "scale(0)", opacity: 0 }, { transform: "scale(1.2)", opacity: 1 }, { transform: "scale(1)" }], { duration: 400 });
      pop("me", "✨");
      await fxWait(550);
    } else if (ev.t === "throw") {
      const a = center("me"), z = center("foe"), dx = z.x - a.x, dy = z.y - a.y;
      petSfx("throw");
      sprite("🔮", a, "fx-big", [{ transform: at(0, 0, .5) }, { transform: at(dx / 2, dy - 70, 1.2) }, { transform: at(dx, dy) }], 500);
      await fxWait(480);
      if (!alive()) return;
      face("foe").animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0)", opacity: 0 }], { duration: 250, fill: "forwards" });
      sprite("🔮", z, "fx-big", [0, -28, 0, 28, 0, -28, 0, 28, 0, 0].map(r => ({ transform: at(0, 0) + ` rotate(${r}deg)` })), 1500);
      [.3, .75, 1.2].forEach(d => petSfx("wobble", d));
      await fxWait(1520);
      if (!alive()) return;
      if (ev.ok) { pop("foe", "🎉", 900); petSfx("reward"); await fxWait(800); }
      else {
        petSfx("escape"); pop("foe", "💨");
        face("foe").getAnimations().forEach(x => x.cancel());
        face("foe").animate([{ transform: "scale(0)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }], { duration: 400 });
        await fxWait(600);
      }
    } else if (ev.t === "win" || ev.t === "lose") {
      const [up, down] = ev.t === "win" ? ["me", "foe"] : ["foe", "me"];
      petSfx(ev.t);
      face(down).animate([{ transform: "none", opacity: 1 }, { transform: "translateY(24px) rotate(80deg)", opacity: .15 }], { duration: 600, fill: "forwards" });
      face(up).animate([{ transform: "translateY(0)" }, { transform: "translateY(-18px)" }, { transform: "translateY(0)" }], { duration: 350, iterations: 3 });
      pop(up, "🏆", 900);
      await fxWait(1000);
    } else if (ev.t === "levelup") {
      petSfx("levelup"); float("me", "LEVEL UP!", "heal"); await fxWait(800);
    }
  }
}

const statLine = get => `<br>攻+${get("english")}%｜防${Math.min(50, get("social"))}%｜暴${get("math")}%`;

function renderBattle() {
  if (battle.history && battle.history[battle.history.length - 1] !== battle.log) battle.history.push(battle.log);
  const b = battle, me = b.team[b.cur], t = monType(me.id), ft = monType(b.foe.id);
  const events = b.fx.splice(0), stage = $("otherView").querySelector(".mon-row");
  if (events.length && stage) {
    if (reducedMotion()) { // 系統設定減少動態效果：只播聲音
      const last = events[events.length - 1].t;
      petSfx(["win", "lose"].includes(last) ? last : events.some(e => e.t === "miss") ? "wrong" : "impact");
    } else {
      $("monMoves").innerHTML = "";
      $("otherView").querySelector(".mon-log").innerHTML = b.log;
      playBattleFx(b, events, stage).catch(e => console.warn(e)).then(() => {
        // 玩家已離開對戰畫面就不重畫，避免被拉回來
        if (battle === b && stage.isConnected && !$("otherView").classList.contains("hidden")) renderBattle();
      });
      return;
    }
  }
  b.shown = b.cur; b.shownFoeMax = b.foeMax;
  const btn = (act, label, off) => `<button type="button" class="secondary" data-act="${act}" ${off ? "disabled" : ""}>${label}</button>`;
  const intent = { skill: `✴️ 準備使用「${SKILLS[b.foeSkill]?.name}」`, atk: "👊 準備普通攻擊", type: `${MON_TYPES[ft]} 準備屬性攻擊`, charge: "💤 蓄力中（本回合不攻擊）", burst: "💥 即將重擊！建議防禦" }[b.intent];
  const mult = monMult(t, ft);
  const canCatch = isDev() || (!progress.pets.includes(b.foe.id) && b.foeHp <= b.foeMax * 0.4 && ballCount() > 0);
  const moves = btn("hit", "撞擊（能量+1）") + btn("guard", "🛡️ 防禦（能量+1｜擋重擊會反擊）")
    + btn("skill", `${MON_SKILL[t]}（耗1｜打斷蓄力）${mult > 1 ? " ▲剋制" : mult < 1 ? " ▼被剋" : ""}`, b.energy < 1)
    + btn("pierce", "🔨 破甲（耗1｜無視防禦，下2次傷害+30%）", b.energy < 1)
    + btn("heal", "💚 調息（耗2｜回復35% HP）", b.energy < 2 || me.hp >= me.max)
    + btn("ultra", me.st.lv >= 5 || isDev() ? `${ULTRA[t][0]}（耗3｜${ULTRA[t][1]}）` : "🔒 必殺技 Lv.5", (me.st.lv < 5 && !isDev()) || b.energy < 3)
    + btn("catch", `🔮 邀請球 ×${ballText()}${b.lv > catchCap() ? `（加入後 Lv.${catchCap()}）` : ""}`, !canCatch)
    + activeSkills(me.id).map(k => { const s = SKILLS[k]; return btn(k, `${s.name}（耗${s.active.energy}｜${s.desc}）`, b.energy < s.active.energy); }).join("");
  const bench = b.team.map((m, i) => i === b.cur ? "" : btn("swap" + i, `換 ${monInfo(m.id).name} ${MON_TYPES[monType(m.id)]}｜HP ${m.hp}`, m.hp <= 0)).join("");
  $("otherView").innerHTML = `<h2>⚔️ 冒險對戰</h2><p class="muted">火剋草、草剋水、水剋火。剋制時屬性技追加「${MON_EFFECT[t]}」。換上剋制對手的新夥伴，能量 +1。</p>
    <div class="mon-row">${myCardHTML(me, me.hp)}${foeCardHTML(b, b.foeHp)}</div>
    <p style="text-align:center">${foeDots(b)}</p>
    <p style="text-align:center"><b>能量 ${"⚡".repeat(b.energy) || "0"}</b>　對手意圖：${intent}</p>
    <div class="mon-log">${b.log}</div>
    <div id="monMoves" class="pr-care-actions">${b.over ? "" : moves + bench}</div>
    <div class="actions" style="justify-content:center;margin-top:12px"><button class="secondary" onclick="openPetRoom()">${b.over ? "回寵物房間" : "逃跑"}</button><button type="button" class="secondary pet-sfx-btn" onclick="togglePetSfx()"></button></div>`;
  syncPetSfxButtons();
  $("otherView").querySelectorAll("[data-act]").forEach(el => el.onclick = () => {
    const a = el.dataset.act;
    if (a === "catch") throwBall(); else if (a.startsWith("swap")) swapMon(+a.slice(4)); else askMove(a);
  });
  show("otherView");
}

/* 對戰出題：像發牌一樣，整個題庫出完才重新洗牌（跨場次記錄）；洗牌時錯題排在前半段 */
function nextBattleWord() {
  const keyOf = w => String(w.zh).trim().toLowerCase(); // 題目文字相同就視為同一題
  const byKey = new Map();
  WORDS.forEach((w, i) => { const x = keyOf(w); if (!byKey.has(x)) byKey.set(x, []); byKey.get(x).push(i); });
  const wrong = progress.wrong || {};
  let deck = (progress.battleDeck || []).filter(x => byKey.has(x));
  if (!deck.length) {
    const isWrong = x => byKey.get(x).some(i => wrong[i]);
    deck = [...byKey.keys()].map(x => [isWrong(x) ? 0.5 + Math.random() / 2 : Math.random(), x])
      .sort((a, b) => a[0] - b[0]).map(x => x[1]); // 從尾端發牌
    const end = deck.length - 1;
    if (end > 0 && deck[end] === progress.battleLast) [deck[0], deck[end]] = [deck[end], deck[0]];
  }
  const key = deck.pop();
  progress.battleDeck = deck;
  progress.battleLast = key;
  return byKey.get(key).find(i => wrong[i]) ?? byKey.get(key)[0];
}

function askMove(act) {
  const k = nextBattleWord();
  const w = WORDS[k], opts = shuffle([w.en, ...pickEnglishOther(w.en, 3, w)]);
  const box = $("monMoves");
  box.innerHTML = opts.map(() => '<button type="button" class="gold"></button>').join("");
  $("otherView").querySelector(".mon-log").textContent = isQuiz() ? w.zh : `「${w.zh}」的英文是？`;
  box.querySelectorAll("button").forEach((el, i) => { el.textContent = opts[i]; el.dataset.ok = opts[i] === w.en ? 1 : 0; el.onclick = () => doMove(act, k, opts[i] === w.en); });
  startAnswerTimer(box, answerSeconds((isQuiz() ? w.zh : `「${w.zh}」的英文是？`) + opts.join("")), () => doMove(act, k, false, true));
  tryHint(battle.team[battle.cur].id, box);
}

function doMove(act, k, ok, timeout) {
  const b = battle;
  if (!b || b.over) return;
  stopAnswerTimer();
  const me = b.team[b.cur], t = monType(me.id), mult = monMult(t, monType(b.foe.id));
  b.energy -= MOVE[act].cost;
  b.thorn = false;
  b.asked++; b.turn++; b.streak = ok ? b.streak + 1 : 0; if (ok) b.right++; logAnswer(ok);
  let guard = 0;
  if (!ok) {
    progress.wrong[k] = { need: 2 };
    (progress.everWrong = progress.everWrong || {})[k] = true;
    speak(WORDS[k].en);
    b.log = `${timeout ? "⏰ 時間到" : "失敗了"}！正確答案是 ${WORDS[k].en}`;
    b.fx.push({ t: "miss" });
  } else {
    petTrain(b.team[0].id);
    if (act === "hit" || act === "guard") b.energy = Math.min(3, b.energy + 1);
    if (act === "heal") {
      const h = Math.min(me.max - me.hp, Math.round(me.max * 0.35));
      me.hp += h;
      b.fx.push({ t: "heal", amt: h, hp: me.hp });
      b.log = `調息成功，回復 ${h} HP。`;
    } else if (act === "s1") {
      b.energy = Math.min(3, b.energy + 2);
      b.log = "🌀 集氣！能量 +2。";
      b.fx.push({ t: "focus" });
    } else if (act === "g3") {
      guard = 0.6; b.thorn = true;
      b.log = "🌵 架起荊棘之盾！";
      b.fx.push({ t: "guard" });
    } else if (act === "guard") {
      guard = me.st.path === "guard" ? 0.9 : 0.7;
      b.log = "擺好防禦姿勢！";
      b.fx.push({ t: "guard" });
    } else {
      const bond = (me.st.happy >= 80 ? 1.1 : 1) * (me.st.hunger < 35 ? 0.8 : 1); // 照顧得好，打得更好
      const path = me.st.path === "power" ? 1 + 0.15 * pathPower(me.st) : 1;
      const special = SKILLS[act]?.type; // 屬性奧義
      const elem = act === "skill" || act === "ultra" || !!special;
      const desperate = act === "a4" && me.hp < me.max / 2 ? 1.5 : 1;
      const exposed = b.expose > 0 ? 1.3 : 1;
      const blaze = act === "ultra" && t === "fire" && b.burn > 0 ? 1.5 : 1;
      const gear = gearOf(me.id);
      const crit = Math.random() < (petStat(me.id, "math") + gear.crit) / 100 ? 1.5 : 1;
      const dmg = Math.round((MOVE[act].pow + me.st.lv * 2) * (elem ? mult : 1) * exposed * blaze * bond * path * streakMult(b) * (1 + petStat(me.id, "english") / 100) * traitAtk(me, b) * (1 + gear.atk / 100) * desperate * crit * (1 - (act === "pierce" ? 0 : Math.min(50, b.foeStats.social)) / 100)
        * (1 - (act === "pierce" ? 0 : b.wild.fx.def) / 100) * foeTraitDef(b) * (me.weak > 0 ? 0.7 : 1) * (b.intent === "skill" && b.foeSkill === "g3" ? 0.4 : 1));
      if (me.weak > 0) me.weak--;
      hitFoe(b, dmg);
      b.fx.push({ t: "atk", side: "me", style: act, elem: elem ? t : "", dmg, crit: crit > 1, hp: b.foeHp });
      b.log = `${crit > 1 ? "💥暴擊！" : ""}命中！造成 ${dmg} 點傷害${elem && mult > 1 ? "，效果絕佳！" : elem && mult < 1 ? "，效果不太好…" : ""}`;
      if (b.intent === "skill" && b.foeSkill === "g3") {
        const back = Math.round(dmg * 0.8);
        me.hp = Math.max(0, me.hp - back);
        b.log += `<br>🌵 荊棘之盾反彈 ${back} 點傷害！`;
        b.fx.push({ t: "atk", side: "foe", style: "hit", elem: "", dmg: back, hp: me.hp });
      }
      if (act === "pierce") { b.expose = 2; b.log += "<br>🔨 對手護甲被打破！"; }
      else if (special === "grass") { b.expose = 2; b.log += "<br>🌿 對手被藤蔓纏住，護甲鬆動！"; }
      else if (b.expose > 0) b.expose--;
      if (special === "fire") { b.burn = 3; b.log += "<br>🌪️ 對手灼傷了！"; }
      if (special === "water") { b.weak = 3; b.log += "<br>❄️ 對手被凍得攻擊變弱！"; }
      if (act === "s3") {
        const h = Math.min(me.max - me.hp, Math.round(dmg * 0.5));
        if (h) { me.hp += h; b.fx.push({ t: "heal", amt: h, hp: me.hp }); }
      }
      if (act === "ultra" && t === "water") b.weak = 3;
      if (act === "ultra" && t === "grass") {
        b.team.forEach(m => { if (m.hp > 0) m.hp = Math.min(m.max, m.hp + Math.round(m.max * 0.25)); });
        b.log += "<br>🌳 全隊回復體力！";
        b.fx.push({ t: "heal", team: true, amt: Math.round(me.max * 0.25), hp: me.hp });
      }
      if (b.intent === "charge" && (act === "skill" || (act === "ultra" && t === "water"))) {
        b.intent = "stunned";
        b.log += "<br>⚡ 打斷了對手的蓄力！";
        b.fx.push({ t: "stun" });
      }
      if (act === "skill" && mult > 1) {
        if (t === "fire") b.burn = 3;
        if (t === "water") b.weak = 2;
        if (t === "grass") {
          const h = Math.min(me.max - me.hp, Math.round(dmg * 0.4));
          me.hp += h;
          if (h) b.fx.push({ t: "heal", amt: h, hp: me.hp });
        }
        b.log += `（${MON_EFFECT[t]}）`;
      }
    }
  }
  save(); // 出題進度與錯題立即記錄
  foeTurn(guard);
}

function swapMon(i) {
  const b = battle;
  if (!b || b.over || !(b.team[i]?.hp > 0)) return;
  const edge = !b.team[i].used && monMult(monType(b.team[i].id), monType(b.foe.id)) > 1;
  b.cur = i; b.team[i].used = true;
  b.log = `換 ${monInfo(b.team[i].id).name} 上場！`;
  b.fx.push({ t: "swap", idx: i, hp: b.team[i].hp });
  if (edge) { b.energy = Math.min(3, b.energy + 1); b.log += " 屬性壓制，能量 +1！"; }
  foeTurn(0);
}

/* 決定下一回合意圖；有主動招式時有機率改用招式 */
function nextIntent(b) {
  const actives = b.wild.skills.filter(k => SKILLS[k].active);
  if (actives.length && Math.random() < WILD_TEAM.skillRate) { b.foeSkill = pickOne(actives); b.intent = "skill"; return; }
  const r = Math.random();
  b.foeSkill = "";
  b.intent = r < 0.45 ? "atk" : r < 0.75 ? "type" : "charge";
}
const foeTraitDef = b => 1 - 0.02 * ((b.wild.trait.I || 0) + (b.wild.trait.J || 0));

function foeStrike(b, me, guard) {
  const w = b.wild, sk = b.intent === "skill" ? SKILLS[b.foeSkill] : null, key = b.foeSkill;
  if (key === "s1") { w.boost = 1.5; b.log += `<br>🌀 ${b.foe.name} 集氣，下一擊更強！`; b.fx.push({ t: "charge" }); return; }
  if (key === "g3") { b.log += `<br>🌵 ${b.foe.name} 收起荊棘之盾。`; return; }
  const elem = b.intent === "type" || b.intent === "burst" || !!sk?.type;
  const base = sk ? (10 + b.lv * 2) * Math.max(1, sk.active.pow / 20) : { atk: 10 + b.lv * 2, type: 14 + b.lv * 2, burst: 28 + b.lv * 3 }[b.intent];
  const mult = elem ? monMult(monType(b.foe.id), monType(me.id)) : 1;
  const crit = Math.random() < (b.foeStats.math + w.fx.crit) / 100 ? 1.5 : 1;
  const path = w.path === "power" ? 1 + 0.15 * pathPower({ lv: b.lv }) : 1;
  const desperate = key === "a4" && b.foeHp < b.foeMax / 2 ? 1.5 : 1;
  const trait = traitMul(w.trait, me.hp / me.max, b.foeHp / b.foeMax);
  const dmg = Math.round(base * FOE_TUNE.atk * WILD_TEAM.atk * w.ease * crit * (1 + b.foeStats.english / 100) * (1 + w.fx.atk / 100) * path * trait * desperate * (w.boost || 1)
    * mult * (me.expose > 0 ? 1.3 : 1) * (b.weak > 0 ? 0.7 : 1) * (1 - guard) * (1 - Math.min(50, petStat(me.id, "social")) / 100) * traitDef() * (1 - gearOf(me.id).def / 100));
  w.boost = 1;
  if (me.expose > 0) me.expose--;
  const counter = guard > 0 && b.intent === "burst";
  me.hp = Math.max(0, me.hp - dmg);
  const stood = me.hp <= 0 && !me.stood && hasSkill(me.id, "g4");
  if (stood) { me.hp = 1; me.stood = true; }
  b.fx.push({ t: "atk", side: "foe", style: b.intent, elem: elem ? monType(b.foe.id) : "", dmg, crit: crit > 1, hp: me.hp });
  b.log += `<br>${crit > 1 ? "💥暴擊！" : ""}${b.foe.name} ${sk ? `使出「${sk.name}」` : "攻擊"}，造成 ${dmg} 點傷害。`;
  if (stood) b.log += "<br>🕯️ 不屈！撐住了最後 1 HP。";
  if (sk?.type === "fire") { me.burn = 3; b.log += "<br>🌪️ 你的夥伴灼傷了！"; }
  if (sk?.type === "water") { me.weak = 2; b.log += "<br>❄️ 你的夥伴攻擊變弱！"; }
  if (sk?.type === "grass") { me.expose = 2; b.log += "<br>🌿 你的夥伴護甲鬆動！"; }
  if (key === "s3") { const h = Math.round(dmg * 0.5); b.foeHp = Math.min(b.foeMax, b.foeHp + h); b.log += `<br>🧛 ${b.foe.name} 吸回 ${h} HP。`; b.fx.push({ t: "foeheal", hp: b.foeHp, amt: h }); }
  if (b.thorn) {
    b.thorn = false;
    const back = Math.round(dmg * 0.8);
    hitFoe(b, back);
    b.fx.push({ t: "burn", dmg: back, hp: b.foeHp });
    b.log += `<br>🌵 荊棘反彈 ${back} 點傷害。`;
  }
  if (counter && me.hp > 0 && b.foeHp > 0) {
    const back = Math.round(dmg + 10 + me.st.lv * 2);
    hitFoe(b, back);
    b.energy = Math.min(3, b.energy + 1);
    b.fx.push({ t: "guard" }, { t: "atk", side: "me", style: "hit", elem: "", dmg: back, hp: b.foeHp });
    b.log += `<br>🔄 看穿重擊！反擊 ${back} 點傷害，能量 +1。`;
  }
}

function foeTurn(guard) {
  const b = battle, me = b.team[b.cur];
  if (b.burn > 0 && b.foeHp > 0) { b.burn--; hitFoe(b, 6); b.log += "<br>🔥 灼傷造成 6 點傷害。"; b.fx.push({ t: "burn", dmg: 6, hp: b.foeHp }); }
  let acted = false;
  if (b.foeHp > 0 && me.hp > 0) {
    const regen = Math.min(me.max - me.hp, Math.round(me.max * gearOf(me.id).regen / 100));
    if (regen > 0) { me.hp += regen; b.log += `<br>✨ 裝備效果回復 ${regen} HP。`; b.fx.push({ t: "heal", amt: regen, hp: me.hp }); }
    const heal = Math.min(b.foeMax - b.foeHp, Math.round(b.foeMax * b.wild.fx.regen / 100));
    if (heal > 0) { b.foeHp += heal; b.fx.push({ t: "foeheal", hp: b.foeHp, amt: heal }); }
    if (b.intent === "stunned") b.intent = "atk";
    else if (b.intent === "charge") { b.intent = "burst"; b.log += `<br>${b.foe.name} 正在蓄力…`; b.fx.push({ t: "charge" }); }
    else { foeStrike(b, me, guard); acted = true; }
  }
  if (me.burn > 0 && me.hp > 0) { me.burn--; me.hp = Math.max(0, me.hp - 6); b.log += "<br>🔥 你的夥伴受到 6 點灼傷。"; b.fx.push({ t: "selfburn", dmg: 6, hp: me.hp }); }
  if (me.hp <= 0) {
    const next = b.team.findIndex(m => m.hp > 0);
    if (next < 0) return endBattle(10 + wildExp(b), "💫 隊伍累倒了，下次再挑戰！");
    b.cur = next; b.team[next].used = true;
    b.fx.push({ t: "ko" }, { t: "swap", idx: next, hp: b.team[next].hp });
    b.log += `<br>${monInfo(me.id).name} 累倒了，${monInfo(b.team[next].id).name} 接手！`;
  }
  if (b.foeHp <= 0) return nextFoe(`🏆 打倒了 ${b.foe.name}！`);
  if (acted) nextIntent(b);
  renderBattle();
}

function throwBall() {
  const b = battle;
  if (!b || b.over || ballCount() < 1) return;
  useBall();
  const me = b.team[b.cur];
  const bonus = (me.st.path === "swift" ? 0.1 * pathPower(me.st) : 0) + (b.burn || b.weak ? 0.1 : 0) + petStat(me.id, "science") / 200 + (hasPerk(2) ? 0.05 : 0) + gearOf(me.id).catch / 100;
  const caught = Math.random() < CATCH_BASE + 0.5 * (1 - b.foeHp / b.foeMax) + bonus;
  b.fx.push({ t: "throw", ok: caught });
  if (caught && progress.pets.includes(b.foe.id)) { // 只有測試帳號會邀請到已擁有的寵物
    nextFoe(`🎉 邀請成功！（測試：已擁有 ${b.foe.name}，原本資料不變）`, true);
  } else if (caught) {
    ensurePetRoomData();
    const lv = Math.min(b.lv, catchCap());
    let grow = b.foeGrow;
    if (lv < b.lv) { // 超過上限：能力值也照加入等級重新成長
      const wild = { hunger: 80, happy: 80, clean: 80 };
      for (let i = 1; i < lv; i++) petGrow(b.foe.id, wild);
      grow = wild.grow || {};
    }
    (b.invited = b.invited || []).push({ id: b.foe.id, lv, grow }); // 打贏整場才正式加入
    save(); // 立即記錄用掉的球
    nextFoe(`🎉 邀請到 ${b.foe.name}！打贏這場就會加入。` + (lv < b.lv ? `（受加入上限限制，以 Lv.${lv} 加入）` : ""), true);
  } else {
    b.log = "差一點！牠掙脫了邀請球。";
    save(); // 立即記錄用掉的球
    foeTurn(0);
  }
}

/* 上場過的夥伴都有經驗：先發全額，其他一半 */
function endBattle(exp, msg) {
  const b = battle;
  b.over = true;
  b.log = `${msg}`;
  const caughtFoe = b.fx.some(e => e.t === "throw" && e.ok);
  if (!caughtFoe) b.fx.push({ t: b.won ? "win" : "lose" });
  const startLv = b.team.map(m => m.st.lv);
  b.team.forEach((m, i) => {
    if (!m.used) return;
    const got = Math.round((i === 0 ? exp : exp / 2) * expMult(b) * (1 + gearOf(m.id).exp / 100)), before = monStage(m.st.lv);
    battleSettling = true;
    try { prGainExp(m.st, got); } finally { battleSettling = false; }
    if (b.won) addBond(m.id, BOND_WIN);
    b.log += `<br>${monInfo(m.id).name} EXP +${got}` + (monStage(m.st.lv) > before ? `　✨ 進化成${monStageName(m.st.lv)}！回房間查看路線` : "");
  });
  if (b.team.some((m, i) => m.st.lv > startLv[i])) b.fx.push({ t: "levelup" });
  if (b.invited?.length) {
    const names = b.invited.map(x => monInfo(x.id).name).join("、");
    if (b.won) b.invited.forEach(({ id, lv, grow }) => {
      progress.pets.push(id);
      Object.assign(statOf(id), { lv, exp: 0, grow, skills: [] });
      delete statOf(id).path;
    });
    b.log += b.won ? `<br>🎉 ${names} 成為你的夥伴了！` : `<br>💨 ${names} 趁亂逃跑了！（經驗值照常獲得）`;
  }
  save();
  renderBattle();
}

function choosePath(path) {
  const st = statOf(progress.activePet);
  if ((st.path && !isDev()) || monStage(st.lv) < 2 || !MON_PATHS[path]) return;
  st.path = path;
  petSfx("levelup");
  save(); renderPetRoomUI();
  toast(`進化路線：${MON_PATHS[path][0]}`);
}

function renderPetRoomExtras() {
  const me = progress.petRoom.stats[progress.activePet];
  $("prBallInfo").textContent = isDev() ? "持有 ∞ 顆" : `今日免費 ${freeBalls()}／加購 ${progress.petRoom.extraBalls || 0}`;
  $("prFoodGrid").innerHTML = PR_FOODS.map(f => `<button type="button" class="pr-deco-item" onclick="feedPet('${f.id}')">
    <div class="d-top"><span>${f.icon} ${f.name}</span><span>${f.cost ? f.cost + " ★" : (prToday().freeFood && !isDev() ? "已領取" : "免費")}</span></div>
    <div class="d-cost">飽食 +${f.hunger}${f.daily ? "" : `｜心情 +${f.happy}｜EXP +${f.exp}`}</div></button>`).join("");
  $("prBuyBall").textContent = `🔮 購買邀請球 ×1 (-${BALL_PRICE}★)`;
  $("prBattleInfo").textContent = isDev() ? "今日剩 ∞ 次" : `今日剩 ${Math.max(0, battleLimit() - (prToday().battle || 0))} 次`;
  const evo = me.path && !isDev() ? `<span>進化路線 ${MON_PATHS[me.path][0]}：${MON_PATHS[me.path][1]}${monStage(me.lv) === 3 ? "（完全體強化）" : ""}</span>`
    : monStage(me.lv) < 2 ? `<span class="muted">Lv.${STAGE2_LV} 進化成長期時可選擇路線；Lv.${STAGE3_LV} 完全體路線強化；Lv.5 學會必殺技</span>`
    : `<span><b>✨ 選擇進化路線（${isDev() ? `測試帳號可重選${me.path ? `，目前 ${MON_PATHS[me.path][0]}` : ""}` : "選後不能更改"}）</b></span>` + Object.entries(MON_PATHS).map(([k, v]) => `<button type="button" class="secondary" data-path="${k}">${v[0]}｜${v[1]}</button>`).join("");
  $("prMonInfo").innerHTML = `<span>屬性 ${MON_TYPES[monType(progress.activePet)]}｜${monStageName(me.lv)}｜HP ${monMaxHp(me)}</span><span class="fx-tag">裝備＋房間＋技能：${fxText(gearOf(progress.activePet))}</span>`
    + `<span>出戰隊伍（Lv.${teamLevel(battleTeamIds())}）：${teamIds().map(id => monInfo(id).name).join("、")}</span>` + evo;
  $("prMonInfo").querySelectorAll("[data-path]").forEach(b => b.onclick = () => choosePath(b.dataset.path));
  $("prBond").innerHTML = bondCardHTML(progress.activePet);
  const d = prToday();
  const tasks = [["🍖 餵食 1 次", d.feed], ["🎾 玩耍 1 次", d.play], ["🛁 洗澡 1 次", d.bath], ["📖 讀書 1 題", d.study]];
  $("prTaskCount").textContent = `${tasks.filter(t => t[1]).length}/4`;
  $("prTasks").innerHTML = tasks.map(t => `<span>${t[1] ? "✅" : "⬜"} ${t[0]}</span>`).join("")
    + `<span class="muted">全部完成 EXP +50｜剩餘：${isDev() ? "無限（測試帳號）" : `玩耍 ${Math.max(0, PR_LIMIT.play - d.play)}、洗澡 ${Math.max(0, PR_LIMIT.bath - d.bath)}、讀書 ${Math.max(0, PR_LIMIT.study - d.study)}`}</span>`;
  const owned = ACC_CATALOG.filter(a => (progress.accessories || []).includes(a.id));
  $("prAccSelect").innerHTML = owned.length
    ? owned.map(a => `<button type="button" class="pr-pet-chip ${isWearing(a.id) ? "active" : ""}" data-acc="${a.id}">${a.emoji} ${a.name} <small class="fx-tag">${fxText(ACC_FX[a.id])}</small></button>`).join("")
    : '<span class="muted">還沒有配飾，闖關和加碼遊戲有機會掉落。</span>';
  $("prAccSelect").querySelectorAll("button").forEach(b => b.onclick = () => { selectAcc(b.dataset.acc); renderPetRoomUI(); });
}

/* 在房間寵物身上畫配飾；top 是頭頂高度 */
function drawRoomAcc(ctx, id, at) {
  let { top, eye, neck, hw } = at;
  const R = (x, y, w, h, c) => drawPixelRect(ctx, x, y, w, h, c);
  if (id === "cat_ears") { [-15, 7].forEach(x => { R(x, top, 8, 6, "#343344"); R(x + 2, top - 4, 4, 4, "#343344"); R(x + 2, top + 1, 4, 4, "#f2a8ad"); }); return; }
  if (id === "angel_halo") { top -= 3; R(-10, top - 8, 20, 3, "#f6c84d"); R(-13, top - 5, 3, 3, "#f6c84d"); R(10, top - 5, 3, 3, "#f6c84d"); R(-10, top - 2, 20, 3, "#f6c84d"); return; }
  if (id === "devil_horns") { [-14, 9].forEach(x => { R(x, top, 5, 6, "#d94b4b"); R(x + 1, top - 5, 3, 5, "#d94b4b"); }); return; }
  if (id === "maid_headband") { R(-15, top + 2, 30, 3, "#3e3440"); for (let x = -13; x < 12; x += 7) R(x, top - 3, 5, 5, "#fff"); return; }
  const spot = { hat: [0, top - 5, 18], crown: [0, top - 5, 17], bow: [13 * hw, top + 6, 13], flower: [13 * hw, top + 6, 13], glasses: [0, eye, 18 * hw], scarf: [0, neck, 15], book: [0, neck, 14], star: [18 * hw, top, 13] }[id];
  const a = ACC_CATALOG.find(x => x.id === id);
  if (!a) return;
  if (a.img) {
    const im = drawRoomAcc.cache[id] || (drawRoomAcc.cache[id] = Object.assign(new Image(), { src: a.img }));
    const [x, y, size] = spot || [0, top - 5, 18];
    if (im.complete && im.naturalWidth) ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
    return;
  }
  if (!spot) return;
  ctx.fillStyle = "#000";
  ctx.font = spot[2] + "px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(a.emoji, spot[0], spot[1]);
}

drawRoomAcc.cache = {};

function spawnPrParticles(x, y, char, count) {
  for (let i = 0; i < count; i++) {
    prState.particles.push({
      x: x + (Math.random() - 0.5) * 32,
      y: y + (Math.random() - 0.5) * 16,
      vx: (Math.random() - 0.5) * 0.8,
      vy: -0.6 - Math.random() * 0.9,
      life: 40 + Math.floor(Math.random() * 20),
      char
    });
  }
}

function initPetRoomCanvas() {
  const cv = $("petRoomCanvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  cv.onclick = e => {
    const rect = cv.getBoundingClientRect();
    const cx = Math.round(((e.clientX - rect.left) / rect.width) * 320);
    const cy = Math.round(((e.clientY - rect.top) / rect.height) * 240);
    const dx = cx - prState.pet.x;
    const dy = cy - prState.pet.y;
    if (Math.hypot(dx, dy) < 28) {
      if (prToday().pat < 5) addBond(progress.activePet, BOND_PAT);
      prState.pet.action = "jump";
      prState.pet.actionTimer = 30;
      const st = progress.petRoom.stats[progress.activePet];
      const d = prToday();
      if (d.pat < 5) { d.pat++; st.happy = Math.min(100, st.happy + 5); }
      spawnPrParticles(prState.pet.x, prState.pet.y - 26, "💖", 4);
      petSfx("pat");
      save();
      renderPetRoomUI();
      toast("摸摸頭！寵物開心地跳了起來～");
    } else {
      prState.pet.tx = Math.max(36, Math.min(284, cx));
      prState.pet.ty = Math.max(138, Math.min(216, cy));
      prState.pet.dir = prState.pet.tx >= prState.pet.x ? 1 : -1;
    }
  };

  if (prState.raf) cancelAnimationFrame(prState.raf);
  const loop = () => {
    prState.tick++;
    updatePetRoom();
    drawPetRoom(ctx);
    prState.raf = requestAnimationFrame(loop);
  };
  loop();
}

function updatePetRoom() {
  const p = prState.pet;
  if (p.actionTimer > 0) {
    p.actionTimer--;
    if (p.actionTimer === 0) p.action = "idle";
  }
  const dx = p.tx - p.x;
  const dy = p.ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 2) {
    p.x += (dx / dist) * 1.1;
    p.y += (dy / dist) * 1.1;
    p.dir = dx >= 0 ? 1 : -1;
  } else if (prState.tick % 180 === 0 && Math.random() < 0.7) {
    p.tx = 40 + Math.random() * 240;
    p.ty = 142 + Math.random() * 68;
  }
  for (let i = prState.particles.length - 1; i >= 0; i--) {
    const pt = prState.particles[i];
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life--;
    if (pt.life <= 0) prState.particles.splice(i, 1);
  }
}

function drawPixelRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

const roomImgCache = {};
function cachedImg(src) {
  let img = roomImgCache[src];
  if (!img) { img = roomImgCache[src] = new Image(); img.src = src; }
  return img.complete && img.naturalWidth ? img : null;
}

function drawRoomPet(ctx, petInfo, x, y, dir, action, tick) {
  const artStage = petStageOf(progress.activePet);
  const custom = PET_STAGE_ART[petInfo.id]?.[artStage];
  const own = PET_OWN_ART[petInfo.id]?.[artStage];
  const base = petInfo.id === "張HF" ? cachedImg(HEFENG_PET_DATA) : getPrPetImage(petInfo);
  const img = (custom && cachedImg(custom)) || (own ? cachedImg(own) : base);
  const evoImg = layer => {
    if (artStage < 2 || custom) return;
    const layerImg = cachedImg("data:image/svg+xml," + encodeURIComponent(evoSVG(petInfo.id, artStage, layer, pathOf(petInfo.id))));
    if (layerImg) ctx.drawImage(layerImg, -35, -46, 70, 65);
  };
  const walking = Math.hypot(prState.pet.tx - x, prState.pet.ty - y) > 2;
  const jump = action === "jump" ? Math.abs(Math.sin(tick * 0.35)) * 16 : 0;
  const bob = jump ? jump : walking
    ? Math.abs(Math.sin(tick * 0.25)) * 5
    : Math.sin(tick * 0.08) * 1.5;

  ctx.save();
  // 腳下陰影
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 18, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 關閉平滑以維持 8-bit 像素銳利度
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y - bob);
  if (dir < 0) ctx.scale(-1, 1);
  const stage = monStage(progress.petRoom.stats[progress.activePet]?.lv || 1);
  ctx.scale(1 + (stage - 1) * 0.18, 1 + (stage - 1) * 0.18); // 進化後體型變大
  evoImg("back");

  if (img) {
    const size = 48; // 像素房間內的寵物顯示大小，可依需求調整
    ctx.drawImage(img, -size / 2, -size + 8, size, size);
  } else {
    // 圖片尚未載入或找不到檔案時，改回顯示 Emoji
    ctx.fillStyle = "#000"; // 不沿用陰影的半透明色
    ctx.font = "34px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(petForm(petInfo, artStage) || "🐱", 0, -10);
  }
  evoImg("front");
  const wear = wearOf(progress.activePet);
  // 百分比定位點換算成畫布座標（圖片佔 48px；emoji 佔圖示框中央約 56%）
  const at = petAnchor(petInfo, artStage, !!img);
  const toY = pct => img ? -40 + pct * 0.48 : -10 + (pct - 50) * 0.62;
  const pts = { top: toY(at.ht), eye: toY(at.ey), neck: toY(at.nk), hw: at.hw };
  WEAR_SLOTS.forEach(([slot]) => { if (wear[slot]) drawRoomAcc(ctx, wear[slot], pts); });
  ctx.restore();
}

function drawPetRoom(ctx) {
  const pr = progress.petRoom;
  const theme = PR_THEMES.find(t => t.id === pr.theme) || PR_THEMES[0];

  // Wall
  drawPixelRect(ctx, 0, 0, 320, 130, theme.wall);
  for (let i = 0; i < 320; i += 32) {
    drawPixelRect(ctx, i, 0, 16, 130, theme.wall2);
  }
  // Baseboard / trim
  drawPixelRect(ctx, 0, 122, 320, 10, theme.trim);
  // Floor tiles (pixel checkerboard)
  for (let y = 132; y < 240; y += 18) {
    for (let x = 0; x < 320; x += 20) {
      const alt = ((x / 20) + ((y - 132) / 18)) % 2 === 0;
      drawPixelRect(ctx, x, y, 20, 18, alt ? theme.floor1 : theme.floor2);
    }
  }
  // Window
  drawPixelRect(ctx, 56, 26, 68, 56, theme.trim);
  drawPixelRect(ctx, 62, 32, 56, 44, theme.win);
  drawPixelRect(ctx, 88, 32, 4, 44, theme.trim);
  drawPixelRect(ctx, 62, 52, 56, 4, theme.trim);
  if (theme.id === "night") {
    drawPixelRect(ctx, 72, 40, 3, 3, "#ffe8a3");
    drawPixelRect(ctx, 104, 38, 2, 2, "#fff");
    drawPixelRect(ctx, 76, 62, 2, 2, "#fff");
  }

  // Placed furniture
  const placed = pr.placedFurn || [];
  if (placed.includes("rug")) {
    drawPixelRect(ctx, 96, 156, 128, 46, "#8c2f39");
    drawPixelRect(ctx, 102, 162, 116, 34, "#c8553d");
    drawPixelRect(ctx, 106, 166, 108, 26, "#f4d35e");
    drawPixelRect(ctx, 110, 170, 100, 18, "#c8553d");
  }
  if (placed.includes("scroll")) {
    drawPixelRect(ctx, 192, 30, 42, 6, "#5c3a1e");
    drawPixelRect(ctx, 196, 36, 34, 48, "#fff6df");
    drawPixelRect(ctx, 204, 44, 18, 3, "#3a2d21");
    drawPixelRect(ctx, 204, 52, 18, 3, "#3a2d21");
    drawPixelRect(ctx, 204, 60, 12, 3, "#3a2d21");
    drawPixelRect(ctx, 192, 84, 42, 6, "#5c3a1e");
  }
  if (placed.includes("lantern")) {
    drawPixelRect(ctx, 159, 0, 2, 18, "#3a2414");
    drawPixelRect(ctx, 148, 18, 24, 24, "#d62828");
    drawPixelRect(ctx, 152, 22, 16, 16, "#f77f00");
    drawPixelRect(ctx, 158, 42, 4, 8, "#fcbf49");
  }
  if (placed.includes("desk")) {
    drawPixelRect(ctx, 18, 130, 68, 10, "#7f5539");
    drawPixelRect(ctx, 22, 140, 8, 24, "#5c3a21");
    drawPixelRect(ctx, 74, 140, 8, 24, "#5c3a21");
    drawPixelRect(ctx, 28, 118, 24, 12, "#3a86ff");
    drawPixelRect(ctx, 54, 122, 18, 8, "#e63946");
  }
  if (placed.includes("bed")) {
    drawPixelRect(ctx, 228, 148, 66, 26, "#457b9d");
    drawPixelRect(ctx, 234, 152, 54, 16, "#f1faee");
    drawPixelRect(ctx, 238, 156, 46, 10, "#a8dadc");
  }
  if (placed.includes("plant")) {
    drawPixelRect(ctx, 260, 126, 22, 20, "#a44a3f");
    drawPixelRect(ctx, 256, 122, 30, 6, "#cb6d51");
    drawPixelRect(ctx, 268, 92, 6, 32, "#2d6a4f");
    drawPixelRect(ctx, 256, 98, 14, 6, "#52b788");
    drawPixelRect(ctx, 272, 104, 14, 6, "#52b788");
  }
  if (placed.includes("bowl")) {
    drawPixelRect(ctx, 44, 190, 32, 12, "#e07a5f");
    drawPixelRect(ctx, 48, 186, 24, 6, "#f2cc8f");
    drawPixelRect(ctx, 52, 184, 16, 4, "#7f5539");
  }
  if (placed.includes("toy")) {
    drawPixelRect(ctx, 210, 196, 18, 16, "#ff595e");
    drawPixelRect(ctx, 214, 194, 10, 4, "#ffca3a");
    drawPixelRect(ctx, 226, 206, 10, 3, "#ff595e");
  }

  // Draw 8-bit Pixel Pet
  const activeId = progress.activePet;
const pInfo = PET_CATALOG.find(p => p.id === activeId) || { id: activeId, name: "小夥伴", emoji: "🐱" };
drawRoomPet(ctx, pInfo, prState.pet.x, prState.pet.y, prState.pet.dir, prState.pet.action, prState.tick);

  // Particles
  ctx.font = "14px serif";
  ctx.textAlign = "center";
  prState.particles.forEach(pt => {
    ctx.fillText(pt.char, Math.round(pt.x), Math.round(pt.y));
  });
}

function drawPixelPet(ctx, x, y, dir, petId, tick, action) {
  const palette = {
    cat:     { body: "#f4a261", accent: "#e76f51", ear: "#e76f51", belly: "#fff3e0" },
    dog:     { body: "#e9c46a", accent: "#b07d3c", ear: "#8d5b24", belly: "#fff8e6" },
    rabbit:  { body: "#f8f9fa", accent: "#f28482", ear: "#f5cac3", belly: "#ffffff" },
    panda:   { body: "#f8f9fa", accent: "#22223b", ear: "#22223b", belly: "#ffffff" },
    fox:     { body: "#e76f51", accent: "#2b2d42", ear: "#d62828", belly: "#fff3e0" },
    owl:     { body: "#6c584c", accent: "#dde5b6", ear: "#4a3f35", belly: "#f0ead2" },
    dragon:  { body: "#52b788", accent: "#ffd166", ear: "#2d6a4f", belly: "#d8f3dc" },
    chick:   { body: "#ffd166", accent: "#f77f00", ear: "#f4a261", belly: "#fff8d6" },
    hamster: { body: "#d4a373", accent: "#faedcd", ear: "#bc6c25", belly: "#fefae0" },
    frog:    { body: "#70e000", accent: "#38b000", ear: "#008000", belly: "#ccff33" },
    張HF:{ body: "#457b9d", accent: "#e8b64d", ear: "#1d3557", belly: "#f1faee" }
  };
  const pal = palette[petId] || palette.cat;
  const isWalking = Math.hypot(prState.pet.tx - x, prState.pet.ty - y) > 2;
  const bob = action === "jump" ? -Math.abs(Math.sin(tick * 0.35)) * 18 : (isWalking ? -Math.abs(Math.sin(tick * 0.25)) * 4 : Math.sin(tick * 0.08) * 1.5);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  // Shadow
  drawPixelRect(ctx, -14, 2, 28, 6, "rgba(0,0,0,0.18)");
  ctx.translate(0, Math.round(bob));
  ctx.scale(dir, 1);

  // Ears / Top
  drawPixelRect(ctx, -12, -32, 6, 8, pal.ear);
  drawPixelRect(ctx, 6, -32, 6, 8, pal.ear);
  // Head
  drawPixelRect(ctx, -14, -26, 28, 18, pal.body);
  // Body
  drawPixelRect(ctx, -12, -10, 24, 14, pal.body);
  drawPixelRect(ctx, -6, -8, 12, 10, pal.belly);
  // Eyes
  drawPixelRect(ctx, -6, -20, 4, 4, "#1a1a2e");
  drawPixelRect(ctx, 6, -20, 4, 4, "#1a1a2e");
  // Blush
  drawPixelRect(ctx, -10, -16, 4, 2, "#ff8fab");
  drawPixelRect(ctx, 10, -16, 4, 2, "#ff8fab");
  // Nose/Mouth
  drawPixelRect(ctx, 0, -16, 3, 2, pal.accent);
  // Feet (animated walk)
  const step = isWalking ? Math.round(Math.sin(tick * 0.3) * 3) : 0;
  drawPixelRect(ctx, -10 + step, 2, 6, 4, pal.accent);
  drawPixelRect(ctx, 4 - step, 2, 6, 4, pal.accent);
  // Tail
  drawPixelRect(ctx, -18, -8, 6, 4, pal.accent);

  ctx.restore();
}

window.addEventListener("DOMContentLoaded",()=>{
 const art=document.querySelector(".temple-art");
 if(art){art.addEventListener("error",()=>{const stage=$("templeStage");stage.style.background="linear-gradient(135deg,#8db6c9,#f4d69a 55%,#b56f43)";stage.insertAdjacentHTML("beforeend",'<div class="art-fallback" style="position:absolute;inset:0;display:grid;place-items:center;color:#fff;font-weight:900;text-shadow:0 2px 8px #345">孔廟冒險地圖</div>')})}
});

