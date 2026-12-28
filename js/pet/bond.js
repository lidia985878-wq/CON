/* ===== 好感度與互動劇情 ===== */
const BOND_LEVELS = [[0, "初識"], [25, "熟悉"], [50, "好夥伴"], [75, "摯友"], [100, "心有靈犀"]];
const HINT_RATE = [[100, 0.3], [75, 0.2], [50, 0.12]]; // [好感度門檻, 每題提示機率]
const STORY_DAILY = 3; // 每日劇情次數（同一夥伴一天一次）
const BOND_WIN = 2, BOND_PAT = 1;

const bondOf = id => progress?.petRoom?.stats?.[id]?.bond || 0;
const bondName = v => BOND_LEVELS.filter(([n]) => v >= n).pop()[1];
function addBond(id, n) {
  const st = statOf(id);
  st.bond = Math.max(0, Math.min(100, (st.bond || 0) + n));
}
function hintChance(id) {
  const rate = HINT_RATE.find(([n]) => bondOf(id) >= n)?.[1] || 0;
  return rate && isDev() ? 1 : rate; // 測試帳號達門檻必定提示
}
/* 照片角色（真實人物）不替他們編台詞，劇情裡也不直呼姓名 */
const isPhotoPet = id => id === "hefeng704" || !!monInfo(id).src;

/* min：解鎖所需好感度；say：角色台詞（照片角色不顯示）；choices：[選項, 好感度, 結果] */
const STORIES = [
  { id: "rain", min: 0, bg: "🌧️", title: "下雨的走廊", scene: "放學時突然下起大雨。{n}站在孔廟迴廊下，看著雨發呆。", say: "我忘了帶傘……", choices: [
    ["「一起撐吧，走慢一點就好。」", 8, "兩個人擠在一把傘下，肩膀都淋濕了一點，卻一路聊到校門口。"],
    ["「那我們等雨小一點再走。」", 4, "你們靠著柱子聽雨聲，安靜但不尷尬。"],
    ["「我先走了，掰！」", -5, "{n}看著你的背影，默默把書包抱在懷裡。"]] },
  { id: "word", min: 0, bg: "📖", title: "背不起來的單字", scene: "{n}盯著單字本很久了，同一頁一直沒有翻過去。", say: "這個字我背了五次還是忘記。", choices: [
    ["「我們一起編個口訣！」", 8, "口訣很好笑，但兩個人都記住了。"],
    ["「多抄幾遍就會了。」", 1, "{n}點點頭，繼續一個人抄寫。"],
    ["「這麼簡單也不會？」", -8, "{n}把單字本闔上，好一陣子沒有說話。"]] },
  { id: "lunch", min: 0, bg: "🍱", title: "午餐時間", scene: "午餐鐘響了，你發現{n}的便當打翻了。", say: "啊……我的午餐。", choices: [
    ["分一半自己的便當給牠", 8, "雖然兩個人都沒吃很飽，但這一餐特別香。"],
    ["陪牠一起收拾", 5, "很快就清乾淨了，{n}看起來沒那麼沮喪了。"],
    ["假裝沒看見", -6, "你低頭吃飯時，感覺到一道失落的視線。"]] },
  { id: "match", min: 0, bg: "🏟️", title: "比賽輸了", scene: "班際比賽差一分落敗。{n}坐在操場邊不肯走。", say: "都是我最後那一下沒做好。", choices: [
    ["「能撐到最後一分，你很厲害。」", 8, "{n}吸了吸鼻子，約你明天一起練習。"],
    ["遞上一瓶水，安靜坐在旁邊", 6, "過了很久，{n}小聲說了謝謝。"],
    ["「下次別再失誤就好了。」", -6, "{n}把頭埋得更低了。"]] },
  { id: "clean", min: 0, bg: "🧹", title: "打掃時間", scene: "掃地區域落葉特別多，{n}已經掃了半天。", say: "風一吹又全部散開了！", choices: [
    ["拿起畚箕一起幫忙", 7, "分工之後，五分鐘就掃完了。"],
    ["教牠順著風向掃", 5, "{n}試了一下，眼睛亮了起來。"],
    ["在旁邊玩手機", -5, "掃把揮得特別大聲。"]] },
  { id: "base", min: 25, bg: "🌳", title: "祕密基地", scene: "{n}帶你穿過竹林，來到一棵老榕樹下。", say: "這裡只有我知道喔。", choices: [
    ["「謝謝你帶我來，我會保密。」", 10, "你們約好，心情不好的時候就來這裡。"],
    ["「下次帶點心來野餐吧！」", 7, "{n}馬上開始列想吃的東西。"],
    ["「我要告訴全班！」", -10, "{n}愣住了，轉身就往回走。"]] },
  { id: "differ", min: 25, bg: "🗯️", title: "意見不合", scene: "分組報告的題目，你和{n}想的完全不一樣。", say: "我還是覺得我的比較好。", choices: [
    ["「先聽你說完，我再說我的。」", 10, "聽完才發現兩個點子可以合在一起。"],
    ["「那就抽籤決定。」", 2, "公平是公平，但兩邊都有點悶。"],
    ["「隨便啦，你自己做。」", -9, "{n}安靜地收走了筆記本。"]] },
  { id: "promise", min: 50, bg: "📝", title: "段考前的約定", scene: "段考倒數一週，{n}拿著兩張空白的讀書計畫表走過來。", say: "要不要一起訂目標？", choices: [
    ["「好，每天互相考十個單字。」", 10, "一週後，兩張表都打滿了勾。"],
    ["「目標訂小一點，才做得到。」", 7, "穩穩地完成，成就感一點也不小。"],
    ["「考前再抱佛腳就好。」", -7, "{n}的那張表，只寫了自己的名字。"]] },
  { id: "lantern", min: 50, bg: "🏮", title: "孔廟夜燈", scene: "燈會夜晚，你和{n}各拿到一張許願卡。", say: "你想寫什麼？", choices: [
    ["寫下「我們一起進步」", 10, "{n}看了很久，在自己的卡片寫上同一句話。"],
    ["「你先說你的願望，我幫你加油。」", 8, "{n}有點害羞，但還是告訴你了。"],
    ["「許願又沒有用。」", -8, "{n}把卡片收進口袋，沒有掛上去。"]] },
  { id: "strong", min: 75, bg: "⛰️", title: "想變得更強", scene: "清晨的石階上，{n}已經練習得滿身是汗。", say: "我不想總是拖你後腿。", choices: [
    ["「你從來不是後腿，是搭檔。」", 12, "{n}笑了出來，步伐輕快多了。"],
    ["「那我陪你練，累了要休息。」", 10, "兩個人的影子在石階上並排往上爬。"],
    ["「嗯，那你要多加油。」", -4, "{n}點點頭，練習到很晚都沒有休息。"]] },
  { id: "letter", min: 75, bg: "✉️", title: "給一年後的信", scene: "老師要大家寫信給一年後的自己。{n}偷偷看向你。", say: "我可以把你寫進去嗎？", choices: [
    ["「當然，我的信裡也有你。」", 12, "兩封信被並排放進時空膠囊。"],
    ["「寫我們第一次相遇的事吧。」", 9, "回憶講不完，下課鐘響了還捨不得停筆。"],
    ["「好肉麻喔。」", -6, "{n}把寫到一半的信紙翻了面。"]] }
];

const talkLeft = () => isDev() ? Infinity : Math.max(0, STORY_DAILY - (prToday().talk || 0));
const talkedToday = id => !isDev() && statOf(id).talkDay === prToday().d;

/* 未看過的高階劇情優先；選定後保留到作答，不能靠重開換題 */
function pickStory(id) {
  const st = statOf(id), open = STORIES.filter(s => bondOf(id) >= s.min);
  const saved = open.find(s => s.id === st.story);
  if (saved) return saved;
  st.seen = st.seen || [];
  let pool = open.filter(s => !st.seen.includes(s.id));
  if (pool.length) pool = pool.filter(s => s.min === Math.max(...pool.map(x => x.min)));
  else pool = open.filter(s => s.id !== st.seen[st.seen.length - 1]);
  const story = pool[Math.floor(Math.random() * pool.length)];
  st.story = story.id;
  save();
  return story;
}

function openStory(id = progress?.activePet) {
  if (!progress || !id) { toast("還沒有寵物，先通關並挑戰加碼遊戲吧！"); return; }
  ensurePetRoomData();
  if (talkedToday(id)) { toast("今天和牠聊過了，明天再來！"); return; }
  if (!talkLeft()) { toast("今天的劇情次數用完了，明天再來！"); return; }
  const s = pickStory(id), p = monInfo(id), photo = isPhotoPet(id);
  const fill = t => t.replaceAll("{n}", photo ? "夥伴" : p.name);
  const choices = shuffle(s.choices);
  $("otherView").innerHTML = `<div class="vn">
    <div class="vn-scene"><span class="vn-bg" aria-hidden="true">${s.bg}</span><span class="vn-title">${s.title}</span>
      <span class="vn-face">${monFace(p, petStageOf(id), wearOf(id))}</span></div>
    <div class="vn-box"><b class="vn-name">${p.name}</b><p class="vn-text"></p></div>
    <div class="vn-choices">${choices.map(() => '<button type="button" class="secondary"></button>').join("")}</div></div>
    <p class="vn-meter">💗 好感度 ${bondOf(id)}／100（${bondName(bondOf(id))}）</p>
    <div class="actions" style="justify-content:center"><button class="secondary" onclick="openPetRoom()">回寵物房間</button></div>`;
  const view = $("otherView");
  view.querySelector(".vn-text").textContent = fill(s.scene) + (!photo && s.say ? `「${s.say}」` : "");
  view.querySelectorAll(".vn-choices button").forEach((b, i) => {
    const [text, delta, result] = choices[i];
    b.textContent = fill(text).replaceAll("牠", photo ? "對方" : "牠");
    b.onclick = () => {
      const st = statOf(id), d = prToday();
      if (st.story !== s.id) return;
      delete st.story;
      st.seen = [...(st.seen || []).filter(x => x !== s.id), s.id];
      st.talkDay = d.d;
      d.talk = (d.talk || 0) + 1;
      const before = bondOf(id), crossed = HINT_RATE.at(-1)[0];
      addBond(id, delta);
      save();
      petSfx(delta > 0 ? "pat" : "wrong");
      view.querySelector(".vn-text").textContent = fill(result);
      view.querySelector(".vn-choices").innerHTML = `<p class="vn-delta ${delta > 0 ? "up" : "down"}">好感度 ${delta > 0 ? "+" : ""}${delta}</p>`
        + (before < crossed && bondOf(id) >= crossed ? `<p class="vn-unlock">✨ 解鎖「夥伴提示」：答題時有機會幫你刪掉錯誤答案！</p>` : "");
      view.querySelector(".vn-meter").textContent = `💗 好感度 ${bondOf(id)}／100（${bondName(bondOf(id))}）`;
    };
  });
  show("otherView");
}

function bondCardHTML(id) {
  const v = bondOf(id), rate = HINT_RATE.find(([n]) => v >= n)?.[1];
  return `<div class="bond-bar"><i style="width:${v}%"></i></div><span>${bondName(v)}　${v}／100</span>
    <span class="muted">${rate ? `答題提示機率 ${Math.round(rate * 100)}%` : `好感度 ${HINT_RATE.at(-1)[0]} 解鎖答題提示`}｜今日劇情剩 ${isDev() ? "∞" : talkLeft()} 次</span>`;
}
