# 美術素材更新指南

盤點日期：2026-12-29。逐檔清單在 `ASSETS-list.csv`（用 Excel 開啟，可篩選）。

## 一、批次上傳就會更新

把圖片（可一次多張）上傳到對應資料夾並合併到 `main`，GitHub Actions「整理素材」會自動轉檔、壓縮、命名，並更新 `assets/manifest.js` 和 `assets/pets/pets.json`。這兩個檔案不要手改。

### 放進資料夾＝新增一個素材

| 類別 | 資料夾 |
|---|---|
| 寵物 | `assets/pets/`（進化圖：`名稱_stage2`、`名稱_stage3`） |
| 撈魚角色 | `assets/voc/games/fish/creatures/` |
| 氣球 | `assets/voc/games/balloons/items/` |
| BOSS／攻擊特效 | `assets/voc/games/boss/monsters/`、`shots/` |
| 地鼠 | `assets/voc/games/mole/moles/` |
| 聖誕裝飾 | `assets/xmas/ornaments/`（檔名結尾 `_稀有` 為稀有） |
| 家具 | `assets/furniture/` |
| 紙娃娃 | `assets/doll/部位/`：hair、face、top、bottom、shoes、hat、item、bg |
| 寵物配飾 | `assets/accessories/部位/`：head、face、neck、deco |

- 檔名和現有項目相同＝換掉那一個。
- `IMG_1234`、`截圖…`、亂碼會自動命名（`fish-01`、`寵物01`）。請上傳後改成合適的名稱；寵物要在學生收集前改。
- 寵物檔名若是座號＋姓名（如 `705 王小明`），會改成姓＋拼音首字母（`王HM`，與現有寵物一致）。代號已存在時不覆蓋，改存 `王HM2`；同一人換圖請直接用代號當檔名。沒有座號的姓名不會被改。多音字請自行核對。原始檔名仍會留在版本紀錄，請盡量上傳前先改好。
- 裝飾、家具、紙娃娃的顯示名稱和價格，可在 `config/asset-labels.json` 設定。

### 紙娃娃：上傳就會自動對位

把圖放進 `assets/doll/部位/` 即可。整理工具會裁掉透明邊、依部位算好大小位置，並更新清單；不必自己對齊畫布。

| 部位 | 請這樣畫（透明背景、正面、一張一件） |
|---|---|
| hair | 整頂假髮，臉的位置挖空 |
| hat | 單一帽子或髮箍；垂掛的緞帶可以保留 |
| top / bottom | 正面平放的衣服、褲裙 |
| shoes | 一雙正面、左右分開（中間要有空隙）最準；斜放重疊的也能用，但貼合度較差 |
| face | 只畫五官或眼鏡 |
| item | 單一手持物 |
| bg | 不透明的整張背景（衣服別放這裡） |

某一件位置不滿意，在 `config/asset-labels.json` 微調（單位是 200×260 畫布的點，y 越大越下面）：

```json
"doll": { "hat": { "hat-02": { "name": "官帽", "cost": 5, "fit": { "dy": 6, "scale": 0.9 } } } }
```

帽子種類判斷錯時可加 `"kind"`：`cap` 包頭（會蓋住頭頂頭髮）、`brim` 寬帽簷、`crown` 束髮冠、`band` 髮箍。它只影響圖層是否藏頭髮，大小位置請用 `dx`、`dy`、`scale`。

### 固定位置＝用同主檔名替換

背景、賽車、角色、學習單、聖誕樹、網站圖、地圖：上傳到原資料夾，主檔名相同即可（副檔名不限，會自動轉回原格式）。看不出要換哪一張的檔案不會生效，Actions 紀錄會出現警告。

題庫 CSV：直接上傳覆蓋 `subjects/` 裡的同名檔。新增社會科地圖或副本仍要改 `subjects/subjects.json`。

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

1. 點進目標資料夾，按 **Add file → Upload files**，拖入圖片（一次最多 100 個）。
2. 選 **Create a new branch and start a pull request**，請另一位協作者看過後按 **Merge**。
3. 到 **Actions** 看「整理素材」是否綠勾（合併後才會執行），幾分鐘後重新整理網站確認。

改壞了：在該 Pull Request 或版本紀錄按 **Revert**。

## 四、不可以做的事

- **不要改寵物的檔名。** 檔名是寵物的識別碼，改了之後學生已收集的紀錄可能對不上。只換副檔名（`.png` → `.webp`）沒關係，但舊檔要刪掉。
- 固定位置的圖（背景、賽車等）用新檔名上傳不會出現在遊戲。
- 不要上傳含學生全名、座號、照片或其他個資的檔案。這是公開的專案。
- 不要刪 `此檔勿刪.txt`、`此檔不可刪.txt`。

## 五、資料夾架構

| 內容 | 位置 |
|---|---|
| 寵物 | `assets/pets/` |
| 單字宇宙遊戲／賽車／角色／學習單 | `assets/voc/games/`、`race/`、`characters/`、`worksheets/` |
| 聖誕樹、村莊／裝飾／未使用 | `assets/xmas/`、`trees/`、`ornaments/`、`unused/` |
| 地圖 | `subjects/科目/` |
| 網站圖 | `assets/img/` |

## 六、待處理事項

1. **寵物圖上的個資**：部分人像的衣服上看得到編號，若是學號建議抹掉。公開學生肖像前，請確認已取得同意。
2. **舊檔名仍在版本紀錄裡**：改名不會清掉歷史。需要清除時，要由專案管理者重寫 Git 歷史。
3. **可能放錯的寵物**：`潘PJ 孵化` 會被當成另一隻寵物。若它是進化圖，應使用 `_stage2` 命名。
4. **寵物清單讀取限制**：GitHub API 每個網路位址每小時限 60 次；超過時改讀瀏覽器快取或 `pets.json`，所以 `pets.json` 要跟著更新。
5. **未使用的檔案**：`assets/xmas/unused/` 有 18 張、`subjects/english/xmas-map.jpg`、`assets/img/arc-pond`。確認後可刪。
6. **暫存區**：單字宇宙已用掉的 18 張可以刪除。`地圖NEW.jpeg`、`觀高地圖.webp` 尚未接到遊戲。

### 改寵物名稱時
寵物名稱就是紀錄的識別碼。改名要同時：在 `js/core/navigation.js` 的 `PET_RENAMED` 加對照、在 `MON_TYPE_OF`（`js/pet/battle-config.js`）與 `EVO_KIT`（`js/pet/art.js`）固定原本的屬性和外觀。
