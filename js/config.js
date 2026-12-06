// 帳號與排行榜設定：填入 Supabase 專案的 Project URL 和 anon（publishable）key 就會啟用。
// 這把 key 本來就是公開給網頁用的，安全由資料庫權限規則（supabase/schema.sql）把關。
// 兩個都留空時，網站照常運作，只是沒有登入和排行榜。
window.CLOUD = {
  url: '',
  key: ''
};
