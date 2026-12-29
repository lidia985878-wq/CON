#!/usr/bin/env python3
"""把亂碼檔名改成看得懂的名字，並同步改程式引用。可重複執行。"""
import glob, os, shutil

M = {}
def add(folder, new_folder, pairs):
    for p in pairs.split():
        old, new = p.split("=")
        M[f"assets/{folder}/{old}.webp"] = f"assets/{folder}/{new_folder}/{new}.webp"

add("voc", "race", """d127498197=sedan-button 0e2850b574=sedan-car 6760ea88c8=sedan-scene
1047403f26=taxi-button b1cfa34cdf=taxi-car 758e2baa51=taxi-scene
ba20bc07a4=sport-button 2523fe0a21=sport-car 0eacef3de9=sport-scene
21667c8354=suv-button 2dedda1edc=suv-car b36ec488f9=suv-scene
c4a731d412=truck-button cdab1f8116=truck-car aaab047ad9=truck-scene
9fd1aa6c46=dino-scene 6bec2d7f8b=rider-face 1480cf4b1f=rider-face-laugh
44a0e83f2d=rider-dino a1249e3571=rider-granny 0eece0e56e=deco-palm 51b045d5e3=deco-streetlamp""")
add("voc", "worksheets", "dcbb999314=ight f7e1025c9a=ear")
add("xmas", "trees", """245055ebf2=tree-gold 5485951999=tree-macaron b0c384ad76=tree-aurora
82d4d9fe86=tree-cream 5249552862=tree-snow 1c5c4f7de0=tree-red 3e60174fd4=tree-rose
2625e8e506=tree-rainbow c8f87ece0f=tree-crystal 1b8dfd6c3b=tree-sparkle 07774df8eb=tree-starry
6474ab47f0=tree-classic-cut 3c303adeec=tree-classic-scene""")
add("xmas", "ornaments", """0a816d4581=bauble-red 966851a05d=bauble-milktea a686bb1701=bow
ec1e9d7ec8=candy-cane c7acc00599=snowman 9d79901656=gingerbread 972d4b9cb0=candle
37c322508b=snowflake 43ee3e70e7=star 8b0fee8b6a=gift b704458151=dino-sweater
7ad094ab5c=pinecone 914a4ff3ca=office-gingerbread f3470307b3=shiba f4bef2317e=cat
1e05d52912=reindeer c2a5a5b0e5=flying-pig 3a945a0c31=ghost""")
add("xmas", "village", "1b421b8814=village-map")
unused = """0a1bc85f9b 18c0c1e901 2ea22ea7c8 30d60202b5 39b027e998 415b208a0d 55ee531c31
74a2267bcb 822f0a8f2d 88e665b540 9203b545f5 99ea514f79 a21b2dc962 a319528b87 a620a9284e
a8210c9315 c0aba47150 cb198a8734""".split()
add("xmas", "unused", " ".join(f"{h}=portrait-{i:02d}" for i, h in enumerate(unused, 1)))

def main():
    moved = {}
    for old, new in M.items():
        if os.path.isfile(old):
            os.makedirs(os.path.dirname(new), exist_ok=True)
            shutil.move(old, new)
        if os.path.isfile(new):
            moved[old] = new
    files = [f for pat in ("js/**/*.js", "pages/*.html", "css/*.css", "subjects/*.json",
                           "config/*.js", "index.html") for f in glob.glob(pat, recursive=True)]
    for f in files:
        s = t = open(f, encoding="utf-8", newline="").read()
        for old, new in moved.items():
            t = t.replace(old, new)
        if t != s:
            open(f, "w", encoding="utf-8", newline="").write(t)
    print(f"已改名對照 {len(moved)} 個檔案")

if __name__ == "__main__":
    main()
