/* ===== 副本地圖上的聖誕樹：跟著工作室的基底、裝飾、點亮狀態 ===== */
const xmImages={};
const xmImage=src=>{if(!src)return null;if(!xmImages[src]){xmImages[src]=new Image();xmImages[src].src=src}return xmImages[src]};
let xmTreeFrame=0;
function xmasMapTree(){
 cancelAnimationFrame(xmTreeFrame);
 const stage=$("templeStage");let cv=$("mapTree");
 if(!mapCfg()?.tree){cv?.remove();stage.classList.remove("xm-lit","xm-map");return}
 stage.classList.add("xm-map"); // 這張地圖沒有畫上編號，要顯示關卡號碼
 if(!cv){cv=document.createElement("canvas");cv.id="mapTree";cv.width=600;cv.height=690;cv.setAttribute("aria-hidden","true");stage.append(cv)}
 const shine=xmasState().shine,lit=!!shine.isLit;
 stage.classList.toggle("xm-lit",lit);
 const tree={base:xmImage(XM_TREE_SRC[shine.selectedTreeId]),cut:xmImage(XM_TREE_CUT),lit,
  decorations:(shine.placedDecorations||[]).map(d=>({...d,img:xmImage(XM_ORNAMENTS.find(o=>o[0]===d.id)?.[2])}))};
 const draw=time=>{if(!cv.isConnected)return;if(cv.offsetParent)xmPaintTree(cv,tree,time);xmTreeFrame=requestAnimationFrame(draw)};
 draw(0);
}

/* ===== 聖誕副本：配對、接禮物、飾品掉落、聖誕樹 ===== */
/* 舊版聖誕樹掛飾代號 → 新版代號 */
const XM_OLD_IDS={"bauble-red-gold":"bauble_red","boba-tea":"bauble_gold","velvet-bow":"bow","candy-cane":"candy","cool-snowman":"snowman","gingerbread-classic":"gingerbread","warm-candle":"bell","gold-snowflake":"snowflake","star-topper":"star_light","mini-gift":"gift","sweater-dino":"stocking","pinecone-berry":"wreath","overtime-ginger":"office_ginger","shiba-cookie":"shiba","grumpy-cat":"cat","eyeroll-reindeer":"reindeer","flying-pig":"pig","glow-ghost":"ghost"};
for(let i=0;i<9;i++)XM_OLD_IDS["kid-"+i]="sticker_0"+(i+1);
function xmasState(){
 if(!progress.xmas){
  progress.xmas={inv:{},done:{}};
  try{ // 同一網站上的舊版聖誕村莊紀錄（班級＋座號）
   const old=JSON.parse(localStorage.getItem("xv3_"+player.c+"_"+String(player.s).padStart(2,"0"))||"null");
   if(old)progress.xmas.inv=old.inv||{};
  }catch(e){}
 }
 const X=progress.xmas;
 if(!X.shine){ // 第一次使用新版：換算舊掛飾，並送起始掛飾
  const inv={bauble_red:3,bow:2,bell:2,wreath:1};
  Object.entries(X.inv||{}).forEach(([k,n])=>{const id=XM_OLD_IDS[k]||k;inv[id]=(inv[id]||0)+n});
  X.inv=inv;X.shine={};delete X.tree;
 }
 return X;
}
function xmasBridge(){
 const owner=progress;
 return {
  dev:isDev(),
  cleared:()=>Object.keys(progress?.cleared||{}).length,
  toMap(){setTimeout(backHomeToMap)}, // 等 iframe 裡的點擊處理完再移除
  load(){const X=xmasState();return JSON.parse(JSON.stringify({shine:X.shine,inv:X.inv}))},
  save(json){
   if(progress!==owner)return;
   const {ornamentCounts,...rest}=JSON.parse(json),X=xmasState();
   X.shine=rest;X.inv=ornamentCounts;save();
  }
 };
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
 w.unlockTrees(Object.keys(progress.cleared||{}).length);
 w.dispatchEvent(new w.Event("resize"));
 w.startEarnedGame();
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
 const replay=allCleared(); // 要在本次過關寫入前判斷
 coreFinishLevel();
 const owner=progress,X=xmasState(),times=X.done[lv+1]||0;X.done[lv+1]=times+1;
 const w=await xmasFrame();
 if(progress!==owner)return;
 if(!w){toast("飾品載入失敗：請確認 xmas-tree.html 已上傳");return}
 const count=1+(Math.random()<Math.min(times*.3,.9)?1:0)+(replay?1:0),rare=Math.min(.15+times*.05,.35);
 const got=Array.from({length:count},()=>{
  const r=Math.random()<rare,pool=w.TREE.filter(o=>(o.category==="rare")===r),o=pool[Math.floor(Math.random()*pool.length)];
  w.addDrop(o.id);return o;
 });
 w.unlockTrees(Object.keys(progress.cleared).length);
 w.earnScoreGame();
 const card=$("clearOverlay").querySelector(".clear-card");if(!card)return;
 const box=document.createElement("div");box.className="xm-drop";
 box.innerHTML=`<p>🎁 接到 ${hit} 個禮物，獲得飾品：</p>`+got.map(o=>`<div>${o.svg}<small></small></div>`).join("")+"<p>🎄 打開聖誕樹工作室可玩「掛飾接接樂」</p>";
 box.querySelectorAll("small").forEach((el,i)=>el.textContent=(got[i].category==="rare"?"🌈 稀有！":"")+got[i].name);
 card.prepend(box);
}

