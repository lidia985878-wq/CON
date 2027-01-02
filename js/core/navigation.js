/* ===== 頁面層次：首頁（選科目）→ 副本列表 → 地圖 → 關卡 ===== */
let GROUPS=[],curGroup=null,NAV="hub";
const DEFAULT_DUNGEON={english:{name:"孔廟冒險島",icon:"🏯",desc:"探索孔廟，完成英文挑戰"},social:{name:"中世紀城堡",icon:"🏰",desc:"十個地點的歷史冒險",map:"medieval"}};

/* 把「科目＋副本」攤平成 SUBJECTS；第一個副本若沒填 id，沿用科目 id，舊紀錄才接得上 */
function buildCourses(list){
 GROUPS=list.map(s=>{
  const raw=Array.isArray(s.dungeons)&&s.dungeons.length?s.dungeons:[{}];
  const courses=raw.map((d,i)=>{
   const def=i?{}:DEFAULT_DUNGEON[s.id]||{};
   const x={...def,...d},ok=/^[\w-]+$/.test(d.id||""),id=ok?`${s.id}.${d.id}`:i?`${s.id}.d${i+1}`:s.id;
   return {id,group:s.id,type:x.type||s.type,name:x.name||s.name+"副本 "+(i+1),icon:x.icon||"🗺️",desc:x.desc||"",map:x.map,bonus:x.bonus||"",
    file:x.file||s.file||(s.id==="english"?window.QUESTIONS_URL:"")};
  }).filter(c=>SUBJECT_TYPES[c.type]);
  return {id:s.id,name:s.name,icon:s.icon||"📘",courses};
 }).filter(g=>g.courses.length);
 SUBJECTS=GROUPS.flatMap(g=>g.courses);
}

/* 不走題庫地圖的副本（獨立頁面）。科目按鈕上的副本數和副本列表都用這份清單 */
const EXTRA_DUNGEONS={english:[
 {icon:"🚀",title:"單字宇宙",sub:"各課單字闖關｜金幣可換通用星星",go:()=>openVoc()},
 {icon:"🧩",title:"句型排列大挑戰",sub:"國一／國二句子重組｜限時作答＋錯題練習",go:()=>openSentence()}
]};
const dungeonCount=g=>g.courses.length+(EXTRA_DUNGEONS[g.id]||[]).length;
function goHub(){
 if(!progress||switching)return;
 arcadeStop();bonusActive=false;clearInterval(bonusTimer);
 $("welcomeHub").textContent=player.n;
 fillCards($("subjectCards"),GROUPS.map(g=>({icon:g.icon,title:g.name,sub:`${dungeonCount(g)} 個副本`,go:()=>goDungeons(g.id)})));
 renderAssessCard();
 show("hubView");
}
/* 暫時鎖住的副本（社會七下～九下），測試帳號不受限。要開放時把代號從這裡拿掉 */
const CLOSED_DUNGEONS=["social.7b","social.8a","social.8b","social.9a","social.9b"];
/* 社會科：前一冊副本的關卡全部通過，才開放下一冊。回傳擋住它的副本，沒被擋則回傳 null */
function lockedBy(id){
 if(isDev())return null;
 if(CLOSED_DUNGEONS.includes(id))return {closed:true};
 const list=GROUPS.find(g=>g.id==="social")?.courses||[],i=list.findIndex(c=>c.id===id);
 return list.slice(0,Math.max(0,i)).find(c=>{
  const cleared=((progress.subject||"english")===c.id?progress:(progress.subjects||{})[c.id])?.cleared||{};
  return !Array.from({length:c.map?.places?.length||5},(_,n)=>n+1).every(no=>cleared[no]);
 })||null;
}
const lockMsg=c=>c.closed?"暫未開放":`先通過「${c.name}」的全部關卡`;
function goDungeons(groupId){
 if(!progress||switching)return;
 const g=GROUPS.find(x=>x.id===(groupId||curGroup))||GROUPS[0];curGroup=g.id;
 $("dungeonTitle").textContent=`${g.icon} ${g.name}・選擇副本`;
 fillCards($("dungeonCards"),g.courses.map(c=>{
  const lock=lockedBy(c.id);
  if(lock)return {icon:"🔒",title:c.name,sub:lockMsg(lock),off:true};
  const cur=(progress.subject||"english")===c.id,d=cur?progress:(progress.subjects||{})[c.id]||{};
  return {icon:c.icon,title:c.name,sub:`${c.desc?c.desc+"｜":""}已通過 ${Object.keys(d.cleared||{}).length} 關`,go:()=>enterDungeon(c.id)};
 }).concat(EXTRA_DUNGEONS[g.id]||[],{icon:"🔒",title:"更多副本",sub:"敬請期待",off:true}));
 show("dungeonView");
}
function fillCards(host,items){
 host.innerHTML="";
 items.forEach(x=>{
  const b=document.createElement("button");b.type="button";b.className="nav-card";b.disabled=!!x.off;
  [["span",x.icon],["b",x.title],["small",x.sub]].forEach(([t,v])=>{const e=document.createElement(t);e.textContent=v;b.append(e)});
  b.onclick=x.go||null;host.append(b);
 });
}
async function enterDungeon(id){
 const lock=lockedBy(id);if(lock){toast(lockMsg(lock));return}
 await setSubject(id,true);
 if(!progress||SUBJECT.id!==id)return;
 const g=GROUPS.find(x=>x.id===SUBJECT.group);curGroup=g.id;
 backHomeToMap();
}
function renderCrumb(){
 const g=GROUPS.find(x=>x.id===SUBJECT.group);if(!g)return;
 curGroup=g.id;
 $("crumbSubject").textContent=g.name;$("crumbDungeon").textContent=SUBJECT.name;
}

/* 瀏覽器返回鍵＝回上一層，不離開遊戲 */
function goUp(){
 if(!progress||switching)return;
 $("clearOverlay")?.classList.add("hidden");
 const on=id=>!$(id).classList.contains("hidden");
 if(on("dungeonView"))goHub();
 else if(on("vocView"))goDungeons("english");
 else if(on("homeView")||on("xmasTreeView"))goDungeons();
 else if(on("otherView")&&$("otherView").querySelector('[onclick="openPetRoom()"]'))openPetRoom();
 else if(!on("hubView"))backHome();
}
window.addEventListener("popstate",goUp);

/* 同一分頁重新整理後自動回到首頁，不必重新登入 */
function restoreSession(){
 try{
  const k=JSON.parse(sessionStorage.getItem("cq_session")||"null");if(!k)return;
  const p=loadPlayers().find(x=>x.c===k.c&&x.s===k.s&&x.n===k.n);if(!p)return;
  $("classCode").value=p.c;$("seat").value=p.s;$("nickname").value=p.n;$("pin").value=p.pin;
  login();$("pin").value="";
 }catch(e){console.warn(e)}
}

function loginCore(){
 let c=$("classCode").value.trim().toUpperCase(),s=$("seat").value.trim(),n=$("nickname").value.trim(),p=$("pin").value.trim();
 if(!c||!s||!n||!/^\d{4}$/.test(p)){toast("請填妥班級、座號、暱稱及 4 位數密碼");return}
 let all=loadPlayers();
 const dev=c===DEV.c&&s===DEV.s&&n===DEV.n;
 if(dev&&p!==DEV.pin){toast("識別資料符合，但密碼不正確");return}
 let found=dev?all.find(x=>x.dev):all.find(x=>!x.dev&&Number((x.c===c))+Number((x.s===s))+Number((String(x.n||"").toLowerCase()===n.toLowerCase()))>=2);
 if(found&&found.pin!==p){toast("識別資料符合，但密碼不正確");return}
 if(!found){found={c,s,n,pin:p,data:fresh()};if(dev){found.dev=true;player=found;found.data=devData()}all.push(found)}else{found.c=c;found.s=s;found.n=n}
 if(!found.data||typeof found.data!=="object")found.data=fresh();
 if(!found.data.bonusCleared)found.data.bonusCleared={};
 savePlayers(all);player=found;progress=migratePetIds(player.data||fresh());if(!progress.everWrong)progress.everWrong={};if(!progress.bonusCleared)progress.bonusCleared={};if(!progress.pets)progress.pets=[];if(!progress.accessories)progress.accessories=[];if(progress.activePet===undefined)progress.activePet=null;if(progress.activeAcc===undefined)progress.activeAcc=null;player.data=progress;save();try{sessionStorage.setItem("cq_session",JSON.stringify({c:player.c,s:player.s,n:player.n}))}catch(e){}enterHome();setSubject(progress.subject,true);if(!store.persist)toast("此瀏覽器禁止儲存資料，進度只會保留到關閉頁面");
}
/* 寵物改名後，把舊存檔的寵物 id 換成新 id（以雜湊比對，程式內不保留原姓名） */
const PET_RENAMED={"ea652505":"張HF","8346ad67":"劉YC","a99ddd8b":"張YC","876631f1":"李CH","65fbca05":"楊CH","f91563bf":"莊WH","5020eb62":"陳JH","dc631c12":"黃TW","15e0b348":"林YC","b7cd7ecf":"洪CY","fcc8eaef":"潘PJ 孵化","5d42c48c":"潘PJ","34b0002a":"吳T","fd75a7ca":"吳HS","a696cf88":"戚C","970c3ccb":"林CH","52ba8d07":"烏CA","04a989fb":"莊YY","abd0492a":"葉TH","50fb33ea":"鄔CA","46d806c9":"施YH","de19c3d0":"許CL","a2697666":"許TJ","607c5acd":"何CC","50ae0906":"李YT","9b1a3fcc":"劉KY","db7f46e7":"唐PH","fe366808":"張HF花","9acf20fd":"張CC","8d78ea9d":"陳TK","d8f74a06":"廖CC","9f763030":"謝ML","4fbae926":"李HH","cc8a461b":"郭PW"};
function petNewId(s){let x=2166136261;for(let i=0;i<s.length;i++)x=Math.imul(x^s.charCodeAt(i),16777619);return PET_RENAMED[(x>>>0).toString(16).padStart(8,"0")]||s}
function migratePetIds(v){
 if(typeof v==="string")return petNewId(v);
 if(Array.isArray(v))return v.map(migratePetIds);
 if(v&&typeof v==="object")return Object.fromEntries(Object.entries(v).map(([k,x])=>[petNewId(k),migratePetIds(x)]));
 return v;
}
function save(){if(!player)return;player.data=progress;let a=loadPlayers();let i=a.findIndex(x=>x.c===player.c&&x.s===player.s&&x.n===player.n);if(i<0)a.push(player);else a[i]=player;savePlayers(a);renderStats();syncScore()}
function enterHome(){devSync();$("devPanel").classList.toggle("hidden",!isDev());renderStats();renderPetBadge();goHub()}
function logout(){closeVoc();xmToken++;xmFrame=null;$("xmasHost").innerHTML="";try{sessionStorage.removeItem("cq_session")}catch(e){}$("pin").value="";$("devPanel").classList.add("hidden");player=null;progress=null;$("userBadge").textContent="尚未登入";show("loginView")}
function avatarAccessoryHTML(id){
 const drawings={
  cat_ears:`<span class="avatar-accessory cat" aria-hidden="true"><svg viewBox="0 0 100 50"><path d="M8 44 14 8Q15 3 20 8L43 38M57 38 80 8Q85 3 86 8L92 44" fill="#343344" stroke="#202333" stroke-width="5" stroke-linejoin="round"/><path d="m19 34 3-17 13 20m43-3-13-17-8 20" fill="#e9a2b2" stroke="#c9788a" stroke-width="2" stroke-linejoin="round"/></svg></span>`,
  angel_halo:`<span class="avatar-accessory halo" aria-hidden="true"><svg viewBox="0 0 100 45"><ellipse cx="50" cy="23" rx="35" ry="11" fill="none" stroke="#f6c84d" stroke-width="8"/><ellipse cx="50" cy="21" rx="35" ry="11" fill="none" stroke="#fff2a8" stroke-width="3"/></svg></span>`,
  maid_headband:`<span class="avatar-accessory maid" aria-hidden="true"><svg viewBox="0 0 100 42"><path d="M10 30Q50 2 90 30" fill="none" stroke="#3e3440" stroke-width="7" stroke-linecap="round"/><path d="M12 27Q50 1 88 27" fill="none" stroke="#fff8ec" stroke-width="10" stroke-linecap="round" stroke-dasharray="1 3"/><path d="M13 30Q50 4 87 30" fill="none" stroke="#e8d9c9" stroke-width="2"/></svg></span>`,
  devil_horns:`<span class="avatar-accessory" aria-hidden="true"><svg viewBox="0 0 100 50"><path d="M12 39Q3 14 17 4Q19 24 34 31M88 39Q97 14 83 4Q81 24 66 31" fill="#d94b4b" stroke="#852e39" stroke-width="4" stroke-linejoin="round"/><path d="M17 8Q15 20 23 27M83 8Q85 20 77 27" fill="none" stroke="#ffb3a6" stroke-width="3" stroke-linecap="round"/></svg></span>`,
  hat:`<span class="wearable head" aria-hidden="true">🎩</span>`,
  crown:`<span class="wearable head" aria-hidden="true">👑</span>`,
  bow:`<span class="wearable side" aria-hidden="true">🎀</span>`,
  glasses:`<span class="wearable face" aria-hidden="true">👓</span>`,
  scarf:`<span class="wearable neck" aria-hidden="true">🧣</span>`,
  star:`<span class="wearable aura" aria-hidden="true">⭐</span>`,
  flower:`<span class="wearable side" aria-hidden="true">🌸</span>`,
  book:`<span class="wearable neck" aria-hidden="true">📖</span>`
 };
 const a=ASSETS.acc[id];
 if(a)return `<span class="wearable ${{head:"head",face:"face",neck:"neck",deco:"side"}[a.slot]}" aria-hidden="true"><img src="${a.src}" alt="" style="width:1.3em;height:1.3em;object-fit:contain"></span>`;
 return drawings[id]||"";
}
function petIconHTML(p,wear=wearOf(p.id),stage=petStageOf(p.id)){
 const art=PET_STAGE_ART[p.id]?.[stage]||PET_OWN_ART[p.id]?.[stage]||(p.id==="張HF"?HEFENG_PET_DATA:p.src);
 const body=art?`<img src="${art}" alt="${p.name}" onerror="this.replaceWith(document.createTextNode('🐾'))">`:`<span class="pet-emoji">${petForm(p,stage)}</span>`;
 const at=petAnchor(p,stage,!!art);
 return `<span class="pet-icon-wrap ${art?"pet-avatar-wrap":"pet-emoji-wrap"} evo-s${stage}" style="--ht:${at.ht}%;--ey:${at.ey}%;--nk:${at.nk}%;--hw:${at.hw}">${evoLayer(p,stage,"back")}<span class="pet-body">${body}</span>${evoLayer(p,stage,"front")}${wearHTML(wear)}</span>`;
}
function petLogoHTML(){
 if(!progress||!progress.activePet) return "";
 let p=PET_CATALOG.find(x=>x.id===progress.activePet);
 if(!p) return "";
 return `<span class="pet-logo welcome-pet-logo ${p.id==="張HF"?"featured-avatar":"small-pet"}" title="${p.name}">${petIconHTML(p)}</span>`;
}
function renderPetBadge(){
 if(!player||!progress)return;
 $("userBadge").textContent=`${player.c}｜${player.s}號｜${player.n}`;
 let w=$("welcomeName");
 if(w) w.innerHTML=`${player.n}${progress.doll?dollSVG(progress.doll.wear,"38 -4 124 140","doll-mini"):""}${petLogoHTML()}`;
}
function renderStats(){$("bonusSec").textContent=bonusSeconds();
 if(!progress)return;
 $("mainScore").textContent=progress.main;$("bonusScore").textContent=progress.bonus;
 $("starCount").textContent=starText()+" ★";$("bestCombo").textContent=progress.bestCombo;
 let _wc=Object.keys(progress.wrong||{}).filter(k=>progress.wrong[k].need>0).length;
 if(!_wc && progress.everWrong) _wc=Object.keys(progress.everWrong).length;
 $("wrongCount").textContent=`目前 ${_wc} 個待複習單字`;
 $("bonusBtn").disabled=progress.unlocked<2;
 renderPetBadge();
 let box=$("petHomeBox");
 if(box) box.innerHTML=renderPetPanelHTML();
}
function renderPetPanelHTML(){
 let pets=progress.pets||[], accs=progress.accessories||[];
 let petSlots=PET_CATALOG.map(p=>{
  let owned=pets.includes(p.id);
  let active=progress.activePet===p.id;
  let cls="pet-slot "+(p.id==="張HF"?"pet-avatar-entry ":"")+(owned?"owned":"locked")+(active?" active":"");
  let click=owned?`onclick="selectPet('${p.id}')"`:"";
  return `<div class="${cls}" ${click}><div class="emoji">${owned?petIconHTML(p):"❓"}</div><div class="lab">${owned?p.name:"???"}</div></div>`;
 }).join("");
 let accSlots=ACC_CATALOG.map(a=>{
  let owned=accs.includes(a.id);
  let active=isWearing(a.id);
  let cls="pet-slot "+(owned?"owned":"locked")+(active?" active":"");
  let click=owned?`onclick="selectAcc('${a.id}')"`:"";
  return `<div class="${cls}" ${click}><div class="emoji">${owned?a.emoji:"❓"}</div><div class="lab">${owned?a.name:"???"}</div>${owned?`<div class="fx-tag">${fxText(ACC_FX[a.id])}</div>`:""}</div>`;
 }).join("");
 return `<div class="pet-panel"><h3>🐾 我的寵物（加碼遊戲掉落）</h3>
  <p class="muted">點選已擁有的寵物／配飾，會顯示在暱稱旁邊。稀有寵物可由加碼關卡的蛋孵化，野外也有低機率遇見。</p>
  <p style="font-weight:800;margin:8px 0 4px">寵物 ${pets.length}/${PET_CATALOG.length}</p>
  <div class="pet-grid">${petSlots}</div>
   ${eggHTML()}
  <p style="font-weight:800;margin:12px 0 4px">配飾 ${accs.length}/${ACC_CATALOG.length}</p>
  <div class="pet-grid">${accSlots}</div>
  <div class="actions" style="margin-top:10px"><button class="secondary" onclick="openTeam()">⚔️ 隊伍編輯</button><button class="secondary" onclick="clearPet()">收起寵物</button></div>
 </div>`;
}
function selectPet(id){if(!(progress.pets||[]).includes(id))return;progress.activePet=id;save();petSfx("select");toast("已選擇寵物！");renderStats()}
function selectAcc(id){if(!toggleWear(id))return;toast(isWearing(id)?"已戴上配飾！":"已卸下配飾");renderStats()}
function clearPet(){wearOf(progress.activePet);progress.activePet=null;save();petSfx("select");toast("已收起寵物");renderStats()}
function showDrop(msg){
 let d=document.createElement("div");d.className="drop-toast";d.innerHTML=msg;document.body.appendChild(d);
 setTimeout(()=>d.remove(),2200);
}
const EGG_CHANCE=0.25, EGG_MIN_HITS=3, EGG_STAR_COST=3;
const STUDENT_NAME=/^(\d{3}[\s_-]*[\u4e00-\u9fff·]{2,5}|[\u4e00-\u9fff][A-Z]{1,3}\d?)$/; // 班級+姓名，或 姓氏+拼音首字母
const isRare=id=>PET_STATS[id]?.rare??[id,PET_CATALOG.find(p=>p.id===id)?.name].some(n=>STUDENT_NAME.test(n||""));
function tryEggDrop(){
 if(bonusHits<EGG_MIN_HITS||Math.random()>EGG_CHANCE)return;
 progress.eggs=progress.eggs||[];
 const pool=PET_CATALOG.filter(p=>isRare(p.id)&&!(progress.pets||[]).includes(p.id)&&!progress.eggs.some(e=>e.id===p.id));
 if(!pool.length)return;
 progress.eggs.push({id:pool[Math.floor(Math.random()*pool.length)].id,warm:0,day:""});
 petSfx("reward",.6);
 showDrop("🥚 加碼關卡獲得稀有蛋！到首頁寵物區培養孵化");
}
function warmEgg(i,paid){
 ensurePetRoomData();
 const e=progress.eggs?.[i];if(!e)return;
 const today=new Date().toDateString();
 if(paid){
  if(starBalance()<EGG_STAR_COST){toast("星星不足");return}
  if(!isDev())progress.petRoom.spentStars+=EGG_STAR_COST;
 }else{
  if(e.day===today&&!isDev()){toast("今天已經保溫過了，明天再來");return}
  e.day=today;
 }
 e.warm+=paid?10:20;
 petSfx(e.warm>=100?"reward":"pat");
 if(e.warm>=100){
  progress.eggs.splice(i,1);
  if(!progress.pets.includes(e.id))progress.pets.push(e.id);
  if(!progress.activePet)progress.activePet=e.id;
  ensurePetRoomData();
  showDrop(`🐣 稀有寵物 ${PET_CATALOG.find(p=>p.id===e.id)?.name||e.id} 孵化了！`);
 }
 save();renderStats();
}
function eggHTML(){
 return (progress.eggs||[]).map((e,i)=>`<div style="margin:8px 0">🥚 稀有蛋　孵化度 ${e.warm}/100
 <button class="gold" onclick="warmEgg(${i})">每日保溫 +20</button>
 <button class="secondary" onclick="warmEgg(${i},true)">加溫 +10（${EGG_STAR_COST}★）</button></div>`).join("");
}
function tryPetDrop(force){
 if(!progress.pets)progress.pets=[];
 if(!progress.accessories)progress.accessories=[];
 // 答對約 18% 掉落；通關結算 force 更高
 let roll=Math.random();
 let chance=force?0.55:0.18;
 if(roll>chance) return null;
 let featuredMissing=PET_CATALOG.some(p=>p.featured&&!isRare(p.id)&&!progress.pets.includes(p.id));
 let wantPet=Math.random()<(featuredMissing?0.8:0.55);
 if(wantPet){
  let missing=PET_CATALOG.filter(p=>!isRare(p.id)&&!progress.pets.includes(p.id));
  if(!missing.length){wantPet=false}
  else{
   const featured=missing.find(p=>p.featured);
   let p;
   if(featured&&missing.length>1&&Math.random()<0.8){p=featured}
   else{
    const others=missing.filter(x=>!x.featured);
    p=others.length?others[Math.floor(Math.random()*others.length)]:missing[Math.floor(Math.random()*missing.length)];
   }
   progress.pets.push(p.id);
   if(!progress.activePet) progress.activePet=p.id;
   save();
   petSfx("reward");
   showDrop(`🎉 獲得寵物 ${p.emoji} ${p.name}！`);
   return p;
  }
 }
 let missingA=ACC_CATALOG.filter(a=>!progress.accessories.includes(a.id));
 if(!missingA.length){
  showDrop("✨ 背包已滿，改送加碼分 +5");
  progress.bonus+=5;save();return null;
 }
 let a=missingA[Math.floor(Math.random()*missingA.length)];
 progress.accessories.push(a.id);
 save();
 petSfx("reward");
 showDrop(`🎀 獲得配飾 ${a.emoji} ${a.name}！`);
 return a;
}
