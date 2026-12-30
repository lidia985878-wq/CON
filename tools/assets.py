#!/usr/bin/env python3
"""上傳素材後自動執行：命名、轉檔、產生 assets/manifest.js 與 assets/pets/pets.json。
可重複執行；已符合規格的檔案不會被改動。"""
import datetime, json, re, sys
from pathlib import Path
from urllib.parse import quote
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMG = {".png", ".jpg", ".jpeg", ".webp", ".gif"}
DOLL = ["hair", "face", "top", "bottom", "shoes", "hat", "item", "bg"]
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
        "doll": {s: {k: {"src": src, "name": m.get("name", k), "cost": m.get("cost", 2)}
                     for k, src, m in entries(f"assets/doll/{s}", labels.get("doll", {}).get(s, {}))} for s in DOLL},
        "acc": {k: {"src": src, "slot": s, "name": m.get("name", k)}
                for s in ACC for k, src, m in entries(f"assets/accessories/{s}", labels.get("accessories", {}))},
        "furniture": {k: {"src": src, "name": m.get("name", k), "cost": m.get("cost", 4)}
                      for k, src, m in entries("assets/furniture", labels.get("furniture", {}))},
    }
    empty = [k for k in ("fish", "balloons", "monsters", "shots", "moles", "ornaments") if not out[k]]
    if empty:
        sys.exit(f"::error::這些素材資料夾是空的：{', '.join(empty)}")
    text = ("// 由 tools/assets.py 自動產生，請勿手改\nwindow.ASSETS=" +
            json.dumps(out, ensure_ascii=False, indent=1) + ";\n")
    (ROOT / "assets/manifest.js").write_text(text, encoding="utf-8")
    pets = [p.name for p in images("assets/pets")]
    (ROOT / "assets/pets/pets.json").write_text(json.dumps(pets, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    normalize_folders()
    normalize_slots()
    manifest()
    log("素材清單已更新", datetime.date.today())
