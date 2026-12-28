/* ===== 寵物能力值：初始值＋成長值（由 pet_stats.xlsx 更新） ===== */
const PET_SUBJECTS = [ // [科目 id, 科目名, 能力名]
  ["english","英文","攻擊"],["social","社會","防禦"],["chinese","國文","HP"],["math","數學","暴擊"],["science","自然","邀請"]];
const STAT_MAX = 60;
let PET_STATS = {}; // id → { base:{}, growth:{} }，Excel 覆蓋內建值
const STAT_DEFAULT = { fire:[[12,4,6,10,6],[3,1,2,3,2]], water:[[6,12,8,6,6],[1,3,3,2,2]], grass:[[6,8,12,4,10],[2,2,3,1,3]] };
function petBase(id){
  const d=STAT_DEFAULT[monType(id)], x=PET_STATS[id]||{}, base={}, growth={};
  PET_SUBJECTS.forEach(([k],i)=>{ base[k]=x.base?.[k]??d[0][i]; growth[k]=x.growth?.[k]??d[1][i]; });
  return {base,growth};
}
const petIdOf = st => Object.keys(progress.petRoom.stats).find(id=>progress.petRoom.stats[id]===st);
function petStat(id,k){
  const v=petBase(id).base[k]+(progress.petRoom.stats[id]?.grow?.[k]||0);
  return Math.max(0,Math.min(STAT_MAX,v));
}
/* 記錄出戰寵物陪你答對的科目，影響下次升級的成長方向 */
function petTrain(id=progress?.activePet){
  const st=progress?.petRoom?.stats?.[id];
  if(!st)return;
  st.train=st.train||{};
  st.train[SUBJECT.id]=(st.train[SUBJECT.id]||0)+1;
}
/* 升一級：隨機成長＋培養方向加成；偏科或疏於照顧可能下降 */
function petGrow(id,st){
  const {base,growth}=petBase(id), train=st.train||{};
  const total=PET_SUBJECTS.reduce((n,[k])=>n+(train[k]||0),0);
  const neglected=st.hunger<35||st.happy<50||st.clean<30;
  st.grow=st.grow||{}; st.lastGrow={};
  PET_SUBJECTS.forEach(([k])=>{
    const share=total?(train[k]||0)/total:0;
    let d=Math.floor(Math.random()*(growth[k]+1));
    if(total&&!share&&Math.random()<0.35)d=-1;
    else d+=Math.round(share*3);
    d+=aptBonus(st,k);
    if(neglected)d-=Math.random()<0.5?1:2;
    const old=st.grow[k]||0, now=Math.max(-base[k],Math.min(STAT_MAX-base[k],old+d));
    st.grow[k]=now; st.lastGrow[k]=now-old;
  });
  st.train={};
}
/* pet_stats.xlsx 沒填到的能力（新寵物、改名寵物、空白格）用預設值 */
const PET_DEF_COLOR = "#8e5bd0";
const isDefaultStat = (id,k) => PET_STATS[id]?.base?.[k]==null || PET_STATS[id]?.growth?.[k]==null;
/* 雷達圖：虛線＝初始值，色塊＝目前值；紫色＝預設值 */
function petRadar(id){
  const base=petBase(id).base, max=Math.max(30,...PET_SUBJECTS.map(([k])=>Math.max(base[k],petStat(id,k))));
  const pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/PET_SUBJECTS.length;return `${(100+Math.cos(a)*r).toFixed(1)},${(90+Math.sin(a)*r).toFixed(1)}`};
  const poly=(f,attr)=>`<polygon points="${PET_SUBJECTS.map(([k],i)=>pt(i,f(k)*58)).join(" ")}" ${attr}/>`;
  const last=progress.petRoom.stats[id]?.lastGrow||{};
  const defs=PET_SUBJECTS.filter(([k])=>isDefaultStat(id,k)).length, all=defs===PET_SUBJECTS.length;
  const mark=k=>isDefaultStat(id,k)?PET_DEF_COLOR:"currentColor";
  return `<svg viewBox="0 0 200 172" role="img" aria-label="能力值雷達圖" style="width:100%;max-width:220px">
    ${[1/3,2/3,1].map(r=>poly(()=>r,'fill="none" stroke="currentColor" opacity=".2"')).join("")}
    ${poly(k=>petStat(id,k)/max,`fill="${all?PET_DEF_COLOR:"#e8b64d"}" fill-opacity=".45" stroke="${all?PET_DEF_COLOR:"#b9821f"}" stroke-width="2"`)}
    ${poly(k=>base[k]/max,`fill="none" stroke="${all?PET_DEF_COLOR:"#2d5b88"}" stroke-width="1.5" stroke-dasharray="4 3"`)}
    ${PET_SUBJECTS.map(([k,n],i)=>{const [x,y]=pt(i,73).split(",");return `<text x="${x}" y="${y}" text-anchor="middle" font-size="11" fill="${mark(k)}">${n}${petStat(id,k)}</text>`}).join("")}
  </svg>${defs?`<small style="display:block;color:${PET_DEF_COLOR};font-weight:700">● ${all?"預設能力值":"紫字為預設值"}</small>`:""}<small style="display:block">${PET_SUBJECTS.map(([k,n,a])=>`<span style="color:${mark(k)}">${n}${a} +${petStat(id,k)}%${last[k]?`（${last[k]>0?"▲":"▼"}${Math.abs(last[k])}）`:""}</span>`).join("<br>")}</small>`;
}
async function loadPetStats(){
  try{
    const res=await fetch("data/pet_stats.xlsx",{cache:"no-store"});
    if(!res.ok)return;
    const buf=await res.arrayBuffer();
    if(!window.XLSX)await new Promise((ok,no)=>{const t=document.createElement("script");t.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";t.onload=ok;t.onerror=no;document.head.append(t)});
    const wb=XLSX.read(buf,{type:"array"});
    const out={};
    XLSX.utils.sheet_to_json(wb.Sheets["寵物能力"]||wb.Sheets[wb.SheetNames[0]]).forEach(row=>{
      const id=String(row.id||"").trim(); if(!id)return;
      const read=(prefix,max)=>Object.fromEntries(PET_SUBJECTS.map(([k,n])=>{const raw=row[prefix+n], v=Number(raw);return [k,raw===""||raw==null||!Number.isFinite(v)?undefined:Math.max(0,Math.min(max,Math.round(v)))]}));
      out[id]={base:read("初始_",STAT_MAX),growth:read("成長_",10),rare:String(row["稀有"]??"").trim()===""?undefined:/^(1|y|yes|true|是|v|稀有)$/i.test(String(row["稀有"]).trim())};
    });
    PET_STATS=out;
    if(progress)renderStats();
  }catch(e){console.warn("pet_stats.xlsx 讀取失敗，使用內建能力值：",e)}
}
loadPetStats();

