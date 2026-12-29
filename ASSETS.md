# 美術素材更新指南

盤點日期：2026-12-29。逐檔清單在 `ASSETS-list.csv`（用 Excel 開啟，可篩選）。

## 一、我要更新某樣東西

| 想做的事 | 放哪裡 | 檔名規則 | 要改程式嗎 |
|---|---|---|---|
| 新增寵物 | `assets/pets/` | 檔名就是寵物名稱；學生用姓氏＋拼音首字母（如 `王XM.webp`），**不放全名或班級座號** | 不用；建議順手把檔名加進 `assets/pets/pets.json` |
| 換寵物的圖 | `assets/pets/` | **主檔名完全相同** | 不用 |
| 寵物進化圖 | `assets/pets/` | `寵物名_stage2.png`、`寵物名_stage3.png` | 不用 |
| 換社會科地圖 | `subjects/social/` | `social-map-7a.jpg`（7a～9b） | 地點位置變了才改 `subjects/subjects.json` 的 `places` |
| 新增副本地圖 | `subjects/科目/` | 英文小寫和連字號 | 改 `subjects/subjects.json` |
| 換孔廟地圖 | `subjects/english/temple-map.png` | 同檔名 | 地點位置變了才改 `js/maps/medieval.js` |
| 換單字宇宙四個遊戲的圖 | `assets/voc/games/遊戲名/` | 同檔名 | 不用（數量不變時） |
| 換賽車、學習單圖 | `assets/voc/` | 同檔名（先查清單） | 不用 |
| 換聖誕樹、裝飾品 | `assets/xmas/` | 同檔名（先查清單） | 不用 |
| 新增聖誕裝飾品 | `assets/xmas/` | 英文小寫和連字號 | 在 `js/events/xmas-tree-data.js` 的 `XM_ORNAMENTS` 加一筆 |
| 紙娃娃新衣服、髮型 | 沒有圖片檔，是程式畫的 | | 改 `js/doll/doll.js`：`DOLL_SLOTS` 加項目，`dollSVG` 加畫法 |
| 寵物配飾、小屋家具 | 沒有圖片檔，用表情符號 | | 配飾 `ACC_CATALOG`（`js/doll/doll.js`）、家具 `PR_FURNITURE`（`js/pet/room.js`），效果在 `js/pet/gear.js` |

還沒決定怎麼用的圖，先放 `(素材暫存區)/`。這裡的圖**不會出現在遊戲裡**。

## 二、各類圖片規格

| 類別 | 格式與尺寸 | 注意事項 |
|---|---|---|
| 寵物 | 正方形、透明背景，建議 512×512 WebP、200 KB 以內 | JPEG 沒有透明背景，會出現白底 |
| 社會科地圖 | 1344×756 JPG | 路徑點位置盡量和舊圖一致 |
| 撈魚角色（9 張） | 透明背景，長邊 320 | 一律面向右 |
| 撈魚背景 | `board.webp` 1280×1200、`page.webp` 1280×800 | 上方留空白題目牌，圖上不要寫字 |
| 氣球（`balloon1`～`8`） | 透明背景，長邊 300 | `bg.webp` 1280×1200，上方留題目牌 |
| BOSS | `godzilla.webp` 長邊 520、面向左；`shot-*.webp` 長邊 200 | `bg.webp` 1280×1000，上方留題目牌 |
| 打地鼠 | `mole.webp` 長邊 360；`bg.webp` 1100×675 | 背景的 9 個洞位置要和現在一樣 |

## 三、上傳步驟（GitHub 網頁即可完成）

1. 在 GitHub 點進**目標資料夾**，再按 **Add file → Upload files**。
2. 拖入圖片，確認檔名和上表一致（大小寫、空格、副檔名都算）。
3. 下方選 **Create a new branch and start a pull request**。
4. 說明寫清楚「換了什麼、為什麼」，例如「換七上地圖：修正地名」。
5. 另一位協作者看過圖片後按 **Merge**。
6. 等幾分鐘，重新整理網站（手機請關掉分頁重開），實際進那一關確認。

改壞了：到該 Pull Request 按 **Revert**。

## 四、不可以做的事

- **不要改寵物的檔名。** 檔名是寵物的識別碼，改了之後學生已收集的紀錄可能對不上。只換副檔名（`.png` → `.webp`）沒關係，但舊檔要刪掉。
- 不要只上傳新檔名就以為換好了。除了寵物，其他圖片都要程式指到它才會出現。
- 不要上傳含學生全名、座號、照片或其他個資的檔案。這是公開的專案。
- 不要刪 `此檔勿刪.txt`、`此檔不可刪.txt`。
- 不要覆蓋 `assets/voc/`、`assets/xmas/` 的圖之前沒查清單：檔名是亂碼，很容易換錯張。

## 五、資料夾架構

現況與建議並列。**建議路徑尚未實行**，搬檔要同時改程式，請整批處理。

| 內容 | 現在 | 建議 | 優先度 |
|---|---|---|---|
| 寵物 | `assets/pets/` | 維持不動（程式固定讀這裡） | — |
| 單字宇宙遊戲 | `assets/voc/games/遊戲名/` | 維持 | — |
| 賽車 | `assets/voc/亂碼.webp` | `assets/voc/race/car-taxi.webp` 等 | 中 |
| 學習單 | `assets/voc/亂碼.webp` | `assets/voc/worksheets/ear.webp` | 中 |
| 聖誕村 | `assets/xmas/亂碼.webp` | `assets/xmas/trees/`、`ornaments/`，用中英可讀的名稱 | 中 |
| 地圖 | 分散在 `subjects/`、`assets/xmas/` | `assets/maps/科目/` | 低 |
| 網站圖 | `assets/img/` | 維持 | — |

## 六、待處理事項

1. **寵物圖上的個資**：部分人像的衣服上看得到編號，若是學號建議抹掉。公開學生肖像前，請確認已取得同意。
2. **舊檔名仍在版本紀錄裡**：改名不會清掉歷史。需要清除時，要由專案管理者重寫 Git 歷史。
3. **可能放錯的寵物**：`潘PJ 孵化` 會被當成另一隻寵物。若它是進化圖，應使用 `_stage2` 命名。
4. **寵物清單讀取限制**：GitHub API 每個網路位址每小時限 60 次；超過時改讀瀏覽器快取或 `pets.json`，所以 `pets.json` 要跟著更新。
5. **未使用的檔案**：`assets/xmas/` 有 18 張、`subjects/english/xmas-map.jpg`、`assets/img/arc-pond`。確認後可刪。
6. **暫存區**：單字宇宙已用掉的 18 張可以刪除。`地圖NEW.jpeg`、`觀高地圖.webp` 尚未接到遊戲。

### 改寵物名稱時
寵物名稱就是紀錄的識別碼。改名要同時：在 `js/core/navigation.js` 的 `PET_RENAMED` 加對照、在 `MON_TYPE_OF`（`js/pet/battle-config.js`）與 `EVO_KIT`（`js/pet/art.js`）固定原本的屬性和外觀。
