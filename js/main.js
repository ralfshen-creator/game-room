// Desktop + window manager
{
  const R = Retro, P = R.SUIT;
  const $ = (s, r = document) => r.querySelector(s);
  const desk = $('#desk'), win = $('#win'), wb = $('.wb', win), mb = $('.menubar', win), sbs = [...$('.sb', win).children];
  const tEl = $('.tb .t', win), tiEl = $('.tb .ti', win), tasks = $('#tasks'), smenu = $('#smenu');

  const ICON = {
    home: `<svg viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="12" fill="#1662b8" stroke="#06306a" stroke-width="2"/><rect x="5" y="5" width="54" height="26" rx="11" fill="#fff" opacity=".22"/><rect x="12" y="12" width="18" height="18" rx="4" fill="#ffcf3f"/><rect x="34" y="12" width="18" height="18" rx="4" fill="#ff5a6e"/><rect x="12" y="34" width="18" height="18" rx="4" fill="#4fd17a"/><rect x="34" y="34" width="18" height="18" rx="4" fill="#fff"/></svg>`,
    solitaire: `<svg viewBox="0 0 64 64"><g stroke="#222" stroke-width="1.6"><rect x="6" y="4" width="30" height="42" rx="3" fill="#b3202a"/><rect x="15" y="11" width="30" height="42" rx="3" fill="#fff"/><rect x="24" y="18" width="30" height="42" rx="3" fill="#fff"/></g><path transform="translate(29 33) scale(.2)" d="${P[0]}"/><text x="27" y="30" font-size="10" font-weight="700" font-family="Georgia">A</text><path transform="translate(18 14) scale(.08)" fill="#c8102e" d="${P[1]}"/></svg>`,
    spider: `<svg viewBox="0 0 64 64"><g stroke="#222" stroke-width="1.6"><rect x="4" y="8" width="26" height="38" rx="3" fill="#fff"/><rect x="34" y="8" width="26" height="38" rx="3" fill="#fff"/><rect x="4" y="18" width="26" height="38" rx="3" fill="#fff"/><rect x="34" y="18" width="26" height="38" rx="3" fill="#fff"/></g><g stroke="#111" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M32 30l-12-8-6 4M32 33l-14-2-6 6M32 36l-13 5-4 8M32 39l-9 9-2 8M32 30l12-8 6 4M32 33l14-2 6 6M32 36l13 5 4 8M32 39l9 9 2 8"/></g><ellipse cx="32" cy="36" rx="6" ry="8" fill="#111"/><circle cx="32" cy="26" r="4.5" fill="#111"/><circle cx="30.3" cy="25" r="1" fill="#c8102e"/><circle cx="33.7" cy="25" r="1" fill="#c8102e"/></svg>`,
    freecell: `<svg viewBox="0 0 64 64"><g stroke="#1b6b3a" stroke-width="1.6" fill="#2f9a55"><rect x="3" y="4" width="13" height="18" rx="2"/><rect x="18" y="4" width="13" height="18" rx="2"/></g><g stroke="#222" stroke-width="1.6"><rect x="33" y="4" width="13" height="18" rx="2" fill="#fff"/><rect x="48" y="4" width="13" height="18" rx="2" fill="#fff"/><rect x="8" y="26" width="24" height="34" rx="3" fill="#fff"/><rect x="32" y="30" width="24" height="30" rx="3" fill="#fff"/></g><path transform="translate(35 8) scale(.09)" fill="#c8102e" d="${P[1]}"/><path transform="translate(50 8) scale(.09)" d="${P[0]}"/><path transform="translate(13 34) scale(.14)" d="${P[3]}"/><path transform="translate(37 38) scale(.14)" fill="#c8102e" d="${P[2]}"/></svg>`,
    mahjong: `<svg viewBox="0 0 64 64"><g stroke="#6f6146" stroke-width="1.5"><rect x="8" y="16" width="26" height="36" rx="4" fill="#a89770"/><rect x="11" y="13" width="26" height="36" rx="4" fill="#fbf8ef"/><rect x="28" y="12" width="26" height="36" rx="4" fill="#a89770"/><rect x="31" y="9" width="26" height="36" rx="4" fill="#fbf8ef"/></g><text x="24" y="38" font-size="18" font-weight="700" fill="#c8102e" text-anchor="middle" font-family="Noto Sans TC,sans-serif">中</text><g fill="#1d5fb3"><circle cx="38" cy="18" r="3.4"/><circle cx="50" cy="18" r="3.4"/><circle cx="44" cy="27" r="3.4"/><circle cx="38" cy="36" r="3.4"/><circle cx="50" cy="36" r="3.4"/></g></svg>`,
    blocks: `<svg viewBox="0 0 64 64"><g stroke="#0b2350" stroke-width="1.5"><rect x="8" y="36" width="12" height="12" rx="2" fill="#ff5468"/><rect x="20" y="36" width="12" height="12" rx="2" fill="#ff5468"/><rect x="20" y="48" width="12" height="12" rx="2" fill="#ff5468"/><rect x="32" y="48" width="12" height="12" rx="2" fill="#ff5468"/><rect x="8" y="48" width="12" height="12" rx="2" fill="#4c78ff"/><rect x="44" y="48" width="12" height="12" rx="2" fill="#ffc93a"/><rect x="44" y="36" width="12" height="12" rx="2" fill="#ffc93a"/><rect x="26" y="4" width="12" height="12" rx="2" fill="#36c9f5"/><rect x="26" y="16" width="12" height="12" rx="2" fill="#36c9f5"/><rect x="14" y="16" width="12" height="12" rx="2" fill="#36c9f5"/><rect x="38" y="16" width="12" height="12" rx="2" fill="#36c9f5"/></g><g fill="#fff" opacity=".45"><rect x="10" y="38" width="8" height="4" rx="1"/><rect x="22" y="38" width="8" height="4" rx="1"/><rect x="28" y="6" width="8" height="4" rx="1"/><rect x="16" y="18" width="8" height="4" rx="1"/><rect x="40" y="18" width="8" height="4" rx="1"/><rect x="46" y="38" width="8" height="4" rx="1"/></g></svg>`,
    bubbles: `<svg viewBox="0 0 64 64"><circle cx="14" cy="13" r="9" fill="#ff4d5e" stroke="#b0182b" stroke-width="1.6"/><circle cx="15.35" cy="14.8" r="6.4799999999999995" fill="#b0182b" opacity=".25"/><ellipse cx="11.120000000000001" cy="9.4" rx="3.42" ry="1.98" fill="#fff" opacity=".85" transform="rotate(-30 11.120000000000001 9.4)"/><circle cx="32" cy="13" r="9" fill="#ffd23a" stroke="#c28a00" stroke-width="1.6"/><circle cx="33.35" cy="14.8" r="6.4799999999999995" fill="#c28a00" opacity=".25"/><ellipse cx="29.12" cy="9.4" rx="3.42" ry="1.98" fill="#fff" opacity=".85" transform="rotate(-30 29.12 9.4)"/><circle cx="50" cy="13" r="9" fill="#3d8bff" stroke="#1546a8" stroke-width="1.6"/><circle cx="51.35" cy="14.8" r="6.4799999999999995" fill="#1546a8" opacity=".25"/><ellipse cx="47.12" cy="9.4" rx="3.42" ry="1.98" fill="#fff" opacity=".85" transform="rotate(-30 47.12 9.4)"/><circle cx="23" cy="28.5" r="9" fill="#4fd16a" stroke="#1d8a35" stroke-width="1.6"/><circle cx="24.35" cy="30.3" r="6.4799999999999995" fill="#1d8a35" opacity=".25"/><ellipse cx="20.12" cy="24.9" rx="3.42" ry="1.98" fill="#fff" opacity=".85" transform="rotate(-30 20.12 24.9)"/><circle cx="41" cy="28.5" r="9" fill="#ff4d5e" stroke="#b0182b" stroke-width="1.6"/><circle cx="42.35" cy="30.3" r="6.4799999999999995" fill="#b0182b" opacity=".25"/><ellipse cx="38.12" cy="24.9" rx="3.42" ry="1.98" fill="#fff" opacity=".85" transform="rotate(-30 38.12 24.9)"/><circle cx="32" cy="44" r="8" fill="#b06bff" stroke="#6a24b8" stroke-width="1.6"/><circle cx="33.2" cy="45.6" r="5.76" fill="#6a24b8" opacity=".25"/><ellipse cx="29.44" cy="40.8" rx="3.04" ry="1.76" fill="#fff" opacity=".85" transform="rotate(-30 29.44 40.8)"/><path d="M28 62V52l-4 0 8-9 8 9-4 0v10z" fill="#e8f0fb" stroke="#2b3a55" stroke-width="1.4"/></svg>`,
    snake: `<svg viewBox="0 0 64 64"><path d="M12 50C12 40 22 40 30 40S48 40 48 30 38 20 30 20 18 16 22 10" fill="none" stroke="#0b3a1c" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 50C12 40 22 40 30 40S48 40 48 30 38 20 30 20 18 16 22 10" fill="none" stroke="#3fc46a" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 50C12 40 22 40 30 40S48 40 48 30 38 20 30 20 18 16 22 10" fill="none" stroke="#9ff0b4" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" transform="translate(-1 -2)" opacity=".8"/><circle cx="23" cy="9" r="7.5" fill="#34b85e" stroke="#0b3a1c" stroke-width="1.6"/><circle cx="20.5" cy="7.5" r="2" fill="#fff"/><circle cx="26" cy="7.5" r="2" fill="#fff"/><circle cx="20.8" cy="7" r="1" fill="#111"/><circle cx="26.3" cy="7" r="1" fill="#111"/><circle cx="46" cy="52" r="7" fill="#f2343f" stroke="#8a0f18" stroke-width="1.4"/><path d="M46 45q1-4 4-5" stroke="#5a3412" stroke-width="1.8" fill="none"/><ellipse cx="50" cy="43" rx="3.4" ry="1.6" fill="#4fd16a" transform="rotate(-30 50 43)"/><ellipse cx="43.5" cy="49.5" rx="2" ry="1.2" fill="#fff" opacity=".75"/></svg>`,
    marbles: `<svg viewBox="0 0 64 64"><path d="M8 34A24 24 0 1 1 56 34" fill="none" stroke="#4a3a22" stroke-width="15" stroke-linecap="round" transform="rotate(-20 32 34)"/><circle cx="9.4" cy="25.8" r="6" fill="#ff4d5e" stroke="#222" stroke-width="1"/><circle cx="7.4" cy="23.8" r="1.8" fill="#fff" opacity=".8"/><circle cx="14.7" cy="17.3" r="6" fill="#ffd23a" stroke="#222" stroke-width="1"/><circle cx="12.7" cy="15.3" r="1.8" fill="#fff" opacity=".8"/><circle cx="23.0" cy="11.7" r="6" fill="#3d8bff" stroke="#222" stroke-width="1"/><circle cx="21.0" cy="9.7" r="1.8" fill="#fff" opacity=".8"/><circle cx="32.8" cy="10.0" r="6" fill="#4fd16a" stroke="#222" stroke-width="1"/><circle cx="30.8" cy="8.0" r="1.8" fill="#fff" opacity=".8"/><circle cx="42.5" cy="12.4" r="6" fill="#b06bff" stroke="#222" stroke-width="1"/><circle cx="40.5" cy="10.4" r="1.8" fill="#fff" opacity=".8"/><circle cx="50.4" cy="18.6" r="6" fill="#ff4d5e" stroke="#222" stroke-width="1"/><circle cx="48.4" cy="16.6" r="1.8" fill="#fff" opacity=".8"/><circle cx="55.1" cy="27.4" r="6" fill="#ffd23a" stroke="#222" stroke-width="1"/><circle cx="53.1" cy="25.4" r="1.8" fill="#fff" opacity=".8"/><g transform="rotate(-35 32 38)"><path d="M32 31L56 32.5V43.5L32 45Z" fill="#9aa6b4" stroke="#141a1f" stroke-width="1.4"/><rect x="54" y="29.5" width="5" height="17" rx="1.5" fill="#7d8996" stroke="#141a1f" stroke-width="1.2"/><rect x="42" y="31" width="3" height="14" fill="#5d6977"/></g><path d="M17 52L22 44H42L47 52Z" fill="#5d6977" stroke="#141a1f" stroke-width="1.4"/><circle cx="32" cy="38" r="10" fill="#7d8996" stroke="#141a1f" stroke-width="1.6"/><circle cx="29" cy="35" r="3" fill="#e9eef3" opacity=".7"/><circle cx="32" cy="38" r="4" fill="#3d8bff" stroke="#1546a8"/></svg>`,
    hearts: `<svg viewBox="0 0 64 64"><g stroke="#222" stroke-width="1.6"><rect x="6" y="14" width="28" height="40" rx="3" fill="#fff" transform="rotate(-18 20 34)"/><rect x="30" y="14" width="28" height="40" rx="3" fill="#fff" transform="rotate(18 44 34)"/><rect x="18" y="8" width="28" height="40" rx="3" fill="#fff"/></g><path transform="translate(20 15) scale(.24)" fill="#c8102e" d="${P[1]}"/><text x="21" y="18" font-size="8" font-weight="700" font-family="Georgia" fill="#c8102e">Q</text></svg>`,
    minesweeper: `<svg viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" fill="#c3c3c3" stroke="#222" stroke-width="2"/><path d="M6 6h52v4H10v48H6z" fill="#fff"/><g stroke="#000" stroke-width="4"><path d="M32 12v40M12 32h40M18 18l28 28M46 18L18 46"/></g><circle cx="32" cy="32" r="13"/><circle cx="27" cy="27" r="3.6" fill="#fff"/></svg>`,
    pinball: `<svg viewBox="0 0 64 64"><rect x="6" y="3" width="52" height="58" rx="10" fill="#1a0b3d" stroke="#222" stroke-width="2"/><circle cx="20" cy="18" r="6" fill="#ff3fa4" stroke="#7cf9ff" stroke-width="2"/><circle cx="40" cy="22" r="6" fill="#ff3fa4" stroke="#7cf9ff" stroke-width="2"/><path d="M13 50l12 4M51 50l-12 4" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="31" cy="38" r="6" fill="#e8eef5" stroke="#555"/><circle cx="29" cy="36" r="2" fill="#fff"/><path d="M38 33l10-8M36 29l8-9" stroke="#ffcf3f" stroke-width="2" stroke-linecap="round"/></svg>`
  };
  ICON.ranks = `<svg viewBox="0 0 64 64"><defs><linearGradient id="tro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#f3be2a"/><stop offset="1" stop-color="#b9820a"/></linearGradient></defs><path d="M18 6h28v16a14 14 0 0 1-28 0z" fill="url(#tro)" stroke="#8a5a00" stroke-width="2"/><path d="M18 11H8q0 13 12 16M46 11h10q0 13-12 16" fill="none" stroke="#f3be2a" stroke-width="4"/><path d="M27 35h10v9H27z" fill="#e0a92a" stroke="#8a5a00" stroke-width="1.5"/><rect x="17" y="44" width="30" height="12" rx="3" fill="#7a4a12" stroke="#3a2206" stroke-width="2"/><rect x="24" y="48" width="16" height="4" rx="1" fill="#f3be2a"/><path d="M24 10h4v16q-4-3-4-8z" fill="#fff" opacity=".55"/><path d="M32 12l2 4 4.5.6-3.3 3 .9 4.4-4.1-2.2-4.1 2.2.9-4.4-3.3-3 4.5-.6z" fill="#fff" opacity=".85"/></svg>`;
  R.ICON = ICON;
  const LIST = [
    { id: 'solitaire', c: ['#3fae5f', '#17602f'], name: '接龍', desc: '經典 Klondike 接龍：把 52 張牌依花色從 A 疊到 K。', hint: '拖曳或點一下卡牌移動 · 可切換抽一張／抽三張' },
    { id: 'spider', c: ['#5b8fd6', '#1d4785'], name: '蜘蛛紙牌', desc: '兩副牌、十欄：把同花色從 K 排到 A 收走，集滿 8 組過關。', hint: '1／2／4 種花色三種難度 · H 提示 · Ctrl+Z 復原' },
    { id: 'freecell', c: ['#3bb5a0', '#145c50'], name: '新接龍', desc: 'FreeCell：牌全部翻開，靠左上角四個暫存格，把四種花色依序收齊。', hint: '可輸入牌局編號 · 自動收牌 · H 提示 · Ctrl+Z 復原' },
    { id: 'mahjong', c: ['#e0b469', '#8a5a1c'], name: '麻將', desc: '麻將配對：每次拿掉兩張相同且「自由」的牌，把整個版面清空。', hint: '四種版面 · 保證有解 · H 提示 · S 洗牌 · Ctrl+Z 復原' },
    { id: 'blocks', c: ['#4fc3ff', '#1b4f9c'], name: '方塊遊戲', desc: '七種方塊從天而降，移動、旋轉，排滿一整行就消掉；消得越多越快，挑戰最高分。', hint: '← → 移動 · Z／X 旋轉 · 空白鍵或 ↑ 落下 · C 保留 · 手機有觸控按鈕' },
    { id: 'bubbles', c: ['#ff8fb8', '#8a3fd1'], name: '泡泡射擊', desc: '瞄準發射彩色泡泡，三顆同色相連就破掉，沒連到天花板的整串掉落；天花板會一直往下壓。', hint: '滑鼠瞄準、點一下發射 · 可碰牆反彈 · 點「下一顆」交換 · 手機按住瞄準放開發射' },
    { id: 'snake', c: ['#6fe39a', '#167a42'], name: '貪食蛇', desc: '控制蛇去吃蘋果，越吃越長、越跑越快；限時星星分數加倍，小心別撞牆或咬到自己。', hint: '方向鍵或 W A S D 轉向 · 可開穿牆模式、選速度 · 手機滑動或按方向鈕' },
    { id: 'marbles', c: ['#5fd6d0', '#1a5f6b'], name: '連珠射手', desc: '一串彈珠沿軌道滾向洞口，用砲台把彈珠射進去，三顆同色就消掉，連鎖消除分數加倍。', hint: '滑鼠瞄準、左鍵發射、右鍵交換 · 手機按住瞄準放開發射' },
    { id: 'hearts', c: ['#ef5a6a', '#8e1622'], name: '傷心小棧', desc: '和三位電腦玩家打紅心牌：避開紅心與黑桃 Q，總分最低者獲勝。', hint: '先傳三張牌 · 跟出同花色 · 或挑戰全收' },
    { id: 'minesweeper', c: ['#9fb4cc', '#47596f'], name: '踩地雷', desc: '翻開所有沒有地雷的格子，數字是周圍八格的地雷數。', hint: '左鍵翻開 · 右鍵插旗 · 手機長按插旗' },
    { id: 'pinball', c: ['#8b5cf0', '#2a0f66'], name: '彈珠檯', desc: '原創「霓虹彗星」台 Aero 版：立體光影、金屬球與玻璃反光，撞彈簧柱、射倒標靶、點亮 COMET 拿額外球。', hint: 'Z、/ 控制左右擋板 · 空白鍵發射 · 手機用下方按鈕' }
  ];

  // game lobby (first page)
  const CATS = { card: '紙牌', puzzle: '益智', action: '動作' };
  const CAT = { solitaire: 'card', spider: 'card', freecell: 'card', hearts: 'card', mahjong: 'puzzle', minesweeper: 'puzzle', blocks: 'puzzle', bubbles: 'action', snake: 'action', marbles: 'action', pinball: 'action' };
  // a short personal record for each card, read from what the games store
  function record(id) {
    const g = (k, d) => R.store.get(k, d), won = st => st && st.won ? `贏過 ${st.won} 局` : '';
    const best = { blocks: 'bk.best', bubbles: 'bb.best', snake: 'sn.best', marbles: 'mz.best', pinball: 'pb.best' }[id];
    if (best) { const v = g(best, 0); return v ? `最高分 ${v.toLocaleString()}` : ''; }
    if (id === 'spider') { const st = g('sp.stats', {}); const w = Object.values(st).reduce((a, s) => a + ((s && s.won) || 0), 0); return w ? `贏過 ${w} 局` : ''; }
    if (id === 'minesweeper') { const b = g('ms.best', {}); const k = ['e', 'i', 'b'].find(k => b[k]); return k ? `${{ b: '初級', i: '中級', e: '高級' }[k]} ${b[k]} 秒` : ''; }
    return won(g({ solitaire: 'sol.stats', freecell: 'fc.stats', hearts: 'hr.stats', mahjong: 'mj.stats' }[id], {}));
  }
  let lbCat = R.store.get('lobby.cat', 'all'); if (lbCat !== 'all' && !CATS[lbCat]) lbCat = 'all';
  const lobby = $('#lobby');
  const bokeh = Array.from({ length: 9 }, (_, i) => { const s = 60 + (i * 53) % 180; return `<i style="width:${s}px;height:${s}px;left:${(i * 37 + 5) % 95}%;top:${(i * 61 + 10) % 90}%;--d:${16 + i * 3}s;--x:${(i % 2 ? 1 : -1) * (30 + i * 6)}px;--y:${(i % 3 - 1) * 40}px"></i>`; }).join('');
  function acctBtns() {
    const C = R.cloud, u = C.on && C.user(), nm = u ? (u.nickname || u.email) : '';
    if (!C.on) return '';
    return `<button class="gl lb-rk" data-a="ranks">${ICON.ranks}排行榜</button>` + (!C.on ? '' : u
      ? `<button class="gl lb-me" data-a="me" title="我的成績"><i>${nm.slice(0, 1).replace(/[&<>"']/g, '')}</i>${nm.replace(/[&<>"']/g, '')}</button>`
      : `<button class="gl" data-a="login">登入／註冊</button>`);
  }
  R.cloud.onChange(() => { if (!lobby.hidden) renderLobby(); });
  function renderLobby() {
    const n = c => c === 'all' ? LIST.length : LIST.filter(g => CAT[g.id] === c).length;
    lobby.innerHTML = `<div class="lb-fx" aria-hidden="true">${bokeh}</div><div class="lb-in"><header class="lb-hero"><img class="lb-logo" src="favicon.svg" alt=""><div><h1>遊戲大廳</h1><p>懷舊遊戲間 · ${LIST.length} 款經典小遊戲，點一下就開始玩</p></div><div class="lb-acts">${acctBtns()}<button class="gl" data-a="desk">桌面模式</button><button class="gl" data-a="about">關於</button></div></header>`
      + `<nav class="lb-cats" aria-label="遊戲分類">${['all', ...Object.keys(CATS)].map(c => `<button class="gl${c === lbCat ? ' on' : ''}" data-cat="${c}" aria-pressed="${c === lbCat}">${c === 'all' ? '全部' : CATS[c]}<em>${n(c)}</em></button>`).join('')}</nav>`
      + `<div class="lb-grid">${LIST.map((g, i) => { const r = record(g.id); return `<button class="gc" data-id="${g.id}" style="--c1:${g.c[0]};--c2:${g.c[1]};--i:${i}"${lbCat !== 'all' && CAT[g.id] !== lbCat ? ' hidden' : ''}><span class="art"><span class="tag">${CATS[CAT[g.id]]}</span>${r ? `<span class="rec">${r}</span>` : ''}${ICON[g.id]}<span class="sh"></span></span><span class="bd"><b>${g.name}</b><span class="ds">${g.desc}</span><small>${g.hint}</small><span class="go"><i>開始遊戲</i></span></span></button>`; }).join('')}</div>`
      + `<p class="lb-foot">${R.cloud.on ? (R.cloud.user() ? '你的最佳成績會自動上傳到排行榜' : '最佳紀錄存在這台瀏覽器 · 登入後成績會上傳到排行榜') : '進度與最佳紀錄只存在這台瀏覽器'} · 遊戲中關閉視窗，或從「開始」功能表選「遊戲大廳」就能回來</p></div>`;
  }
  lobby.onclick = e => {
    const c = e.target.closest('[data-id]'); if (c) { open(c.dataset.id); return; }
    const cat = e.target.closest('[data-cat]')?.dataset.cat;
    if (cat) {
      lbCat = cat; R.store.set('lobby.cat', cat);
      lobby.querySelectorAll('[data-cat]').forEach(b => { b.classList.toggle('on', b.dataset.cat === cat); b.setAttribute('aria-pressed', b.dataset.cat === cat); });
      lobby.querySelectorAll('.gc').forEach(g => { g.hidden = cat !== 'all' && CAT[g.dataset.id] !== cat; g.style.animation = 'none'; g.offsetWidth; g.style.animation = ''; });
      R.sfx(880, .03, 'triangle', .02); return;
    }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'desk') { lobby.hidden = true; tasks.innerHTML = ''; }
    else if (a === 'about') about();
    else if (a === 'ranks' || a === 'login' || a === 'me') { R.cloud.want = a === 'ranks' ? '' : a; open('ranks'); dispatchEvent(new CustomEvent('cloud:show', { detail: R.cloud.want })); R.cloud.want = ''; }
  };
  function showLobby() {
    closeWin(); smenu.hidden = true; $('#start').classList.remove('on');
    renderLobby(); lobby.hidden = false; lobby.scrollTop = 0;
    tasks.innerHTML = `<button class="btn on">${ICON.home}<span>遊戲大廳</span></button>`;
  }

  // desktop icons + start menu
  const all = [{ id: 'home', name: '遊戲大廳' }, ...(R.cloud.on ? [{ id: 'ranks', name: '排行榜' }] : []), ...LIST];
  $('#icons').innerHTML = all.map(g => `<button class="icon" data-id="${g.id}">${ICON[g.id]}<span>${g.name}</span></button>`).join('');
  $('#icons').onclick = e => { const b = e.target.closest('.icon'); if (b) open(b.dataset.id); };
  $('.its', smenu).innerHTML = all.map(g => `<button data-id="${g.id}">${ICON[g.id]}${g.name}</button>`).join('') + '<hr><button data-id="about">關於</button>';
  smenu.onclick = e => { const b = e.target.closest('button'); if (!b) return; smenu.hidden = true; $('#start').classList.remove('on'); b.dataset.id === 'about' ? about() : open(b.dataset.id); };
  $('#start').onclick = () => { smenu.hidden = !smenu.hidden; $('#start').classList.toggle('on', !smenu.hidden); };
  document.addEventListener('pointerdown', e => { if (!smenu.hidden && !smenu.contains(e.target) && !e.target.closest('#start')) { smenu.hidden = true; $('#start').classList.remove('on'); } });

  // window state
  // touch screens (tablets included) open games full screen; the maximize button still toggles
  let cur = null, inst = null, maxed = matchMedia('(pointer: coarse)').matches, moved = false, menus = [], dd = null, ddIdx = -1;
  const api = {
    setMenu(m) { menus = m; mb.innerHTML = m.map((x, i) => `<button data-i="${i}">${x.label}</button>`).join(''); },
    status(a) { a = [].concat(a); sbs.forEach((d, i) => d.textContent = a[i] || ''); },
    dialog,
    setTitle(t) { tEl.textContent = t; },
    fit: () => place(),
    avail() {
      const small = desk.clientWidth < 700 || maxed;
      return small ? { w: desk.clientWidth - 10, h: desk.clientHeight - 90 } : { w: desk.clientWidth - 26, h: desk.clientHeight - 106 };
    }
  };

  function open(id) {
    if (!Games[id]) { showLobby(); return; }
    smenu.hidden = true; lobby.hidden = true;
    if (cur === id) { win.hidden = false; return; }
    shut();
    const G = Games[id];
    cur = id; win.hidden = false; moved = false;
    win.classList.toggle('fit', G.fit === 'content');
    tEl.textContent = G.title; tiEl.innerHTML = ICON[id];
    api.setMenu([]); api.status('');
    place();
    inst = G.mount(wb, api) || {};
    place();
    tasks.innerHTML = `<button class="btn on">${ICON[id]}<span>${G.title}</span></button>`;
    try { history.replaceState(null, '', '#' + id); } catch (e) { }
  }
  function shut() {
    closeDD();
    if (inst && inst.unmount) inst.unmount();
    inst = null; cur = null; wb.innerHTML = ''; wb.onclick = null;
    $('.veil', desk)?.remove();
  }
  function closeWin() {
    shut(); win.hidden = true; tasks.innerHTML = '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
  }
  function place() {
    if (!cur) return;
    const G = Games[cur], dw = desk.clientWidth, dh = desk.clientHeight;
    const small = dw < 700 || maxed;
    win.classList.toggle('max', small);
    if (small) { win.style.left = win.style.top = win.style.width = win.style.height = ''; return; }
    if (G.fit === 'content') { win.style.width = ''; win.style.height = ''; }
    else { win.style.width = Math.min(G.w, dw - 16) + 'px'; win.style.height = Math.min(G.h, dh - 16) + 'px'; }
    const w = win.offsetWidth, h = win.offsetHeight;
    if (!moved) { win.style.left = Math.max(8, (dw - w) / 2) + 'px'; win.style.top = Math.max(8, (dh - h) / 2) + 'px'; }
    else {
      win.style.left = Math.min(Math.max(0, win.offsetLeft), Math.max(0, dw - w)) + 'px';
      win.style.top = Math.min(Math.max(0, win.offsetTop), Math.max(0, dh - h)) + 'px';
    }
  }
  const deskRO = new ResizeObserver(() => place()); deskRO.observe(desk);

  // title bar buttons + drag
  $('.tb', win).addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a === 'close') showLobby();
    else if (a === 'min') win.hidden = true;
    else if (a === 'max') { maxed = !maxed; moved = false; place(); }
  });
  $('.tb', win).addEventListener('dblclick', e => { if (!e.target.closest('button')) { maxed = !maxed; moved = false; place(); } });
  tasks.onclick = () => { if (cur) win.hidden = !win.hidden; else if (tasks.firstChild) lobby.hidden = !lobby.hidden; };
  $('.tb', win).addEventListener('pointerdown', e => {
    if (e.target.closest('button') || win.classList.contains('max')) return;
    const sx = e.clientX - win.offsetLeft, sy = e.clientY - win.offsetTop, tb = e.currentTarget;
    try { tb.setPointerCapture(e.pointerId); } catch (_) { }
    const mv = ev => { moved = true; win.style.left = Math.min(Math.max(-win.offsetWidth + 80, ev.clientX - sx), desk.clientWidth - 80) + 'px'; win.style.top = Math.min(Math.max(0, ev.clientY - sy), desk.clientHeight - 30) + 'px'; };
    const up = () => { tb.removeEventListener('pointermove', mv); tb.removeEventListener('pointerup', up); tb.removeEventListener('pointercancel', up); };
    tb.addEventListener('pointermove', mv); tb.addEventListener('pointerup', up); tb.addEventListener('pointercancel', up);
  });

  // menus
  function closeDD() { dd?.remove(); dd = null; ddIdx = -1; mb.querySelectorAll('.open').forEach(b => b.classList.remove('open')); }
  mb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const i = +b.dataset.i; if (ddIdx === i) { closeDD(); return; }
    closeDD(); ddIdx = i; b.classList.add('open');
    const items = menus[i].items;
    dd = document.createElement('div'); dd.className = 'dd bv'; dd.setAttribute('role', 'menu');
    dd.innerHTML = items.map((it, j) => it.sep ? '<hr>' : `<button role="menuitem" data-j="${j}" class="${it.checked && it.checked() ? 'chk' : ''}" ${it.disabled && it.disabled() ? 'disabled' : ''}><span>${it.label}</span><kbd>${it.key || ''}</kbd></button>`).join('');
    dd.style.left = b.offsetLeft + 3 + 'px'; dd.style.top = mb.offsetTop + mb.offsetHeight + 'px';
    dd.onclick = ev => { const x = ev.target.closest('button[data-j]'); if (!x || x.disabled) return; closeDD(); items[x.dataset.j].act(); };
    win.appendChild(dd);
  });
  document.addEventListener('pointerdown', e => { if (dd && !dd.contains(e.target) && !mb.contains(e.target)) closeDD(); }, true);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { const v = $('.veil', desk); if (v) { v._close(); return; } closeDD(); }
    if (!cur || win.hidden || $('.veil', desk)) return;
    const combo = (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.key.length === 1 ? e.key.toUpperCase() : e.key);
    for (const m of menus) for (const it of m.items) if (it.key && it.key === combo && !(it.disabled && it.disabled())) { e.preventDefault(); closeDD(); it.act(); return; }
  });

  function dialog({ title, html, buttons = [{ label: '確定' }], onClose }) {
    $('.veil', desk)?.remove();
    const v = document.createElement('div'); v.className = 'veil';
    v.innerHTML = `<div class="win dlg" role="dialog" aria-modal="true"><div class="tb"><span class="t"></span><button class="tbtn" aria-label="關閉">×</button></div><div class="dbody"></div><div class="dbtns"></div></div>`;
    $('.t', v).textContent = title; $('.dbody', v).innerHTML = html;
    const close = fn => { v.remove(); fn && fn(); };
    v._close = () => close(onClose);
    $('.tbtn', v).onclick = v._close;
    buttons.forEach(b => { const e = document.createElement('button'); e.className = 'btn'; e.textContent = b.label; e.onclick = () => close(b.act || onClose); $('.dbtns', v).appendChild(e); });
    desk.appendChild(v);
    $('.dbtns .btn', v)?.focus();
    return () => v.remove();
  }
  function about() {
    dialog({ title: '關於懷舊遊戲間', html: `<p>十一款經典桌面小遊戲的網頁版：接龍、蜘蛛紙牌、新接龍、麻將配對、方塊遊戲、泡泡射擊、貪食蛇、連珠射手、傷心小棧、踩地雷，和一台原創彈珠檯。</p><p>全部在瀏覽器裡執行，不需安裝。最佳紀錄存在這台裝置的瀏覽器${R.cloud.on ? '；註冊帳號並登入後，成績也會上傳到排行榜' : ''}。</p><p>右下角喇叭可以開關音效。</p>` });
  }

  // tray
  const muteBtn = $('#mute');
  const drawMute = () => { muteBtn.innerHTML = `<svg viewBox="0 0 20 20"><path d="M3 8h3l4-4v12l-4-4H3z" fill="#222"/>${R.muted ? '<path d="M13 7l5 6M18 7l-5 6" stroke="#c00" stroke-width="2"/>' : '<path d="M13 7q2 3 0 6M15 5q4 5 0 10" stroke="#222" stroke-width="1.6" fill="none"/>'}</svg>`; muteBtn.setAttribute('aria-pressed', R.muted); };
  muteBtn.onclick = () => { R.muted = !R.muted; R.store.set('muted', R.muted); drawMute(); };
  drawMute();
  const clock = () => { const d = new Date(); $('#clock').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  clock(); setInterval(clock, 10000);

  const route = () => { const h = location.hash.slice(1); Games[h] ? open(h) : showLobby(); };
  addEventListener('hashchange', route);
  route();
}
