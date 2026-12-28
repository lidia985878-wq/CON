window.GSHEET_URL = "";
/* 單字宇宙：每累積幾枚金幣換 1 顆通用星星 */
window.VOC_COINS_PER_STAR = 50;
/* 副本主線全部通關後，再次挑戰的獎勵：通關分數倍率、額外星星 */
window.REPLAY_REWARD = {scoreRate: 2, stars: 2};
window.QUESTIONS_URL = "subjects/english/questions.csv";
/* 老師部署 Apps Script 後，把網址填在上面的 GSHEET_URL；QUESTIONS_URL 是英文題庫位置 */
window.addEventListener("DOMContentLoaded", initSubjects);
