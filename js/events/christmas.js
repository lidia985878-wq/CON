/* ===== 聖誕副本：配對、接禮物、飾品掉落、聖誕樹 ===== */
function xmasState(){
 if(!progress.xmas){
  progress.xmas={inv:{},tree:[],done:{}};
  try{ // 同一網站上的舊版聖誕村莊紀錄（班級＋座號）
   const old=JSON.parse(localStorage.getItem("xv3_"+player.c+"_"+String(player.s).padStart(2,"0"))||"null");
   if(old)Object.assign(progress.xmas,{inv:old.inv||{},tree:old.tree||[]});
  }catch(e){}
 }
 return progress.xmas;
}
let xmFrame=null,xmReady=null,xmToken=0;
function xmasFrame(){
 if(xmFrame&&xmFrame.owner===progress)return xmReady;
 $("xmasHost").innerHTML="";
 const f=document.createElement("iframe");f.title="裝飾聖誕樹";f.owner=progress;xmFrame=f;
 xmReady=new Promise(done=>{f.onload=()=>done(f.contentWindow?.TREE?f.contentWindow:null)});
 f.src="pages/xmas-tree.html";$("xmasHost").append(f);
 return xmReady;
}
async function openXmasTree(){
 show("xmasTreeView");
 const w=await xmasFrame();
 if(!w){toast("聖誕樹載入失敗：請確認 xmas-tree.html 已上傳");xmFrame=null;return}
 if(isDev()){const inv=xmasState().inv;w.TREE.forEach(o=>inv[o.id]=Math.max(inv[o.id]||0,3));save()}
 w.dispatchEvent(new w.Event("resize"));w.refreshTree();
}
function xmAlive(t){return t===xmToken&&!!progress&&!$("playView").classList.contains("hidden")}
function xmWords(lv){return shuffle(WORDS.filter(w=>w.lv===lv+1))}
function xmScreen(title){
 const c=$("quizContent");c.innerHTML="";$("feedback").classList.add("hidden");
 const h=document.createElement("div");h.className="question";h.textContent=title;c.append(h);return c;
}
function xmButton(text,click){const b=document.createElement("button");b.type="button";b.className="option";b.textContent=text;b.onclick=click;return b}

function xmasMatch(lv){
 const token=++xmToken,set=[];
 xmWords(lv).forEach(w=>{if(set.length<6&&!set.some(x=>x.en===w.en||x.zh===w.zh))set.push(w)});
 const c=xmScreen("中英配對：先點一張，再點它的另一半"),grid=document.createElement("div");grid.className="xm-match";c.append(grid);
 let picked=null,n=0;
 ["en","zh"].forEach(key=>{
  const col=document.createElement("div");grid.append(col);
  shuffle([...set]).forEach(w=>{
   const b=xmButton(w[key],()=>{
    if(!picked||picked.key===key){picked?.b.classList.remove("xm-sel");picked={key,w,b};b.classList.add("xm-sel");return}
    picked.b.classList.remove("xm-sel");
    if(picked.w===w){
     [b,picked.b].forEach(x=>{x.disabled=true;x.classList.add("xm-ok")});progress.main+=5;save();
     if(++n===set.length)setTimeout(()=>{if(xmAlive(token))xmasGiftIntro(lv)},700);
    }else toast("不是這一對，再試試！");
    picked=null;
   });
   col.append(b);
  });
 });
}
function xmasGiftIntro(lv){
 const c=xmScreen("🎅 加分遊戲：接住聖誕禮物"),p=document.createElement("p");
 p.textContent="30 秒內，點中寫著正確英文的禮物";c.append(p,xmButton("開始",()=>xmasGift(lv)));
}
function xmasGift(lv){
 const token=++xmToken,words=xmWords(lv),c=xmScreen(""),head=c.firstChild;
 const info=document.createElement("p"),sky=document.createElement("div");sky.className="xm-sky";c.append(info,sky);
 let t=30,hit=0;
 const wave=()=>{
  if(!xmAlive(token))return;
  const target=words[Math.floor(Math.random()*words.length)];head.textContent="🎁 "+target.zh;
  const others=shuffle(words.filter(x=>x.en!==target.en&&x.zh!==target.zh)).slice(0,2);
  const list=shuffle([target,...others]);sky.innerHTML="";
  list.forEach((w,j)=>{
   const b=document.createElement("button");b.type="button";b.className="xm-gift";b.textContent="🎁 "+w.en;b.style.left=(j+.5)*100/list.length+"%";
   b.onclick=()=>{if(!xmAlive(token))return;if(w===target){hit++;progress.bonus+=5;save();wave()}else{t=Math.max(1,t-3);b.disabled=true}};
   if(w===target)b.onanimationend=wave;
   sky.append(b);
  });
 };
 const tick=()=>{
  if(!xmAlive(token))return;
  info.textContent=`剩 ${t} 秒｜接到 ${hit} 個`;
  if(t--<=0){xmToken++;xmasClear(lv,hit);return}
  setTimeout(tick,1000);
 };
 wave();tick();
}
/* 過關後掉飾品：重玩次數越多，第二件與稀有機率越高 */
async function xmasClear(lv,hit){
 coreFinishLevel();
 const owner=progress,X=xmasState(),times=X.done[lv+1]||0;X.done[lv+1]=times+1;
 const w=await xmasFrame();
 if(progress!==owner)return;
 if(!w){toast("飾品載入失敗：請確認 xmas-tree.html 已上傳");return}
 const count=1+(Math.random()<Math.min(times*.3,.9)?1:0),rare=Math.min(.15+times*.05,.35);
 const got=Array.from({length:count},()=>{
  const r=Math.random()<rare,pool=w.TREE.filter(o=>(o.category==="rare")===r),o=pool[Math.floor(Math.random()*pool.length)];
  X.inv[o.id]=(X.inv[o.id]||0)+1;return o;
 });
 save();
 const card=$("clearOverlay").querySelector(".clear-card");if(!card)return;
 const box=document.createElement("div");box.className="xm-drop";
 box.innerHTML=`<p>🎁 接到 ${hit} 個禮物，獲得飾品：</p>`+got.map(o=>`<div>${o.svg}<small></small></div>`).join("");
 box.querySelectorAll("small").forEach((el,i)=>el.textContent=(got[i].category==="rare"?"🌈 稀有！":"")+got[i].name);
 card.prepend(box);
}

