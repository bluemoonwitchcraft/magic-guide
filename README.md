# 青月魔法使用手冊

網址：https://guide.seerhuang.blog

## 更新內容
1. 修改 Google Sheet：「產品」「併用規則」「答客問」「搭配秘方」四個分頁都會直接影響手冊。
2. 到本專案的 **Actions → 更新手冊 → Run workflow**。
3. 一兩分鐘後網站更新；手冊首頁最下方會顯示「資料更新」時間。

如果 Sheet 有寫錯，該次更新會停下來（網站維持舊版），Actions 頁面的紅色 ✖ 會列出要修正的列與欄位。

## 專案結構
- `src/`：網頁外框（shell.html）、程式（app.js）、規則文字預設值（rules.js）、基本資料（data.js、extra.js）、圖示
- `brand/`：品牌圖檔
- `tools/build.js`：讀 Sheet → 檢查 → 產生 `dist/`
- `tools/sheetmerge.js`：把 Sheet 內容套用到產品資料
- `tools/sheettabs.js`：讀「併用規則」「答客問」「搭配秘方」分頁並檢查

## 規則文字只有一份
使用順序、能不能一起用的每一句話都在 Sheet「併用規則」分頁（預設值在 `src/rules.js`），各頁用 `rule('代號')` 取字。要新增一條規則：在 `rules.js` 加一列、在程式裡用 `rule()` 引用、在 Sheet 加同代號的一列。
- `.github/workflows/deploy.yml`：「更新手冊」按鈕
