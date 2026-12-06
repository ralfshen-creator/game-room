// 帳號與排行榜設定（Firebase）。保持 null 時網站照常運作，只是沒有登入和排行榜。
// 到 Firebase 主控台 → 專案設定 → 你的應用程式，把 firebaseConfig 大括號裡的內容貼在這裡。
// 這些值不是密碼，放在網頁裡是 Firebase 的正常用法；資料安全靠 firebase/firestore.rules。
// 設定步驟見 firebase/設定說明.md。
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyB9HY-TXyC6yleo-ciy5AecjXpGF38e0qA",
  authDomain: "game-room-fc723.firebaseapp.com",
  projectId: "game-room-fc723",
  storageBucket: "game-room-fc723.firebasestorage.app",
  messagingSenderId: "774260864833",
  appId: "1:774260864833:web:be5ee0190adfca153993c0"
};
