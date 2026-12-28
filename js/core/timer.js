/* ===== 答題限時（依題目長度）與夥伴提示 ===== */
const ANSWER_TIME = { base: 6, cjk: 0.25, latin: 0.12, listen: 4, perLetter: 2, min: 10, max: 60 }; // 秒
let answerClock = null;

function answerSeconds(text, { listen = false, letters = 0 } = {}) {
  const cjk = (text.match(/[\u3000-\u9fff\uff00-\uffef]/g) || []).length;
  const latin = (text.match(/[A-Za-z0-9]/g) || []).length;
  const t = ANSWER_TIME.base + cjk * ANSWER_TIME.cjk + latin * ANSWER_TIME.latin + (listen ? ANSWER_TIME.listen : 0) + letters * ANSWER_TIME.perLetter;
  return Math.round(Math.max(ANSWER_TIME.min, Math.min(ANSWER_TIME.max, t)));
}
function stopAnswerTimer() {
  if (!answerClock) return;
  clearInterval(answerClock.id);
  answerClock.bar.remove();
  answerClock.note?.remove();
  answerClock = null;
}
/* 倒數條放在 before 之前；離開該畫面就取消，不算答錯 */
function startAnswerTimer(before, seconds, onTimeout) {
  stopAnswerTimer();
  const bar = document.createElement("div");
  bar.className = "qt-bar";
  bar.innerHTML = `<i></i><span role="timer"></span>`;
  before.before(bar);
  const end = Date.now() + seconds * 1000;
  const clock = answerClock = { bar, note: null };
  const tick = () => {
    const left = Math.max(0, end - Date.now()) / 1000;
    bar.firstChild.style.width = left / seconds * 100 + "%";
    bar.lastChild.textContent = `⏱️ ${Math.ceil(left)} 秒`;
    bar.classList.toggle("low", left <= 5);
  };
  tick();
  clock.id = setInterval(() => {
    if (answerClock !== clock) return;
    if (!bar.isConnected || !bar.getClientRects().length) { stopAnswerTimer(); return; }
    tick();
    if (Date.now() >= end) { stopAnswerTimer(); onTimeout(); }
  }, 100);
}
/* 選項按鈕以 data-ok="1" 標記正解；拼寫題沒有選項，改給開頭字母 */
function tryHint(petId, host, answer) {
  if (!petId || !answerClock || Math.random() >= hintChance(petId)) return;
  const wrong = shuffle([...host.querySelectorAll('button[data-ok="0"]')]);
  let msg;
  if (wrong.length > 1) {
    const n = Math.min(bondOf(petId) >= 100 ? 2 : 1, wrong.length - 1);
    wrong.slice(0, n).forEach(b => { b.disabled = true; b.classList.add("qt-cut"); });
    msg = `刪掉了 ${n} 個錯誤答案`;
  } else if (answer) msg = `開頭是「${answer[0]}」，共 ${answer.replace(/[^A-Za-z]/g, "").length} 個字母`;
  else return;
  const note = document.createElement("p");
  note.className = "qt-hint";
  note.textContent = `💗 ${monInfo(petId).name} 給了提示：${msg}`;
  const buddy = $("quizBuddy");
  if (buddy && host === $("quizContent")) buddy.lastChild.textContent = note.textContent;
  else { answerClock.bar.after(note); answerClock.note = note; }
  petSfx("pat");
}
/* 好感度達提示門檻的出戰寵物，出現在主線答題頁 */
function showBuddy(content) {
  $("quizBuddy")?.remove();
  const id = progress?.activePet;
  if (!id || !hintChance(id)) return;
  const box = document.createElement("div");
  box.id = "quizBuddy";
  box.innerHTML = `<span class="qb-face">${monFace(monInfo(id), petStageOf(id), wearOf(id))}</span><p class="qt-hint"></p>`;
  box.lastChild.textContent = `💗 ${monInfo(id).name} 陪你一起答題！`;
  content.before(box);
}
/* 主線題目：出題後開始計時 */
const coreNextQuestion = nextQuestion;
nextQuestion = function () {
  stopAnswerTimer();
  const hasNext = queue.length > 0;
  coreNextQuestion();
  if (!hasNext) { $("quizBuddy")?.remove(); return; }
  const content = $("quizContent"), w = current.w;
  const spelling = !content.querySelector('button[data-ok]');
  const listen = !!content.textContent.match(/聽|🔊/);
  showBuddy(content);
  startAnswerTimer(content, answerSeconds(content.textContent, { listen, letters: spelling ? w.en.length : 0 }), () => {
    answer(false, "");
    $("feedback").insertAdjacentHTML("afterbegin", "<b>⏰ 時間到！</b><br>");
    content.querySelectorAll("input").forEach(x => x.disabled = true);
  });
  setTimeout(() => tryHint(progress?.activePet, content, spelling ? w.en : ""), 0);
};
