/* ---------- 音效（即時合成，不需音檔） ---------- */
function arcAudio(){
 try{ if(!arcAC) arcAC=new (window.AudioContext||window.webkitAudioContext)(); if(arcAC.state==="suspended") arcAC.resume(); }catch(e){}
 return arcAC;
}
function arcNoise(t,dur,freq,vol,type="lowpass",to){
 const c=arcAC,n=Math.floor(c.sampleRate*dur),buf=c.createBuffer(1,n,c.sampleRate),d=buf.getChannelData(0);
 for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2);
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
 s.buffer=buf;f.type=type;f.frequency.setValueAtTime(freq,t);if(to)f.frequency.exponentialRampToValueAtTime(to,t+dur);
 g.gain.value=vol;s.connect(f);f.connect(g);g.connect(c.destination);s.start(t);
}
function arcTone(t,f1,f2,dur,vol,type="sine"){
 const c=arcAC,o=c.createOscillator(),g=c.createGain();
 o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur);
}
function arcSfx(kind){
 if(arcMuted||!arcAudio())return;
 const t=arcAC.currentTime;
 if(kind==="splash"){arcNoise(t,.45,900,.7,"bandpass",3800);arcTone(t,300,800,.12,.25)}
 if(kind==="win")[784,988,1319].forEach((f,i)=>arcTone(t+.18+i*.08,f,f,.3,.16,"triangle"));
 if(kind==="miss"){arcTone(t+.05,220,110,.28,.22,"square")}
}

/* ---------- 圖形 ---------- */
function fishSVG(n,gold){
 const V=gold?{b:["#fffbd0","#ffe14d","#f5b400"],f:"#ffe680",l:"#9a6a00",p:null}
  :[{b:["#ffd9a0","#ff8a3d","#e2531a"],f:"#ff9d5c",l:"#8a2d0c",p:null},
    {b:["#fffaf0","#f6e7d4","#ebd2b8"],f:"#fff1e6",l:"#9a4a2a",p:"#f0502a"},
    {b:["#fff3a8","#ffc83d","#e8960f"],f:"#ffd76a",l:"#8a5a05",p:null},
    {b:["#ffc0ae","#f2605a","#c2303a"],f:"#ff8a80",l:"#7a1a26",p:null}][n%4];
 const u="f"+n+(gold?"g":"")+Math.floor(Math.random()*1e5);
 const body="M62 66C74 34 126 18 172 32C204 42 224 58 220 72C216 90 190 106 158 108C112 114 76 100 62 66Z";
 const tail="M70 66C58 52 46 38 34 28C24 18 10 6 2 10C-4 22 10 30 6 40C0 50 12 56 6 64C0 72 12 78 6 88C2 98 14 104 10 114C8 124 22 128 34 118C46 108 54 96 62 84C66 78 68 72 70 66Z";
 return `<svg viewBox="0 0 240 132" aria-hidden="true">
 <defs>
  <linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${V.b[2]}"/><stop offset=".45" stop-color="${V.b[1]}"/><stop offset="1" stop-color="${V.b[0]}"/></linearGradient>
  <radialGradient id="${u}h" cx=".62" cy=".22" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <linearGradient id="${u}f" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="${V.f}" stop-opacity=".95"/><stop offset="1" stop-color="${V.f}" stop-opacity=".45"/></linearGradient>
  <clipPath id="${u}c"><path d="${body}"/></clipPath>
  <pattern id="${u}s" width="18" height="15" patternUnits="userSpaceOnUse"><path d="M0 15Q9 1 18 15M-9 7.5Q0-6 9 7.5M9 7.5Q18-6 27 7.5" fill="none" stroke="${V.l}" stroke-width="1.3" opacity=".3"/></pattern>
  <pattern id="${u}k" width="23" height="19" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1.1" fill="${V.l}" opacity=".18"/><circle cx="15" cy="12" r=".9" fill="#fff" opacity=".35"/><circle cx="20" cy="3" r="1.3" fill="${V.l}" opacity=".12"/></pattern>
 </defs>
 <ellipse cx="150" cy="122" rx="78" ry="8" fill="#00222c" opacity=".28"/>
 <g class="fsw">
  <g class="tl tl2"><path d="${tail}" fill="url(#${u}f)" opacity=".7" transform="translate(0 4) rotate(8 68 66) scale(1.04 1)"/></g>
  <g class="tl tl1"><path d="${tail}" fill="url(#${u}f)" stroke="${V.l}" stroke-width="2.4" stroke-linejoin="round"/>
   <path d="M66 66 14 14M66 66 8 40M66 66 6 66M66 66 8 92M66 66 22 120" stroke="${V.l}" stroke-width="1.3" opacity=".5" fill="none"/><path d="${tail}" fill="none" stroke="${V.l}" stroke-width="1" opacity=".45" transform="translate(1.5 -1.5)"/></g>
  <g class="fdo"><path d="M112 32C118 4 152 -2 170 24C150 22 130 26 112 32Z" fill="url(#${u}f)" stroke="${V.l}" stroke-width="2.2" stroke-linejoin="round"/><path d="M118 28 130 8M132 26 146 6M146 25 160 12" stroke="${V.l}" stroke-width="1.2" opacity=".5"/></g>
  <g class="fvf"><path d="M120 104C122 118 142 126 156 120C148 114 140 108 134 104Z" fill="url(#${u}f)" stroke="${V.l}" stroke-width="2" stroke-linejoin="round"/></g>
  <path d="${body}" fill="url(#${u}b)"/>
  <g clip-path="url(#${u}c)">
   ${V.p?`<path d="M96 26C120 20 140 30 134 54C124 64 100 58 92 44Z" fill="${V.p}" opacity=".88"/><path d="M158 70C184 62 214 74 206 96C190 108 164 100 156 86Z" fill="${V.p}" opacity=".85"/><path d="M70 60C86 54 100 70 92 84C80 88 68 78 70 60Z" fill="${V.p}" opacity=".7"/>`:""}
   <rect width="240" height="132" fill="url(#${u}s)"/><rect width="240" height="132" fill="url(#${u}k)"/>
   <path d="${body}" fill="none" stroke="${V.l}" stroke-width="9" opacity=".22"/>
   <ellipse cx="146" cy="40" rx="52" ry="14" fill="url(#${u}h)"/>
   <path d="M66 80C90 96 130 100 168 92" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>
  </g>
  <path d="${body}" fill="none" stroke="${V.l}" stroke-width="2.8" stroke-linejoin="round"/>
  <path d="${body}" fill="none" stroke="${V.l}" stroke-width="1.1" opacity=".5" transform="translate(1.6 -1.4)"/>
  <path d="M176 38C164 58 166 84 180 100" fill="none" stroke="${V.l}" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
  <g class="fpe"><path d="M156 80C138 78 120 94 126 110C142 108 158 98 164 86Z" fill="url(#${u}f)" stroke="${V.l}" stroke-width="2.2" stroke-linejoin="round"/><path d="M152 84 132 104M156 86 142 106" stroke="${V.l}" stroke-width="1.1" opacity=".5"/></g>
  <circle cx="198" cy="58" r="11.5" fill="#fffdf4" stroke="${V.l}" stroke-width="2.2"/><circle cx="201" cy="58" r="7" fill="#1c1210"/><circle cx="204" cy="55" r="2.6" fill="#fff"/><circle cx="199" cy="62" r="1.2" fill="#fff" opacity=".8"/>
  <path d="M216 70Q221 73 218 78" fill="none" stroke="${V.l}" stroke-width="2.2" stroke-linecap="round"/>
  <ellipse cx="190" cy="76" rx="8" ry="5" fill="#ff7a8a" opacity=".3"/>
 </g>
 <circle class="bub b1" cx="226" cy="66" r="3.4" fill="#e6fbff" stroke="#fff" stroke-width="1"/><circle class="bub b2" cx="230" cy="62" r="2.2" fill="#e6fbff" stroke="#fff" stroke-width="1"/>
 ${gold?`<g class="spk"><path d="M120 14 123 22 131 25 123 28 120 36 117 28 109 25 117 22Z M60 96 62 101 67 103 62 105 60 110 58 105 53 103 58 101Z" fill="#fff" stroke="#f5b400" stroke-width="1"/></g>`:""}
 </svg>`;
}
const NET_SVG=`<svg viewBox="0 0 220 240" aria-hidden="true">
 <path d="M122 128 214 232" stroke="#8b5a2b" stroke-width="17" stroke-linecap="round"/><path d="M124 126 214 228" stroke="#c8925a" stroke-width="6" stroke-linecap="round"/>
 <ellipse cx="78" cy="80" rx="68" ry="62" fill="#ffffff30"/>
 <path d="M24 50 108 138M14 76 82 142M44 28 134 122M74 18 144 92M132 50 46 136M142 78 80 142M112 28 22 118M82 18 12 90" stroke="#e9f4f4" stroke-width="1.6" opacity=".85"/>
 <ellipse cx="78" cy="80" rx="68" ry="62" fill="none" stroke="#d9a520" stroke-width="10"/>
 <circle cx="188" cy="206" r="21" fill="#f7caa4" stroke="#a86b45" stroke-width="3"/><path d="M172 198 196 222M180 190 204 214" stroke="#a86b45" stroke-width="3"/>
</svg>`;

/* ---------- 共用 ---------- */
function arcadeStop(){
 if(!arc)return;
 cancelAnimationFrame(arc.raf);arc.timers.forEach(clearTimeout);
 if("speechSynthesis"in window) speechSynthesis.cancel();
 if(arc.stage) arc.stage.remove();
 arc=null;
 const h=$("bonusHint");if(h)h.style.display="";
}
function arcadeBuild(){
 const area=$("bonusArea");area.className="gamearea arc-area";
 const host=$("bonusPromptHost");if(host)host.remove();
 if($("balloonPrompt"))$("balloonPrompt").style.display="none";
 $("bonusHint").style.display="none";
 const grid=$("bonusGrid");grid.className="";grid.innerHTML="";
 const stage=document.createElement("div");stage.className="arc-stage arc-pond";
 stage.innerHTML=`<div class="arc-hud"><span>⏱️ <b class="arc-time">${bonusRemaining}</b></span><span class="arc-score">0 分</span><button type="button" class="arc-mute">${arcMuted?"🔇":"🔊"}</button></div>
  <div class="arc-sign"></div><div class="arc-field"></div><div class="arc-fx"></div><div class="arc-tool">${NET_SVG}</div>`;
 grid.appendChild(stage);
 arc={stage,field:stage.querySelector(".arc-field"),fx:stage.querySelector(".arc-fx"),tool:stage.querySelector(".arc-tool"),sign:stage.querySelector(".arc-sign"),items:[],timers:[],lock:false,raf:0,last:0,round:0};
 stage.querySelector(".arc-mute").onclick=e=>{e.stopPropagation();arcMuted=!arcMuted;e.target.textContent=arcMuted?"🔇":"🔊"};
 const place=e=>{const r=stage.getBoundingClientRect();arc.tool.style.left=(e.clientX-r.left)+"px";arc.tool.style.top=(e.clientY-r.top)+"px"};
 stage.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"){place(e);arc.tool.classList.add("on")}});
 stage.addEventListener("pointerleave",()=>{if(arc)arc.tool.classList.remove("on")});
 stage.addEventListener("pointerdown",e=>{
  if(e.target.closest(".arc-hud,.arc-sign"))return;
  e.preventDefault();place(e);
  const t=arc.tool;t.classList.remove("swing");void t.offsetWidth;t.classList.add("on","swing");
  if(e.pointerType!=="mouse")arc.timers.push(setTimeout(()=>t.classList.remove("on"),420));
  const el=e.target.closest(".arc-item");
  if(el) arcadeHit(arc.items.find(x=>x.el===el));
  else arcSfx("splash");
 });
 stage.scrollIntoView({block:"nearest"});
 arc.raf=requestAnimationFrame(arcadeLoop);
}
function arcadeRound(){
 if(!arc) arcadeBuild();
 const w=nextBonusWord();bonusTarget=w;
 const star=Math.random()<.22;
 arc.lock=false;arc.round++;arc.field.innerHTML="";
 const canSpeak=!isQuiz()&&"speechSynthesis"in window;
 arc.sign.innerHTML=`<button type="button" class="arc-replay">🔊 再聽一次</button><small>${canSpeak?"聽發音，撈起正確的魚"+(star?"　⭐金魚雙倍":""):(isQuiz()?"請撈正確答案：":"此瀏覽器無法發音，請撈：")+w.zh}</small>`;
 arc.sign.querySelector("button").onclick=()=>speak(w.en);
 if(canSpeak) speak(w.en);
 const list=shuffle([w,...(isQuiz()?pickEnglishOther(w.en,3,w).map(en=>({en})):shuffle(WORDS.filter(x=>x!==w&&x.en!==w.en)).slice(0,3))]);
 const W=arc.stage.clientWidth,H=arc.stage.clientHeight;
 const floorTop=118;
 arc.box={W,H,top:floorTop};
 arc.items=list.map((item,i)=>{
  const ok=item===w, gold=ok&&star;
  const el=document.createElement("button");el.type="button";el.className="arc-item arc-fish";
  el.innerHTML=`<span class="arc-body">${fishSVG(i,gold)}</span><span class="arc-word${gold?" gold":""}">${gold?"⭐ ":""}${item.en}</span>`;
  arc.field.appendChild(el);
  const o={el,body:el.firstChild,ok,gold,dead:false};
  o.w=Math.min(190,W*.46);o.h=o.w*.55;
  o.dir=i%2?1:-1;o.vx=(55+Math.random()*45)*o.dir*(1+.12*(bonusLevel%5));
  o.x=W*((i*.29+Math.random()*.2)%1);o.y=floorTop+(H-floorTop-20)*(i+.5)/4;o.phase=Math.random()*6;
  el.style.width=o.w+"px";el.style.height=o.h+"px";
  arcadeDraw(o);
  return o;
 });
}
function arcadeDraw(o){
 o.el.style.transform=`translate(${o.x-o.w/2}px,${o.y-o.h/2}px)`;
 o.body.style.transform=`scaleX(${o.dir})`;
}
function arcadeLoop(ts){
 if(!arc)return;
 const dt=Math.min(.05,(ts-(arc.last||ts))/1000);arc.last=ts;
 const t=arc.stage.querySelector(".arc-time");if(t)t.textContent=bonusRemaining;
 const {W,H,top}=arc.box||{};
 for(const o of arc.items){
  if(o.dead)continue;
  const boost=ts<(o.flee||0)?3:1;
  o.x+=o.vx*dt*boost;o.phase+=dt*3;o.y+=Math.sin(o.phase)*12*dt;
  if(o.x>W+o.w/2)o.x=-o.w/2;if(o.x<-o.w/2)o.x=W+o.w/2;
  arcadeDraw(o);
 }
 arc.raf=requestAnimationFrame(arcadeLoop);
}
function arcadeFx(cls,x,y,html,ms){
 const d=document.createElement("div");d.className=cls;d.style.left=x+"px";d.style.top=y+"px";d.innerHTML=html||"";
 const fx=arc.fx;fx.appendChild(d);setTimeout(()=>d.remove(),ms);return d;
}
function arcadeHit(o){
 if(!bonusActive||!o||o.dead||arc.lock)return;
 const round=arc;
 arcSfx("splash");
 if(!o.ok){
  o.el.classList.add("miss");o.flee=performance.now()+900;o.dir*=-1;o.vx*=-1;
  arcSfx("miss");arcadeFx("arc-pop bad",o.x,o.y,`沒中！-${BONUS_PENALTY} 秒`,900);
  bonusPenalty();
  return;
 }
 arc.lock=true;o.dead=true;
 const pts=o.gold?20:10;bonusPoints+=pts;bonusHits++;
 $("bonusLive").textContent=bonusPoints;$("hits").textContent=bonusHits;
 arc.stage.querySelector(".arc-score").textContent=bonusPoints+" 分";
 arcadeFx("arc-pop",o.x,o.y-40,"+"+pts,900);
 arcSfx("win");
 o.el.classList.add("caught");
 arcadeFx("arc-ripple",o.x,o.y,"",800);
 let drops="";for(let i=0;i<18;i++){const a=-Math.PI*Math.random(),r=35+Math.random()*80;drops+=`<i style="--x:${Math.cos(a)*r}px;--y:${Math.sin(a)*r}px;--s:${5+Math.random()*9}px"></i>`}
 arcadeFx("arc-drops water",o.x,o.y,drops,900);
 tryPetDrop(false);
 round.timers.push(setTimeout(()=>{if(arc===round)arcadeRound()},900));
}

function arcadeChooser(lv){
 arcadeStop();clearInterval(bonusTimer);bonusActive=false;
 $("otherView").innerHTML=`<h2>🎮 第 ${lv+1} 關加碼：選一個挑戰</h2><p class="muted">選定後就會用掉這次加碼。拼字地鼠以每個字母 3 秒、3 顆心計算，其他為 ${bonusSeconds()} 秒。</p>
  <div class="options">
   <button class="option" id="pickLevel">${bonusTitle(lv)}<br><small>本關專屬玩法</small></button>
   <button class="option" id="pickFish">🎣 撈魚大作戰<br><small>聽發音，撈起游過的正確那條魚</small></button>
  </div><button class="secondary" onclick="backHome()">返回地圖</button>`;
 show("otherView");
 $("pickLevel").onclick=()=>startLevelBonus(lv,"level");
 $("pickFish").onclick=()=>{arcAudio();startLevelBonus(lv,"fish")};
}

/* ===== Per-level 20s bonus games ===== */
/* 加碼次數：每關通關後 1 次（舊存檔：已通關但沒玩過加碼的關卡補發） */
function bonusTickets(){
 if(isDev()) progress.bonusTicket=Object.fromEntries(Array.from({length:levelCount()},(_,i)=>[i+1,1])); // 測試帳號：加碼無限
 if(!progress.bonusTicket){
  progress.bonusTicket={};
  for(const k in (progress.cleared||{})) if(!(progress.bonusCleared||{})[k]) progress.bonusTicket[k]=1;
 }
 return progress.bonusTicket;
}
const bonusSeconds=()=>isQuiz()?40:20; // 加碼秒數：選擇題需要讀題，時間較長
function startLevelBonus(lv,style){
 if(!bonusTickets()[lv+1]){toast("這一關的加碼已使用過，重新通關即可再玩一次");backHome();return}
 if(!style){arcadeChooser(lv);return}
 delete bonusTickets()[lv+1];save(); // 選定玩法就用掉
 arcadeStop();arcStyle=style;swToken++;swCombo=0;
 bonusActive=true;bonusLocked=false;
 bonusLevel=lv;bonusRemaining=bonusSeconds();bonusPoints=0;bonusHits=0;bonusMode="level";
 show("bonusView");
 $("bonusTitle").textContent=style==="fish"?"🎣 撈魚大作戰":bonusTitle(lv);
 $("bonusMeta").textContent=`BONUS · 第 ${lv+1} 關加碼 · ${bonusSeconds()} SECONDS`;
 $("bonusLive").textContent=0;$("hits").textContent=0;$("timer").textContent=bonusRemaining;
 $("bonusHint").textContent=["🩴 看中文，用拖鞋拍對的蟑螂！⭐金蟑雙倍＋機會掉寵物","🐹 看中文，拍對的老鼠！","🔊 聽音後拍對的蟲子","📚 看句子，拍對的書蟲","🫧 戳正確英文泡泡，有機會掉配飾"][bonusKind(lv)];
 $("bonusArea").className="gamearea";
 clearInterval(bonusTimer);
 bonusTimer=setInterval(()=>{
  $("timer").textContent=--bonusRemaining;
  if(bonusRemaining<=0)finishBonus();
 },1000);
 newBonusRound();
}
function pickBonusReplay(){
 // 聖誕村的小屋不必照順序，只列出通過的關卡
 const open=Array.from({length:levelCount()},(_,i)=>i).filter(i=>progress.cleared[i+1]||(!isVillage()&&i<progress.unlocked-1));
 if(!open.length){toast("請先完成至少一關");return}
 let html=`<h2>選擇加碼關卡</h2><p class="muted">每關通關後可玩 1 次 ${bonusSeconds()} 秒加碼；用掉後，重新通關該關才能再玩。</p><div class="options">`;
 const T=bonusTickets();
 /* 十個關卡只有五種玩法：同一種玩法合併成一顆按鈕，按一次用掉其中最前面一關的加碼 */
 const kinds=new Map();
 for(const i of open){const k=bonusKind(i);if(!kinds.has(k))kinds.set(k,[]);if(T[i+1])kinds.get(k).push(i)}
 for(const [k,ready] of [...kinds].sort((a,b)=>a[0]-b[0])){
  html+=ready.length?`<button class="option" onclick="startLevelBonus(${ready[0]})">${BONUS_TITLES[k]}<br><small>可玩 ${ready.length} 次</small></button>`
   :`<button class="option" disabled style="opacity:.5">${BONUS_TITLES[k]}<br><small>✅ 加碼已使用（重新通關可再玩）</small></button>`;
 }
 html+=`</div><button class="secondary" onclick="backHome()">返回</button>`;
 $("otherView").innerHTML=html;show("otherView");
}
const BONUS_PENALTY=3; // 加碼答錯扣秒數
/* 回傳 true 表示時間已扣完、本場結束 */
function bonusPenalty(){
 bonusRemaining=Math.max(0,bonusRemaining-BONUS_PENALTY);
 $("timer").textContent=bonusRemaining;
 if(bonusRemaining>0)return false;
 finishBonus();return true;
}
function endBonusEarly(){finishBonus()}
function finishBonus(){
 if(!bonusActive)return; // 每場只結算一次
 bonusActive=false;
 clearInterval(bonusTimer);
 const wasFish=!!arc;arcadeStop();
 progress.bonus+=bonusPoints;
 if(!progress.bonusCleared)progress.bonusCleared={};
 progress.bonusCleared[bonusLevel+1]=(progress.bonusCleared[bonusLevel+1]||0)+1;
 // 結算時若命中夠多，較高機率掉寵物
 tryEggDrop();
 if(bonusHits>=3) tryPetDrop(true);
 else if(bonusHits>=1) tryPetDrop(false);
 save();
 let area=$("bonusArea");
 if(area) area.className="gamearea";
 let host=$("bonusPromptHost");
 if(host) host.innerHTML=`<div class="bonus-prompt-big">時間到！<span class="sub">加碼 +${bonusPoints} 分 · 拍中 ${bonusHits} 次</span></div>`;
 $("bonusGrid").innerHTML=`<button class="gold" onclick="backHome()" style="grid-column:1/-1;min-height:56px;font-size:18px">回到冒險地圖 🐾</button>`;
 if($("balloonPrompt")) $("balloonPrompt").textContent="";
 if(wasFish) $("bonusHint").textContent=`時間到！加碼 +${bonusPoints} 分 · 撈中 ${bonusHits} 次`;
 toast("加碼分已儲存 +"+bonusPoints);
 renderStats();
}
