/* ===== 單字宇宙（VOC）：紀錄跟著玩家帳號，金幣換算成通用星星 ===== */
const vocRate=()=>window.VOC_COINS_PER_STAR||50;
let vocTimer=0;
function vocFlush(){if(!vocTimer)return;clearTimeout(vocTimer);vocTimer=0;save()}
/* 同一瀏覽器裡的舊版 voc.html 紀錄：班級、座號、密碼相符才接收 */
function vocLegacy(){
 try{
  const old=JSON.parse(localStorage.getItem("wg")||"null"),p=old&&old.p;
  if(p&&String(p.cls).toUpperCase()===player.c&&Number(p.seat)===Number(player.s)&&p.pin===player.pin)return old;
 }catch(e){}
 return null;
}
function vocBridge(){
 const owner=progress,me=player;
 return {
  dev:isDev(),rate:vocRate(),
  player:{cls:me.c,seat:me.s,nick:me.n,pin:me.pin},
  board:loadPlayers().filter(x=>!x.dev&&x.data?.voc&&x.n!==me.n).map(x=>({n:x.n,p:(x.data.voc.pts||0)+(x.data.voc.bonus||0)})),
  load(){const d=owner.voc||(isDev()?null:vocLegacy());return d?JSON.stringify(d):null},
  save(json){
   if(progress!==owner)return;
   owner.voc=JSON.parse(json);
   owner.vocStars=Math.max(owner.vocStars||0,Math.floor(((owner.voc.pts||0)+(owner.voc.bonus||0))/vocRate()));
   if(!vocTimer)vocTimer=setTimeout(()=>{vocTimer=0;if(progress===owner)save()},400);
  }
 };
}
function openVoc(){
 if(!progress){toast("請先登入冒險島！");return}
 show("vocView");
 const f=document.createElement("iframe");f.title="單字宇宙大冒險";f.allow="gyroscope; accelerometer";f.src="pages/voc.html";
 $("vocHost").replaceChildren(f);
}
/* 離開頁面就移除，避免遊戲計時器和聲音在背景繼續跑 */
function closeVoc(){const h=$("vocHost");if(h&&h.firstChild){vocFlush();h.replaceChildren()}}
