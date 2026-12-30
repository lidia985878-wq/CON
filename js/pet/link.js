/* ===== 學習成績 ↔ 冒險家等級 ↔ 寵物能力（數值都在這裡調） ===== */
const FOE_TUNE = { hp: 1.7, atk: 1.8 };   // 野生寵物血量、攻擊倍率：調高＝更難
const RANK_STEP = 12;                      // 升階所需：12 × (階級-1)² 點
const PERKS = [[2, "邀請成功率 +5%"], [3, "開場能量 +1"], [5, "每日對戰 +2 次"]];

function studyPoints() {
  const all = [progress, ...Object.entries(progress.subjects || {}).filter(([id]) => id !== (progress.subject || "english")).map(x => x[1])];
  const cleared = all.reduce((n, d) => n + Object.keys(d.cleared || {}).length, 0);
  return (progress.stars || 0) * 3 + cleared * 5 + Math.floor((progress.main || 0) / 100) + Math.floor((progress.ansOk || 0) * accuracy() / 10);
}
const accuracy = () => progress.ansAll ? progress.ansOk / progress.ansAll : 0;
const playerRank = () => isDev() ? 9 : 1 + Math.floor(Math.sqrt(studyPoints() / RANK_STEP));
const petCap = () => isDev() ? Infinity : 10 + (playerRank() - 1) * 4;
const hasPerk = n => playerRank() >= n;
/* 邀請來的夥伴最高只能以這個等級加入（對手再高也一樣）；之後可繼續培養到 petCap() */
const CATCH_CAP = { base: 5, perRank: 3 };
const catchCap = () => isDev() ? Infinity : Math.min(petCap(), CATCH_CAP.base + (playerRank() - 1) * CATCH_CAP.perRank);
const battleLimit = () => BATTLE_LIMIT + (hasPerk(5) ? 2 : 0);
function logAnswer(ok) { if (!progress) return; progress.ansAll = (progress.ansAll || 0) + 1; if (ok) progress.ansOk = (progress.ansOk || 0) + 1; }
/* 對戰中連續答對，傷害每次 +8%，最多 +32% */
const streakMult = b => 1 + 0.08 * Math.min(4, Math.max(0, (b.streak || 0) - 1));
/* 本場答對率影響經驗：0% → ×0.7，100% → ×1.3 */
const expMult = b => 0.7 + 0.6 * (b.asked ? b.right / b.asked : 0.5);

function rankCardHTML() {
  const r = playerRank(), p = studyPoints(), lo = RANK_STEP * (r - 1) ** 2, hi = RANK_STEP * r ** 2;
  return `<h2>🎓 冒險家 ${r} 階</h2><progress max="1" value="${isDev() ? 1 : (p - lo) / (hi - lo)}" style="width:100%"></progress>
    <p>${isDev() ? "測試帳號：無上限" : `學習點數 ${p}／${hi} 升階｜答對率 ${Math.round(accuracy() * 100)}%｜寵物等級上限 Lv.${petCap()}`}</p>
    <p>邀請夥伴的加入等級上限：${isDev() ? "無限" : "Lv." + catchCap()}</p>
    <p>${PERKS.map(([n, t]) => `${r >= n ? "✅" : "🔒"} ${n} 階：${t}`).join("　")}</p>
    <small>學習點數來自星星、通過關卡、主線分數和答對題數。</small>`;
}

/* ===== 對戰介面加強：狀態列、招式卡、戰鬥紀錄、鍵盤操作 ===== */
function decorateBattle() {
  const b = battle, box = $("monMoves"), view = $("otherView"), row = view.querySelector(".mon-row");
  if (!b || !row || !box || !box.querySelector("[data-act]") && !b.over) return;
  const me = b.team[b.cur], t = monType(me.id), mult = monMult(t, monType(b.foe.id));
  const tip = { atk: "普通攻擊：放心進攻", type: "屬性攻擊：留意相剋，可換人", charge: "蓄力中：用屬性技打斷！", burst: "重擊來了：防禦可反擊！", stunned: "對手暈眩：全力進攻", skill: "招式預告：看清楚名稱再應對" }[b.intent];
  view.querySelector(".bx-status")?.remove();
  row.insertAdjacentHTML("beforebegin", `<div class="bx-status" data-intent="${b.over ? "" : b.intent}">
    <span>回合 ${(b.turn || 0) + 1}</span><span class="bx-pips" aria-label="能量 ${b.energy}">${[0, 1, 2].map(i => `<i class="${i < b.energy ? "on" : ""}"></i>`).join("")}</span>
    <span>🔥 連答 ${b.streak || 0}${streakMult(b) > 1 ? `（傷害 +${Math.round((streakMult(b) - 1) * 100)}%）` : ""}</span>
    <span class="${mult > 1 ? "bx-good" : mult < 1 ? "bx-bad" : ""}">${mult > 1 ? "▲ 你剋制對手" : mult < 1 ? "▼ 你被剋制" : "＝ 屬性持平"}</span>
    ${b.over ? "" : `<b>${tip}</b>`}</div>`);
  const est = pow => Math.round((pow + me.st.lv * 2) * streakMult(b) * (1 + petStat(me.id, "english") / 100) * (me.st.path === "power" ? 1 + 0.15 * pathPower(me.st) : 1) * (1 + gearOf(me.id).atk / 100));
  let n = 0;
  box.querySelectorAll("[data-act]").forEach(el => {
    const a = el.dataset.act, m = MOVE[a];
    const m2 = el.textContent.match(/^(.*?)（(.*)）(.*)$/);
    const name = m2 ? m2[1] + m2[3] : el.textContent;
    let info = m2 ? m2[2].replace(/^耗\d｜?/, "").replace(/能量\+1｜?/, "") : "";
    if (m?.pow) info = `約 ${est(m.pow * (a === "skill" || a === "ultra" || SKILLS[a]?.type ? mult : 1) * (a === "a4" && me.hp < me.max / 2 ? 1.5 : 1))} 傷害${info ? "｜" + info : ""}`;
    const cost = !m ? "" : a === "s1" ? "⚡+2" : a === "hit" || a === "guard" ? "⚡+1" : "⚡".repeat(m.cost);
    el.classList.add("bx-move"); el.dataset.kind = a.startsWith("swap") ? "swap" : a;
    el.innerHTML = `<b></b><em>${cost}</em><small></small>`;
    el.querySelector("b").textContent = name; el.querySelector("small").textContent = info;
    if (!el.disabled && ++n <= 9) el.insertAdjacentHTML("afterbegin", `<kbd>${n}</kbd>`);
  });
  view.querySelector(".bx-history")?.remove();
  if (b.history?.length) box.insertAdjacentHTML("afterend", `<details class="bx-history"><summary>戰鬥紀錄</summary>${b.history.slice(-6).reverse().map(x => `<p>${x}</p>`).join("")}</details>`);
}
addEventListener("keydown", e => {
  if (!battle || $("otherView").classList.contains("hidden") || e.repeat || e.ctrlKey || e.metaKey) return;
  const list = [...document.querySelectorAll("#monMoves button:not([disabled])")];
  list[+e.key - 1]?.click();
});
addEventListener("DOMContentLoaded", () => {
  const draw = renderBattle;
  renderBattle = function () { draw(); decorateBattle(); };
  const assess = renderAssessCard;
  renderAssessCard = function () {
    assess();
    const hub = document.getElementById("subjectCards")?.closest(".panel");
    if (!hub || !progress) return;
    let box = $("rankCard");
    if (!box) { box = document.createElement("div"); box.id = "rankCard"; box.className = "panel"; hub.before(box); }
    box.innerHTML = rankCardHTML();
  };
});
