# 帳號與排行榜設定（Supabase）

網站本身放在 GitHub Pages；帳號和排行榜用 Supabase 的免費方案。
`js/config.js` 的 `url` 和 `key` 留空時，網站照常運作，只是沒有登入和排行榜。

## 1. 建立專案

1. 到 <https://supabase.com> 註冊並登入。
2. 按 **New project**，名稱隨意（例如 `game-room`），區域選 **Northeast Asia (Tokyo)** 或 **Southeast Asia (Singapore)**，設一組資料庫密碼（自己保管，網站用不到）。

## 2. 建立資料表

1. 左側選 **SQL Editor** → **New query**。
2. 把 `supabase/schema.sql` 整份貼上，按 **Run**。重複執行也安全。

## 3. 設定登入網址

**Authentication → URL Configuration**：

- **Site URL**：`https://game-room.one-taiwan.com`
- **Redirect URLs** 加一筆：`https://game-room.one-taiwan.com/**`

確認信和重設密碼信裡的連結會帶玩家回到網站並自動登入。

## 4. 寄信設定（建議）

Supabase 內建的寄信服務每小時只能寄很少封，只適合測試。正式開放前二選一：

- **Authentication → Emails → SMTP Settings** 接上自己的寄信服務（例如 Resend、SendGrid、Gmail SMTP）。
- 或到 **Authentication → Sign In / Providers → Email** 關掉 **Confirm email**：註冊後直接登入，不寄確認信（但忘記密碼仍需要寄信）。

信件內容可在 **Authentication → Emails → Templates** 改成中文。

## 5. 填入網站設定

**Project Settings → API Keys**（或 **Data API**）複製：

- **Project URL**，例如 `https://abcdefgh.supabase.co`
- **anon / publishable key**

填進 `js/config.js`，推上 GitHub 就完成了。
這把 key 本來就是公開給網頁用的；**service_role / secret key 絕對不要放進網站**。

## 排行榜規則

- 每位玩家在每個榜只保留最佳成績；分數類越高越好，時間類（新接龍、麻將、踩地雷）越短越好。
- 成績只能透過 `submit_score` 函式寫入，會檢查遊戲名稱和合理範圍；玩家無法改別人的資料。
- 分數是在瀏覽器裡算的，懂技術的人仍可能送出假分數。要清掉可疑紀錄，到 **Table Editor → best** 刪掉那一列即可。
- 傷心小棧沒有單一分數，所以沒有排行榜。
