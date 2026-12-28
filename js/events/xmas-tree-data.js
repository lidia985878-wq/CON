/* 聖誕樹的圖片清單與地圖上的畫法。裝飾工作室（pages/xmas-tree.html）和副本地圖共用，改一處兩邊同步。 */
/* 路徑從網站根目錄起算 */
const XM_TREE_SRC={"gold": "assets/xmas/245055ebf2.webp", "macaron": "assets/xmas/5485951999.webp", "aurora": "assets/xmas/b0c384ad76.webp", "cream": "assets/xmas/82d4d9fe86.webp", "snow": "assets/xmas/5249552862.webp", "red": "assets/xmas/1c5c4f7de0.webp", "rose": "assets/xmas/3e60174fd4.webp", "rainbow": "assets/xmas/2625e8e506.webp", "crystal": "assets/xmas/c8f87ece0f.webp", "sparkle": "assets/xmas/1b8dfd6c3b.webp", "starry": "assets/xmas/07774df8eb.webp"};
const XM_TREE_CUT='assets/xmas/6474ab47f0.webp'; // 沒有專屬圖片的基底（經典松綠）
const XM_ORNAMENTS=[
 ['bauble_red','紅金玻璃球','assets/xmas/0a816d4581.webp'],
 ['bauble_gold','迷你珍奶','assets/xmas/966851a05d.webp'],
 ['bow','絲絨紅緞帶','assets/xmas/a686bb1701.webp'],
 ['candy','拐杖糖','assets/xmas/ec1e9d7ec8.webp'],
 ['snowman','墨鏡酷雪人','assets/xmas/c7acc00599.webp'],
 ['gingerbread','薑餅人','assets/xmas/9d79901656.webp'],
 ['bell','溫暖燭光','assets/xmas/972d4b9cb0.webp'],
 ['snowflake','金色雪花','assets/xmas/37c322508b.webp'],
 ['star_light','香檳金星芒','assets/xmas/43ee3e70e7.webp'],
 ['gift','禮物盒','assets/xmas/8b0fee8b6a.webp'],
 ['stocking','毛衣恐龍','assets/xmas/b704458151.webp'],
 ['wreath','松果紅果','assets/xmas/7ad094ab5c.webp'],
 ['office_ginger','加班薑餅人','assets/xmas/914a4ff3ca.webp'],
 ['shiba','偷咬餅乾柴','assets/xmas/f3470307b3.webp'],
 ['cat','厭世胖橘貓','assets/xmas/f4bef2317e.webp'],
 ['reindeer','翻白眼馴鹿','assets/xmas/1e05d52912.webp'],
 ['pig','飛天小豬','assets/xmas/c2a5a5b0e5.webp'],
 ['ghost','發光小幽靈','assets/xmas/3a945a0c31.webp'],
 ['sticker_01','701 劉昀承','assets/xmas/a21b2dc962.webp'],
 ['sticker_02','701 張永承','assets/xmas/55ee531c31.webp'],
 ['sticker_03','701 李琪翔','assets/xmas/39b027e998.webp'],
 ['sticker_04','701 楊承勳','assets/xmas/2ea22ea7c8.webp'],
 ['sticker_05','701 莊文浩','assets/xmas/30d60202b5.webp'],
 ['sticker_06','701 陳睿泓','assets/xmas/cb198a8734.webp'],
 ['sticker_07','701 黃廷瑋','assets/xmas/9203b545f5.webp'],
 ['sticker_08','702 林宥呈','assets/xmas/a319528b87.webp'],
 ['sticker_09','702 洪棦蒝','assets/xmas/99ea514f79.webp'],
 ['sticker_10','702 潘柏叡','assets/xmas/0a1bc85f9b.webp'],
 ['sticker_11','702 潘柏叡 孵化','assets/xmas/a620a9284e.webp'],
 ['sticker_12','705 吳尊','assets/xmas/18c0c1e901.webp'],
 ['sticker_13','705 吳祥勝','assets/xmas/74a2267bcb.webp'],
 ['sticker_14','705 戚巧','assets/xmas/822f0a8f2d.webp'],
 ['sticker_15','705 林家欣','assets/xmas/c0aba47150.webp'],
 ['sticker_16','705 烏喬安','assets/xmas/88e665b540.webp'],
 ['sticker_17','705 莊英元','assets/xmas/a8210c9315.webp'],
 ['sticker_18','705 葉采萱','assets/xmas/415b208a0d.webp'],
];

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
