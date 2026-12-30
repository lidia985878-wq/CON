/* ===== Build level queue with less repetition (esp. levels 1-3) ===== */
const QUIZ_PER_LEVEL=20; // 選擇題科目（社會）每關題數
let levelTotal=12;
function buildQueue(levelIdx){
 sessionSeed=Date.now();
 // Always shuffle word order so replays differ
 const pool=new Set(levelWords(levelIdx));
 let idxs=shuffle(WORDS.map((_,j)=>j).filter(j=>SUBJECT.type==="vocab"?WORDS[j].lv===levelIdx+1:pool.has(WORDS[j])));
 // Prefer words not recently used in this browser session
 try{
  recentWords=loadRecent();
 }catch(e){recentWords=[]}
 idxs.sort((a,b)=>{
  // 選擇題：只看出過幾次，整關題庫出完一輪才會重複（錯題另由錯題殭屍谷複習）
  if(isQuiz())return (progress.seen?.[a]||0)-(progress.seen?.[b]||0);
  // 優先：目前錯題 > 曾經錯題 > 較少出現
  let wa=progress.wrong[a]?.need||0, wb=progress.wrong[b]?.need||0;
  if(wa!==wb) return wb-wa;
  let ea=(progress.everWrong&&progress.everWrong[a])?1:0, eb=(progress.everWrong&&progress.everWrong[b])?1:0;
  if(ea!==eb) return eb-ea;
  let ra=recentWords.indexOf(a),rb=recentWords.indexOf(b);
  if(ra<0)ra=999;if(rb<0)rb=999;
  return rb-ra;
 });
 let order=idxs.slice(0,isQuiz()?QUIZ_PER_LEVEL:12);
 if(SUBJECT.type==="vocab")for(let i=0;order.length&&order.length<12;i++)order.push(order[i]);
 // Assign subtype variety for levels 0-2
 let queue=[];
 order.forEach((wordIdx,pos)=>{
  let need=isQuiz()?1:progress.wrong[wordIdx]?.need||1;
  let isRetry=!isQuiz()&&!!progress.wrong[wordIdx];
  // 曾錯過的字會在排序中優先出現，納入本關練習
  // Levels 1-3 use clearly different rotating subtypes each run
  let subtype="mc";
  if(levelIdx===0){
   // 第1關：英翻中 → ①選擇中文 ②聽音選中文 ③看例句選中文
   const cycle=["mc","listen_mc","example_mc"];
   subtype=cycle[pos%3];
  }else if(levelIdx===1){
   // 第2關：中翻英 → ①選擇英文 ②自行拼寫 ③看例句選英文
   const cycle=["mc","type_en","example_mc"];
   subtype=cycle[pos%3];
  }else if(levelIdx===2){
   // 第3關：聽音 → ①拼字 ②聽音四選一 ③聽音辨識（快選）
   const cycle=["spell","listen_mc","listen_quick"];
   subtype=cycle[pos%3];
  }else{
   subtype="sentence";
  }
  queue.push({word:wordIdx,need,delay:0,isRetry,subtype,vt:queue.length%4});
 });
 return queue;
}

/* 同一主線關卡每天只有前幾次有獎勵；答完一半題目就算一次 */
const DAILY_REWARD_PLAYS=3;
function dailyClears(){const d=new Date().toDateString();if(progress.daily?.d!==d)progress.daily={d,n:{}};return progress.daily.n}
const levelPays=no=>isDev()||(dailyClears()[`${SUBJECT.id}:${no}`]||0)<DAILY_REWARD_PLAYS;
let levelPaid=true,levelSeen=0;
function countPlay(no){const counts=dailyClears(),key=`${SUBJECT.id}:${no}`;counts[key]=(counts[key]||0)+1}

function startLevel(i){
 const lock=lockedBy(SUBJECT.id);if(lock){toast(lockMsg(lock));goDungeons(SUBJECT.group);return}
 levelPaid=levelPays(i+1);levelSeen=0;
 if(!levelPaid)toast(`這一關今天已通關 ${DAILY_REWARD_PLAYS} 次，再玩不掉落獎勵（仍可練習）`);
 levelIndex=i;combo=0;levelCorrect=0;levelAnswered=0;
 queue=buildQueue(i);
 levelTotal=queue.length||12;
 nextQuestion();show("playView");renderLevelScene(i);
 $("levelTitle").textContent=LEVELS[i];
 $("levelLabel").textContent=`第 ${i+1} 關 · CONFUCIUS QUEST`;
 updatePlay();
}
function makeQuestion(){let item=queue.shift();if(!item)return null;let w=WORDS[item.word];return {...item,w,idx:item.word}}
function updatePlay(){
 $("liveScore").textContent=progress.main;
 $("comboLabel").textContent=`COMBO ${combo}`;
 $("questionCount").textContent=`已完成 ${levelAnswered} 題`;
 let total=levelTotal;$("progressBar").style.width=Math.min(100,levelCorrect/total*100)+"%";
}

function renderLetterBuilder(content, word){
 const line=document.createElement("div");line.className="answerline";line.id="typed";
 line.setAttribute("aria-label","已選字母；點選字母可移除");
 const letters=document.createElement("div");letters.className="letters";
 letters.setAttribute("aria-label","可選英文字母");
 const pool=shuffle(word.toLowerCase().split("").concat(randomLetters(4)));
 pool.forEach(ch=>{
  const tile=document.createElement("button");tile.type="button";tile.className="letter";tile.textContent=ch===" "?"␣":ch;
  tile.setAttribute("aria-label",`選擇字母 ${ch}`);
  tile.onclick=()=>{
   if(tile.disabled)return;
   tile.disabled=true;
   const picked=document.createElement("button");picked.type="button";picked.className="bubble";
   picked.textContent=ch===" "?"␣":ch;picked.dataset.ch=ch;picked.setAttribute("aria-label",`移除字母 ${ch}`);
   picked.onclick=()=>{picked.remove();tile.disabled=false;tile.focus()};
   line.append(picked);
  };
  letters.append(tile);
 });
 content.append(line,letters);
 const submit=document.createElement("button");submit.type="button";submit.textContent="送出拼字";submit.onclick=checkSpell;
 content.append(submit);
}

function nextQuestion(){
 if(!queue.length){finishLevel();return}
 current=makeQuestion();
 let w=current.w,content=$("quizContent");
 $("feedback").classList.add("hidden");content.innerHTML="";
 let title=document.createElement("div");title.className="question";
 let opts=[];

 if(isQuiz()){
  title.textContent=w.zh;
  opts=shuffle([w.en,...pickEnglishOther(w.en,3,w)]).map(x=>({label:x,ok:x===w.en}));
 }else if(SUBJECT.type==="vocab"){
  const vt=current.vt,voice="speechSynthesis" in window,key=vt===2?"zh":"en";
  const near=shuffle(WORDS.filter(x=>x.lv===w.lv)).concat(shuffle(WORDS));
  const picks=[...new Set(near.map(x=>x[key]).filter(x=>x!==w[key]))].slice(0,3);
  title.textContent=vt===2?w.en:vt===3?w.zh:voice?(vt===0?"🔊 聽聲音，選單字":"🔊 聽聲音，拼單字"):w.zh;
  if(vt<2){
   const b=document.createElement("button");b.className="gold";b.textContent="🔊 播放單字";b.onclick=()=>speak(w.en);
   content.append(b);speak(w.en);
  }
  if(vt===1){
   content.append(title);
   const tag=document.createElement("p");tag.className="muted";tag.textContent="中文提示："+w.zh;content.append(tag);
   const box=document.createElement("div");box.className="xm-spell";
   const input=document.createElement("input");input.autocomplete="off";input.autocapitalize="off";input.spellcheck=false;input.setAttribute("aria-label","拼出單字");
   const norm=x=>x.toLowerCase().replace(/[^a-z]/g,"");
   const go=()=>{const v=input.value.trim();if(!norm(v))return;input.disabled=send.disabled=true;answer([w.en,...(w.alt||[])].some(a=>norm(a)===norm(v)),v)};
   const send=xmButton("送出",go);input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)go()};
   box.append(input,send);content.append(box);return;
  }
  opts=shuffle([w[key],...picks]).map(x=>({label:x,ok:x===w[key]}));
 }else if(levelIndex===0){
  // 第1關三種題型
  if(current.subtype==="listen_mc"){
   title.textContent="🔊 聽音選出中文意思";
   let b=document.createElement("button");b.className="gold";b.textContent="🔊 播放單字";b.onclick=()=>speak(w.en);
   content.append(b);content.append(title);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：聽音辨義";content.append(tag);
   opts=shuffle([w.zh,...pickChineseOther(w.zh,3)]).map(x=>({label:x,ok:x===w.zh}));
   speak(w.en);
  }else if(current.subtype==="example_mc"){
   title.textContent="依例句選出畫線單字的中文";
   let ex=document.createElement("p");ex.className="muted";ex.style.fontSize="15px";
   ex.innerHTML="例句： "+w.ex.replace(new RegExp(w.en,"i"),'<b style="color:#2d5b88;border-bottom:2px solid #e8b64d">'+w.en+'</b>');
   content.append(title);content.append(ex);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：例句推理";content.append(tag);
   opts=shuffle([w.zh,...pickChineseOther(w.zh,3)]).map(x=>({label:x,ok:x===w.zh}));
  }else{
   title.textContent=w.en;
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：英翻中選擇";content.append(tag);
   opts=shuffle([w.zh,...pickChineseOther(w.zh,3)]).map(x=>({label:x,ok:x===w.zh}));
  }
 }else if(levelIndex===1){
  // 第2關三種題型
  if(current.subtype==="type_en"){
   title.textContent=`請拼出「${w.zh}」的英文`;
   content.append(title);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：中翻英拼字 · 點選下方字母組成單字";content.append(tag);
   renderLetterBuilder(content,w.en);
   return;
  }else if(current.subtype==="example_mc"){
   title.textContent="依中文提示與例句選出正確英文";
   let tip=document.createElement("p");tip.className="muted";tip.textContent="中文："+w.zh;
   let ex=document.createElement("p");ex.style.fontSize="15px";
   ex.innerHTML="例句： "+w.ex.replace(new RegExp(w.en,"ig"),"________");
   content.append(title);content.append(tip);content.append(ex);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：例句選字";content.append(tag);
   opts=shuffle([w.en,...pickEnglishOther(w.en,3)]).map(x=>({label:x,ok:x===w.en}));
  }else{
   title.textContent=w.zh;
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：中翻英選擇";content.append(tag);
   opts=shuffle([w.en,...pickEnglishOther(w.en,3)]).map(x=>({label:x,ok:x===w.en}));
  }
 }else if(levelIndex===2){
  // 第3關三種題型
  if(current.subtype==="listen_mc"){
   title.textContent="聽音選出正確拼字";
   let b=document.createElement("button");b.className="gold";b.textContent="🔊 播放單字";b.onclick=()=>speak(w.en);
   content.append(b);content.append(title);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：聽音四選一";content.append(tag);
   let distractors=pickEnglishOther(w.en,2);
   let fake=w.en.length>3?w.en.slice(0,2)+w.en.slice(3):w.en+"e";
   if(fake.toLowerCase()===w.en.toLowerCase())fake=w.en+"s";
   opts=shuffle([w.en,fake,...distractors]).map(x=>({label:x,ok:x===w.en}));
   speak(w.en);
  }else if(current.subtype==="listen_quick"){
   title.textContent="⚡ 聽音快選（只播一次）";
   content.append(title);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：聽音速辨 · 注意只播一次";content.append(tag);
   opts=shuffle([w.en,...pickEnglishOther(w.en,3)]).map(x=>({label:x,ok:x===w.en}));
   speak(w.en);
  }else{
   title.textContent="聽音拼出你聽到的單字";
   let b=document.createElement("button");b.className="gold";b.textContent="🔊 播放單字";b.onclick=()=>speak(w.en);
   content.append(b);content.append(title);
   let tag=document.createElement("p");tag.className="muted";tag.textContent="題型：聽音拼字";content.append(tag);
   let instruction=document.createElement("p");instruction.className="muted";instruction.textContent="點選下方英文字母組成單字；點選已選字母可移除";content.append(instruction);
   renderLetterBuilder(content,w.en);
   speak(w.en);return;
  }
 }else{
  const bank=SENTENCE_BANKS[(levelIndex-3)%2][current.idx];
  // Randomly pick one of the two sentence variants for variety
  const sentence=bank[Math.random()<.5?0:1];
  title.textContent=sentence.replace("{word}","________");
  if(levelIndex===3){let hint=document.createElement("p");hint.className="muted";hint.textContent=`中文提示：${w.zh}`;content.append(hint)}
  opts=shuffle([w.en,...pickEnglishOther(w.en,3)]).map(x=>({label:x,ok:x===w.en}));
 }

 content.append(title);
 if(opts.length){
  let box=document.createElement("div");box.className="options";
  opts.forEach(o=>{let b=document.createElement("button");b.className="option";b.textContent=o.label;b.dataset.ok=o.ok?1:0;b.onclick=()=>answer(o.ok,o.label);box.append(b)});
  content.append(box);
 }
}
function checkSpell(){
 let val=[...($("typed")?$("typed").children:[])].map(x=>x.dataset.ch).join("");
 answer(val.toLowerCase()===current.w.en.toLowerCase(),val);
}
function checkTypeEn(){checkSpell()}

function answer(ok,chosen){
 stopAnswerTimer();
 logAnswer(ok);
 if(!current.answered){current.answered=true;if(++levelSeen===Math.ceil(levelTotal/2))countPlay(levelIndex+1)}
 let f=$("feedback");f.classList.remove("hidden");let w=current.w;
 if(isQuiz()&&!current.counted){current.counted=true;progress.seen=progress.seen||{};progress.seen[current.idx]=(progress.seen[current.idx]||0)+1}
 // track recent
 try{
  recentWords=loadRecent();
  recentWords=recentWords.filter(x=>x!==current.idx);
  recentWords.unshift(current.idx);
  try{store.s.setItem("cq_recent",JSON.stringify(recentWords.slice(0,24)))}catch(e){}
 }catch(e){}

 if(ok){
  combo++;if(levelPaid)petTrain();if(!current.isRetry)levelCorrect++;
  let pts=levelPaid?10+Math.max(0,combo-4)*2:0;progress.main+=pts;
  current.need=Math.max(0,current.need-1);
  if(current.need>0){
   current.isRetry=true;
   // insert after about 3 questions
   let pos=Math.min(3,queue.length);
   queue.splice(pos,0,current);
  }else{
   delete progress.wrong[current.idx];
  }
  f.innerHTML=`<b style="color:#38865a">✓ Correct! +${pts} 分</b><br>${w.en} — ${w.zh}`;
  if(combo===5&&levelPaid){f.innerHTML+=`<br>🔥 5 COMBO！連擊獎勵！`;progress.main+=15}
  if(combo>progress.bestCombo)progress.bestCombo=combo;
 }else{
  combo=0;current.need=2;current.isRetry=true;progress.wrong[current.idx]={need:2};
  if(!progress.everWrong)progress.everWrong={};
  progress.everWrong[current.idx]=true;
  let pos=Math.min(3,queue.length);
  queue.splice(pos,0,current);
  f.innerHTML=`<b style="color:#bb4d55">✗ Not quite!</b><br>正確答案：<b>${w.en}</b> — ${w.zh}<br>${w.ex}`;speak(w.en);
 }
 levelAnswered++;save();updatePlay();
 let buttons=$("quizContent").querySelectorAll("button");buttons.forEach(b=>b.disabled=true);
 setTimeout(nextQuestion,ok?850:1500);
}

/* ===== Clearance animation + encourage ===== */
function clearAnimHTML(i){
 if(i===0)return `<div class="anim-gate"><div class="glow"></div><div class="door left"></div><div class="door right"></div><div class="frame"></div></div>`;
 if(i===1)return `<div class="anim-yard"><div class="step s1"></div><div class="step s2"></div><div class="step s3"></div><div class="dot d1"></div><div class="dot d2"></div><div class="dot d3"></div></div>`;
 if(i===2)return `<div class="anim-drum"><div class="drum-body"></div><div class="note n1">♪</div><div class="note n2">♫</div><div class="note n3">♬</div></div>`;
 if(i===3)return `<div class="anim-book"><div class="book"></div><div class="page"></div><div class="stamp">通關<br>PASS</div></div>`;
 return `<div class="anim-hall"><div class="hall-door l"></div><div class="hall-door r"></div><div class="spark s1">✦</div><div class="spark s2">★</div><div class="spark s3">✧</div><div class="spark s4">✦</div></div>`;
}

/* 目前副本的主線關卡是否全部通過 */
const allCleared=()=>Array.from({length:levelCount()},(_,i)=>i+1).every(no=>progress.cleared[no]);
/* 寫入一個主線關卡的通關紀錄與獎勵 */
function awardLevel(no,correct,total,paid){
 let stars=correct>=Math.ceil(total*10/12)?3:correct>=Math.ceil(total*7/12)?2:1;
 const replay=paid&&allCleared(),extra=replay?window.REPLAY_REWARD:{scoreRate:1,stars:0}; // 要在寫入本次紀錄前判斷
 let lucky=paid&&Math.random()<.25;
 let base=paid?25*stars:0;
 let reward=Math.round((lucky?base*2:base)*extra.scoreRate);
 progress.main+=reward;
 if(paid)progress.stars+=stars+extra.stars;
 progress.cleared[no]=Math.max(progress.cleared[no]||0,stars);
 if(paid)bonusTickets()[no]=1; // 每次通關給 1 次加碼，用掉才需重新通關
 progress.unlocked=Math.max(progress.unlocked,no+1);
 if(!progress.bonusCleared)progress.bonusCleared={};
 save();
 return {stars,reward,lucky,replay,extra,paid};
}
function finishLevel(){
 let no=levelIndex+1;
 const {stars,reward,lucky,replay,extra,paid}=awardLevel(no,levelCorrect,levelTotal,levelPaid);

 let enc=ENCOURAGE[levelIndex%5];
 let ov=$("clearOverlay");
 ov.classList.remove("hidden");
 ov.innerHTML=`
  <div class="clear-card">
   <div class="clear-anim">${clearAnimHTML(levelIndex%5)}</div>
   <div class="clear-stars">${"★".repeat(stars)}${"☆".repeat(3-stars)}</div>
   <h2>第 ${no} 關完成！</h2>
   <p>${paid?`通關獎勵：${lucky?"🌟 幸運星加倍！":""} +${reward} 分`:`今天這關的獎勵已領滿 ${DAILY_REWARD_PLAYS} 次，本次不掉落獎勵`} · 本關有效答對 ${levelCorrect} 次</p>
   ${replay?`<p>🏆 全破再挑戰獎勵：分數 ×${extra.scoreRate}、可用星星再 +${extra.stars} ★</p>`:""}
   <div class="encourage">
    <b>“${enc.en}”</b>
    <span>${enc.zh}</span>
    <div class="inspire-note">※ 孔子思想啟發的原創鼓勵語（非古籍原文）</div>
   </div>
   <div class="actions" style="justify-content:center;margin-top:8px">
    <button class="gold" id="goBonusBtn" ${paid?"":"hidden"}>開始 ${bonusSeconds()} 秒加碼：${BONUS_TITLES[levelIndex%5].replace(/^.. /,"")}或撈魚大作戰</button>
    <button class="secondary" id="skipBonusBtn">返回地圖</button>
   </div>
  </div>`;
 $("goBonusBtn").onclick=()=>{ov.classList.add("hidden");startLevelBonus(levelIndex)};
 $("skipBonusBtn").onclick=()=>{ov.classList.add("hidden");backHome()};

 // also show brief message in quiz area
 $("quizContent").innerHTML=`<div class="question">🎉 第 ${no} 關完成！</div><p class="muted">查看通關動畫與鼓勵語…</p>`;
 $("feedback").classList.add("hidden");
 $("progressBar").style.width="100%";
}

let arcStyle="level", arc=null, arcMuted=false, arcAC=null;
