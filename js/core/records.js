/* ===== Zombie / records / leaderboard (preserved) ===== */
function zombiePending(){
  let keys=Object.keys(progress.wrong||{}).filter(k=>progress.wrong[k].need>0);
  if(keys.length) return keys.map(k=>({k:+k,need:progress.wrong[k].need,src:"active"}));
  let ever=Object.keys(progress.everWrong||{});
  return ever.filter(k=>WORDS[+k]).map(k=>({k:+k,need:1,src:"history"}));
}
var zq=null, zTimer=null;
function openZombie(){
 if(!progress){toast("請先登入冒險島！");return}
 clearTimeout(zTimer);
 const pending=zombiePending().filter(p=>WORDS[p.k]);
 zq={history:!!pending.length&&pending[0].src==="history",queue:shuffle(pending.map(p=>p.k))};
 zombieQuiz();
}
function zombieQuiz(){
 if(!zq.queue.length){
  const again=zombiePending().length>0;
  $("otherView").innerHTML=`<div class="zombie-card"><h2>${zq.history?"🎉 本輪複習完成！":"🎉 殭屍谷清空！"}</h2><p>${again?"想再練習曾經答錯的單字嗎？":"目前沒有待複習錯題。"}</p><div class="actions" style="justify-content:center">${again?'<button class="gold" id="zAgain">再練一輪</button>':""}<button class="secondary" onclick="backHome()">返回地圖</button></div></div>`;
  if(again) $("zAgain").onclick=openZombie;
  show("otherView");return;
 }
 const k=zq.queue.shift(), w=WORDS[k], need=(progress.wrong[k]&&progress.wrong[k].need)||1;
 const opts=shuffle([w.en,...pickEnglishOther(w.en,3,w)]);
 $("otherView").innerHTML=`<div class="zombie-card">
  <span class="z-need">還需答對 ${need} 次 · 之後還有 ${zq.queue.length} 字</span>
  <h2>🧟 ${w.zh}</h2>
  <p class="z-progress">${zq.history?"（曾錯過的單字複習）":(isQuiz()?"選出正確答案":"選出正確英文")}</p>
  <div class="options">${opts.map(()=>`<button type="button" class="option"></button>`).join("")}</div>
  <div class="z-feedback" id="zfeedback"></div>
  <div class="actions" style="justify-content:center;margin-top:14px"><button class="secondary" onclick="backHome()">返回地圖</button></div>
 </div>`;
 $("otherView").querySelectorAll("button.option").forEach((b,i)=>{b.textContent=opts[i];b.dataset.ok=opts[i]===w.en?1:0;b.onclick=()=>zombieAnswer(k,opts[i])});
 show("otherView");
 const box=$("otherView").querySelector(".options");
 startAnswerTimer(box,answerSeconds(w.zh+opts.join("")),()=>zombieAnswer(k,null));
 tryHint(progress.activePet,box);
}
function zombieAnswer(k,x){
 stopAnswerTimer();
 const w=WORDS[k], ok=x===w.en;
 $("otherView").querySelectorAll("button.option").forEach(b=>b.disabled=true);
 if(!progress.wrong[k]) progress.wrong[k]={need:1};
 if(ok){
  progress.wrong[k].need=Math.max(0,(progress.wrong[k].need||1)-1);
  if(progress.wrong[k].need<=0) delete progress.wrong[k];
  $("zfeedback").innerHTML=`<span style="color:#7dcea0;font-size:18px">✓ 答對！${w.en}</span>`;
  playBonusFX(10,false);
 }else{
  progress.wrong[k].need=2;
  if(!progress.everWrong)progress.everWrong={};
  progress.everWrong[k]=true;
  $("zfeedback").innerHTML=`<span style="color:#ff8a8a">${x===null?"⏰ 時間到！":"✗ 再加油！"}正確是 ${w.en}</span>`;
  speak(w.en);
 }
 if(progress.wrong[k]) zq.queue.push(k); // 還沒消滅，排到最後再考
 save();
 zTimer=setTimeout(zombieQuiz, ok?900:1300);
}
function showMyRecord(){
 let c=progress.cleared||{};
 $("otherView").innerHTML=`<h2>📖 我的冒險紀錄</h2><p>主線分數：<b>${progress.main}</b>　加碼分數：<b>${progress.bonus}</b></p><p>可用星星：${starText()} ★　累積星星：${progress.stars} ★　最高連擊：${progress.bestCombo}</p><table class="table"><tr><th>關卡</th><th>狀態</th><th>星等</th></tr>${LEVELS.map((x,i)=>`<tr><td>第 ${i+1} 關｜${x}</td><td>${c[i+1]?"已完成":"尚未完成"}</td><td>${c[i+1]?"★".repeat(c[i+1]):"—"}</td></tr>`).join("")}</table><button class="secondary" onclick="backHome()">返回地圖</button>`;
 show("otherView");
}
function showLeaderboard(){
 let a=loadPlayers().filter(x=>!x.dev).sort((x,y)=>(y.data?.main||0)-(x.data?.main||0));
 const medals=["🥇","🥈","🥉"];
 const top=a.slice(0,3);
 const podiumHtml = top.length?`<div class="lb-podium">${top.map((x,i)=>{
   const cls=i===0?"gold":i===1?"silver":"bronze";
   const label=i===0?"1st":i===1?"2nd":"3rd";
   return `<div class="lb-seat ${cls}"><div class="rank">${medals[i]} ${label}</div><div class="name">${x.n}</div><div class="score">${x.data?.main||0} 分</div><div style="font-size:11px;opacity:.85;margin-top:4px">${x.c}／${x.s}號</div></div>`;
 }).join("")}</div>`:`<p class="muted">尚無玩家資料</p>`;
 const myKey=player?`${player.c}|${player.s}|${player.n}`:"";
 $("otherView").innerHTML=`<div class="lb-wrap">
  <div class="lb-title">🏆 英雄排行榜</div>
  <p class="muted">本機紀錄 · 正式跨裝置榜需連接 Google Sheets</p>
  ${podiumHtml}
  <table class="lb-table table"><tr><th>名次</th><th>班級／座號</th><th>暱稱</th><th>主線分</th><th>累積星星</th></tr>
  ${a.map((x,i)=>{
    const isMe=player&&x.c===player.c&&x.s===player.s&&x.n===player.n;
    const med=i<3?`<span class="medal">${medals[i]}</span>`:(i+1);
    return `<tr class="${isMe?"me":""}"><td>${med}</td><td>${x.c}／${x.s}</td><td>${x.n}${isMe?" · 你":""}</td><td><b>${x.data?.main||0}</b></td><td>${x.data?.stars||0} ★</td></tr>`;
  }).join("")}
  </table>
  <div class="actions" style="justify-content:center;margin-top:16px"><button class="secondary" onclick="backHome()">返回地圖</button></div>
 </div>`;
 show("otherView");
}
function syncScore(){
 if(!window.GSHEET_URL||isDev())return;
 fetch(window.GSHEET_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"save",subject:SUBJECT.id,classCode:player.c,seat:player.s,nickname:player.n,pin:player.pin,main:progress.main,bonus:progress.bonus,stars:progress.stars,bestCombo:progress.bestCombo,cleared:progress.cleared,wrong:progress.wrong})}).then(()=>$("syncState").textContent="已送出成績同步請求。").catch(()=>$("syncState").textContent="同步失敗，成績仍保存在本機。");
}


