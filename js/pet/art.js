/* ===== 內建原創角色立繪＋進化外觀 ===== */
const PET_OWN_ART = {}; // id → {1,2,3: 圖片網址}；assets/pets 的 _stage 圖仍優先
const EVO_COLOR = { fire: ["#ef6a3a", "#ffd166"], water: ["#3a9be8", "#bfe9ff"], grass: ["#4caf6a", "#d6f5a8"] };

/* 各階段稱號 */
const PET_TITLES = {
  cat: ["小橘貓", "焰尾貓", "炎獅王"], dog: ["小柴犬", "浪花犬", "滄海狼"], rabbit: ["白兔", "葉耳兔", "月桂仙兔"],
  panda: ["圓圓熊貓", "竹拳熊貓", "竹林宗師"], fox: ["小狐狸", "火尾狐", "九焰天狐"], owl: ["學問貓頭鷹", "博士貓頭鷹", "萬卷智者"],
  dragon: ["小龍", "飛龍", "赤霄神龍"], chick: ["小雞", "火羽雞", "金烏"], hamster: ["倉鼠", "堅果鼠俠", "豐穰鼠王"], frog: ["青蛙", "潮鳴蛙", "碧波蛙仙"],
  qilin: ["幼麒麟", "青角麒麟", "瑞世麒麟"], suzaku: ["小朱雀", "赤羽朱雀", "九天鳳凰"], xuanwu: ["小玄龜", "岩甲龜", "北海玄武"],
  koi: ["小錦鯉", "躍浪錦鯉", "化龍鯉"], baihu: ["小白虎", "嘯風虎", "西嶺虎神"], bamboo: ["竹筍靈", "青竹童子", "翠竹仙君"]
};
const petTitle = (id, stage) => PET_TITLES[id]?.[stage - 1] || "";

/* ---------- 原創角色：一隻一個畫法，階段越高特徵越多 ---------- */
const svgP = (d, fill, stroke = "#3b2f2a", w = 2.2) => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const svgC = (x, y, r, fill, stroke = "#3b2f2a", w = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
const mirror = s => s + `<g transform="translate(100 0) scale(-1 1)">${s}</g>`;
const svgFace = (stage, y = 46) => mirror(stage === 3
  ? svgP(`M34 ${y - 6}L45 ${y - 2}`, "none") + svgC(40, y + 2, 3.6, "#2f2420", "none") + svgC(41, y + 1, 1.2, "#fff", "none")
  : svgC(40, y, stage === 1 ? 5 : 4.2, "#2f2420", "none") + svgC(42, y - 2, 1.7, "#fff", "none")
    + `<ellipse cx="32" cy="${y + 8}" rx="4.5" ry="2.5" fill="#f4909a" opacity=".6"/>`)
  + svgP(`M45 ${y + 10}Q50 ${y + 14} 55 ${y + 10}`, "none");
const chibi = (body, belly) => `<ellipse cx="50" cy="78" rx="22" ry="17" fill="${body}" stroke="#3b2f2a" stroke-width="2.2"/><ellipse cx="50" cy="81" rx="12" ry="11" fill="${belly}"/>` + mirror(`<ellipse cx="37" cy="93" rx="9" ry="5" fill="${body}" stroke="#3b2f2a" stroke-width="2.2"/>`);
const head = c => `<ellipse cx="50" cy="46" rx="29" ry="25" fill="${c}" stroke="#3b2f2a" stroke-width="2.2"/>`;

const PET_DRAW = {
  qilin: s => (s > 1 ? mirror(svgP("M24 40Q4 38 8 56Q16 48 22 56Q12 62 20 72Q26 62 32 64Z", "#f4c95d")) : "")
    + chibi("#6fc38a", "#e9f7c9")
    + mirror(s === 1 ? svgP("M38 24Q34 12 38 10Q44 14 44 23Z", "#f4c95d") : s === 2 ? svgP("M38 24L32 8L38 13L40 3L44 22Z", "#f4c95d") : svgP("M36 26L20 12L29 14L24 2L36 11L38 0L45 22Z", "#ffd54a"))
    + mirror(svgP("M24 36L13 26L30 27Z", "#6fc38a")) + head("#8fd6a2") + svgFace(s)
    + (s === 3 ? svgP("M44 27L50 19L56 27L50 33Z", "#ffd54a") : ""),
  suzaku: s => (s > 1 ? mirror(svgP(s === 2 ? "M30 74Q4 70 6 46Q16 58 22 56Q18 66 34 66Z" : "M32 76Q0 80-4 34Q6 48 12 46Q6 30 14 14Q20 40 28 40Q24 56 38 62Z", "#f26b3a")) : mirror(svgP("M30 72Q16 72 16 82Q24 84 32 80Z", "#f26b3a")))
    + (s === 3 ? mirror(svgP("M42 88Q22 100 6 92Q24 92 34 80Z", "#ffb347")) + svgP("M45 90Q50 112 55 90Z", "#ffd54a") : "")
    + chibi("#f26b3a", "#ffd9a0")
    + svgP(s === 1 ? "M46 23Q50 10 56 14Q52 18 54 24Z" : s === 2 ? "M42 24Q36 8 46 6Q46 14 50 16Q52 4 62 4Q56 12 58 25Z" : "M38 27Q24 6 38 2Q38 12 45 14Q42-4 54-6Q52 8 57 13Q66 0 76 6Q64 12 62 27Z", "#ffc43d")
    + head("#ff8a4c") + svgFace(s, 43) + svgP("M43 52L50 61L57 52Q50 48 43 52Z", "#ffc43d"),
  xuanwu: s => (s === 3 ? svgP("M70 82Q100 84 94 58Q90 44 78 50", "none", "#2f6f6a", 8) + svgC(78, 50, 7, "#4f9e8f") + svgC(76, 48, 1.6, "#ffd54a", "none") : "")
    + `<ellipse cx="50" cy="70" rx="${30 + s * 3}" ry="${22 + s * 2}" fill="#3f7fa8" stroke="#3b2f2a" stroke-width="2.2"/>`
    + (s > 1 ? mirror(svgP(s === 2 ? "M22 58L10 46L30 50Z" : "M22 58L2 40L26 46L18 26L36 46Z", "#bfe9ff")) : "")
    + mirror(svgP("M24 70L32 62L32 80L24 76Z", "#5d9cc4") + `<ellipse cx="34" cy="92" rx="9" ry="6" fill="#7fc6b4" stroke="#3b2f2a" stroke-width="2.2"/>`)
    + `<ellipse cx="50" cy="80" rx="15" ry="12" fill="#e8e2b8"/>` + head("#8fd3c1") + svgFace(s)
    + (s > 1 ? svgP("M38 25L44 18L50 24L56 18L62 25Z", s === 3 ? "#ffd54a" : "#bfe9ff") : ""),
  koi: s => (s === 3 ? svgP("M20 96Q4 70 24 66Q14 82 36 86Q70 100 86 76Q96 90 78 96Q50 108 20 96Z", "#ff8f4c") : "")
    + mirror(svgP(s === 1 ? "M24 54Q10 52 10 66Q18 66 28 64Z" : "M24 52Q0 40 2 70Q10 62 12 70Q18 62 30 66Z", "#ffb37a"))
    + svgP("M38 76Q30 98 20 96Q34 90 36 84Q50 100 64 84Q66 90 80 96Q70 98 62 76Z", "#ff8f4c")
    + `<ellipse cx="50" cy="52" rx="31" ry="32" fill="#fff6ee" stroke="#3b2f2a" stroke-width="2.2"/>`
    + svgP("M30 29Q50 14 70 29Q64 40 54 34Q46 44 30 29Z", "#ff6b3d", "none")
    + (s > 1 ? mirror(svgP("M34 57Q14 58 10 46", "none", "#c2572b", 2.6)) : "")
    + (s === 3 ? mirror(svgP("M38 23L24 4L34 9L36-2L46 20Z", "#ffd54a")) : s === 2 ? svgP("M42 22Q50 4 58 22Z", "#ffb347") : "")
    + svgFace(s, 49),
  baihu: s => (s === 3 ? svgP("M14 66Q-6 46 12 24Q8 44 20 46Q10 22 30 12Q24 32 40 28L60 28Q76 32 70 12Q90 22 80 46Q92 44 88 24Q106 46 86 66Z", "#9fd8ef") : "")
    + svgP(`M68 84Q96 84 ${s > 1 ? "90 56" : "84 68"}`, "none", "#e9edf2", 8) + chibi("#f4f6f8", "#fff")
    + mirror(svgC(26, 27, 10, "#f4f6f8") + svgC(26, 27, 4.5, "#f2a8ad", "none"))
    + (s > 1 ? mirror(svgP("M23 50L7 50L20 57L9 64L28 63Z", "#f4f6f8")) : "") + head("#f4f6f8")
    + svgP(s === 1 ? "M46 26L50 33L54 26Z" : "M42 24H58L54 28H46L53 31H47L50 37", s === 3 ? "#e8b64d" : "#3b4454", "#3b4454", 2)
    + mirror(svgP("M22 42L32 44M23 52L31 51", "none", "#3b4454", 3)) + svgFace(s)
    + (s === 3 ? mirror(svgP("M43 57L46 64L48 57Z", "#fff")) : ""),
  bamboo: s => (s > 1 ? mirror(svgP("M14 98V34H22V98ZM14 56H22M14 76H22", "#7cc46a") + svgP("M18 38Q2 32 0 20Q16 22 18 38Z", "#4caf6a")) : "")
    + chibi("#8ccf6e", "#eaf7c6")
    + (s === 1 ? svgP("M36 28Q50-4 64 28Z", "#c9a36a") : svgP("M48 24Q40 2 20 8Q28 24 48 24ZM52 24Q60 2 80 8Q72 24 52 24Z", "#4caf6a"))
    + head("#c4e88a") + svgFace(s)
    + (s === 3 ? svgP("M26 30Q50 14 74 30L66 32Q50 24 34 32Z", "#ffd54a") + svgC(50, 17, 5, "#f2a8ad") + svgP("M30 68Q50 82 70 68", "none", "#c9373f", 5) : "")
};
Object.entries(PET_DRAW).forEach(([id, draw]) => {
  PET_OWN_ART[id] = Object.fromEntries([1, 2, 3].map(s => [s, "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="124" height="124" viewBox="-12 -12 124 124">${draw(s)}</svg>`)]));
});

/* ---------- 進化特效：每個物種一套組合，再依進化路線加料 ---------- */
const EVO_KIT = { // [翅膀, 頭飾, 環繞物]
  cat: ["fire", "mane", "spark"], dog: ["fin", "fang", "bubble"], rabbit: ["butterfly", "sprout", "petal"], panda: ["none", "sprout", "leaf"],
  fox: ["tails", "flame", "spark"], owl: ["feather", "scroll", "star"], dragon: ["bat", "horns", "spark"], chick: ["feather", "flame", "star"],
  hamster: ["none", "crown", "petal"], frog: ["fin", "crown", "bubble"],
  // 改名寵物沿用原本的進化外觀
  施YH: ["fin","sprout","star"], 許CL: ["fire","flame","star"], 許TJ: ["leaf","halo","leaf"], 何CC: ["butterfly","horns","spark"], 李YT: ["fire","flame","star"], 劉KY: ["feather","flame","leaf"], 唐PH: ["bat","horns","petal"], 張HF花: ["leaf","halo","bubble"], 張CC: ["bat","crown","petal"], 陳TK: ["butterfly","horns","star"], 廖CC: ["leaf","crown","bubble"], 謝ML: ["leaf","halo","star"], 李HH: ["fire","flame","petal"], 郭PW: ["bat","crown","bubble"]
};
function evoKit(id) {
  if (EVO_KIT[id]) return EVO_KIT[id];
  const h = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7); // 其他寵物：依名字固定配一套
  const pick = (list, shift) => list[(h >>> shift) % list.length];
  return [pick(["fire", "fin", "leaf", "bat", "feather", "butterfly"], 0), pick(["horns", "crown", "flame", "sprout", "halo"], 4), pick(["spark", "bubble", "petal", "star", "leaf"], 8)];
}
const WINGS = {
  fire: "M30 60C10 60 0 46-2 26C8 36 12 36 15 34C8 24 10 14 14 6C18 22 30 26 34 44Z",
  fin: "M32 62C14 70-4 58-4 34C4 42 8 40 10 36C10 46 16 46 19 42C19 52 26 50 34 46Z",
  leaf: "M34 60C10 66-6 48 0 16C24 20 40 36 34 60Z",
  bat: "M34 54L16 14L-6 22Q6 30 2 42Q12 38 14 52Q22 46 24 62Z",
  feather: "M34 58Q6 56-8 20Q6 28 12 26Q4 38 16 40Q10 50 24 48Q20 58 34 58Z",
  butterfly: "M36 52Q10 0-4 20Q-8 42 30 52Q0 56 6 74Q22 84 36 56Z",
  tails: "M36 76Q0 92-6 56Q6 68 14 66Q-6 44 6 26Q10 50 22 54Q12 30 30 18Q24 44 38 62Z"
};
const CREST = {
  horns: (c, l) => mirror(svgP("M32 26Q14 18 16-2Q24 12 40 18Z", l, c)),
  mane: (c, l) => svgP("M50-6L60 8L76 2L76 18L94 22L84 36L98 48L82 54L88 70L70 68L50 82L30 68L12 70L18 54L2 48L16 36L6 22L24 18L24 2L40 8Z", c, l),
  flame: (c, l) => svgP("M30 26Q18 8 32-4Q30 8 42 8Q38-6 54-8Q48 4 62 8Q72 4 70-4Q84 10 70 26Z", c, l),
  sprout: (c, l) => svgP("M50 22Q38-8 18 4Q28 22 50 22ZM50 22Q62-8 82 4Q72 22 50 22Z", c, l),
  fang: (c, l) => mirror(svgP("M30 30L12 0L44 18Z", c, l)),
  scroll: (c, l) => svgP("M26 2H74V16H26Z", "#fff6df", c) + mirror(svgP("M22-2V20", "none", c, 5)),
  crown: () => svgP("M32 22L28-2L41 8L50-8L59 8L72-2L68 22Z", "#ffd54a", "#b9821f"),
  halo: () => `<ellipse cx="50" cy="4" rx="24" ry="7" fill="none" stroke="#ffd54a" stroke-width="5"/>`
};
function orbit(kind, x, y, r, c, l) {
  if (kind === "bubble") return `<circle cx="${x}" cy="${y}" r="${r * .7}" fill="${l}" fill-opacity=".7" stroke="${c}" stroke-width="2"/>`;
  if (kind === "leaf" || kind === "petal") return svgP(`M${x - r} ${y}Q${x} ${y - r} ${x + r} ${y}Q${x} ${y + r} ${x - r} ${y}Z`, kind === "petal" ? "#f7b6c8" : c, "#fff", 1.5);
  const s = kind === "spark" ? .15 : .35;
  return svgP(`M${x} ${y - r}L${x + r * s} ${y - r * s}L${x + r} ${y}L${x + r * s} ${y + r * s}L${x} ${y + r}L${x - r * s} ${y + r * s}L${x - r} ${y}L${x - r * s} ${y - r * s}Z`, "#ffd54a", "#b9821f", 1);
}
function evoSVG(id, stage, layer, path) {
  const [c, l] = EVO_COLOR[monType(id)], [wing, crest, deco] = evoKit(id), own = !!PET_OWN_ART[id];
  let g = "";
  if (layer === "back") {
    if (!own) {
      g += stage === 3 ? svgP("M50-8L62 14L88 8L84 36L108 52L84 68L90 96L62 90L50 108L38 90L10 96L16 68L-8 52L16 36L12 8L38 14Z", c, "none").replace("<path ", '<path opacity=".22" ')
        : `<circle cx="50" cy="52" r="40" fill="${c}" opacity=".22"/>`;
      if (stage === 3) g += `<circle cx="50" cy="52" r="53" fill="none" stroke="#e8b64d" stroke-width="3" stroke-dasharray="3 9"/>`;
      if (WINGS[wing]) {
        const k = stage === 3 ? 1.18 : .82;
        g += mirror(`<g transform="translate(32 52) scale(${k}) translate(-32 -52)">${svgP(WINGS[wing], c, l, 3)}</g>`);
      }
      if (stage === 3 || !WINGS[wing]) g += CREST[crest](c, l);
    }
    if (path === "power") g += mirror(svgP("M16 74L-10 66L14 58L-8 44L20 46Z", "#e5484d", "#fff", 2));
    if (path === "guard") g += svgP("M50-6L100 20V76L50 105L0 76V20Z", "none", "#e8b64d", 4) + mirror(svgP("M-2 40L12 46V66Q8 76-2 80Q-12 70-10 46Z", "#8d9aab", "#fff", 2));
    if (path === "swift") g += mirror(svgP("M-10 30H16M-12 54H10M-8 78H20", "none", "#54c7ec", 5));
  } else {
    if (!own) {
      g += svgP("M50 82 59 90 50 100 41 90Z", c, "#fff", 3);
      g += orbit(deco, 8, 78, 9, c, l) + orbit(deco, 93, 68, 8, c, l);
      if (stage === 3) g += orbit(deco, 90, 10, 11, c, l) + orbit(deco, 8, 14, 8, c, l);
    }
    if (path) g += svgC(84, 92, 12, "#fff", { power: "#e5484d", guard: "#b9821f", swift: "#2596be" }[path], 3) + `<text x="84" y="97" font-size="14" text-anchor="middle">${{ power: "⚔️", guard: "🛡️", swift: "💨" }[path]}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -8 124 116" width="124" height="116">${g}</svg>`;
}
const pathOf = id => progress?.petRoom?.stats?.[id]?.path;
/* 使用者自己畫的進化圖不加特效 */
const evoLayer = (p, stage, layer) => stage > 1 && !PET_STAGE_ART[p.id]?.[stage]
  ? evoSVG(p.id, stage, layer, pathOf(p.id)).replace("<svg ", `<svg class="evo-layer evo-${layer}" aria-hidden="true" `) : "";
