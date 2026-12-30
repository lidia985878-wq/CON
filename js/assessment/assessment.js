/* 學力測驗（影響升級成長）＋ 特質測驗（影響對戰）。設定都在這裡 */
const APT_SUBJECTS=["english","social","chinese","math","science"];
const weekKey=()=>{const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7);return d.toLocaleDateString("sv")};
/* 四個向度：[代號, 特質名, 對戰效果] */
const TRAITS=[[["E","氣勢","傷害提高"],["I","沉著","受傷減少"]],[["S","專注","偶爾追加重擊"],["N","靈感","前期傷害提高"]],[["T","策略","對手血量過半時傷害提高"],["F","羈絆","自己血量過半以下時傷害提高"]],[["J","紀律","受傷減少"],["P","應變","傷害浮動偏高"]]];
/* 每向度 3 題：[題目, 前者選項, 後者選項] */
const MBTI_Q=[
 [["下課時你通常","找人聊天","自己休息一下"],["分組時你","先開口討論","先想好再說"],["假日充電方式","跟朋友出去","在家做喜歡的事"]],
 [["學新東西時先看","實際例子","整體概念"],["你比較相信","親身經驗","直覺靈感"],["描述一件事時","講細節","講聯想"]],
 [["做決定時看重","合不合理","大家的感受"],["朋友煩惱時","幫忙分析","先陪伴安慰"],["比賽規則有爭議","照規則判","看情況體諒"]],
 [["寫作業習慣","先排計畫","有靈感再做"],["出門旅行","行程排好","走到哪玩到哪"],["書桌通常","固定歸位","亂中有序"]]];
const traitLv=c=>progress?.trait?.[c]||0;
/* lv＝特質等級表；enemy、self＝對方與自己的剩餘 HP 比例。玩家與野生寵物共用 */
function traitMul(lv,enemy,self){
  const n=c=>lv?.[c]||0;
  let m=1+.02*n("E");
  if(Math.random()<.04*n("S"))m*=1.3;
  if(enemy>.7)m*=1+.02*n("N");
  if(enemy>.5)m*=1+.02*n("T");
  if(self<.5)m*=1+.03*n("F");
  return m*(1+(Math.random()*.05-.01)*n("P"));
}
const traitAtk=(me,b)=>traitMul(progress?.trait,b.foeHp/b.foeMax,(me.hp??me.max)/me.max);
const traitDef=()=>1-.02*(traitLv("I")+traitLv("J"));
/* 答對率 80% 以上 +2、50% 以上 +1；只套用在自己的寵物，野生寵物不受影響 */
function aptBonus(st,k){
  if(!petIdOf(st))return 0;
  const r=progress.aptitude?.rate?.[k]??0;
  return r>=.8?2:r>=.5?1:0;
}
function quizDialog(title,qs,done){
  const d=document.createElement("dialog");d.className="panel";d.style.cssText="width:min(92vw,460px)";
  document.body.append(d);let i=0;const picks=[];
  const el=(t,x)=>{const e=document.createElement(t);e.textContent=x;d.append(e);return e};
  const show=()=>{d.innerHTML="";el("h2",`${title} ${i+1}/${qs.length}`);el("p",qs[i].q);
    qs[i].opts.forEach(o=>{const btn=el("button",o.t);btn.className="secondary";btn.style.cssText="display:block;width:100%;margin:6px 0";btn.onclick=()=>{picks.push(o.v);++i<qs.length?show():finish()}});
    el("button","先不測了").onclick=()=>d.remove()};
  const finish=()=>{const msg=done(picks);save();renderAssessCard();d.innerHTML="";el("h2","測驗完成");el("p",msg);el("button","回到遊戲").onclick=()=>d.remove()};
  show();d.showModal();
}
const tested=key=>!isDev()&&progress[key]?.week===weekKey();
function csvRows(t){const R=[[""]];let q=false;t=t.replace(/^\uFEFF/,"").trim();for(let i=0;i<t.length;i++){const c=t[i],r=R[R.length-1];if(c==='"'){if(q&&t[i+1]==='"'){r[r.length-1]+=c;i++}else q=!q}else if(!q&&c===",")r.push("");else if(!q&&c==="\n")R.push([""]);else if(c!=="\r")r[r.length-1]+=c}return R}
const mix=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
async function openAptitude(){
  if(!player)return;
  if(tested("aptitude"))return toast("本週已測過學力，下週一再來！");
  let qs=[];
  try{for(const s of APT_SUBJECTS){
    const res=await fetch(`subjects/${s}/aptitude.csv`,{cache:"no-store"});if(!res.ok)throw 0;
    const rows=csvRows(await res.text()).slice(1);
    mix(rows).slice(0,3).forEach(([q,a,...x])=>qs.push({q,opts:mix([{t:a,v:[s,1]},...x.map(t=>({t,v:[s,0]}))])}));
  }}catch(e){return toast("學力題庫讀取失敗，請稍後再試")}
  quizDialog("學力測驗",qs,p=>{
    const rate=Object.fromEntries(APT_SUBJECTS.map(s=>{const a=p.filter(v=>v[0]===s);return [s,a.filter(v=>v[1]).length/(a.length||1)]}));
    progress.aptitude={week:weekKey(),rate};
    return `答對 ${p.filter(v=>v[1]).length}/${p.length} 題。表現好的科目，寵物升級時對應能力成長更多。`;
  });
}
function openMbti(){
  if(!player)return;
  if(tested("trait"))return toast("本週已測過特質，下週一再來！");
  const qs=MBTI_Q.flatMap((g,x)=>g.map(([q,a,b])=>({q,opts:[{t:a,v:TRAITS[x][0][0]},{t:b,v:TRAITS[x][1][0]}]})));
  quizDialog("特質測驗",qs,p=>{
    const t={week:weekKey(),type:""};
    TRAITS.forEach(([a,b])=>{const n=p.filter(v=>v===a[0]).length,c=n>=2?a[0]:b[0];t.type+=c;t[c]=Math.max(n,3-n)});
    progress.trait=t;return `你的類型傾向是 ${t.type}。${traitText()}`;
  });
}
const traitText=()=>TRAITS.flat().filter(([c])=>traitLv(c)).map(([c,n,fx])=>`${n} ${traitLv(c)}（${fx}）`).join("、");
/* 寵物房間的能力圖下方顯示特質 */
addEventListener("DOMContentLoaded",()=>{const base=petRadar;petRadar=id=>base(id)+`<small style="display:block">特質：${traitText()||"尚未測驗"}</small>`});

/* 玩家主頁：顯示學力、特質測驗結果 */
const APT_NAMES={english:"英文",social:"社會",chinese:"國文",math:"數學",science:"自然"};
function renderAssessCard(){
  const hub=document.getElementById("subjectCards")?.closest(".panel");
  if(!hub||!progress)return;
  let box=document.getElementById("assessCard");
  if(!box){box=document.createElement("div");box.id="assessCard";box.className="panel";hub.before(box)}
  const a=progress.aptitude,t=progress.trait;
  const when=r=>r.week===weekKey()?"本週已測":`${r.week} 那週的結果，本週可重測`;
  const btn=(fn,text)=>`<button class="secondary" onclick="${fn}()">${text}</button>`;
  const apt=a?.rate?APT_SUBJECTS.map(k=>{const r=a.rate[k]??0,plus=r>=.8?2:r>=.5?1:0;
      return `<div style="display:flex;align-items:center;gap:8px;margin:4px 0"><span>${APT_NAMES[k]}</span><progress max="1" value="${r}" style="flex:1;min-width:0"></progress><span>${Math.round(r*100)}%${plus?`（成長 +${plus}）`:""}</span></div>`}).join("")+`<small>${when(a)}</small>`
    :"<p>尚未測驗。完成後，表現好的科目會讓寵物升級時成長更多。</p>";
  const trait=t?.type?`<p style="font-size:1.8em;font-weight:800;margin:4px 0">${t.type}</p>`+TRAITS.flat().filter(([c])=>traitLv(c)).map(([c,n,fx])=>`<div><b>${n} Lv.${traitLv(c)}</b>：${fx}</div>`).join("")+`<small>${when(t)}</small>`
    :"<p>尚未測驗。完成後會獲得寵物對戰加成。</p>";
  box.innerHTML=`<h2>我的測驗結果</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:20px">
    <section><h3>📝 學力</h3>${apt}<div>${btn("openAptitude","學力測驗")}</div></section>
    <section><h3>🧭 特質</h3>${trait}<div>${btn("openMbti","特質測驗")}</div></section></div>`;
}
