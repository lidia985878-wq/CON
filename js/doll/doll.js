const ACC_CATALOG=[
  {id:"cat_ears",emoji:"🐱",name:"貓耳朵"},
  {id:"angel_halo",emoji:"😇",name:"天使光圈"},
  {id:"maid_headband",emoji:"🎀",name:"女僕髮圈"},
  {id:"devil_horns",emoji:"😈",name:"惡魔頭角"},
  {id:"hat",emoji:"🎩",name:"紳士帽"},
  {id:"crown",emoji:"👑",name:"小皇冠"},
  {id:"bow",emoji:"🎀",name:"蝴蝶結"},
  {id:"glasses",emoji:"👓",name:"書呆眼鏡"},
  {id:"scarf",emoji:"🧣",name:"暖暖圍巾"},
  {id:"star",emoji:"⭐",name:"幸運星"},
  {id:"flower",emoji:"🌸",name:"小花"},
  {id:"book",emoji:"📖",name:"小書本"}
];
/* ===== 進化外觀 =====
   想用自己的進化圖：在 assets/pets/ 放「寵物id_stage2.png」「寵物id_stage3.png」即可取代內建外觀 */
const PET_STAGE_ART={}; // id → {2:網址, 3:網址}
const PET_FORMS={cat:["🐱","😼","🦁"],dog:["🐶","🐶","🐺"]}; // 只用正面圖示，配飾才能對準
/* 配飾定位點（佔圖示框的百分比）：ht 頭頂、ey 眼睛、nk 脖子、hw 頭寬倍率 */
const ANCHOR_EMOJI={ht:25,ey:47,nk:75,hw:1};
const ANCHOR_BY_EMOJI={"🐸":{ht:28,ey:36},"🦉":{ey:39},"🐥":{ey:39},"🐰":{ey:52,nk:77}};
const ANCHOR_IMAGE={ht:14,ey:47,nk:80,hw:1.15};
const ANCHOR_PET={hefeng704:{ht:13,ey:56,nk:87,hw:1.3}};
const petAnchor=(p,stage,isImage)=>isImage?{...ANCHOR_IMAGE,...ANCHOR_PET[p.id]}:{...ANCHOR_EMOJI,...ANCHOR_BY_EMOJI[petForm(p,stage)]};
const EVO_COLOR={fire:["#ef6a3a","#ffd166"],water:["#3a9be8","#bfe9ff"],grass:["#4caf6a","#d6f5a8"]};
const petStageOf=id=>{const lv=progress?.petRoom?.stats?.[id]?.lv||1;return lv>=20?3:lv>=10?2:1};
const petForm=(p,stage)=>PET_FORMS[p.id]?.[stage-1]||p.emoji;
function evoSVG(type,stage,layer){
 const [c,l]=EVO_COLOR[type];
 let g="";
 if(layer==="back"){
  g+=`<circle cx="50" cy="52" r="${stage===3?48:40}" fill="${c}" opacity=".22"/>`;
  if(stage===3)g+=`<circle cx="50" cy="52" r="53" fill="none" stroke="#e8b64d" stroke-width="3" stroke-dasharray="3 9"/>`;
  const wing={ // 火焰翼／水鰭翼／葉片翼
   fire:"M30 60C10 60 0 46-2 26C8 36 12 36 15 34C8 24 10 14 14 6C18 22 30 26 34 44Z",
   water:"M32 62C14 70-4 58-4 34C4 42 8 40 10 36C10 46 16 46 19 42C19 52 26 50 34 46Z",
   grass:"M34 60C10 66-6 48 0 16C24 20 40 36 34 60Z"}[type];
  const k=stage===3?1.18:.82, one=`<path d="${wing}" fill="${c}" stroke="${l}" stroke-width="3" stroke-linejoin="round"/>`;
  const t=`translate(32 52) scale(${k}) translate(-32 -52)`;
  g+=`<g transform="${t}">${one}</g><g transform="translate(100 0) scale(-1 1)"><g transform="${t}">${one}</g></g>`;
 }else{
  g+=`<path d="M50 82 59 90 50 100 41 90Z" fill="${c}" stroke="#fff" stroke-width="3"/>`;
  if(stage===3){
   const star=(x,y,r)=>`<path d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z" fill="#ffd54a" stroke="#b9821f" stroke-width="1"/>`;
   g+=star(8,78,10)+star(93,70,8)+star(88,8,11);
  }
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -8 124 116" width="124" height="116">${g}</svg>`;
}
const evoLayer=(p,stage,layer)=>stage>1&&!PET_STAGE_ART[p.id]?.[stage]?evoSVG(monType(p.id),stage,layer).replace("<svg ",`<svg class="evo-layer evo-${layer}" aria-hidden="true" `):"";

/* ===== 寵物穿搭：每隻寵物各自記錄，分部位穿戴 ===== */
const WEAR_SLOTS=[["head","頭部",["cat_ears","angel_halo","maid_headband","devil_horns","hat","crown"]],["face","臉部",["glasses"]],["neck","身上",["scarf","book"]],["deco","裝飾",["bow","flower","star"]]];
const slotOf=acc=>WEAR_SLOTS.find(x=>x[2].includes(acc))?.[0]||"deco";
function wearOf(id){
 if(!progress||!id)return {};
 progress.petWear=progress.petWear||{};
 if(progress.activeAcc&&progress.activePet){ // 舊版單一配飾搬到目前的寵物
  (progress.petWear[progress.activePet]=progress.petWear[progress.activePet]||{})[slotOf(progress.activeAcc)]=progress.activeAcc;
  progress.activeAcc=null;
 }
 return progress.petWear[id]||{};
}
const isWearing=(acc,id=progress?.activePet)=>wearOf(id)[slotOf(acc)]===acc;
function toggleWear(acc,id=progress.activePet){
 if(!(progress.accessories||[]).includes(acc))return false;
 if(!id){toast("先選一隻寵物再穿搭");return false}
 const on=!isWearing(acc,id), w={...wearOf(id)};
 if(on)w[slotOf(acc)]=acc;else delete w[slotOf(acc)];
 progress.petWear[id]=w;save();petSfx("select");
 return true;
}
const wearHTML=wear=>WEAR_SLOTS.map(([slot])=>wear[slot]?avatarAccessoryHTML(wear[slot]):"").join("");

/* ===== 學生紙娃娃（原創 SVG 圖層） ===== */
const P=(d,f,extra="")=>`<path d="${d}" fill="${f}" ${extra}/>`;
const LINE=(d,c="#4a362c",w=3)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const hairShort="M58 82C46 18 154 18 142 82C132 66 126 58 118 52C102 66 76 66 64 62Z";
const DOLL_SLOTS=[
 ["skin","膚色",[["s1","白皙",0,"#ffe0c7"],["s2","自然",0,"#f3c39b"],["s3","小麥",0,"#c98f66"]]],
 ["hairColor","髮色",[["black","黑色",0,"#2f2a2e"],["brown","栗色",0,"#8a5533"],["gold","金色",2,"#e2b23f"],["pink","櫻花粉",3,"#e78aa6"],["blue","海藍",3,"#4a7fc4"]]],
 ["hair","髮型",[["short","短髮",0],["bob","妹妹頭",0],["long","長髮",0],["spiky","刺蝟頭",2],["pony","馬尾",2],["buns","丸子頭",3]]],
 ["face","表情",[["smile","微笑",0],["happy","開心",0],["wink","眨眼",1],["cool","墨鏡",4]]],
 ["top","上衣",[["tee","白色制服",0],["sport","運動服",2],["hoodie","連帽衫",3],["robe","儒生袍",6],["armor","騎士鎧甲",8]]],
 ["bottom","下身",[["navy","深藍長褲",0],["shorts","卡其短褲",1],["skirt","百褶裙",1],["jeans","牛仔褲",2]]],
 ["shoes","鞋子",[["black","黑皮鞋",0],["sneaker","紅球鞋",2],["boots","冒險靴",4]]],
 ["hat","帽子",[["none","不戴",0],["cap","棒球帽",2],["scholar","儒生帽",4],["wizard","魔法帽",5],["crown","皇冠",10]]],
 ["item","手持",[["none","空手",0],["scroll","竹簡",2],["lantern","燈籠",3],["brush","大毛筆",3],["sword","冒險之劍",6]]],
 ["bg","背景",[["sky","藍天",0],["temple","孔廟紅牆",4],["bamboo","竹林",4],["night","星空",6]]]
];
const DOLL_DEFAULT=Object.fromEntries(DOLL_SLOTS.map(([k,,list])=>[k,list[0][0]]));
const dollData=()=>{const d=progress.doll=progress.doll||{owned:[],wear:{}};d.owned=d.owned||[];d.wear={...DOLL_DEFAULT,...d.wear};return d};
const dollColor=(slot,id)=>(DOLL_SLOTS.find(x=>x[0]===slot)[2].find(x=>x[0]===id)||DOLL_SLOTS.find(x=>x[0]===slot)[2][0])[3];
function dollSVG(wear,viewBox="0 0 200 260",cls="doll"){
 const w={...DOLL_DEFAULT,...wear}, skin=dollColor("skin",w.skin), hc=dollColor("hairColor",w.hairColor);
 const rect=(x,y,wd,h,f,r=0)=>`<rect x="${x}" y="${y}" width="${wd}" height="${h}" rx="${r}" fill="${f}"/>`;
 const circ=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
 const bg={sky:rect(0,0,200,260,"#cfeaff")+circ(36,40,18,"#ffe27a")+rect(0,226,200,34,"#a8d98a"),
  temple:rect(0,0,200,260,"#c95b4e")+rect(0,0,200,26,"#5c2a1f")+rect(14,26,16,200,"#8e3328")+rect(170,26,16,200,"#8e3328")+rect(0,226,200,34,"#cbd5e1"),
  bamboo:rect(0,0,200,260,"#e3f1da")+[14,38,166,188].map(x=>rect(x-4,0,8,230,"#6fa45a")+[50,110,170].map(y=>rect(x-6,y,12,4,"#4c7d3c")).join("")).join("")+rect(0,226,200,34,"#c2a580"),
  night:rect(0,0,200,260,"#222f55")+[[24,30],[60,18],[170,44],[150,90],[30,110],[182,150]].map(([x,y])=>circ(x,y,2.5,"#fff")).join("")+circ(166,34,15,"#ffe8a3")+rect(0,226,200,34,"#3b4754")}[w.bg];
 const back={long:P("M58 70C40 110 48 160 56 172H144C152 160 160 110 142 70Z",hc),
  bob:P("M54 66C44 100 50 122 62 126H138C150 122 156 100 146 66Z",hc),
  pony:P("M136 56C176 58 178 116 158 150C160 116 150 92 134 84Z",hc),
  buns:circ(62,42,18,hc)+circ(138,42,18,hc)}[w.hair]||"";
 const legs=rect(80,180,16,52,skin)+rect(104,180,16,52,skin);
 const bottom={navy:P("M74 176H126L124 230H104L100 196L96 230H76Z","#2f4670"),
  shorts:P("M74 176H126L125 208H103L100 194L97 208H75Z","#b99a66"),
  skirt:P("M76 176H124L138 210H62Z","#7b4a78")+LINE("M88 180L82 208M100 180V208M112 180L118 208","#5d3459",2),
  jeans:P("M74 176H126L124 230H104L100 196L96 230H76Z","#5b86b8")+LINE("M84 182L86 226M116 182L114 226","#3f6794",1.5)}[w.bottom];
 const shoe=(x,f)=>w.shoes==="boots"?rect(x,212,22,26,f,6)+rect(x-1,212,24,6,"#d9a94f",2):rect(x-1,228,24,11,f,5)+(w.shoes==="sneaker"?rect(x-1,236,24,3,"#fff"):"");
 const shoeColor={black:"#2b2b33",sneaker:"#d9483b",boots:"#7a4a2a"}[w.shoes];
 const arms=c=>P("M76 126L54 170L66 176L84 146Z",c)+P("M124 126L146 170L134 176L116 146Z",c)+circ(59,176,8,skin)+circ(141,176,8,skin);
 const torso=c=>P("M76 122Q100 114 124 122L128 180H72Z",c);
 const top={tee:arms("#f4f6fb")+torso("#f4f6fb")+LINE("M88 121L100 136L112 121","#2f4670")+rect(108,142,10,10,"#2f4670",2),
  sport:arms("#2f8f6b")+torso("#2f8f6b")+LINE("M100 124V180","#fff")+LINE("M78 130L62 170M122 130L138 170","#fff",2),
  hoodie:P("M70 122Q100 156 130 122Q100 104 70 122Z","#d9772f")+arms("#f08c3a")+torso("#f08c3a")+LINE("M92 126V148M108 126V148","#fff",2)+rect(84,156,32,16,"#d9772f",6),
  robe:P("M76 126L42 178L68 182L86 144Z","#f1e6c8")+P("M124 126L158 178L132 182L114 144Z","#f1e6c8")+circ(56,180,8,skin)+circ(144,180,8,skin)+P("M76 122Q100 114 124 122L142 222H58Z","#f1e6c8")+LINE("M82 120L118 162M118 120L104 138","#2d5b88",7)+rect(72,166,56,10,"#2d5b88"),
  armor:arms("#8d9aab")+torso("#b9c4d3")+circ(76,126,12,"#8d9aab")+circ(124,126,12,"#8d9aab")+P("M100 134L114 142L110 162L100 170L90 162L86 142Z","#d9a94f")+rect(72,170,56,9,"#5b6475")}[w.top];
 const head=rect(92,108,16,16,skin)+circ(58,82,8,skin)+circ(142,82,8,skin)+`<ellipse cx="100" cy="78" rx="42" ry="40" fill="${skin}"/>`;
 const eye=x=>circ(x,82,5,"#2f2420")+circ(x+1.5,80,1.6,"#fff");
 const blush=`<ellipse cx="74" cy="95" rx="7" ry="4" fill="#f4909a" opacity=".55"/><ellipse cx="126" cy="95" rx="7" ry="4" fill="#f4909a" opacity=".55"/>`;
 const face=blush+({smile:eye(84)+eye(116)+LINE("M90 98Q100 106 110 98"),
  happy:LINE("M78 84Q84 76 90 84M110 84Q116 76 122 84")+P("M88 96Q100 118 112 96Z","#a8453f"),
  wink:eye(84)+LINE("M110 82Q116 77 122 82")+LINE("M90 97Q100 108 112 95"),
  cool:rect(70,74,26,16,"#20222b",6)+rect(104,74,26,16,"#20222b",6)+LINE("M94 79H106","#20222b")+LINE("M91 99Q102 104 112 96")}[w.face]);
 const front={short:P(hairShort,hc),bob:P("M58 84C44 18 156 18 142 84L138 66Q100 56 62 66Z",hc),
  long:P("M58 90C44 16 156 16 142 90C138 66 120 50 104 46C96 62 74 68 62 68Z",hc),
  spiky:P("M56 82L50 52L68 56L68 30L86 46L100 20L114 46L134 30L132 56L152 52L144 82L130 60L116 66L104 54L90 68L78 58L66 70Z",hc),
  pony:P(hairShort,hc)+circ(139,58,8,"#d9483b"),buns:P(hairShort,hc)}[w.hair==="spiky"&&w.hat!=="none"?"short":w.hair];
 const hat={none:"",cap:P("M62 56C62 18 138 18 138 56Z","#2f6fb0")+P("M104 50H164Q160 64 104 58Z","#245a91")+circ(100,28,5,"#245a91"),
  scholar:rect(70,28,60,28,"#2b2b33",6)+rect(62,50,76,10,"#3d3d48",4)+LINE("M130 34Q156 46 150 74","#2b2b33",6)+circ(100,42,5,"#d9a94f"),
  wizard:P("M66 56L108-2L134 56Z","#5a3fa0")+`<ellipse cx="100" cy="56" rx="54" ry="9" fill="#47307f"/>`+circ(104,30,5,"#ffd54a")+circ(92,44,3,"#ffd54a"),
  crown:P("M68 52L62 20L84 36L100 12L116 36L138 20L132 52Z","#f6c84d",'stroke="#b9821f" stroke-width="3" stroke-linejoin="round"')+circ(100,40,5,"#d9483b")}[w.hat];
 const item={none:"",scroll:[0,1,2,3].map(i=>rect(136+i*7,150,6,44,"#d9b36c",2)).join("")+LINE("M134 160H164M134 184H164","#8c2f39",2),
  lantern:LINE("M141 176V188","#3a2414")+`<ellipse cx="141" cy="204" rx="17" ry="18" fill="#d62828"/>`+rect(132,184,18,6,"#f6c84d")+rect(132,220,18,6,"#f6c84d")+LINE("M141 226V238","#f6c84d",4),
  brush:LINE("M126 214L164 118","#8a5533",7)+P("M131 208Q112 226 114 244Q134 238 137 218Z","#2b2b33"),
  sword:P("M143 170L164 92L174 80L174 96L153 173Z","#d5deea",'stroke="#7b879a" stroke-width="2"')+LINE("M132 166L164 176","#d9a94f",7)+LINE("M144 176L139 192","#7a4a2a",7)}[w.item];
 const hands=w.item==="none"?"":w.top==="robe"?circ(144,180,8,skin):circ(141,176,8,skin);
 return `<svg class="${cls}" viewBox="${viewBox}" role="img" aria-label="我的角色">${bg}${back}${legs}${bottom}${shoe(77,shoeColor)}${shoe(101,shoeColor)}${top}${head}${face}${front}${hat}${item}${hands}</svg>`;
}

let dollTab="me", dollFromRoom=false;
function openDoll(tab="me",fromRoom=false){
 if(!progress){toast("請先登入冒險島！");return}
 dollFromRoom=fromRoom;dollTab=tab;ensurePetRoomData();wearOf(progress.activePet);
 renderDoll();show("otherView");
}
function renderDoll(){
 const mine=dollTab==="me", view=$("otherView");
 let body="";
 if(mine){
  const d=dollData();
  body=`<div class="doll-stage">${dollSVG(d.wear)}</div>`+DOLL_SLOTS.map(([slot,label,list])=>`<div class="doll-slot"><b>${label}</b><div class="doll-items">${list.map(([id,name,cost])=>{
   const have=!cost||d.owned.includes(slot+":"+id), on=d.wear[slot]===id;
   return `<button type="button" class="pr-pet-chip ${on?"active":""}" aria-pressed="${on}" data-slot="${slot}" data-id="${id}">${name}${have?"":` 🔒${cost}★`}</button>`}).join("")}</div></div>`).join("");
 }else if(!progress.activePet){
  body='<p class="muted">還沒有寵物，先通關並挑戰加碼遊戲吧！</p>';
 }else{
  const p=monInfo(progress.activePet), owned=progress.accessories||[];
  body=`<div class="doll-stage pet">${petIconHTML(p)}<b>${p.name}　${monStageName(statOf(p.id).lv)}</b></div>
   <div class="doll-slot"><b>寵物</b><div class="doll-items">${progress.pets.map(id=>`<button type="button" class="pr-pet-chip ${id===p.id?"active":""}" data-pet="${id}">${monInfo(id).name}</button>`).join("")}</div></div>`
   +WEAR_SLOTS.map(([,label,ids])=>`<div class="doll-slot"><b>${label}</b><div class="doll-items">${ids.map(id=>{const a=ACC_CATALOG.find(x=>x.id===id),have=owned.includes(id),on=isWearing(id);
    return `<button type="button" class="pr-pet-chip ${on?"active":""}" aria-pressed="${on}" data-acc="${id}" ${have?"":"disabled"}>${a.emoji} ${a.name}${have?"":" 🔒"} <small class="fx-tag">${fxText(ACC_FX[id])}</small></button>`}).join("")}</div></div>`).join("")
   +'<p class="muted">🔒 的配飾可在闖關和加碼遊戲掉落取得。</p>';
 }
 view.innerHTML=`<h2>👕 紙娃娃換裝</h2><p class="muted">可用星星：<b>${starText()}</b> ★</p>
  <div class="pr-tabs"><button type="button" class="pr-tab ${mine?"active":""}" data-tab="me">我的角色</button><button type="button" class="pr-tab ${mine?"":"active"}" data-tab="pet">寵物穿搭</button></div>${body}
  <div class="actions" style="justify-content:center;margin-top:12px"><button type="button" class="secondary" onclick="${dollFromRoom?"openPetRoom()":"backHome()"}">返回</button></div>`;
 view.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{dollTab=b.dataset.tab;renderDoll()});
 view.querySelectorAll("[data-slot]").forEach(b=>b.onclick=()=>pickDoll(b.dataset.slot,b.dataset.id));
 view.querySelectorAll("[data-pet]").forEach(b=>b.onclick=()=>{progress.activePet=b.dataset.pet;ensurePetRoomData();save();petSfx("select");renderDoll()});
 view.querySelectorAll("[data-acc]").forEach(b=>b.onclick=()=>{if(toggleWear(b.dataset.acc))renderDoll()});
}
function pickDoll(slot,id){
 const d=dollData(), item=DOLL_SLOTS.find(x=>x[0]===slot)[2].find(x=>x[0]===id), key=slot+":"+id, cost=item[2];
 if(cost&&!d.owned.includes(key)){
  if(starBalance()<cost){toast(`需要 ${cost} 顆可用星星，先去闖關吧！`);return}
  if(!confirm(`用 ${cost} ★ 解鎖「${item[1]}」？`))return;
  if(!isDev())progress.petRoom.spentStars+=cost;
  d.owned.push(key);petSfx("coin");
 }else petSfx("select");
 d.wear[slot]=id;save();renderDoll();
}
