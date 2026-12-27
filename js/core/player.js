const store=(()=>{const mem={};let persist=true;const mk=k=>{try{const t=window[k];t.setItem("__t","1");t.removeItem("__t");return t}catch(e){persist=false;return{getItem:x=>mem[k+x]??null,setItem:(x,v)=>{mem[k+x]=String(v)}}}};const l=mk("localStorage"),s=mk("sessionStorage");return{l,s,get persist(){return persist}}})();
function loadPlayers(){try{const a=JSON.parse(store.l.getItem("cq_players")||"[]");return Array.isArray(a)?a.filter(x=>x&&typeof x==="object"):[]}catch(e){return[]}}
function savePlayers(a){try{store.l.setItem("cq_players",JSON.stringify(a))}catch(e){}}
function loadRecent(){try{const a=JSON.parse(store.s.getItem("cq_recent")||"[]");return Array.isArray(a)?a:[]}catch(e){return[]}}
function show(id){const lv={hubView:"hub",dungeonView:"dungeon",homeView:"map"}[id];if(lv)NAV=lv;
 if(progress&&id!=="loginView"&&!history.state?.g)history.pushState({g:1},"");if(id!=="otherView")clearTimeout(typeof zTimer==="undefined"?0:zTimer);if(id!=="petRoomView"&&typeof prState!=="undefined"&&prState&&prState.raf){cancelAnimationFrame(prState.raf);prState.raf=null}["loginView","xmasTreeView","hubView","dungeonView","homeView","playView","bonusView","otherView","petRoomView"].forEach(x=>{const el=$(x);if(el)el.classList.toggle("hidden",x!==id)})}
function toast(s){$("toast").textContent=s;$("toast").classList.remove("hidden");setTimeout(()=>$("toast").classList.add("hidden"),2200)}
function speak(s){if(isQuiz())return;if(!("speechSynthesis"in window)){toast("此瀏覽器不支援語音播放");return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(s);u.lang="en-US";u.rate=.88;speechSynthesis.speak(u)}
function fresh(){return {main:0,bonus:0,stars:0,bestCombo:0,unlocked:1,cleared:{},wrong:{},everWrong:{},lastSync:"",bonusCleared:{},pets:[],accessories:[],activePet:null,activeAcc:null}}
function shuffle(a){return a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1])}
function pickEnglishOther(correct,n,row){
 row=row||WORDS.find(x=>x.en===correct);
 const own=shuffle(row?.opts||[]), rest=shuffle([...new Set(WORDS.map(x=>x.en))].filter(x=>x!==correct&&!own.includes(x)));
 return own.concat(rest).slice(0,n);
}
function pickChineseOther(correct,n){return shuffle(WORDS.map(x=>x.zh).filter(x=>x!==correct)).slice(0,n)}
function randomLetters(n){return Array.from({length:n},()=>String.fromCharCode(97+Math.floor(Math.random()*26)))}

/* ===== 開發測試帳號（正式發布前可刪除） ===== */
const DEV={c:"DEV",s:"99",n:"測試員",pin:"2468"};
function isDev(){return !!(player&&player.dev)}
function devUnlock(){progress.pets=PET_CATALOG.map(p=>p.id);progress.accessories=ACC_CATALOG.map(a=>a.id);if(!progress.activePet)progress.activePet=progress.pets[0]}
function devData(){progress=fresh();progress.unlocked=6;devUnlock();return progress}
function devAction(a){
 if(!isDev())return;
 if(a==="unlock")devUnlock();
 if(a==="clear"){progress.pets=[];progress.accessories=[];progress.activePet=null;progress.activeAcc=null;progress.petWear={};progress.doll=null}
 if(a==="lv"){ensurePetRoomData();const st=progress.petRoom.stats[progress.activePet];st.lv++;petGrow(progress.activePet,st)}
 if(a==="reset")devData();
 save();backHome();if(a==="reset")setSubject(SUBJECTS[0].id);toast("測試設定已套用");
}

function login(){try{loginCore()}catch(e){console.error(e);toast("登入失敗："+(e&&e.message||e))}}
