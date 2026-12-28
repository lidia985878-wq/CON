/* ===== 夥伴圖鑑 ===== */
let dexFilter = { own: "all", type: "all" };

function openPetDex() {
  ensurePetRoomData();
  progress.pets.forEach(id => {
    const st = statOf(id);
    if (st.lv > 1 && !st.grow) { for (let i = 1; i < st.lv; i++) petGrow(id, st); save(); }
  });
  renderDex();
  show("otherView");
}

const dexNo = i => "No." + String(i + 1).padStart(3, "0");

function renderDex() {
  const total = PET_CATALOG.length, got = PET_CATALOG.filter(p => progress.pets.includes(p.id)).length;
  const list = PET_CATALOG.map((p, i) => ({ p, i, own: progress.pets.includes(p.id), type: monType(p.id) }))
    .filter(x => (dexFilter.own === "all" || x.own === (dexFilter.own === "own")) && (dexFilter.type === "all" || x.type === dexFilter.type));
  const chip = (group, key, label) => `<button type="button" class="dx-chip" data-${group}="${key}" aria-pressed="${dexFilter[group] === key}">${label}</button>`;
  $("otherView").innerHTML = `<div class="dx-book">
    <header class="dx-head"><div><h2>📕 夥伴圖鑑</h2><p>點選卡片查看詳細資料</p></div>
      <div class="dx-count"><b>${got}</b><span>／${total}</span></div>
      <div class="dx-progress" role="progressbar" aria-label="收集進度" aria-valuenow="${got}" aria-valuemin="0" aria-valuemax="${total}"><i style="width:${total ? got / total * 100 : 0}%"></i></div></header>
    <div class="dx-filters">${chip("own", "all", "全部")}${chip("own", "own", "已相遇")}${chip("own", "none", "未相遇")}<span></span>
      ${chip("type", "all", "所有屬性")}${Object.entries(MON_TYPES).map(([k, v]) => chip("type", k, v)).join("")}</div>
    <div class="dx-grid">${list.map(({ p, i, own, type }) => {
      const lv = progress.petRoom.stats[p.id]?.lv || 1;
      return `<button type="button" class="dx-card ${own ? "" : "unknown"}" data-type="${type}" data-id="${i}" ${own ? "" : 'aria-label="尚未相遇的夥伴"'}>
        <span class="dx-no">${dexNo(i)}</span>${isRare(p.id) ? '<span class="dx-rare">★ 稀有</span>' : ""}
        <span class="dx-art">${monFace(p, own ? petStageOf(p.id) : 1, own ? wearOf(p.id) : {})}</span>
        <b>${own ? p.name : "？？？"}</b><span class="dx-type">${MON_TYPES[type]}</span>
        ${own ? `<span class="tm-title">${petTitle(p.id, petStageOf(p.id))}</span>` : ""}<small>${own ? `Lv.${lv}｜${monStageName(lv)}` : "尚未相遇"}</small></button>`;
    }).join("") || '<p class="muted">沒有符合條件的夥伴。</p>'}</div></div>
    <dialog class="dx-dialog"></dialog>
    <div class="actions" style="justify-content:center;margin-top:12px"><button class="secondary" onclick="openPetRoom()">回寵物房間</button></div>`;
  const view = $("otherView");
  view.querySelectorAll(".dx-chip").forEach(b => b.onclick = () => {
    Object.assign(dexFilter, b.dataset.own ? { own: b.dataset.own } : { type: b.dataset.type });
    petSfx("select"); renderDex();
  });
  view.querySelectorAll(".dx-card").forEach(b => b.onclick = () => showDexEntry(+b.dataset.id));
}

function showDexEntry(i) {
  const p = PET_CATALOG[i], own = progress.pets.includes(p.id), type = monType(p.id), box = $("otherView").querySelector(".dx-dialog");
  const st = own ? statOf(p.id) : null, strong = MON_BEATS[type], weak = Object.keys(MON_BEATS).find(k => MON_BEATS[k] === type);
  box.dataset.type = type;
  box.innerHTML = `<div class="dx-hero"><span class="dx-no">${dexNo(i)}</span>
      <div class="dx-art ${own ? "" : "unknown"}">${monFace(p, own ? petStageOf(p.id) : 1, own ? wearOf(p.id) : {})}</div>
      <h3>${own ? p.name : "？？？"}</h3><span class="dx-type">${MON_TYPES[type]}</span>${isRare(p.id) ? ' <span class="dx-rare">★ 稀有</span>' : ""}</div>
    <div class="dx-body"><p>剋制 ${MON_TYPES[strong]}　怕 ${MON_TYPES[weak]}　屬性技「${MON_SKILL[type]}」</p>
    ${own ? `<p>Lv.${st.lv} ${monStageName(st.lv)}｜HP ${monMaxHp(st)}｜💗 ${bondOf(p.id)}（${bondName(bondOf(p.id))}）<br><small>目前加成：${fxText(gearOf(p.id))}<br>已學技能：${learned(p.id).map(k => SKILLS[k].name).join("、") || "尚未學習"}</small></p>
      <h4>進化型態</h4><div class="dx-evo">${[1, 2, 3].map(n => `<figure class="${n > petStageOf(p.id) ? "locked" : ""}">${monFace(p, n)}<figcaption>${["幼年期", "成長期", "完全體"][n - 1]}<br>${n > petStageOf(p.id) ? "？？？" : petTitle(p.id, n)}</figcaption></figure>`).join("")}</div>
      <h4>能力值</h4><div class="dx-radar">${petRadar(p.id)}</div><p class="muted">虛線：初始能力｜色塊：目前能力；紫色：尚未在 Excel 設定的預設值。多練哪一科，升級時就更容易往那科成長。</p>`
      : `<p class="muted">${isRare(p.id) ? "稀有夥伴：加碼關卡的蛋可孵化，野外也有低機率遇見。" : "到寵物房間「尋找野生夥伴」，或闖關、玩加碼遊戲時有機會遇見。"}</p>`}
    <div class="actions" style="justify-content:center"><button type="button" class="secondary">關閉</button></div></div>`;
  box.querySelector("button").onclick = () => box.close();
  box.onclick = e => { if (e.target === box) box.close(); };
  box.showModal();
  box.scrollTop = 0; // 自動聚焦關閉鈕時不要捲到底
}
