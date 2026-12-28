/* ===== 隊伍編輯 =====
   progress.petTeam 有值＝手動編隊（第一位是隊長）；沒有值＝自動編隊（出戰寵物＋兩位後援） */
const TEAM_SIZE = 3;

function autoTeamIds() {
  const lead = progress.activePet;
  const others = progress.pets.filter(id => id !== lead && statOf(id).hunger > 0).sort((a, b) => statOf(b).lv - statOf(a).lv);
  const team = [lead];
  others.forEach(id => { if (team.length < TEAM_SIZE && !team.some(x => monType(x) === monType(id))) team.push(id); });
  others.forEach(id => { if (team.length < TEAM_SIZE && !team.includes(id)) team.push(id); });
  return team.filter(Boolean);
}
function savedTeamIds() {
  return [...new Set(progress.petTeam || [])].filter(id => progress.pets.includes(id)).slice(0, TEAM_SIZE);
}
const teamIds = () => { const t = savedTeamIds(); return t.length ? t : autoTeamIds(); };
const battleTeamIds = () => teamIds().filter(id => isDev() || statOf(id).hunger > 0); // 餓到 0 的不出戰
/* 隊伍整體等級＝出戰成員平均（四捨五入），野生對手依此配置 */
const teamLevel = ids => ids.length ? Math.round(ids.reduce((n, id) => n + statOf(id).lv, 0) / ids.length) : 1;
const wildLvRange = lv => { const lo = Math.max(1, lv + WILD_LV_RANGE[0]); return [lo, Math.max(lo, lv + WILD_LV_RANGE[1])]; };

function setTeam(ids) {
  progress.petTeam = ids.slice(0, TEAM_SIZE);
  progress.activePet = progress.petTeam[0]; // 房間顯示隊長
  petSfx("select");
  save();
  renderTeam();
}

function openTeam() {
  if (!progress) { toast("請先登入冒險島！"); return; }
  if (!(progress.pets || []).length) { toast("還沒有寵物，先通關並挑戰加碼遊戲吧！"); return; }
  ensurePetRoomData();
  prDecay();
  renderTeam();
  show("otherView");
}

function teamCardHTML(id, extra) {
  const st = statOf(id), p = monInfo(id), type = monType(id);
  return `<div class="tm-card" data-type="${type}"><div class="face">${monFace(p, monStage(st.lv), wearOf(id))}</div>
    <b>${p.name}</b><span class="tm-title">${petTitle(id, monStage(st.lv))}</span><div class="tm-meta">Lv.${st.lv}｜${MON_TYPES[type]}｜HP ${monMaxHp(st)}</div>
    <div class="tm-fx">💗 ${bondOf(id)}（${bondName(bondOf(id))}）</div>
    ${st.hunger <= 0 ? '<div class="tm-warn">🍖 太餓了，這次不會出戰</div>' : ""}
    <div class="tm-fx">${fxText(gearOf(id))}</div>${extra}</div>`;
}

function renderTeam() {
  const manual = savedTeamIds().length > 0, ids = teamIds(), ready = battleTeamIds();
  const lv = teamLevel(ready), [lo, hi] = wildLvRange(lv);
  const beats = [...new Set(ready.map(id => MON_BEATS[monType(id)]))];
  const slots = Array.from({ length: TEAM_SIZE }, (_, i) => {
    const id = ids[i];
    if (!id) return `<div class="tm-card empty"><div class="face">＋</div><b>空位</b><div class="tm-meta">從下方名單加入</div></div>`;
    return teamCardHTML(id, `<div class="tm-actions">
      <button type="button" class="secondary" data-left="${i}" ${i ? "" : "disabled"} aria-label="往前移">◀</button>
      <button type="button" class="secondary" data-right="${i}" ${i < ids.length - 1 ? "" : "disabled"} aria-label="往後移">▶</button>
      <button type="button" class="secondary" data-remove="${i}" ${ids.length > 1 ? "" : "disabled"}>移出</button>
      <button type="button" class="gold" data-wear="${id}">👕 換裝</button>
      <button type="button" class="gold" data-skill="${id}">🌳 技能</button></div>`)
      .replace('<div class="face">', `<span class="tm-pos">${i ? "後援 " + i : "👑 隊長"}</span><div class="face">`);
  }).join("");
  const rest = progress.pets.filter(id => !ids.includes(id)).sort((a, b) => statOf(b).lv - statOf(a).lv);
  const full = ids.length >= TEAM_SIZE;
  $("otherView").innerHTML = `<h2>⚔️ 隊伍編輯</h2>
    <p class="muted">${manual ? "手動編隊中：對戰依下面的順序出場。" : "目前是自動編隊（房間裡的寵物當隊長）。調整任一位置就會改成手動編隊。"}</p>
    <div class="tm-summary"><span>隊伍等級<b>Lv.${lv}</b></span><span>野生對手<b>Lv.${lo}～${hi}</b></span>
      <span>可剋制<b>${beats.map(t => MON_TYPES[t]).join(" ") || "—"}</b></span></div>
    <div class="tm-slots">${slots}</div>
    <p class="tm-room">🏠 房間加成（全隊）：${fxText(sumFx(roomFx()))}</p>
    <h3>待命夥伴 ${rest.length}</h3>
    ${full && rest.length ? '<p class="muted">隊伍已滿：按「換入」後，選擇要替換的位置。</p>' : ""}
    <div class="tm-bench">${rest.map(id => teamCardHTML(id, full
      ? `<div class="tm-actions">${ids.map((_, i) => `<button type="button" class="secondary" data-put="${id}" data-at="${i}" hidden>換掉${i ? "後援 " + i : "隊長"}</button>`).join("")}<button type="button" data-pick>換入</button></div>`
      : `<div class="tm-actions"><button type="button" data-add="${id}">加入隊伍</button></div>`)).join("") || '<p class="muted">所有夥伴都在隊伍裡了。</p>'}</div>
    <div class="actions" style="justify-content:center;margin-top:12px">
      <button type="button" class="pink" onclick="startPetBattle()">🌿 帶這隊出發</button>
      <button type="button" class="secondary" data-auto ${manual ? "" : "disabled"}>恢復自動編隊</button>
      <button class="secondary" onclick="openPetRoom()">回寵物房間</button></div>`;
  const view = $("otherView"), on = (sel, fn) => view.querySelectorAll(sel).forEach(el => el.onclick = () => fn(el));
  const swap = (a, b) => { const t = [...ids]; [t[a], t[b]] = [t[b], t[a]]; setTeam(t); };
  on("[data-left]", el => swap(+el.dataset.left, +el.dataset.left - 1));
  on("[data-right]", el => swap(+el.dataset.right, +el.dataset.right + 1));
  on("[data-remove]", el => setTeam(ids.filter((_, i) => i !== +el.dataset.remove)));
  on("[data-add]", el => setTeam([...ids, el.dataset.add]));
  on("[data-pick]", el => { el.parentElement.querySelectorAll("[data-put]").forEach(b => b.hidden = false); el.hidden = true; });
  on("[data-put]", el => { const t = [...ids]; t[+el.dataset.at] = el.dataset.put; setTeam(t); });
  on("[data-wear]", el => { progress.activePet = el.dataset.wear; save(); openDoll("pet", true); });
  on("[data-skill]", el => openSkills(el.dataset.skill));
  on("[data-auto]", () => { delete progress.petTeam; petSfx("select"); save(); renderTeam(); });
}
