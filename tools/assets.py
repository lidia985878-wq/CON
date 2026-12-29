#!/usr/bin/env python3
"""處理「上傳區/」：自動分類、命名、轉檔壓縮，並更新清單。"""
import csv, datetime, glob, io, json, os, re
from PIL import Image, ImageOps

INBOX, STAGING = "上傳區", "(素材暫存區)"
EXT = {".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"}
NEW_DIR = {"pets": "assets/pets", "ornaments": "assets/xmas/ornaments", "xmas": "assets/xmas",
           "voc": "assets/voc", **{s: f"subjects/{s}" for s in ("english", "social", "chinese", "math", "science")}}
UNNAMED = re.compile(r"""^(img|dsc|dcim|pxl|mvimg|image|photo|screenshot|download|untitled|未命名|未命名圖片|圖片|照片|下載|螢幕擷取畫面|截圖|line_album|messageimage|chatgpt[ _]image|gemini_generated_image)([ _\-.(（\d].*)?$
    |^[0-9a-f]{8,}(-[0-9a-f]{4,})*$|^[\d _\-.()（）]+$""", re.I | re.X)
TODAY = datetime.date.today().strftime("%Y%m%d")
log = []

def targets():
    return [p.replace(os.sep, "/") for pat in ("assets/**/*", "subjects/**/*")
            for p in glob.glob(pat, recursive=True) if os.path.splitext(p)[1].lower() in EXT]

def is_suffix(dirs, path):
    """上傳區內的資料夾名稱須依序出現在目標路徑中。"""
    it = iter(os.path.dirname(path).split("/"))
    return all(d in it for d in dirs)

def student_name(stem):
    """座號＋三字姓名 → 姓＋威妥瑪首字母。沒有座號的檔名不動。"""
    m = re.match(r"^\d+[ _\-.號]*([\u4e00-\u9fff])([\u4e00-\u9fff]{1,2})((_stage[23])?)$", stem)
    if not m:
        return stem
    from pypinyin import lazy_pinyin
    wg = {"b": "p", "d": "t", "g": "k", "j": "c", "q": "c", "x": "h", "r": "j", "z": "t"}
    ini = "".join(wg.get(s[0], s[0]).upper() for s in lazy_pinyin(m[2]))
    return m[1] + ini + m[3]

def auto_name(folder, prefix):
    n = 1
    while glob.glob(f"{glob.escape(folder)}/{prefix}-{TODAY}-{n:02d}.*"):
        n += 1
    return f"{prefix}-{TODAY}-{n:02d}"

def save(src, dst, limit):
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGBA")  # 不保留 EXIF
    im.thumbnail((limit, limit), Image.LANCZOS)
    ext = os.path.splitext(dst)[1].lower()
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    if ext in (".jpg", ".jpeg"):
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im)
        bg.save(dst, quality=85, optimize=True)
    elif ext == ".webp":
        for q in (85, 75, 65):
            im.save(dst, "WEBP", quality=q, method=6)
            if os.path.getsize(dst) <= 200_000:
                break
    else:
        im.save(dst, optimize=True)

def add_ornament(stem, path):
    f = "js/events/xmas-tree-data.js"
    s = open(f, encoding="utf-8", newline="").read()
    if path not in s:
        entry = json.dumps([re.sub(r"\W", "_", stem), stem, path], ensure_ascii=False)
        s = s.replace("const XM_ORNAMENTS=[", "const XM_ORNAMENTS=[\n " + entry + ",", 1)
        open(f, "w", encoding="utf-8", newline="").write(s)

def handle_csv(src, dirs, stem, done):
    """題庫 CSV：只覆蓋同名舊檔，欄位須相同；Excel 的 Big5 會轉成 UTF-8。"""
    hits = [p.replace(os.sep, "/") for p in glob.glob("subjects/**/*.csv", recursive=True)]
    hits = [t for t in hits if os.path.basename(t) == stem + ".csv" and is_suffix(dirs, t)]
    if len(hits) != 1:
        why = "找不到同名題庫" if not hits else "同名題庫不只一個，請放進科目子資料夾"
        log.append(f"⚠️ {src}：{why}")
        return
    dst = hits[0]
    if dst in done:
        log.append(f"⚠️ {src}：本批已有另一個檔案寫入 {dst}")
        return
    def read(p):
        raw = open(p, "rb").read()
        for enc in ("utf-8-sig", "cp950"):
            try:
                return raw.decode(enc)
            except UnicodeDecodeError:
                pass
    new, old = read(src), read(dst)
    head = lambda s: [c.strip() for c in next(csv.reader(io.StringIO(s)), [])]
    if new is None or head(new) != head(old) or len(new.strip().splitlines()) < 2:
        log.append(f"⚠️ {src}：編碼、欄位或內容有問題，未覆蓋 {dst}")
        return
    bom = "\ufeff" if open(dst, "rb").read(3) == b"\xef\xbb\xbf" else ""
    open(dst, "w", encoding="utf-8", newline="").write(bom + new)
    done.add(dst)
    os.remove(src)
    log.append(f"✅ 更新 {dst}")

def handle(src, done):
    parts = os.path.relpath(src, INBOX).replace(os.sep, "/").split("/")
    dirs, (stem, ext) = parts[:-1], os.path.splitext(parts[-1])
    stem, ext = stem.strip(), ext.lower()
    if ext == ".csv":
        handle_csv(src, dirs, stem, done)
        return
    if ext not in EXT:
        log.append(f"⚠️ {src}：不支援的格式，請轉成 PNG／JPG／WebP")
        return
    if "pets" in dirs:
        stem = student_name(stem)
    hits = [t for t in targets() if os.path.splitext(os.path.basename(t))[0] == stem and is_suffix(dirs, t)]
    if len(hits) > 1:
        log.append(f"⚠️ {src}：同名目標不只一個（{'、'.join(hits)}），請放進對應子資料夾")
        return
    if hits:
        dst, action = hits[0], "更新"
        with Image.open(dst) as old:
            limit = max(old.size) if old.size != (1, 1) else 1280
    else:
        key = next((d for d in reversed(dirs) if d in NEW_DIR), None)
        folder = NEW_DIR.get(key, STAGING)
        if UNNAMED.match(stem):
            stem = auto_name(folder, {"pets": "新夥伴", "ornaments": "ornament"}.get(key, key or "asset"))
        dst = f"{folder}/{stem}{'.jpg' if key == 'social' else '.webp'}"
        limit = 1344 if key == "social" else 512 if key in ("pets", "ornaments", "xmas") else 1280
        action = "新增"
        if os.path.exists(dst):
            log.append(f"⚠️ {src}：{dst} 已存在，請改名")
            return
    if dst in done:
        log.append(f"⚠️ {src}：本批已有另一個檔案寫入 {dst}")
        return
    try:
        save(src, dst, limit)
    except Exception as e:
        log.append(f"⚠️ {src}：無法讀取（{type(e).__name__}）")
        return
    done.add(dst)
    os.remove(src)
    if action == "新增" and dst.startswith("assets/xmas/ornaments/"):
        add_ornament(stem, dst)
    note = "（尚未接到遊戲）" if action == "新增" and not dst.startswith(("assets/pets/", "assets/xmas/ornaments/")) else ""
    log.append(f"✅ {action} {dst}{note}")

def write_lists():
    pets = sorted(f for f in os.listdir("assets/pets") if os.path.splitext(f)[1].lower() in EXT)
    with open("assets/pets/pets.json", "w", encoding="utf-8") as f:
        json.dump(pets, f, ensure_ascii=False, indent=1)
    code = {p: open(p, encoding="utf-8", errors="ignore").read() for pat in
            ("js/**/*.js", "pages/*.html", "css/*.css", "subjects/*.json", "index.html")
            for p in glob.glob(pat, recursive=True)}
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(["路徑", "尺寸", "KB", "引用位置"])
    for t in sorted(targets()):
        try:
            with Image.open(t) as im:
                size = f"{im.width}×{im.height}"
        except Exception:
            continue
        used = "；".join(p for p, s in code.items() if os.path.basename(t) in s)
        w.writerow([t, size, round(os.path.getsize(t) / 1024), used])
    open("ASSETS-list.csv", "w", encoding="utf-8-sig", newline="").write(out.getvalue())

def main():
    done = set()
    for src in sorted(glob.glob(f"{INBOX}/**/*", recursive=True)):
        if os.path.isfile(src) and os.path.splitext(src)[1].lower() not in (".txt", ".md"):
            handle(src, done)
    write_lists()
    if log:
        text = f"# 最近一次處理結果（{TODAY}）\n\n" + "\n".join(f"- {x}" for x in log) + "\n"
        open(f"{INBOX}/處理結果.md", "w", encoding="utf-8").write(text)
        print(text)

if __name__ == "__main__":
    main()
