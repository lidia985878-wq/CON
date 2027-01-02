# 資料夾結構
| 位置 | 內容 |
|---|---|
| js/core、pet、doll、minigames、maps、events、assessment | 各系統程式 |
| css/ | 樣式 |
| subjects/科目/ | 題庫、地圖、aptitude.csv（學力測驗題） |
| assets/、data/、pages/、config/ | 圖片、寵物能力表、獨立頁面、設定 |

# 專案維護說明

## 寵物對戰
- **隊伍編輯**：`js/pet/team.js`。野生對手等級＝出戰隊員平均等級 -2～+1（範圍在 `js/pet/battle-config.js` 的 `WILD_LV_RANGE`）。
- **飾品／家具／主題效果**：數值集中在 `js/pet/gear.js`。新增飾品或家具時，在這裡加一筆才有效果。
- **技能樹**：`js/pet/skills.js`（招式欄上限、遺忘花費、技能點）。
- **原創角色與進化外觀**：`js/pet/art.js`。
- **單字宇宙（VOC）**：`pages/voc.html`、`js/events/voc.js`。氣球、撈魚、BOSS、打地鼠的圖片在 `assets/voc/games/`，同檔名覆蓋即可換圖。換算比例在 `config/settings.js` 的 `VOC_COINS_PER_STAR`。
- **句型排列**：`pages/sentence.html`（英文科副本）。單元與句子在檔內的 `DATA`、總複習在 `UNIT_META`，選單卡片上的名稱和句數要一起改；錯題跟著玩家帳號。其他獨立頁面副本在 `js/core/navigation.js` 的 `EXTRA_DUNGEONS` 新增，科目按鈕的副本數會自動更新。
- **聖誕村**：裝飾工作室在 `pages/xmas-tree.html`，圖片在 `assets/xmas/`。樹與裝飾品清單在 `js/events/xmas-tree-data.js`（學生寵物不放進裝飾品）。聖誕副本直接使用這個村子，小屋單字來自 `subjects/english/christmas.csv`（level 1–12），每模式題數在 `js/events/christmas.js` 的 `XM_PER_MODE`。
- **測試帳號**（`js/core/player.js` 的 `DEV`）：全部寵物、裝備、技能與地圖開放；正式開放前請移除。
- **好感度與劇情**：`js/pet/bond.js`（提示機率、每日次數；在 `STORIES` 新增劇情）。
- **社會科每關題數**：`js/core/quiz.js` 的 `QUIZ_PER_LEVEL`（20 題）。該關題庫全部出過一輪前不重複。
- **全破再挑戰獎勵**：`config/settings.js` 的 `REPLAY_REWARD`（分數倍率、額外星星）。
- **答題秒數**：`js/core/timer.js` 的 `ANSWER_TIME`。
- **邀請等級上限**：`js/pet/link.js` 的 `CATCH_CAP`。
- **圖鑑**：`js/pet/dex.js`、`css/team-dex.css`。

## 一般事項
- **新增寵物**：把新圖片上傳到 `assets/pets` 資料夾即可。
- **新增科目**：準備一個 CSV（建議存成「CSV UTF-8」），再到 `subjects/subjects.json` 加一筆。兩筆之間要有逗號；`id` 用英文或數字，上線後不要再改。
- **培養加成**：國文、數學、自然的加成，要新增科目且 `id` 為 `chinese`、`math`、`science` 時才會生效。
- **待辦（正式開放前）**：移除 `js/core/` 裡的開發測試帳號（搜尋 `DEV`）。
- 想改社會科加碼關秒數的話，在 js/ 資料夾搜尋下面這行，修改 40：

const bonusSeconds=()=>isQuiz()?40:20;

●想用自己畫的進化圖，在 assets/pets/ 放 cat_stage2.png、cat_stage3.png 這類檔案即可取代。

# 題庫維護說明（全部可在 GitHub 網頁完成）

## 社會科檔案
| 副本 | 題庫 | 地圖 |
|---|---|---|
| 七上 | subjects/social/social_7a.csv | subjects/social/social-map-7a.jpg |
| 七下 | subjects/social/social_7b.csv | subjects/social/social-map-7b.jpg |
| 八上 | subjects/social/social_8a.csv | subjects/social/social-map-8a.jpg |
| 八下 | subjects/social/social_8b.csv | subjects/social/social-map-8b.jpg |
| 九上 | subjects/social/social_9a.csv | subjects/social/social-map-9a.jpg |
| 九下 | subjects/social/social_9b.csv | subjects/social/social-map-9b.jpg |

## 新增或修改題目
1. 點開 CSV → 右上角鉛筆圖示。
2. 在最後新增一列：`question,answer,wrong1,wrong2,wrong3,hint,level`
3. `level` 是關卡 1–10；`hint` 可留空；內容含半形逗號時，整格用 `"` 包起來。
4. 按 **Commit changes**。

大量修改：用 Excel 編輯後另存「CSV UTF-8」，以 **Add file → Upload files** 同名覆蓋。

## 新增副本
上傳新的 CSV 和地圖，再到 `subjects/subjects.json` 的社會科 `dungeons` 最後面複製一段，修改：
- `id`：新的英數代號（例如 `7c`），不可重複
- `name`、`desc`、`file`、`map`（`places` 每行是 `["地點", 左右%, 上下%]`）

上線後**不要更改既有的 `id` 或調換第一個副本**，否則學生紀錄會對不上。
第一個社會副本刻意不填 `id`，用來沿用舊紀錄。

## 自動檢查
**Add file → Create new file**，檔名輸入 `.github/workflows/check-bank.yml`，貼上 `check-bank.yml` 的內容。
之後每次 Commit，到 **Actions** 頁籤看結果：綠勾代表通過，紅叉點進去可看到哪一檔第幾列有問題。
檢查不會阻擋網站更新，看到紅叉請儘快修正。
