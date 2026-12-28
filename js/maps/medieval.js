/* ===== 社會科：中世紀冒險地圖（10 關），座標為圖片上的百分比 ===== */
const MEDIEVAL={img:"subjects/social/medieval-map.jpg",title:"社會科中世紀冒險地圖",intro:"探索中世紀城堡與歷史奇航，完成十個挑戰。",places:[
 ["起點：封建莊園",18.3,84],["騎士訓練營",17.4,57.5],["領主護城河",35.4,62.7],["城牆防禦塔",22.3,32.4],["領主大廳（封建制度）",51,42.5],
 ["修道院與文化",62.9,87.6],["工匠行會與市集",82.3,84],["城堡大教堂",66.4,47.6],["歷史知識密室",83.9,54.6],["終點：城堡王座",79.2,28.4]]};
/* 副本地圖："medieval"、"temple"，或 {img,title,intro,places:[[名稱,x%,y%],…]} */
const mapCfg=()=>{const m=SUBJECT.map;
 if(m&&typeof m==="object"&&m.img&&m.places?.length)return {title:SUBJECT.name,intro:SUBJECT.desc||"",...m};
 return m==="medieval"?MEDIEVAL:null};
const levelCount=()=>mapCfg()?mapCfg().places.length:5;
let BASE_MAP=null;
function applyMapTheme(){
 const art=document.querySelector(".temple-art"),m=mapCfg();
 const h=[document.querySelector(".map-kicker"),document.querySelector(".map-intro h2"),document.querySelector(".map-intro p"),document.querySelector(".map-heading h2")];
 BASE_MAP=BASE_MAP||{src:art.getAttribute("src"),alt:art.alt,text:h.map(e=>e.textContent)};
 const src=m?m.img:BASE_MAP.src;
 $("templeStage").classList.toggle("custom-map",!!m);
 (m?[m.kicker||"ADVENTURE MAP",m.title,m.intro,m.heading||"🗺️ 探索地圖"]:BASE_MAP.text).forEach((t,i)=>h[i].textContent=t);
 if(art.getAttribute("src")!==src){document.querySelector(".art-fallback")?.remove();$("templeStage").style.background="";art.src=src;art.alt=m?m.title:BASE_MAP.alt}
}

function renderMap(){
 applyMapTheme();
 xmasMapTree();
 queueMicrotask(()=>{const t=mapCfg()?.tree;if(!t||$("mapHotspots").querySelector(".xm-tree-spot"))return;
  const b=document.createElement("button");b.type="button";b.className="xm-tree-spot";b.textContent="🎄 裝飾聖誕樹";b.style.left=t[0]+"%";b.style.top=t[1]+"%";b.onclick=openXmasTree;$("mapHotspots").append(b)});
 const host=$("mapHotspots");host.innerHTML="";
 const points=[
  {x:17,y:72,icon:"🚪",place:"山門入口",desc:"第一關｜英翻中"},
  {x:45,y:78,icon:"🪨",place:"庭院石階",desc:"第二關｜中翻英"},
  {x:79,y:23,icon:"🥁",place:"鼓樓",desc:"第三關｜聽音拼字"},
  {x:87,y:62,icon:"📚",place:"藏書閣",desc:"第四關｜中文提示填空"},
  {x:53,y:35,icon:"🏯",place:"大成殿",desc:"第五關｜英文句子填空"}
 ];
 const m=mapCfg();
 if(m)points.splice(0,5,...m.places.map(([place,x,y],i)=>({x,y,place,icon:"",desc:`第 ${i+1} 關｜選擇題`})));
 if(selectedPoint>=points.length)selectedPoint=null;
 points.forEach((p,i)=>{
  let no=i+1,done=!!progress.cleared[no],open=no<=progress.unlocked;
  let b=document.createElement("button");b.type="button";
  b.className="map-point "+(done?"done":open?"lit":"dim")+(selectedPoint===i?" selected":"");
  b.style.left=p.x+"%";b.style.top=p.y+"%";
  b.setAttribute("aria-label",`第 ${no} 關，${p.place}，${open?"已解鎖":"尚未解鎖"}`);
  b.innerHTML=`<span class="point-no">${no}</span><span class="point-icon">${done?"✓":p.icon}</span><span class="point-stars">${done?"★".repeat(progress.cleared[no]):open?"✦ ✦ ✦":"🔒"}</span><span class="point-caption">${p.place}</span>`;
  b.onclick=()=>selectMapPoint(i,p,open,done);host.appendChild(b);
 });
 if(selectedPoint===null)selectMapPoint(0,points[0],1<=progress.unlocked,!!progress.cleared[1],false);
 else{let p=points[selectedPoint];selectMapPoint(selectedPoint,p,selectedPoint+1<=progress.unlocked,!!progress.cleared[selectedPoint+1],false)}
}
function selectMapPoint(i,p,open,done,rerender=true){
 selectedPoint=i;
 if(rerender){[...$("mapHotspots").children].forEach((el,j)=>el.classList.toggle("selected",j===i))}
 let no=i+1;
 let title=done?`第 ${no} 關已完成！`:open?`第 ${no} 關：${p.place}`:`第 ${no} 關：尚未解鎖`;
 let desc=done?`已取得 ${"★".repeat(progress.cleared[no])}，可以再次挑戰。${allCleared()?`🏆 全破獎勵中：分數 ×${window.REPLAY_REWARD.scoreRate}、星星 +${window.REPLAY_REWARD.stars}！`:""}`:open?`${p.desc}。點擊下方按鈕開始挑戰。`:`這個地點還沒開放。請先完成第 ${no-1} 關，才能點亮這個任務點。`;
 $("selectedLevel").querySelector("h3").textContent=title;
 $("selectedLevel").querySelector("p").textContent=desc;
 let btn=$("launchLevelBtn");btn.disabled=!open;
 btn.textContent=open?(done?"再次挑戰":"開啟挑戰"):("尚未解鎖 🔒");
 btn.onclick=()=>{if(open)startLevel(i);else toast(`請先完成第 ${no-1} 關！`)};
}
function backHomeToMap(){arcadeStop();bonusActive=false;clearInterval(bonusTimer);show("homeView");renderCrumb();renderStats();renderMap()}
/* 「返回」回到進入前的那一層 */
function backHome(){if(NAV==="hub")goHub();else if(NAV==="dungeon")goDungeons();else backHomeToMap()}
function renderLevelScene(i){
 const scenes=[
  {cls:"scene-gate",place:"山門入口",icon:"⛩️",desc:"推開古老山門，踏上孔廟探索之旅。"},
  {cls:"scene-courtyard",place:"庭院石階",icon:"🪨",desc:"沿著石階前進，尋找庭院裡的文化線索。"},
  {cls:"scene-drum",place:"鼓樓",icon:"🥁",desc:"鼓聲即將響起！仔細聽音，完成拼字挑戰。"},
  {cls:"scene-library",place:"藏書閣",icon:"📖",desc:"古籍正在翻頁，從句子線索找出正確答案。"},
  {cls:"scene-hall",place:"大成殿",icon:"🏯",desc:"抵達孔廟核心殿堂，完成最後的英文挑戰。"}
 ];
 const m=mapCfg(),x=m?{cls:"scene-hall",place:m.places[i][0],icon:SUBJECT.icon||"🏰",desc:"抵達新地點，完成挑戰繼續前進。"}:scenes[i],el=$("exploreScene");
 el.style.setProperty("--temple-bg",'url("'+document.querySelector(".temple-art").src+'")');
 el.className="explore-scene "+x.cls;
 $("sceneNo").textContent=String(i+1).padStart(2,"0");
 $("sceneTitle").textContent=x.place;$("sceneDesc").textContent=x.desc;$("sceneObject").textContent=x.icon;
}

