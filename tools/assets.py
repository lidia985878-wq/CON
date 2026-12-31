#!/usr/bin/env python3
"""上傳素材後自動執行：命名、轉檔、產生 assets/manifest.js 與 assets/pets/pets.json。
可重複執行；已符合規格的檔案不會被改動。"""
import datetime, json, re, sys
from pathlib import Path
from urllib.parse import quote, unquote
import numpy
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMG = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
DOLL = ["hair", "face", "top", "bottom", "shoes", "hat", "item", "bg"]
DOLL_NAMES = dict(zip(DOLL, ["髮型", "表情", "上衣", "下身", "鞋子", "帽子", "手持", "背景"]))
ACC = ["head", "face", "neck", "deco"]
# 資料夾 → (長邊上限, 自動命名前綴)；放進資料夾就會新增一個素材
FOLDERS = {
    "assets/pets": (512, "寵物"),
    "assets/voc/games/fish/creatures": (320, "fish"),
    "assets/voc/games/balloons/items": (300, "balloon"),
    "assets/voc/games/boss/monsters": (520, "boss"),
    "assets/voc/games/boss/shots": (200, "shot"),
    "assets/voc/games/mole/moles": (360, "mole"),
    "assets/xmas/ornaments": (200, "ornament"),
    "assets/furniture": (200, "furniture"),
    **{f"assets/doll/{s}": (520, s) for s in DOLL},
    **{f"assets/accessories/{s}": (200, s) for s in ACC},
}
# 固定位置：只能「同主檔名」替換，副檔名不同會自動轉回原格式
SLOTS = ["assets/voc/games/fish", "assets/voc/games/balloons", "assets/voc/games/boss", "assets/voc/games/mole",
         "assets/voc/race", "assets/voc/characters", "assets/voc/worksheets", "assets/xmas", "assets/xmas/trees",
         "assets/img", "subjects/english", "subjects/social"]
GENERIC = re.compile(
    r"^((img|dsc|dscn|pxl|mvimg|image|images|photo|screenshot|screen shot|untitled|unnamed|download)(?![a-z]).*"
    r"|(chatgpt image|gemini_generated|dall.?e|未命名|截圖|螢幕快照|螢幕擷取畫面|下載|圖片).*"
    r"|[0-9a-f]{8,}|[0-9a-f]{8}-[0-9a-f-]{27}|[\d\s_\-()]+)$", re.I)
# 座號／班級＋姓名（可再加寵物暱稱、進化階段）；沒有數字開頭的檔名不動
FULL_NAME = re.compile(r"^\d+[\s_\-.號]*([\u4e00-\u9fff])([\u4e00-\u9fff]{1,3})(?:\s+([\u4e00-\u9fff]{1,3}))?((?:_stage[23])?)$")
log = lambda *a: print(*a, flush=True)

def images(folder):
    d = ROOT / folder
    return sorted(p for p in d.iterdir() if p.is_file() and p.suffix.lower() in IMG) if d.is_dir() else []

def free(folder, make):
    used = {p.stem for p in images(folder)}
    n = 1
    while make(n) in used:
        n += 1
    return make(n)

def initial(py):
    """漢語拼音音節 → 威妥瑪首字母（與現有寵物代號一致）。"""
    if py.startswith(("zh", "ch")):
        return "C"
    return {"b": "P", "d": "T", "g": "K", "j": "C", "q": "C", "x": "H",
            "r": "J", "z": "T", "c": "T"}.get(py[0], py[0].upper())

def pet_code(surname, given, nickname):
    from pypinyin import lazy_pinyin
    return surname + "".join(initial(x) for x in lazy_pinyin(given)) + (nickname or "")

def save(src, dst, limit, cut=False):
    im = ImageOps.exif_transpose(Image.open(src))
    opaque = im.mode in ("RGB", "L")
    im = im.convert("RGBA")
    if cut and opaque:  # 白底照片：從四角去背
        for xy in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]:
            r, g, b, a = im.getpixel(xy)
            if a and min(r, g, b) > 235:
                ImageDraw.floodfill(im, xy, (255, 255, 255, 0), thresh=40)
    if limit:
        im.thumbnail((limit, limit), Image.LANCZOS)
    fmt = dst.suffix.lower()
    if fmt in (".jpg", ".jpeg"):
        im.convert("RGB").save(dst, "JPEG", quality=88)
    elif fmt == ".png":
        im.save(dst, "PNG", optimize=True)
    else:
        im.save(dst, "WEBP", quality=86, method=6)
    if src != dst:
        src.unlink()
    # 公開紀錄不印出學生全名
    name = "（學生寵物圖）" if FULL_NAME.match(src.stem.strip()) else src.relative_to(ROOT)
    log(f"  {name} → {dst.name}")

def normalize_folders():
    for folder, (limit, prefix) in FOLDERS.items():
        # 新上傳的非 WebP 檔最後處理，才能蓋過同名舊檔
        codes = {}  # 同一批的本體與進化圖用同一個代號
        for p in sorted(images(folder), key=lambda p: (p.suffix.lower() != ".webp", "_stage" in p.stem)):
            if p.suffix.lower() == ".gif":
                continue
            stem = p.stem.strip()
            pet = folder == "assets/pets"
            m = FULL_NAME.match(stem) if pet else None
            if m:  # 不公開學生全名：改成「姓＋拼音首字母」
                key, stage = m.group(1, 2, 3), m[4]
                if key not in codes:
                    code = pet_code(*key)
                    # 可能是不同學生撞代號：本體圖不覆蓋舊的，改加數字
                    if not stage and code in {q.stem for q in images(folder)}:
                        code = free(folder, lambda n: f"{pet_code(*key)}{n + 1}")
                        log(f"::warning::代號 {pet_code(*key)} 已存在，新圖存為 {code}；若是同一人換圖，請用 {pet_code(*key)} 當檔名重傳")
                    codes[key] = code
                stem = codes[key] + stage
            elif GENERIC.match(stem):
                stem = free(folder, lambda n: f"{prefix}{'' if pet else '-'}{n:02d}")
            dst = p.with_name(stem + ".webp")
            if dst != p or max(Image.open(p).size) > limit:
                save(p, dst, limit, cut=pet)

def trim_accessories():
    for s in ACC:
        for p in images(f"assets/accessories/{s}"):
            if p.suffix.lower() == ".gif":
                continue
            im = Image.open(p).convert("RGBA")
            box = im.getchannel("A").point(lambda v: 255 if v > 30 else 0).getbbox()
            if box and (box[2] - box[0] < im.width - 4 or box[3] - box[1] < im.height - 4):
                im.crop(box).save(p)  # 保持原格式，之後再一起轉檔縮圖
                log(f"  裁掉透明邊：{p.relative_to(ROOT)}")

def normalize_slots():
    for folder in SLOTS:
        files = images(folder)
        by_stem = {}
        for p in files:
            by_stem.setdefault(p.stem, []).append(p)
        for stem, group in by_stem.items():
            want = {".jpg"} if folder == "subjects/social" else {".png"} if stem == "temple-map" else {".jpg"} if stem in ("xmas-map", "og-image") else {".webp"}
            ext = next(iter(want))
            extra = [p for p in group if p.suffix.lower() != ext]
            if not extra:
                continue
            dst = ROOT / folder / (stem + ext)
            if not dst.exists():
                if len(files) and GENERIC.match(stem):
                    log(f"::warning::{folder}/{extra[0].name} 看不出要替換哪一張，請改成目標檔名再上傳")
                    continue
            limit = 0 if folder.startswith("subjects") else 1600
            save(extra[0], dst, limit)
        for p in images(folder):
            if GENERIC.match(p.stem):
                log(f"::warning::{folder}/{p.name} 看不出要替換哪一張，請改成目標檔名再上傳")

def url(p):
    return quote(p.relative_to(ROOT).as_posix())

# ===== 紙娃娃自動定位 =====
# 素體（js/doll/doll.js）在 200×260 畫布上的定位點；上傳的圖會裁掉透明邊後對到這些位置
HEAD_W, SKULL_Y = 62, 50          # 臉寬、頭頂
ANKLES, GROUND = (84, 116), 245   # 左右腳踝 x、鞋底 y

def bbox(a):
    cols = [i for i, v in enumerate(a.max(axis=0)) if v]
    rows = [i for i, v in enumerate(a.max(axis=1)) if v]
    if not cols:
        return 0, 0, a.shape[1], a.shape[0]
    return cols[0], rows[0], cols[-1] + 1, rows[-1] + 1

def part(crop, x, y, s, sy=None):
    """裁切範圍 → 畫布位置；(x, y) 是左上角。"""
    cx, cy, cw, ch = crop
    return [int(cx), int(cy), int(cw), int(ch), round(float(x), 1), round(float(y), 1),
            round(float(cw * s), 1), round(float(ch * (sy or s)), 1)]

def fit_hair(a):
    x0, y0, x1, y1 = bbox(a)
    W = a.shape[1]
    gaps = []  # 臉部開口：左右都有頭髮、中間透明的列
    for y in range(y0, y1):
        idx = a[y].nonzero()[0]
        if len(idx) < 2:
            continue
        d = idx[1:] - idx[:-1]
        k = d.argmax()
        l, r = idx[k], idx[k + 1]
        if r - l > W * .2 and l < (x0 + x1) / 2 < r:
            gaps.append((l, r))
    if gaps:
        l, r = gaps[len(gaps) // 4]
        cx, face = (l + r) / 2, r - l
    else:
        cx, face = (x0 + x1) / 2, (x1 - x0) * .48
    face = min(max(face, W * .29), W * .335)   # 長髮的開口較窄，避免放得過大
    s = min(HEAD_W / face, 122 / (x1 - x0))
    half = int(face / 2)
    band = a[:, max(int(cx) - half, 0):int(cx) + half]
    # 頭頂＝頭髮寬度蓋滿整張臉的第一列（高髮髻、呆毛不算）
    skull = next((y for y in range(y0, y1) if band[y].mean() > .85), y0 + (y1 - y0) * .1)
    # 短髮下方零星的鬢角、下巴線不畫
    count = a[y0:y1, x0:x1].sum(axis=1)
    end = y0 + (count > count.max() * .15).nonzero()[0][-1] + 1
    if y1 - end > (y1 - y0) * .16:
        y1 = end
    # 素材的臉比素體長：直向多壓一點，瀏海才不會蓋住眼睛
    bang = next((y for y in range(int(skull), y1) if not a[y, int(cx)]), skull + face)
    sy = min(max((86 - SKULL_Y + 4) / max(bang - skull, 1), s * .74), s * .92)
    return [part((x0, y0, x1 - x0, y1 - y0), 100 - (cx - x0) * s, SKULL_Y - 4 - (skull - y0) * sy, s, sy)], None

def fit_hat(a):
    x0, y0, x1, y1 = bbox(a)
    w, h = x1 - x0, y1 - y0
    count = a[y0:y1, x0:x1].sum(axis=1)
    dense = count > count.max() * .35        # 帽身＝最寬處上下相連的部分（垂掛的緞帶很細，不算）
    top = bottom = int(count.argmax())
    while top > 0 and dense[top - 1]:
        top -= 1
    while bottom < len(count) and dense[bottom]:
        bottom += 1
    body = a[y0 + top:y0 + bottom, x0:x1]
    bx0, _, bx1, _ = bbox(body)
    bw, bh = bx1 - bx0, bottom - top
    cx = x0 + (bx0 + bx1) / 2
    lower_mid = a[y0 + int(h * .55):y1, x0 + int(w * .35):x0 + int(w * .65)]
    quarter = body[int(bh * .25)].nonzero()[0]
    if w > h and lower_mid.mean() < .05:                     # 髮箍：中間下方是空的
        kind, s, x, y = "band", 104 / w, 100 - 52, SKULL_Y - 14
    else:
        if bh < h * .7:                                      # 帽身下面還垂著東西的束髮冠
            kind, width, brim = "crown", 58, 62
        elif len(quarter) and quarter[-1] - quarter[0] < bw * .5 and bh < bw:
            kind, width, brim = "brim", 132, 76              # 寬帽簷（魔法帽）
        else:
            kind, width, brim = "cap", 92, 77                # 包住頭的帽子
        s = width / bw
        x, y = 100 - (cx - x0) * s, brim - bottom * s
    return [part((x0, y0, w, h), x, y, s)], kind

def fit_shoes(a):
    x0, y0, x1, y1 = bbox(a)
    w = x1 - x0
    mid = [x for x in range(x0 + int(w * .3), x0 + int(w * .7)) if not a[y0:y1, x].any()]
    if not mid:  # 斜放、重疊的一雙：整組放在兩腳下方
        s = min(64 / w, 46 / (y1 - y0))
        return [part((x0, y0, w, y1 - y0), 100 - w * s / 2, GROUND - (y1 - y0) * s, s)], "pair"
    cut = mid[len(mid) // 2]
    halves = [(x0, cut), (cut, x1)]
    boxes = []
    for l, r in halves:
        bx0, by0, bx1, by1 = bbox(a[:, l:r])
        boxes.append((l + bx0, by0, l + bx1, by1))
    s = min(30 / max(b[2] - b[0] for b in boxes), 64 / max(b[3] - b[1] for b in boxes))
    parts = []
    for (l, t, r, b), ankle in zip(boxes, ANKLES):
        sock = a[t:t + max((b - t) // 12, 1), l:r].nonzero()[1]  # 襪口中心對準腳踝
        center = (sock.min() + sock.max()) / 2
        sy = min(s, 48 / (b - t))  # 長襪略壓短，襪口才不會被裙褲蓋住
        parts.append(part((l, t, r - l, b - t), ankle - center * s, GROUND - (b - t) * sy, s, sy))
    return parts, "split"

def fit_front(a, tune):
    """斜放重疊的一雙：取前面那隻（tune["front"] 是它的外框），左腳照用、右腳鏡像。"""
    mask = Image.new("1", (a.shape[1], a.shape[0]))
    ImageDraw.Draw(mask).polygon([tuple(p) for p in tune["front"]], fill=1)
    x0, y0, x1, y1 = bbox(a & numpy.asarray(mask))
    ax = tune.get("ankle", [(x0 + x1) / 2])[0]
    s = min(32 / (x1 - x0), 52 / (y1 - y0))
    crop = (x0, y0, x1 - x0, y1 - y0)
    y = GROUND - (y1 - y0) * s
    return [part(crop, ANKLES[0] - (ax - x0) * s, y, s), part(crop, ANKLES[1] - (x1 - ax) * s, y, s)]

def fit_box(a, slot):
    x0, y0, x1, y1 = bbox(a)
    w, h = x1 - x0, y1 - y0
    ar = h / w
    if slot == "top":
        if ar <= 1.15:  # 短上衣
            W, H = 86, min(max(86 * ar, 56), 68)
        else:           # 長袍、洋裝
            W, H = 90, min(90 * ar, 116)
        x, y = 100 - W / 2, 119
    elif slot == "bottom":
        W = 54 if ar >= 1.2 else 68
        W, H, y = W, min(max(W * ar, 30), 64), 170
        x = 100 - W / 2
    elif slot == "face":
        s = min(44 / w, 34 / h)
        W, H = w * s, h * s
        x, y = 100 - W / 2, 95 - H / 2
    else:               # item：拿在右手
        s = min(52 / w, 80 / h)
        W, H = w * s, h * s
        x, y = 146 - W / 2, 172 - H / 2
    return [part((x0, y0, w, h), x, y, W / w, H / h)], None

def doll_fit(path, slot, tune):
    """回傳畫法資料；tune 可在 config/asset-labels.json 微調：{"dx":0,"dy":0,"scale":1,"kind":"cap"}"""
    im = Image.open(path).convert("RGBA")
    if slot == "bg":
        return {}
    a = numpy.asarray(im.getchannel("A")) > 60
    if "cut" in tune:  # 這一列以下不畫（例如多出來的鬢角線）
        a = a.copy()
        a[tune["cut"]:] = False
    if slot == "hair":
        parts, kind = fit_hair(a)
    elif slot == "hat":
        parts, kind = fit_hat(a)
    elif slot == "shoes" and "front" in tune:
        parts, kind = fit_front(a, tune), "front"
    elif slot == "shoes":
        parts, kind = fit_shoes(a)
    else:
        parts, kind = fit_box(a, slot)
    k = tune.get("scale", 1)
    for p in parts:
        x, y, w, h = p[4:]
        p[4:] = [round(x - w * (k - 1) / 2 + tune.get("dx", 0), 1), round(y - h * (k - 1) / 2 + tune.get("dy", 0), 1),
                 round(w * k, 1), round(h * k, 1)]
    out = {"size": list(im.size), "parts": parts}
    kind = tune.get("kind", kind)
    if kind:
        out["kind"] = kind
    if "front" in tune:
        out["poly"] = tune["front"]
    return out

def check_bg():
    for p in images("assets/doll/bg"):
        a = Image.open(p).convert("RGBA").getchannel("A")
        if sum(a.histogram()[:128]) > a.width * a.height * .2:
            log(f"::warning::{p.relative_to(ROOT)} 有大片透明，不像背景圖；如果是衣服或配件，請移到對應的部位資料夾")

def check_duplicates():
    for slot in DOLL:
        seen = {}
        for p in images(f"assets/doll/{slot}"):
            key = Image.open(p).convert("RGBA").resize((64, 64)).tobytes()
            if key in seen:
                log(f"::warning::{p.relative_to(ROOT)} 和 {seen[key]} 是同一張圖，可以刪掉一張")
            seen.setdefault(key, p.name)

def manifest():
    labels = json.loads((ROOT / "config/asset-labels.json").read_text(encoding="utf-8"))
    listing = lambda f: [url(p) for p in images(f)]
    def entries(folder, meta):
        found = {p.stem: p for p in images(folder)}
        order = [k for k in meta if k in found] + [k for k in found if k not in meta]
        return [(k, url(found[k]), meta.get(k, {})) for k in order]
    out = {
        "fish": listing("assets/voc/games/fish/creatures"),
        "balloons": listing("assets/voc/games/balloons/items"),
        "monsters": listing("assets/voc/games/boss/monsters"),
        "shots": listing("assets/voc/games/boss/shots"),
        "moles": listing("assets/voc/games/mole/moles"),
        "ornaments": [[k, m.get("name", k.replace("_稀有", "")), src, bool(m.get("rare", k.endswith("_稀有")))]
                      for k, src, m in entries("assets/xmas/ornaments", labels.get("ornaments", {}))],
        "doll": {s: {k: {"src": src, "name": m.get("name", f"{DOLL_NAMES[s]} {k.rsplit('-', 1)[-1]}"), "cost": m.get("cost", 2),
                         **doll_fit(ROOT / unquote(src), s, m.get("fit", {}))}
                     for k, src, m in entries(f"assets/doll/{s}", labels.get("doll", {}).get(s, {}))} for s in DOLL},
        "acc": {k: {"src": src, "slot": s, "name": m.get("name", k)}
                for s in ACC for k, src, m in entries(f"assets/accessories/{s}", labels.get("accessories", {}))},
        "furniture": {k: {"src": src, "name": m.get("name", k), "cost": m.get("cost", 4)}
                      for k, src, m in entries("assets/furniture", labels.get("furniture", {}))},
    }
    empty = [k for k in ("fish", "balloons", "monsters", "shots", "moles", "ornaments") if not out[k]]
    if empty:
        sys.exit(f"::error::這些素材資料夾是空的：{', '.join(empty)}")
    check_bg()
    check_duplicates()
    text = ("// 由 tools/assets.py 自動產生，請勿手改\nwindow.ASSETS=" +
            json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
    (ROOT / "assets/manifest.js").write_text(text, encoding="utf-8")
    pets = [p.name for p in images("assets/pets")]
    (ROOT / "assets/pets/pets.json").write_text(json.dumps(pets, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    trim_accessories()  # 要在縮圖前裁，圖才不會變太小
    normalize_folders()
    normalize_slots()
    manifest()
    log("素材清單已更新", datetime.date.today())
