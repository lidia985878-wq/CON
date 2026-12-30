/* 聖誕村（pages/xmas-tree.html）的聖誕樹圖片清單與村莊地圖上的畫法 */
/* 路徑從網站根目錄起算 */
const XM_TREE_SRC={"gold": "assets/xmas/trees/gold.webp", "macaron": "assets/xmas/trees/macaron.webp", "aurora": "assets/xmas/trees/aurora.webp", "cream": "assets/xmas/trees/cream.webp", "snow": "assets/xmas/trees/snow.webp", "red": "assets/xmas/trees/red.webp", "rose": "assets/xmas/trees/rose.webp", "rainbow": "assets/xmas/trees/rainbow.webp", "crystal": "assets/xmas/trees/crystal.webp", "sparkle": "assets/xmas/trees/sparkle.webp", "starry": "assets/xmas/trees/starry.webp"};
const XM_TREE_CUT='assets/xmas/trees/pine.webp'; // 沒有專屬圖片的基底（經典松綠）
/* 裝飾品清單由 assets/xmas/ornaments/ 自動產生；名稱與稀有度在 config/asset-labels.json */
const XM_ORNAMENTS=ASSETS.ornaments.map(([id,name,src])=>[id,name,src]);
/* 稀有裝飾（抽獎與加碼掉落用）。學生寵物不是聖誕樹裝飾品 */
const XM_RARE=ASSETS.ornaments.filter(o=>o[3]).map(o=>o[0]);

/* 在 400×460 的座標上畫樹；lit 為 false 時不畫燈串、光暈與光芒 */
function xmPaintTree(cv, { base, cut, decorations, lit }, time) {
  const g = cv.getContext('2d');
  const w = 400, h = 460, cx = w / 2;
  g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
  g.clearRect(0, 0, w, h);
  const pulse = 1 + Math.sin(time * 0.003) * 0.08;
  const dot = (x, y, r, color, blur) => {
    g.save(); g.fillStyle = color; g.shadowColor = color; g.shadowBlur = blur;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore();
  };
  if (lit) {
    const glow = g.createRadialGradient(cx, h * 0.5, 10, cx, h * 0.5, w * 0.48 * pulse);
    glow.addColorStop(0, 'rgba(253,224,71,0.45)');
    glow.addColorStop(1, 'rgba(253,224,71,0)');
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
  }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath(); g.ellipse(cx, h * 0.905, w * 0.25, h * 0.035, 0, 0, Math.PI * 2); g.fill();

  if (base && base.naturalWidth) {
    const s = Math.min(w * 0.92 / base.naturalWidth, h * 0.88 / base.naturalHeight);
    const tw = base.naturalWidth * s, th = base.naturalHeight * s;
    g.drawImage(base, (w - tw) / 2, h * 0.92 - th, tw, th);
  } else if (cut.naturalWidth) {
    g.drawImage(cut, w * 0.04, h * 0.04, w * 0.92, h * 0.88);
  }

  if (lit) {
    const colors = ['#fef08a', '#fb7185', '#38bdf8', '#4ade80', '#facc15'];
    [[0.32, 0.13, 6], [0.46, 0.21, 9], [0.60, 0.28, 11], [0.71, 0.32, 13]].forEach(([ry, rw, n], r) => {
      const y = h * ry, half = w * rw;
      g.beginPath(); g.moveTo(cx - half, y); g.quadraticCurveTo(cx, y + h * 0.07, cx + half, y);
      g.strokeStyle = 'rgba(254,240,138,0.7)'; g.lineWidth = 1.5; g.stroke();
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const on = 0.5 + 0.5 * Math.sin(time * 0.006 + i * 1.7 + r * 2);
        g.globalAlpha = 0.35 + 0.65 * on;
        dot(cx - half + t * half * 2, y + h * 0.14 * t * (1 - t), 4 + on * 1.5, colors[(i + r) % colors.length], 8 + on * 14);
      }
      g.globalAlpha = 1;
    });
  }

  const size = w * 0.15;
  decorations.forEach((item, i) => {
    if (!item.img || !item.img.naturalWidth) return;
    g.save();
    g.translate(item.xRatio * w, item.yRatio * h);
    g.rotate(Math.sin(time * 0.002 + i) * 0.08);
    g.shadowColor = 'rgba(254,240,138,0.9)'; g.shadowBlur = 12;
    g.drawImage(item.img, -size / 2, -size / 2, size, size);
    g.restore();
  });

  // 樹頂星星與旋轉光芒
  const sy = h * 0.075;
  if (lit) {
    g.save(); g.translate(cx, sy); g.rotate(time * 0.0005);
    g.strokeStyle = 'rgba(253,224,71,0.6)'; g.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.beginPath(); g.moveTo(0, 18); g.lineTo(0, (i % 2 ? 32 : 46) * pulse); g.stroke();
  }
  g.restore();
  }
  g.save(); g.translate(cx, sy);
  g.fillStyle = lit ? '#fde047' : '#eab308'; g.shadowColor = '#f59e0b'; g.shadowBlur = lit ? 20 : 4;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = (i % 2 ? 9 : 21) * pulse, q = i * Math.PI / 5 - Math.PI / 2;
    g.lineTo(Math.cos(q) * r, Math.sin(q) * r);
  }
  g.fill(); g.restore();

  if (lit) {
    for (let i = 0; i < 24; i++) {
      const y = (time * (0.012 + (i % 5) * 0.004) + i * 67) % h;
      dot((i * 97) % w + Math.sin(time * 0.001 + i) * 8, y, 1.2 + (i % 3) * 0.6, i % 3 ? '#fef08a' : '#ffffff', 6);
  }
  }
}
