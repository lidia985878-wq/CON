# 專案維護說明

## 一般事項
- **新增寵物**：把新圖片上傳到 `assets/pets` 資料夾即可。
- **新增科目**：準備一個 CSV（建議存成「CSV UTF-8」），再到 `subjects.json` 加一筆。兩筆之間要有逗號；`id` 用英文或數字，上線後不要再改。
- **培養加成**：國文、數學、自然的加成，要新增科目且 `id` 為 `chinese`、`math`、`science` 時才會生效。
- **待辦（正式開放前）**：移除 `index.html` 裡的開發測試帳號（搜尋 `DEV`）。
- 想改社會科加碼關秒數的話，在 index.html 搜尋下面這行，修改 40：

const bonusSeconds=()=>isQuiz()?40:20;

●想用自己畫的進化圖，在 assets/pets/ 放 cat_stage2.png、cat_stage3.png 這類檔案即可取代。

# 題庫維護說明（全部可在 GitHub 網頁完成）

## 社會科檔案
| 副本 | 題庫 | 地圖 |
|---|---|---|
| 七上 | social_7a.csv | social-map-7a.jpg |
| 七下 | social_7b.csv | social-map-7b.jpg |
| 八上 | social_8a.csv | social-map-8a.jpg |
| 八下 | social_8b.csv | social-map-8b.jpg |
| 九上 | social_9a.csv | social-map-9a.jpg |
| 九下 | social_9b.csv | social-map-9b.jpg |

## 新增或修改題目
1. 點開 CSV → 右上角鉛筆圖示。
2. 在最後新增一列：`question,answer,wrong1,wrong2,wrong3,hint,level`
3. `level` 是關卡 1–10；`hint` 可留空；內容含半形逗號時，整格用 `"` 包起來。
4. 按 **Commit changes**。

大量修改：用 Excel 編輯後另存「CSV UTF-8」，以 **Add file → Upload files** 同名覆蓋。

## 新增副本
上傳新的 CSV 和地圖，再到 `subjects.json` 的社會科 `dungeons` 最後面複製一段，修改：
- `id`：新的英數代號（例如 `7c`），不可重複
- `name`、`desc`、`file`、`map`（`places` 每行是 `["地點", 左右%, 上下%]`）

上線後**不要更改既有的 `id` 或調換第一個副本**，否則學生紀錄會對不上。
第一個社會副本刻意不填 `id`，用來沿用舊紀錄。

## 自動檢查
**Add file → Create new file**，檔名輸入 `.github/workflows/check-bank.yml`，貼上 `check-bank.yml` 的內容。
之後每次 Commit，到 **Actions** 頁籤看結果：綠勾代表通過，紅叉點進去可看到哪一檔第幾列有問題。
檢查不會阻擋網站更新，看到紅叉請儘快修正。
