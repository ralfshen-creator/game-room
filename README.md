# game-room · 懷舊遊戲間

在瀏覽器裡直接玩的懷舊桌面小遊戲，Windows 7 Aero 風格介面。打開網頁先進入「遊戲大廳」，點一款遊戲就開始：

- 接龍（Klondike）
- 蜘蛛紙牌
- 新接龍（FreeCell）
- 麻將配對
- 方塊遊戲（原創落下方塊）
- 泡泡射擊（原創泡泡射擊）
- 貪食蛇
- 連珠射手（原創彈珠鏈射擊）
- 傷心小棧（紅心牌）
- 踩地雷
- 彈珠檯「霓虹彗星」（原創台）

純 HTML / CSS / JavaScript，不需要建置步驟。用任何靜態伺服器開啟 `index.html` 即可，例如：

```
python -m http.server 8765
```

最佳紀錄存在瀏覽器的 localStorage。

## 帳號與排行榜

玩家可以註冊帳號（Email 或 Google），最佳成績會上傳到各遊戲的排行榜（Firebase Authentication + Firestore）。設定步驟見 [firebase/設定說明.md](firebase/設定說明.md)；`js/config.js` 的 `FIREBASE_CONFIG` 是 `null` 時這個功能會自動關閉。

## 網址

https://game-room.one-taiwan.com （GitHub Pages ＋ 自訂網域，`CNAME` 檔指定網域，HTTPS 由 GitHub 自動簽發）
