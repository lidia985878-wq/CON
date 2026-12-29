// 保留原本內建的寵物清單（作為預設與離線備援）
const BASE_PET_CATALOG = [
  {id:"張HF",emoji:"",name:"張HF",featured:true,src:HEFENG_PET_DATA},
  {id:"cat",emoji:"🐱",name:"小橘貓"},
  {id:"dog",emoji:"🐶",name:"小柴犬"},
  {id:"rabbit",emoji:"🐰",name:"白兔"},
  {id:"panda",emoji:"🐼",name:"圓圓熊貓"},
  {id:"fox",emoji:"🦊",name:"小狐狸"},
  {id:"owl",emoji:"🦉",name:"學問貓頭鷹"},
  {id:"dragon",emoji:"🐲",name:"小龍"},
  {id:"chick",emoji:"🐥",name:"小雞"},
  {id:"hamster",emoji:"🐹",name:"倉鼠"},
  {id:"frog",emoji:"🐸",name:"青蛙"},
  // 原創角色（立繪在 js/pet/art.js）
  {id:"qilin",emoji:"🦄",name:"麒麟"},
  {id:"suzaku",emoji:"🐦",name:"朱雀"},
  {id:"xuanwu",emoji:"🐢",name:"玄龜"},
  {id:"koi",emoji:"🐟",name:"錦鯉"},
  {id:"baihu",emoji:"🐯",name:"白虎"},
  {id:"bamboo",emoji:"🎍",name:"竹靈"}
];

let PET_CATALOG = [...BASE_PET_CATALOG];

// 方案二：透過 GitHub API 自動抓取 assets/pets/ 內的圖片
const GITHUB_USER = "lidia985878-wq";
const GITHUB_REPO = "CON";
const PETS_FOLDER = "assets/pets";

function applyRemotePets(names) {
  const existingIds = new Set(BASE_PET_CATALOG.map(p => p.id));
  const seen = new Set();
  const stageArt = /_stage([23])\.(png|jpe?g|webp|gif)$/i;
  names.forEach(n => {
    const m = n.match(stageArt);
    if (m) (PET_STAGE_ART[n.slice(0, m.index)] ||= {})[m[1]] = `${PETS_FOLDER}/${encodeURIComponent(n)}`;
  });
  const newPets = names
    .filter(n => /\.(png|jpe?g|webp|gif)$/i.test(n) && !stageArt.test(n))
    .map(n => {
      const id = n.replace(/\.[^.]+$/, "");
      return { id, name: id, emoji: "🐾", src: `${PETS_FOLDER}/${encodeURIComponent(n)}`, rarity: "SR" };
    })
    .filter(p => !existingIds.has(p.id) && !seen.has(p.id) && seen.add(p.id));
  PET_CATALOG = [...BASE_PET_CATALOG, ...newPets];
  // 若已登入，重新渲染寵物區塊
  if (typeof progress !== "undefined" && progress) {
    devSync();
    const box = document.getElementById("petHomeBox");
    if (box) box.innerHTML = renderPetPanelHTML();
    renderPetBadge();
  }
}

async function autoLoadPetsFromGitHub() {
  const CACHE_KEY = "cq_pets_cache_v2";
  let names = null;
  try {
    // 1) GitHub API（免維護；未驗證請求每小時每個 IP 限 60 次，學校共用網路可能被擋）
    const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/${PETS_FOLDER}`);
    if (!res.ok) throw new Error(`GitHub API 回應異常 (${res.status})`);
    const files = await res.json();
    if (Array.isArray(files)) {
      names = files.filter(f => f.type === "file").map(f => f.name);
      try { store.l.setItem(CACHE_KEY, JSON.stringify(names)); } catch (e) {}
    }
  } catch (err) {
    console.warn("GitHub API 無法使用，改用備援：", err);
    // 2) 上次成功的快取
    try { names = JSON.parse(store.l.getItem(CACHE_KEY) || "null"); } catch (e) {}
    // 3) 選用：assets/pets/pets.json（內容為檔名陣列，例如 ["a.png","b.webp"]）
    if (!Array.isArray(names)) {
      try {
        const r = await fetch(`${PETS_FOLDER}/pets.json`, { cache: "no-cache" });
        if (r.ok) names = await r.json();
      } catch (e) {}
    }
  }
  try {
    if (Array.isArray(names)) applyRemotePets(names);
  } catch (err) {
    console.warn("套用自訂寵物失敗：", err);
  }
  return PET_CATALOG;
}

// 網頁載入時自動執行
autoLoadPetsFromGitHub();
