/* ===== 打擊小遊戲（玩法與美術取自 word-adventure） ===== */
const swCursor=(P,w,h)=>`url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${P.map(p=>`<text x='${p[2]}' y='${h*.85}' font-size='${p[1]}'>${p[0]}</text>`).join("")}</svg>`)}") ${w/2} ${h/2},pointer`;
const SW_TOOL={roach:[[["🤚",44,0],["🩴",84,38]],124,90,"5rem"],mouse:[[["👟",92,0]],100,96,"4.5rem"],listen:[[["🏸",112,0]],124,120,"7rem"],book:[[["🔨",70,0]],72,72,"3rem"],bubble:[[["🤚",40,0],["🪡",84,34]],120,90,"4.5rem"]};
const ROACH=`<svg viewBox="0 0 100 160" width="86" height="138"><defs><radialGradient id="rb" cx="40%" cy="35%"><stop offset="0" stop-color="#c0773a"/><stop offset=".6" stop-color="#7a3d14"/><stop offset="1" stop-color="#2d1406"/></radialGradient></defs><g stroke="#2d1406" stroke-width="3" fill="none" stroke-linecap="round"><path d="M40 22C32 8 20 4 12 2M60 22C68 8 80 4 88 2M28 62L6 52L2 66M72 62L94 52L98 66M27 84L4 90L2 108M73 84L96 90L98 108M30 108L10 130L16 148M70 108L90 130L84 148"/></g><ellipse cx="50" cy="24" rx="14" ry="13" fill="#3a1c09"/><ellipse cx="50" cy="48" rx="26" ry="22" fill="url(#rb)" stroke="#2d1406" stroke-width="2"/><ellipse cx="50" cy="105" rx="30" ry="50" fill="url(#rb)" stroke="#2d1406" stroke-width="2"/><path d="M50 62V150" stroke="#2d140688" stroke-width="2"/><ellipse cx="38" cy="85" rx="7" ry="22" fill="#fff3" transform="rotate(8 38 85)"/><circle cx="44" cy="20" r="3"/><circle cx="56" cy="20" r="3"/></svg>`;
const MOUSE=`<svg viewBox="0 0 100 150" width="80" height="120"><defs><radialGradient id="mb" cx="40%" cy="35%"><stop offset="0" stop-color="#d4d4dc"/><stop offset="1" stop-color="#6e6e7c"/></radialGradient></defs><path d="M50 118C40 140 70 140 62 150" stroke="#e8b1b1" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="85" rx="28" ry="38" fill="url(#mb)" stroke="#4a4a56" stroke-width="2"/><ellipse cx="50" cy="38" rx="17" ry="22" fill="url(#mb)" stroke="#4a4a56" stroke-width="2"/><circle cx="33" cy="28" r="10" fill="#f4a6b8" stroke="#4a4a56" stroke-width="2"/><circle cx="67" cy="28" r="10" fill="#f4a6b8" stroke="#4a4a56" stroke-width="2"/><circle cx="50" cy="17" r="4" fill="#f08aa0"/><circle cx="43" cy="30" r="2.5"/><circle cx="57" cy="30" r="2.5"/><path d="M36 20L14 14M36 24L12 26M64 20L86 14M64 24L88 26" stroke="#4a4a56" stroke-width="1.5"/></svg>`;
const MOSQ=`<svg viewBox="0 0 80 80" width="62" height="62"><ellipse cx="26" cy="30" rx="22" ry="9" fill="#cfe8ff99" stroke="#9bc" transform="rotate(-30 26 30)"/><ellipse cx="54" cy="30" rx="22" ry="9" fill="#cfe8ff99" stroke="#9bc" transform="rotate(30 54 30)"/><ellipse cx="40" cy="48" rx="6" ry="20" fill="#2b2b33"/><circle cx="40" cy="26" r="7" fill="#2b2b33"/><path d="M40 20V6" stroke="#ddd" stroke-width="2"/><path d="M36 42L16 52L10 70M44 42L64 52L70 70M36 52L20 66L18 78M44 52L60 66L62 78" stroke="#ddd" stroke-width="1.6" fill="none"/><path d="M34 44h12M34 52h12" stroke="#fff6" stroke-width="2"/></svg>`;
const swD=(st)=>`<div style="position:absolute;${st}"></div>`;
const SW_SCENE={roach:{bg:swD("inset:0 0 58% 0;background:repeating-linear-gradient(90deg,#0000 0 58px,#b8c4c9 58px 60px),repeating-linear-gradient(0deg,#f4f7f8 0 28px,#b8c4c9 28px 30px)")+swD("left:0;right:0;top:42%;height:7%;background:linear-gradient(#a8805a,#7a5a3a);box-shadow:0 6px 10px #0005")+swD("left:0;right:0;top:49%;bottom:0;background:repeating-conic-gradient(#c8b79b 0 25%,#a8977b 0 50%) 0 0/70px 70px")+`<div style="position:absolute;left:6%;top:6%;font-size:3.2rem">🍳</div><div style="position:absolute;right:8%;top:8%;font-size:2.6rem">🪟</div>`+swD("inset:0;background:radial-gradient(transparent 45%,#0007)"),svg:ROACH,sp:80,w:86,lab:"64%"},
mouse:{bg:swD("inset:0 0 38% 0;background:linear-gradient(#444450,#2f2f38)")+swD("left:0;right:0;top:28%;height:5px;background:repeating-linear-gradient(90deg,#f5c542 0 50px,#0000 50px 90px)")+swD("left:0;right:0;top:62%;height:8%;background:linear-gradient(#cfcfd6,#9a9aa4)")+swD("left:0;right:0;top:70%;height:14%;background:repeating-linear-gradient(90deg,#1a1a1f 0 6px,#34343c 6px 20px)")+swD("left:0;right:0;top:84%;bottom:0;background:repeating-linear-gradient(90deg,#d9d2c5 0 58px,#b8b0a2 58px 60px)")+`<div style="position:absolute;left:58%;top:3%;font-size:2.6rem">🚗</div>`+swD("inset:0;background:radial-gradient(transparent 50%,#0006)"),svg:MOUSE,sp:190,w:80,lab:"58%"},
listen:{bg:swD("inset:0;background:radial-gradient(circle at 82% 14%,#fff8c9 0 22px,#fff0 24px),linear-gradient(#10163a,#2a2f66)")+`<div style="position:absolute;left:8%;top:8%">✨</div><div style="position:absolute;left:12%;bottom:4%;font-size:3rem">🛏️</div>`,svg:MOSQ,sp:70,w:62,lab:"118%"},
bubble:{bg:swD("inset:0;background:linear-gradient(#bfeaff,#e3d4ff)"),sp:45}};
const SW_MODES=["roach","mouse","listen","book","bubble"];
const SW_HINT=["🩴 看中文，用拖鞋拍對的蟑螂！","👟 看中文，踩對的老鼠！","🏸 聽發音，電對的蚊子！","🔨 看中文，依序敲出拼字地鼠！每個字母 3 秒，共 3 顆心","🪡 看中文，戳破對的泡泡！"];
let swToken=0,swCombo=0;
const swSpellable=()=>WORDS.filter(w=>/^[A-Za-z]{3,8}$/.test(w.en));
/* 題庫沒有英文單字(社會科)時,拼字關改玩戳泡泡;標題與按鈕也要跟著改,才不會同一種遊戲出現兩個名字 */
const bonusKind=lv=>{const k=lv%5;return SW_MODES[k]==="book"&&!swSpellable().length?SW_MODES.indexOf("bubble"):k};
const bonusTitle=lv=>BONUS_TITLES[bonusKind(lv)];
function swMode(){return SW_MODES[bonusKind(bonusLevel)]}
function swAt(ar,cls,x,y,text){const e=document.createElement("div");e.className=cls;e.textContent=text||"";e.style.left=x+"px";e.style.top=y+"px";ar.appendChild(e);setTimeout(()=>e.remove(),1400);return e}
function swArena(m){
 const grid=$("bonusGrid");grid.className="swat-host";grid.innerHTML="";
 const ar=document.createElement("div");ar.className="swat-arena";ar.innerHTML=m==="book"?"":SW_SCENE[m].bg;
 if(m!=="book")ar.style.cursor=swCursor(...SW_TOOL[m]);
 grid.appendChild(ar);return ar;
}
function swPrompt(big,sub,replay){
 let host=$("bonusPromptHost");
 if(!host){host=document.createElement("div");host.id="bonusPromptHost";$("bonusArea").insertBefore(host,$("bonusGrid"))}
 host.innerHTML='<div class="bonus-prompt-big"><b></b><span class="sub"></span></div>';
 host.querySelector("b").textContent=big;host.querySelector(".sub").textContent=sub;
 if(replay){const p=document.createElement("button");p.type="button";p.className="gold";p.textContent="🔊 再聽一次";p.onclick=replay;host.appendChild(p)}
}
function swScore(pts,hit){
 bonusPoints=Math.max(0,bonusPoints+pts);if(hit)bonusHits++;
 $("bonusLive").textContent=bonusPoints;$("hits").textContent=bonusHits;
}

function swRound(){
 if(!bonusActive)return;
 const m=swMode();
 $("bonusArea").className="gamearea bonus-stage";
 if($("balloonPrompt"))$("balloonPrompt").style.display="none";
 $("bonusHint").textContent=SW_HINT[SW_MODES.indexOf(m)];
 if(m==="book")return swSpell();
 const token=++swToken,C=SW_SCENE[m],ar=swArena(m);
 const tgt=nextBonusWord(),star=Math.random()<.22;
 const others=pickEnglishOther(tgt.en,m==="bubble"&&!isQuiz()?5:3,tgt);
 const listening=m==="listen"&&!isQuiz()&&"speechSynthesis" in window;
 swPrompt(listening?"🔊 聽發音，找出正確的蚊子":tgt.zh,(star?"⭐ 本題雙倍分數":"點一下出手"),listening?()=>speak(tgt.en):null);
 speak(tgt.en);
 let lock=false;
 const bugs=shuffle([tgt.en,...others]).map(word=>{
  const b=document.createElement("button");b.type="button";b.className=m==="bubble"?"bug bub":"bg";
  if(m!=="bubble"){b.style.width=C.w+"px";b.style.height=C.w*1.4+"px";b.innerHTML=`<div class="rot">${C.svg}</div><div class="lab" style="top:${C.lab}"></div>`}
  const label=m==="bubble"?b:b.querySelector(".lab");label.textContent=word;
  const an=Math.random()*6.28,bw=m==="bubble"?88:C.w;
  const g={el:b,x:Math.random()*Math.max(1,ar.clientWidth-bw),y:Math.random()*220,vx:Math.cos(an)*C.sp,vy:m==="bubble"?-C.sp:Math.sin(an)*C.sp,ph:Math.random()*6,w:bw};
  b.onclick=e=>{
   if(lock||!bonusActive||token!==swToken)return;
   const r=ar.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;
   swAt(ar,"slip",X,Y,SW_TOOL[m][0].map(p=>p[0]).join("")).style.fontSize=SW_TOOL[m][3];
   if(word!==tgt.en){swCombo=0;swScore(-2);b.disabled=true;b.style.opacity=.35;swAt(ar,"fx",X,Y,`💫 -${BONUS_PENALTY}秒`);bonusPenalty();return}
   lock=true;const pts=(swCombo>=3?15:10)*(star?2:1);swCombo++;swScore(pts,true);tryPetDrop(false);
   b.style.visibility="hidden";
   if(m==="roach")swAt(ar,Math.random()<.5?"splat":"rise",X,Y,"");
   if(m==="mouse")swAt(ar,"rise",X,Y,"👼");
   if(m==="listen")swAt(ar,"fx",X,Y,"⚡💥");
   if(m==="bubble"){swAt(ar,"ring",X,Y);swAt(ar,"fx",X,Y,"💦")}
   swAt(ar,"fx",X,Y-34,"+"+pts);
   setTimeout(()=>{if(token===swToken)swRound()},800);
  };
  ar.appendChild(b);return g;
 });
 let last=performance.now(),tm=0;
 const move=now=>{
  if(token!==swToken||!bonusActive||!ar.isConnected)return;
  const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;tm+=dt;
  bugs.forEach(g=>{
   const W=Math.max(1,ar.clientWidth-g.w),H=ar.clientHeight-(m==="bubble"?90:120);
   g.x+=g.vx*dt;g.y+=g.vy*dt+(m==="listen"?Math.sin(tm*4+g.ph)*50*dt:0);
   if(g.x<0||g.x>W){g.vx*=-1;g.x=Math.max(0,Math.min(W,g.x))}
   if(m==="bubble"){if(g.y<-90)g.y=ar.clientHeight}else if(g.y<0||g.y>H){g.vy*=-1;g.y=Math.max(0,Math.min(H,g.y))}
   g.el.style.left=g.x+"px";g.el.style.top=g.y+"px";
   if(m==="roach"||m==="mouse")g.el.firstChild.style.transform=`rotate(${Math.atan2(g.vy,g.vx)*57.3+90}deg)`;
  });
  requestAnimationFrame(move);
 };
 move(last);
}

/* 打地鼠拼字：不限總時間，每個字母 3 秒、共 3 顆心、最多 5 個單字 */
function swSpell(){
 clearInterval(bonusTimer);$("timer").textContent="∞";
 const token=++swToken,list=shuffle(swSpellable()).slice(0,5),ar=swArena("book");ar.classList.add("swat-field");
 let wi=0,li=0,hp=3,left=3,lock=false,last=performance.now();
 const alive=()=>token===swToken&&bonusActive&&ar.isConnected;
 const show=()=>{
  if(!alive())return;
  const w=list[wi],ch=w.en[li].toLowerCase();left=3;lock=false;
  swPrompt(w.zh,w.en.split("").map((c,i)=>i<li?c:"_").join(" ")+"　"+"❤️".repeat(hp)+"🖤".repeat(3-hp));
  const holes=shuffle([0,1,2,3,4,5,6,7,8]).slice(0,3),letters=shuffle([ch,...shuffle("abcdefghijklmnopqrstuvwxyz".split("").filter(x=>x!==ch)).slice(0,2)]);
  ar.innerHTML='<div class="swat-bar"><i></i></div><div class="swat-holes"></div>';
  for(let k=0;k<9;k++){
   const i=holes.indexOf(k),b=document.createElement(i<0?"div":"button");b.className="swat-hole";
   if(i>=0){b.type="button";b.className+=" mole";b.innerHTML=`🐹<div class="let">${letters[i].toUpperCase()}</div>`;
    b.onclick=e=>{
     if(lock||!alive())return;
     const r=ar.getBoundingClientRect(),X=e.clientX-r.left,Y=e.clientY-r.top;
     swAt(ar,"slip",X,Y,"🔨");
     if(letters[i]!==ch)return miss();
     lock=true;li++;swScore(5,true);swAt(ar,"fx",X,Y,"😵⭐");
     if(li<w.en.length)return setTimeout(show,450);
     swScore(15);tryPetDrop(false);speak(w.en);wi++;li=0;
     setTimeout(()=>{if(!alive())return;wi>=list.length?finishBonus():show()},1000);
    };}
   ar.lastChild.appendChild(b);
  }
 };
 const miss=()=>{lock=true;hp--;swAt(ar,"fx",ar.clientWidth/2,60,"❌");setTimeout(()=>{if(!alive())return;hp<=0?finishBonus():show()},700)};
 const tick=now=>{
  if(!alive())return;
  const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
  if(!lock){left-=dt;const bar=ar.querySelector(".swat-bar i");if(bar)bar.style.width=Math.max(0,left/3*100)+"%";if(left<=0)miss()}
  requestAnimationFrame(tick);
 };
 show();requestAnimationFrame(tick);
}

function newBonusRound(){
 if(!bonusActive)return;
 bonusLocked=false;
 if(arcStyle==="fish"){arcadeRound();return}
 swRound();
}

function playBonusFX(pts,star){
  let layer=$("fxLayer");
  if(!layer){layer=document.createElement("div");layer.id="fxLayer";layer.className="fx-layer";document.body.appendChild(layer)}
  layer.innerHTML="";
  // big points
  let burst=document.createElement("div");burst.className="fx-burst";
  burst.textContent=(star?"⭐ ":"")+"+"+pts+"！";
  layer.appendChild(burst);
  // ring
  let ring=document.createElement("div");ring.className="fx-ring";layer.appendChild(ring);
  // floating emoji
  const emojis=star?["⭐","✨","🌟","💫","🎉"]:["✨","👍","🌟","💥","🎯"];
  for(let i=0;i<8;i++){
    let f=document.createElement("div");f.className="fx-float";
    f.textContent=emojis[i%emojis.length];
    f.style.left=(20+Math.random()*60)+"%";
    f.style.top=(30+Math.random()*30)+"%";
    f.style.animationDelay=(Math.random()*0.15)+"s";
    layer.appendChild(f);
  }
  // confetti
  const colors=["#e8b64d","#f2a8ad","#5e9b7d","#2d5b88","#ff6b6b","#ffe66d"];
  for(let i=0;i<18;i++){
    let c=document.createElement("div");c.className="fx-confetti";
    c.style.background=colors[i%colors.length];
    c.style.left=(10+Math.random()*80)+"%";
    c.style.top=(20+Math.random()*40)+"%";
    c.style.animationDelay=(Math.random()*0.2)+"s";
    c.style.transform="rotate("+Math.random()*90+"deg)";
    layer.appendChild(c);
  }
  const area=$("bonusArea");
  if(area){area.classList.add("celebrate");setTimeout(()=>area.classList.remove("celebrate"),500)}
  setTimeout(()=>{if(layer)layer.innerHTML=""},1100);
}
function bonusHit(ok,el,star){
 if(!bonusActive||bonusLocked)return;
 if(ok){
  bonusLocked=true;
  let pts=star?20:10;
  bonusPoints+=pts;bonusHits++;
  $("bonusLive").textContent=bonusPoints;$("hits").textContent=bonusHits;
  playBonusFX(pts,star);
  // 拖鞋拍中：有機率掉寵物／配飾
  tryPetDrop(false);
  if(el){
    if(el.classList){el.classList.add("correct-flash");}
    const face=el.querySelector&&el.querySelector(".word-label,.lantern-face");
    if(face) face.textContent="💥 +"+pts;
    else if(el.textContent!==undefined) el.textContent="💥 +"+pts;
  }
  setTimeout(newBonusRound,500);
 }else{
  if(el && el.classList)el.classList.add("wrong");
  toast("沒拍中，再來！");
 }
}

