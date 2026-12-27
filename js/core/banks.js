const ENCOURAGE=[
  {en:"Keep learning; every small step builds wisdom.",zh:"持續學習；每一步小進步，都在累積智慧。"},
  {en:"A steady heart and an open mind light the path ahead.",zh:"沉穩的心與開放的心，能照亮前方的路。"},
  {en:"Practice with joy—true skill grows from patient effort.",zh:"樂於練習——真正的能力，來自耐心的努力。"},
  {en:"Read widely, think deeply, and share kindness in words.",zh:"多讀、深思，並用溫暖的話語分享善意。"},
  {en:"When you finish one gate, a brighter hall awaits.",zh:"通過一道門之後，更明亮的殿堂在前方等候。"}
];
const PHRASES=[
{en:"date back to",zh:"追溯至",sentence:"The holiday ______ 1941.",answer:"dates back to",hint:"這個節日可追溯至 1941 年。"},
{en:"pray for",zh:"為……祈求",sentence:"Our family ______ Grandpa’s health.",answer:"prays for",hint:"我們全家為爺爺的健康祈禱。"},
{en:"take place",zh:"舉行；發生",sentence:"The ceremony will ______ on September 28.",answer:"take place",hint:"典禮將於 9 月 28 日舉行。"},
{en:"in total",zh:"總計；總共",sentence:"There are 37 steps ______.",answer:"in total",hint:"總共有 37 階。"}
];
const SENTENCE_BANKS=[
 [
  ["People in the {word} have many different traditions.","My grandparents tell stories about the {word}."],
  ["Please follow the classroom {word}.","Our teacher explains the {word} before the game."],
  ["Many people visit the {word} during the festival.","We take off our shoes before entering the {word}."],
  ["A {word} asks the guide a question.","Every {word} gets a map at the entrance."],
  ["Amy gets a good {word} in English.","Your hard work can help you get a better {word}."],
  ["We learn a {word} language at school.","This sign is written in a {word} language."],
  ["What is the {word} for your answer?","There is a good {word} to help others."],
  ["The boy can play the {word} well.","We hear the sound of a {word} in the parade."],
  ["Today is a {word} day for our class.","She wears a {word} jacket for the ceremony."],
  ["This question is {word} for beginners.","The teacher gives us a {word} way to remember the word."],
  ["Our class chooses a team {word}.","The {word} helps everyone work together."],
  ["We learn about Chinese {word} in class.","This book tells us a story from {word}."]
 ],
 [
  ["The {word} has a long and rich culture.","People in the {word} celebrate many traditional festivals."],
  ["It is important to obey every {word}.","Breaking a {word} may cause trouble."],
  ["The old {word} stands beside the river.","Many visitors take photos of the beautiful {word}."],
  ["The museum guide welcomes each {word}.","A friendly {word} can ask questions at the front desk."],
  ["His math {word} is higher this term.","Students work hard to improve each {word}."],
  ["Do you know any {word} customs?","Our school welcomes students from {word} countries."],
  ["The main {word} is easy to understand.","She gives one {word} for being late."],
  ["The music teacher plays the {word}.","A loud {word} calls everyone to the show."],
  ["The school plans a {word} event for Teachers’ Day.","This is a {word} gift from our class."],
  ["The directions are {word} and clear.","A {word} design is often easy to use."],
  ["The group leader makes a good plan.","Our team {word} speaks for the whole class."],
  ["History helps us understand the present.","We can learn important lessons from {word}."]
 ]
];

/* ===== 外部題庫：讀取 CSV，失敗時用上次成功版本或內建題庫 ===== */
const BUILTIN_EN=WORDS.map(w=>w.en.toLowerCase());

function parseCSV(text){
 const rows=[];let row=[],cell="",q=false;
 text=text.replace(/^\uFEFF/,"");
 const sep=text.split("\n")[0].includes("\t")?"\t":","; // Excel 的 Tab 分隔檔也可讀
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
  else if(c==='"'&&cell==="")q=true;
  else if(c===sep){row.push(cell);cell=""}
  else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell=""}
  else if(c!=="\r")cell+=c;
 }
 if(cell!==""||row.length){row.push(cell);rows.push(row)}
 return rows;
}

/* ===== 科目架構：清單在 subjects.json，每科一個 CSV ===== */
let loadError="",SUBJECTS=[{id:"english",name:"英文",icon:"🔤",type:"english"}],SUBJECT=SUBJECTS[0],switching=false;
const isQuiz=()=>SUBJECT.type==="quiz";
/* 選擇題：有填 level 的題庫只出該關題目；沒填則全部混用 */
const levelWords=i=>{const p=isQuiz()?WORDS.filter(w=>w.lv===i+1):[];return p.length>=4?p:WORDS};
const SUBJECT_KEYS=["cleared","unlocked","wrong","everWrong","bank","bonusCleared","bonusTicket","seen","bonusDeck","battleDeck","battleLast"]; // 各科分開記錄
const snap=()=>({words:[...WORDS],s4:SENTENCE_BANKS[0],s5:SENTENCE_BANKS[1],levels:[...LEVELS],bonus:[...BONUS_TITLES]});
let BASE=null;
const bankKeys=()=>WORDS.map(w=>(isQuiz()?w.zh:SUBJECT.type==="vocab"?w.lv+"|"+w.en:w.en).toLowerCase());

/* 題型轉換器：新增題型時，在這裡加一種即可 */
const SUBJECT_TYPES={
 english:{need:["en","zh","ex"],row(get){
  const en=get("en"),zh=get("zh"),ex=get("ex");
  const re=new RegExp("\\b"+en.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"\\b","i");
  const auto=re.test(ex)?ex.replace(re,"{word}"):"";
  const pick=(a,b)=>{const v=[get(a),get(b)].filter(x=>x.includes("{word}"));if(!v.length&&auto)v.push(auto);return v.length?[v[0],v[1]||v[0]]:null};
  const a=pick("s1","s2"),b=pick("s3","s4");
  return en&&zh&&ex&&a&&b?{key:en,word:{en,zh,type:get("type"),ex},a,b}:null;
 }},
 vocab:{need:["en","zh","level"],row(get){
  const en=get("en"),zh=get("zh"),lv=parseInt(get("level"),10);
  const alt=get("alt").split("|").map(x=>x.trim()).filter(Boolean);
  return en&&zh&&lv>0?{key:lv+"|"+en,word:{en,zh,type:"",ex:en,lv,alt},a:[en,en],b:[en,en]}:null;
 }},
 quiz:{need:["question","answer"],row(get){
  const q=get("question"),ans=get("answer");
  const opts=[get("wrong1"),get("wrong2"),get("wrong3")].filter(x=>x&&x!==ans),lv=parseInt(get("level"),10)||0; // level 可省略
  return q&&ans?{key:q,word:{en:ans,zh:q,type:"",ex:get("hint")||q,opts,lv},a:[q,q],b:[q,q]}:null;
 }}
};

function applyBank(text){
 const type=SUBJECT_TYPES[SUBJECT.type];
 const rows=parseCSV(text), head=(rows.shift()||[]).map(h=>h.trim().toLowerCase());
 if(!type.need.every(h=>head.includes(h)))throw new Error("第一列需有 "+type.need.join("、")+" 欄位");
 const words=[],s4=[],s5=[],seen=new Set(),bad=[];
 rows.forEach((r,i)=>{
  if(r.every(c=>!c.trim()))return;
  const x=type.row(k=>(r[head.indexOf(k)]||"").replace(/[<>]/g,"").trim());
  if(!x||seen.has(x.key.toLowerCase())){bad.push(i+2);return}
  seen.add(x.key.toLowerCase());words.push(x.word);s4.push(x.a);s5.push(x.b);
 });
 if(words.length<4||(new Set(words.map(w=>w.en)).size<4&&!words.every(w=>w.opts?.length===3)))throw new Error("題目或不同答案不足 4 個");
 WORDS.splice(0,WORDS.length,...words);
 SENTENCE_BANKS[0]=s4;SENTENCE_BANKS[1]=s5;
 return bad;
}

/* 加碼遊戲專用題庫：副本在 subjects.json 填 bonus 檔名即可；沒填或讀不到時，改用該關題目 */
let BONUS_WORDS=[];
function parseBonus(text){
 const rows=parseCSV(text),head=(rows.shift()||[]).map(h=>h.trim().toLowerCase()),seen=new Set();
 return rows.map(r=>SUBJECT_TYPES.quiz.row(k=>(r[head.indexOf(k)]||"").replace(/[<>]/g,"").trim()))
  .filter(x=>x&&x.word.opts.length===3&&!seen.has(x.key)&&seen.add(x.key)).map(x=>x.word);
}
async function loadBonus(subject){
 BONUS_WORDS=[];
 if(!subject.bonus||subject.type!=="quiz")return;
 const key="cq_bonus_"+subject.id;
 try{
  const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);
  const res=await fetch(subject.bonus,{cache:"no-store",signal:ctl.signal});
  if(!res.ok)throw new Error("HTTP "+res.status);
  const buf=await res.arrayBuffer();let text;
  try{text=new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){text=new TextDecoder("big5").decode(buf)}
  BONUS_WORDS=parseBonus(text);
  try{store.l.setItem(key,text)}catch(e){}
 }catch(e){
  console.warn("加碼題庫載入失敗：",e);
  try{const t=store.l.getItem(key);if(t)BONUS_WORDS=parseBonus(t)}catch(x){}
 }
}
/* 加碼出題：有專用題庫時像發牌一樣，全部出完才重新洗牌 */
function nextBonusWord(){
 if(!BONUS_WORDS.length){const pool=levelWords(bonusLevel);return pool[Math.floor(Math.random()*pool.length)]}
 let deck=(progress.bonusDeck||[]).filter(i=>BONUS_WORDS[i]);
 if(!deck.length)deck=shuffle(BONUS_WORDS.map((_,i)=>i));
 const w=BONUS_WORDS[deck.pop()];progress.bonusDeck=deck;
 return w;
}

/* 切換目前題庫；讀不到且沒有備份時回傳 false，維持原科目 */
async function loadBank(subject=SUBJECT){
 BASE=BASE||snap();
 const prev=SUBJECT,prevData=snap(),english=subject.type==="english";
 loadError="";
 const url=subject.file||(subject.id==="english"?window.QUESTIONS_URL:"");
 const note=$("bankState"),key=subject.id==="english"?"cq_bank":"cq_bank_"+subject.id;
 SUBJECT=subject;
 const restore=d=>{WORDS.splice(0,WORDS.length,...d.words);SENTENCE_BANKS[0]=d.s4;SENTENCE_BANKS[1]=d.s5};
 LEVELS.splice(0,99,...(english?BASE.levels:mapCfg()?mapCfg().places.map(p=>p[0]):["基礎挑戰","進階挑戰","熟練挑戰","精熟挑戰","總複習"]));
 BONUS_TITLES.splice(0,5,...(english?BASE.bonus:["🩴 拖鞋打蟑螂","🐹 庭院打老鼠","🥁 鼓樓打蟲","📚 藏書閣地鼠拼字","🫧 大成殿戳泡泡寵"]));
 if(subject.id==="english")restore(BASE);
 let ok=subject.id==="english",text="";
 const msg=bad=>`${subject.name}：已載入 ${WORDS.length} 題`+(bad.length?`（第 ${bad.join("、")} 列資料不完整或重複，已略過）`:"");
 if(url){
  note.textContent="題庫載入中…";
  try{
   const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);
   const res=await fetch(url,{cache:"no-store",signal:ctl.signal});
   if(!res.ok)throw new Error("HTTP "+res.status);
   const buf=await res.arrayBuffer();
   const u16=new Uint8Array(buf,0,Math.min(2,buf.byteLength));
   if(u16[0]===255&&u16[1]===254)text=new TextDecoder("utf-16le").decode(buf); // Excel「Unicode 文字」
   else try{text=new TextDecoder("utf-8",{fatal:true}).decode(buf)}catch(e){text=new TextDecoder("big5").decode(buf)}
   note.textContent=msg(applyBank(text));ok=true;
   try{store.l.setItem(key,text)}catch(e){}
  }catch(e){
   console.warn("題庫載入失敗：",e);loadError=e.message;
   try{const t=store.l.getItem(key);if(t){applyBank(t);ok=true}}catch(x){}
   note.textContent=ok?`${subject.name}題庫更新失敗，使用備份題庫（${WORDS.length} 題）`:`${subject.name}題庫讀取失敗`;
  }
 }
 if(!ok){SUBJECT=prev;restore(prevData);LEVELS.splice(0,99,...prevData.levels);BONUS_TITLES.splice(0,5,...prevData.bonus)}
 else await loadBonus(subject);
 return ok;
}

async function initSubjects(){
 const btn=$("loginBtn");btn.disabled=true;
 try{
  const res=await fetch("subjects/subjects.json",{cache:"no-store"});
  if(res.ok){const list=(await res.json()).filter(x=>x&&/^[\w-]+$/.test(x.id)&&x.name&&SUBJECT_TYPES[x.type]);if(list.length)SUBJECTS=list}
 }catch(e){console.warn("subjects.json 讀取失敗：",e)}
 buildCourses(SUBJECTS);
 await loadBank(SUBJECTS[0]);
 btn.disabled=false;
 restoreSession();
}

/* 切換科目：收起目前科目的紀錄，取出新科目的紀錄；星星、分數、寵物共用 */
async function setSubject(id,stay){
 if(switching||!progress)return;
 const target=SUBJECTS.find(x=>x.id===id)||SUBJECTS[0];
 switching=true;$("homeView").style.pointerEvents="none";
 const ok=await loadBank(target);
 switching=false;$("homeView").style.pointerEvents="";
 if(!progress)return;
 if(!ok){toast("這個科目暫時讀不到題庫"+(loadError?"："+loadError:""));if((progress.subject||"english")!==SUBJECT.id)return}
 const cur=progress.subject||"english";
 if(cur!==SUBJECT.id){
  progress.subjects=progress.subjects||{};
  progress.subjects[cur]=Object.fromEntries(SUBJECT_KEYS.map(k=>[k,progress[k]]));
  const d=progress.subjects[SUBJECT.id]||{};
  SUBJECT_KEYS.forEach(k=>progress[k]=d[k]);
  progress.cleared=progress.cleared||{};progress.wrong=progress.wrong||{};progress.everWrong=progress.everWrong||{};
  progress.bonusCleared=progress.bonusCleared||{};progress.unlocked=progress.unlocked||1;
  progress.subject=SUBJECT.id;
 }
 if(isDev())progress.unlocked=levelCount()+1;
 syncBank();selectedPoint=null;save();if(!stay)backHomeToMap();
}

function renderSubjects(){
 const bar=$("subjectBar");bar.classList.toggle("hidden",SUBJECTS.length<2);bar.innerHTML="";
 SUBJECTS.forEach(x=>{const b=document.createElement("button");b.type="button";b.className=x.id===SUBJECT.id?"gold":"secondary";b.textContent=(x.icon||"📘")+" "+x.name;b.onclick=()=>setSubject(x.id);bar.append(b)});
}

/* 錯題紀錄以題號儲存；題庫順序改變時，依內容對回正確題目 */
function syncBank(){
 const now=bankKeys(), old=progress.bank||(SUBJECT.id==="english"?BUILTIN_EN:now);
 ["wrong","everWrong","seen"].forEach(f=>{
  const out={};
  for(const k in (progress[f]||{})){const j=now.indexOf(old[k]);if(j>=0)out[j]=progress[f][k]}
  progress[f]=out;
 });
 progress.bank=now;
}

let player=null,progress=null,selectedPoint=0,queue=[],current=null,combo=0,levelIndex=0,levelCorrect=0,levelAnswered=0;
let bonusTimer=null,bonusRemaining=20,bonusPoints=0,bonusHits=0,bonusTarget=null,bonusLevel=0,bonusMode="",bonusActive=false,bonusLocked=false;
let recentWords=[], sessionSeed=0;

const $=id=>document.getElementById(id);
