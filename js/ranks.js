// Leaderboard window, with sign-in / sign-up / profile panels
(() => {
  const R = Retro;
  R.css(`
.rk{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;color:#fff;
  background:radial-gradient(ellipse at 20% 0%,rgba(120,200,255,.35),transparent 55%),radial-gradient(ellipse at 100% 100%,rgba(255,190,80,.18),transparent 50%),linear-gradient(160deg,#1c4f9a,#0d2a5c 60%,#081a3c)}
.rk input,.rk textarea{user-select:text;-webkit-user-select:text}
.rk-top{display:flex;align-items:center;gap:12px;padding:12px 14px 8px}
.rk-ttl{display:flex;align-items:center;gap:10px;flex:1;min-width:0}
.rk-ttl svg{width:40px;height:40px;flex:none;filter:drop-shadow(0 3px 6px rgba(0,0,0,.4))}
.rk-ttl b{font-size:20px;display:block;text-shadow:0 1px 3px rgba(0,0,0,.5)} .rk-ttl small{opacity:.75}
.rk-acct{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
.rk .gb{font:inherit;font-size:13px;color:#fff;cursor:pointer;padding:6px 12px;border-radius:999px;white-space:nowrap;
  background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.08) 50%,rgba(255,255,255,.03) 51%,rgba(255,255,255,.14));border:1px solid rgba(255,255,255,.42);box-shadow:inset 0 1px rgba(255,255,255,.4),0 2px 6px rgba(0,0,0,.25)}
.rk .gb:hover{background:linear-gradient(180deg,rgba(255,255,255,.4),rgba(255,255,255,.14) 50%,rgba(255,255,255,.08) 51%,rgba(255,255,255,.2))}
.rk .gb.pri{background:linear-gradient(180deg,#7fd0ff,#2b8be0 50%,#1a6dc4 51%,#3aa0ff);border-color:#0d4c8f}
.rk .gb.on{background:linear-gradient(180deg,#ffe48a,#f5b82e 50%,#e09a12 51%,#ffc94a);border-color:#9a6400;color:#3a2600;text-shadow:none}
.rk-me-chip{display:flex;align-items:center;gap:6px}
.rk-me-chip i{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:13px;background:linear-gradient(160deg,#ffd86b,#e08a12);color:#3a2600}
.rk-games,.rk-vars{display:flex;gap:6px;padding:4px 14px;overflow-x:auto;scrollbar-width:thin;flex:none}
.rk-games button{display:flex;align-items:center;gap:6px;padding:4px 10px 4px 5px}
.rk-games .gb,.rk-vars .gb{flex:none}
.rk-games svg{width:22px;height:22px;flex:none}
.rk-vars:empty{display:none}
.rk-list{flex:1;overflow:auto;margin:8px 14px 0;border-radius:10px;background:rgba(0,10,30,.35);border:1px solid rgba(255,255,255,.18);box-shadow:inset 0 2px 8px rgba(0,0,0,.35)}
.rk-row{display:grid;grid-template-columns:44px 1fr auto 56px;align-items:center;gap:8px;padding:7px 12px;border-bottom:1px solid rgba(255,255,255,.07)}
.rk-row:nth-child(odd){background:rgba(255,255,255,.035)}
.rk-row.me{background:linear-gradient(90deg,rgba(255,210,80,.32),rgba(255,210,80,.08));box-shadow:inset 3px 0 #ffd23a}
.rk-n{font-weight:700;text-align:center;opacity:.85}
.rk-n.m{width:28px;height:28px;margin:auto;border-radius:50%;display:grid;place-items:center;color:#3a2600;box-shadow:inset 0 1px rgba(255,255,255,.7),0 2px 4px rgba(0,0,0,.4);opacity:1}
.rk-n.m1{background:linear-gradient(160deg,#fff2a8,#f3be2a 55%,#b9820a)} .rk-n.m2{background:linear-gradient(160deg,#ffffff,#c9d3df 55%,#8996a6)} .rk-n.m3{background:linear-gradient(160deg,#ffd5b0,#d4874a 55%,#8e4f1c)}
.rk-nick{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
.rk-val{font-weight:700;font-size:16px;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px rgba(0,0,0,.5)}
.rk-date{font-size:12px;opacity:.6;text-align:right}
.rk-msg{padding:40px 20px;text-align:center;opacity:.9;line-height:1.8}
.rk-msg .gb{margin-top:10px}
.rk-foot{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 14px 12px;font-size:14px;flex-wrap:wrap}
.rk-foot b{color:#ffd86b}
.rk-pane{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:14px;background:rgba(0,8,25,.55);backdrop-filter:blur(3px)}
.rk-pane[hidden]{display:none}
.rk-card{width:min(380px,100%);max-height:100%;overflow:auto;padding:20px 22px 18px;border-radius:14px;color:#13233d;
  background:linear-gradient(180deg,#ffffff,#eef4fb);border:1px solid rgba(255,255,255,.9);box-shadow:0 18px 50px rgba(0,0,0,.55),inset 0 1px #fff}
.rk-card h3{margin:0 0 4px;font-size:20px;color:#0d3d7a} .rk-card p.sub{margin:0 0 14px;color:#4c5d78;font-size:13px}
.rk-card label{display:block;margin:10px 0 4px;font-size:13px;color:#33476a}
.rk-card input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:9px 11px;border-radius:8px;border:1px solid #9fb3cf;background:#fff;color:#13233d;outline:none;box-shadow:inset 0 1px 3px rgba(0,0,0,.12)}
.rk-card input:focus{border-color:#2b8be0;box-shadow:0 0 0 3px rgba(43,139,224,.25)}
.rk-card .hint{font-size:12px;color:#6a7a92;margin-top:3px}
.rk-card .err{min-height:1.2em;margin:10px 0 0;color:#c4122d;font-size:13px}
.rk-card .ok{margin:10px 0 0;color:#11733a;font-size:14px;line-height:1.6}
.rk-card .acts{display:flex;gap:8px;margin-top:14px}
.rk-card .acts .gb{flex:1;padding:9px 12px;font-size:15px;color:#13233d;background:linear-gradient(180deg,#fff,#e3eaf3);border-color:#9fb3cf;box-shadow:0 1px 2px rgba(0,0,0,.15)}
.rk-card .acts .gb.pri{color:#fff;background:linear-gradient(180deg,#7fd0ff,#2b8be0 50%,#1a6dc4 51%,#3aa0ff);border-color:#0d4c8f}
.rk-card .acts .gb:disabled{opacity:.6;cursor:wait}
.rk-card .ggl{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:4px;padding:9px 12px;font:inherit;font-size:15px;border-radius:999px;cursor:pointer;color:#13233d;background:linear-gradient(180deg,#fff,#eef2f7);border:1px solid #9fb3cf;box-shadow:0 1px 2px rgba(0,0,0,.15)}
.rk-card .ggl:hover{background:#fff}.rk-card .ggl svg{width:18px;height:18px}
.rk-card .or{display:flex;align-items:center;gap:8px;margin:12px 0 0;color:#6a7a92;font-size:12px}.rk-card .or::before,.rk-card .or::after{content:"";flex:1;height:1px;background:#d3dce8}
.rk-card .links{display:flex;justify-content:space-between;margin-top:12px;font-size:13px}
.rk-card .links a{color:#1a6dc4;cursor:pointer;text-decoration:underline}
.rk-card table{width:100%;border-collapse:collapse;font-size:14px;margin-top:6px}
.rk-card td{padding:5px 4px;border-bottom:1px solid #dbe4ef} .rk-card td:nth-child(n+2){text-align:right;white-space:nowrap}
.rk-card .note{font-size:12px;color:#6a7a92;margin-top:12px;line-height:1.6}
@media (max-width:520px){.rk-top{flex-wrap:wrap}.rk-row{grid-template-columns:36px 1fr auto;padding:7px 8px}.rk-date{display:none}.rk-list{margin:6px 8px 0}.rk-games,.rk-vars{padding:4px 8px}}
`);
  const TROPHY = '<svg viewBox="0 0 48 48"><path d="M14 6h20v12a10 10 0 0 1-20 0z" fill="url(#rkg)" stroke="#9a6400" stroke-width="1.5"/><path d="M14 10H7q0 10 9 12M34 10h7q0 10-9 12" fill="none" stroke="#f3be2a" stroke-width="3"/><path d="M20 27h8v7h-8z" fill="#e0a92a" stroke="#9a6400"/><rect x="14" y="34" width="20" height="7" rx="2" fill="#7a4a12" stroke="#4a2a06"/><path d="M18 9h3v12q-3-2-3-6z" fill="#fff" opacity=".55"/><defs><linearGradient id="rkg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#f3be2a"/><stop offset="1" stop-color="#b9820a"/></linearGradient></defs></svg>';
  const GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  Games.ranks = {
    title: '排行榜', w: 680, h: 660,
    mount(host, api) {
      const C = R.cloud;
      host.innerHTML = `<div class="rk"><header class="rk-top"><div class="rk-ttl">${TROPHY}<div><b>排行榜</b><small>每個遊戲前 50 名 · 每人只算最佳成績</small></div></div><div class="rk-acct"></div></header>
        <nav class="rk-games" aria-label="遊戲"></nav><nav class="rk-vars" aria-label="難度"></nav><div class="rk-list" aria-live="polite"></div><footer class="rk-foot"></footer><div class="rk-pane" hidden></div></div>`;
      const root = host.firstChild, q = s => root.querySelector(s);
      const games = [...new Set(C.BOARDS.map(b => b.game))];
      let [g, v] = String(R.store.get('rk.sel', 'blocks:')).split(':'); if (!C.board(g, v)) [g, v] = ['blocks', ''];
      let rows = null, err = '', mine = null, alive = true;
      const cache = new Map();

      function renderAcct() {
        const u = C.user();
        q('.rk-acct').innerHTML = !C.on ? '' : u
          ? `<span class="rk-me-chip"><i>${esc((u.nickname || '?').slice(0, 1))}</i>${esc(u.nickname || u.email)}</span><button class="gb" data-a="me">我的成績</button>`
          : `<button class="gb pri" data-a="login">登入</button><button class="gb" data-a="signup">註冊</button>`;
        api.status(['排行榜', !C.on ? (C.error || '尚未開放') : u ? `已登入：${u.nickname || u.email}` : '未登入', C.label(g, v)]);
      }
      function renderNav() {
        q('.rk-games').innerHTML = games.map(id => `<button class="gb${id === g ? ' on' : ''}" data-g="${id}">${(R.ICON && R.ICON[id]) || ''}${C.NAMES[id]}</button>`).join('');
        const vs = C.BOARDS.filter(b => b.game === g && b.vn);
        q('.rk-vars').innerHTML = vs.map(b => `<button class="gb${b.v === v ? ' on' : ''}" data-v="${b.v}">${b.vn}</button>`).join('');
        q('.rk-games .on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      function renderList() {
        const L = q('.rk-list'), u = C.user();
        if (!C.on) { L.innerHTML = `<div class="rk-msg">${C.error ? esc(C.error) + '。' : '排行榜還沒開放。'}<br>目前成績只記在這台瀏覽器裡。</div>`; return; }
        if (err) { L.innerHTML = `<div class="rk-msg">${esc(err)}<br><button class="gb" data-a="reload">重試</button></div>`; return; }
        if (!rows) { L.innerHTML = `<div class="rk-msg">載入中…</div>`; return; }
        if (!rows.length) { L.innerHTML = `<div class="rk-msg">這個榜還沒有人上榜，<br>來當第一名吧！</div>`; return; }
        let rank = 0, prev = null;
        L.innerHTML = rows.map((r, i) => {
          if (r.value !== prev) { rank = i + 1; prev = r.value; }
          const d = r.at, m = rank <= 3 ? ` m m${rank}` : '';
          return `<div class="rk-row${u && r.uid === u.id ? ' me' : ''}"><span class="rk-n${m}">${rank}</span><span class="rk-nick">${esc(r.nickname || '玩家')}</span><span class="rk-val">${C.fmt(g, v, r.value)}</span><span class="rk-date">${d.getMonth() + 1}/${d.getDate()}</span></div>`;
        }).join('');
      }
      function renderFoot() {
        const F = q('.rk-foot'), u = C.user();
        if (!C.on) { F.innerHTML = ''; return; }
        if (!u) { F.innerHTML = `<span>登入後，你的最佳成績會自動上傳到排行榜。</span><button class="gb pri" data-a="login">登入／註冊</button>`; return; }
        const m = mine && mine.find(x => x.game === g && x.variant === v);
        F.innerHTML = m ? `<span>你的最佳：<b>${C.fmt(g, v, m.value)}</b> · 第 <b>${m.rank}</b> 名</span>` : `<span>你在這個榜還沒有成績，去玩一局吧！</span><button class="gb" data-a="play">開始遊戲</button>`;
      }
      const render = () => { renderAcct(); renderNav(); renderList(); renderFoot(); };

      async function load(force) {
        if (!C.on) { render(); return; }
        const key = g + ':' + v, hit = cache.get(key);
        err = '';
        if (hit && !force && Date.now() - hit.t < 30000) rows = hit.rows; else rows = null;
        render();
        if (rows) return;
        try {
          const [r, m] = await Promise.all([C.top(g, v), C.user() ? C.mine().catch(() => mine) : Promise.resolve(null)]);
          if (!alive || key !== g + ':' + v) return;
          rows = r || []; mine = m; cache.set(key, { rows, t: Date.now() });
        } catch (e) { if (!alive) return; err = e.message; }
        render();
      }

      // ---- panels ----
      const pane = q('.rk-pane');
      const close = () => { pane.hidden = true; pane.innerHTML = ''; };
      const field = (id, label, type, extra = '') => `<label for="rk-${id}">${label}</label><input id="rk-${id}" name="${id}" type="${type}" ${extra}>`;
      function form(html, onSubmit) {
        pane.innerHTML = `<form class="rk-card" novalidate>${html}</form>`; pane.hidden = false;
        const f = pane.firstChild, er = () => f.querySelector('.err');
        f.onsubmit = async e => {
          e.preventDefault(); const b = f.querySelector('.pri'); er() && (er().textContent = '');
          b.disabled = true;
          try { await onSubmit(Object.fromEntries(new FormData(f)), f); } catch (x) { er() && (er().textContent = x.message); }
          finally { if (b.isConnected) b.disabled = false; }
        };
        f.querySelector('input')?.focus();
        return f;
      }
      const btns = (ok, cancel = '取消') => `<p class="err" role="alert"></p><div class="acts"><button type="button" class="gb" data-a="cancel">${cancel}</button><button class="gb pri">${ok}</button></div>`;
      const views = {
        login() {
          form(`<h3>登入</h3><p class="sub">登入後，成績會自動上傳到排行榜。</p><button type="button" class="ggl" data-a="google">${GOOGLE}用 Google 帳號登入</button><p class="or">或用 Email</p>${field('email', 'Email', 'email', 'autocomplete="email" required')}${field('pw', '密碼', 'password', 'autocomplete="current-password" required')}${btns('登入')}<div class="links"><a data-a="signup">還沒有帳號？註冊</a><a data-a="forgot">忘記密碼</a></div>`,
            async d => { if (!d.email || !d.pw) throw new Error('請輸入 Email 和密碼'); await C.signIn(d.email.trim(), d.pw); afterIn(); });
        },
        signup() {
          form(`<h3>註冊帳號</h3><p class="sub">免費註冊，暱稱會顯示在排行榜上。</p><button type="button" class="ggl" data-a="google">${GOOGLE}用 Google 帳號註冊</button><p class="or">或用 Email</p>${field('nick', '暱稱', 'text', 'maxlength="12" autocomplete="nickname" required')}<div class="hint">2～12 個字，不能有空白或 &lt; &gt; &amp; / 等符號</div>${field('email', 'Email', 'email', 'autocomplete="email" required')}${field('pw', '密碼', 'password', 'autocomplete="new-password" minlength="6" required')}<div class="hint">至少 6 個字元</div>${btns('註冊')}<div class="links"><a data-a="login">已經有帳號？登入</a></div><p class="note">我們只用 Email 來登入和重設密碼，不會寄廣告或公開你的 Email。排行榜只顯示暱稱和成績。</p>`,
            async d => {
              const nick = (d.nick || '').trim();
              if (!C.NICK.test(nick)) throw new Error('暱稱要 2～12 個字，不能有空白或 < > & / 等符號');
              if (!/^\S+@\S+\.\S+$/.test(d.email || '')) throw new Error('Email 格式不正確');
              if ((d.pw || '').length < 6) throw new Error('密碼至少要 6 個字元');
              await C.signUp(d.email.trim(), d.pw, nick);
              close(); C.toast(`註冊完成，歡迎 ${nick}！`); load(true);
            });
        },
        forgot() {
          form(`<h3>忘記密碼</h3><p class="sub">輸入註冊時的 Email，我們會寄一封重設密碼的信給你。</p>${field('email', 'Email', 'email', 'autocomplete="email" required')}${btns('寄出')}<div class="links"><a data-a="login">回到登入</a></div>`,
            async (d, f) => {
              if (!/^\S+@\S+\.\S+$/.test(d.email || '')) throw new Error('Email 格式不正確');
              await C.forgot(d.email.trim());
              f.innerHTML = `<h3>信已寄出</h3><p class="ok">如果 <b>${esc(d.email.trim())}</b> 有註冊過，很快會收到重設密碼的信。</p><div class="acts"><button type="button" class="gb pri" data-a="cancel">知道了</button></div>`;
            });
        },
        nick() {
          form(`<h3>設定暱稱</h3><p class="sub">排行榜上會顯示這個暱稱，之後也可以改。</p>${field('nick', '暱稱', 'text', 'maxlength="12" autocomplete="nickname" required')}<div class="hint">2～12 個字，不能有空白或 &lt; &gt; &amp; / 等符號</div><p class="err" role="alert"></p><div class="acts"><button type="button" class="gb" data-a="logout">先登出</button><button class="gb pri">確定</button></div>`,
            async d => { const n = (d.nick || '').trim(); if (!C.NICK.test(n)) throw new Error('暱稱要 2～12 個字，不能有空白或 < > & / 等符號'); await C.setNickname(n); close(); C.toast(`歡迎 ${n}！`); load(true); });
        },
        async me() {
          const u = C.user(); if (!u) { views.login(); return; }
          const f = form(`<h3>我的成績</h3><p class="sub">${esc(u.email)}</p>${field('nick', '暱稱', 'text', `maxlength="12" value="${esc(u.nickname)}"`)}<div class="acts" style="margin-top:8px"><button class="gb pri">改暱稱</button></div><p class="err" role="alert"></p><div class="mine">載入中…</div><div class="acts"><button type="button" class="gb" data-a="logout">登出</button><button type="button" class="gb" data-a="cancel">關閉</button></div>`,
            async d => { const n = (d.nick || '').trim(); if (!C.NICK.test(n)) throw new Error('暱稱要 2～12 個字，不能有空白或 < > & / 等符號'); if (n === u.nickname) return; await C.rename(n); cache.clear(); C.toast('暱稱已更新'); load(true); });
          try {
            mine = await C.mine(); if (!f.isConnected) return;
            const list = C.BOARDS.map(b => ({ b, m: mine.find(x => x.game === b.game && x.variant === b.v) })).filter(x => x.m);
            f.querySelector('.mine').innerHTML = list.length ? `<table>${list.map(({ b, m }) => `<tr><td>${C.label(b.game, b.v)}</td><td>${C.fmt(b.game, b.v, m.value)}</td><td>第 ${m.rank} 名</td></tr>`).join('')}</table>` : '<p class="note">還沒有上榜的成績，去玩一局吧！</p>';
          } catch (e) { if (f.isConnected) f.querySelector('.mine').textContent = e.message; }
        }
      };
      const show = name => { if (!C.on) return; if (C.needNick() && name !== 'nick') name = 'nick'; (views[name] || close)(); };
      const afterIn = () => { if (C.needNick()) { show('nick'); return; } close(); C.toast(`歡迎回來，${C.user().nickname}！`); load(true); };

      root.addEventListener('click', async e => {
        const t = e.target.closest('[data-a],[data-g],[data-v]'); if (!t) return;
        if (t.dataset.g) { g = t.dataset.g; v = C.BOARDS.find(b => b.game === g).v; }
        else if (t.dataset.v !== undefined && !t.dataset.a) v = t.dataset.v;
        else {
          const a = t.dataset.a; e.preventDefault();
          if (a === 'cancel') close();
          else if (a === 'reload') load(true);
          else if (a === 'play') location.hash = g;
          else if (a === 'logout') { await C.signOut(); close(); mine = null; C.toast('已登出'); render(); }
          else if (a === 'google') { try { await C.google(); if (C.user()) afterIn(); } catch (x) { const er = pane.querySelector('.err'); if (er) er.textContent = x.message; } }
          else show(a);
          return;
        }
        R.store.set('rk.sel', g + ':' + v); R.sfx(880, .03, 'triangle', .02); load();
      });
      const onShow = e => show(e.detail), onSynced = () => { cache.clear(); load(true); };
      addEventListener('cloud:show', onShow); addEventListener('cloud:synced', onSynced);
      const off = C.onChange(() => { if (!alive) return; renderAcct(); renderFoot(); if (C.needNick() && (pane.hidden || !pane.querySelector('#rk-nick'))) show('nick'); });

      api.setMenu([
        { label: '排行榜', items: [{ label: '重新整理', act: () => { cache.clear(); load(true); } }, { label: '關閉', act: () => { location.hash = ''; } }] },
        { label: '帳號', items: [
          { label: '登入', act: () => show('login'), disabled: () => !C.on || !!C.user() },
          { label: '註冊', act: () => show('signup'), disabled: () => !C.on || !!C.user() },
          { label: '我的成績', act: () => show('me'), disabled: () => !C.user() },
          { sep: true },
          { label: '登出', act: async () => { await C.signOut(); mine = null; C.toast('已登出'); render(); }, disabled: () => !C.user() }
        ] }
      ]);

      load();
      C.ready.then(() => {
        if (!alive) return;
        if (C.needNick()) show('nick'); else if (C.want) show(C.want);
        C.want = ''; load(true);
      });
      return { unmount() { alive = false; removeEventListener('cloud:show', onShow); removeEventListener('cloud:synced', onSynced); off(); } };
    }
  };
})();
