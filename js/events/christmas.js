/* ===== 聖誕副本：閃耀單字聖誕村（地圖、關卡、聖誕樹都在 pages/xmas-tree.html） ===== */
/* 舊版聖誕樹掛飾代號 → 新版代號 */
const XM_OLD_IDS={"bauble-red-gold":"bauble_red","boba-tea":"bauble_gold","velvet-bow":"bow","candy-cane":"candy","cool-snowman":"snowman","gingerbread-classic":"gingerbread","warm-candle":"bell","gold-snowflake":"snowflake","star-topper":"star_light","mini-gift":"gift","sweater-dino":"stocking","pinecone-berry":"wreath","overtime-ginger":"office_ginger","shiba-cookie":"shiba","grumpy-cat":"cat","eyeroll-reindeer":"reindeer","flying-pig":"pig","glow-ghost":"ghost"};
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
/* 目前副本是否直接用聖誕村當地圖 */
const isVillage=()=>!!mapCfg()?.village;
const XM_PER_MODE=6; // 聖誕村每個模式出幾題
function xmasBridge(){
 const owner=progress,alive=()=>progress===owner&&isVillage();
 return {
  dev:isDev(),
  load(){const X=xmasState();return JSON.parse(JSON.stringify({shine:X.shine,inv:X.inv,cleared:Object.keys(progress.cleared||{}).map(Number)}))},
  save(json){
   if(progress!==owner)return;
   const {ornamentCounts,...rest}=JSON.parse(json),X=xmasState();
   X.shine=rest;X.inv=ornamentCounts;save();
  },
  /* 出過次數少的單字優先，整間小屋的字出完一輪才重複 */
  pick(id){
   xmHut=id;
   const out=[],seen=progress.seen||{};
   shuffle(WORDS.map((w,idx)=>({en:w.en,zh:w.zh,alt:w.alt,lv:w.lv,idx})).filter(w=>w.lv===id))
    .sort((a,b)=>(seen[a.idx]||0)-(seen[b.idx]||0))
    .forEach(w=>{if(out.length<XM_PER_MODE&&!out.some(x=>x.en===w.en||x.zh===w.zh))out.push(w)});
   return out;
  },
  paid:id=>xmRound(id).paid,
  noReward(){delete progress.xmRounds?.[`${SUBJECT.id}:${xmHut}`];toast(`這間小屋今天已通關 ${DAILY_REWARD_PLAYS} 次，本次不掉落獎勵`)},
  answer(idx,ok,first){
   if(!alive())return;
   logAnswer(ok);
   if(ok){
    progress.seen=progress.seen||{};progress.seen[idx]=(progress.seen[idx]||0)+1;
    combo++;if(xmAnswered(xmHut)){petTrain();progress.main+=10}
    if(combo>progress.bestCombo)progress.bestCombo=combo;
    if(first)delete progress.wrong[idx];
   }else{
    combo=0;progress.wrong[idx]={need:2};(progress.everWrong=progress.everWrong||{})[idx]=true;
   }
   save();
  },
  clear(id,correct,total){
   if(!alive())return "";
   const r=awardLevel(id,correct,total,xmRound(id).paid);
   delete progress.xmRounds[`${SUBJECT.id}:${id}`];
   return `${"★".repeat(r.stars)} +${r.reward} 分${r.replay?`（全破再挑戰：分數 ×${r.extra.scoreRate}、星星再 +${r.extra.stars}）`:""}`;
  },
  buddy(){
   const id=progress?.activePet;
   if(!id||!hintChance(id))return null;
   const p=monInfo(id),stage=petStageOf(id);
   const art=PET_STAGE_ART[id]?.[stage]||PET_OWN_ART[id]?.[stage]||(id==="張HF"?HEFENG_PET_DATA:p.src); // 與 petIconHTML 相同
   return {name:p.name,chance:hintChance(id),cut:bondOf(id)>=100?2:1,
    img:art?new URL(art,document.baseURI).href:"",emoji:art?"":p.emoji||"🐾"};
  }
 };
}
let xmFrame=null,xmToken=0,xmHut=0;
const XM_ROUND=XM_PER_MODE*4; // 一間小屋一輪的題數（4 種模式）
function xmRound(id){
 const key=`${SUBJECT.id}:${id}`,all=progress.xmRounds=progress.xmRounds||{};
 return all[key]||(all[key]={n:0,paid:levelPays(id)});
}
/* 答完一題：滿一半就算玩一次；回傳這一輪是否有獎勵 */
function xmAnswered(id){
 let r=xmRound(id);
 if(r.n>=XM_ROUND){delete progress.xmRounds[`${SUBJECT.id}:${id}`];r=xmRound(id)} // 重複練同一模式，滿一輪後另起一輪
 if(++r.n===XM_ROUND/2)countPlay(id);
 return r.paid;
}
function openVillage(){
 show("xmasTreeView");
 if(xmFrame&&xmFrame.owner===progress&&xmFrame.isConnected)return;
 const f=document.createElement("iframe");f.title="閃耀單字聖誕村";f.owner=progress;xmFrame=f;
 const token=++xmToken;
 f.onload=()=>{if(token===xmToken&&!f.contentWindow?.villageReady)toast("聖誕村載入失敗：請確認 xmas-tree.html 與 xmas-tree-data.js 已上傳")};
 f.src="pages/xmas-tree.html";$("xmasHost").replaceChildren(f);
}
