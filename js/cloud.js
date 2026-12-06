// Accounts + leaderboards on Firebase (Auth + Firestore, modular SDK loaded on demand).
// Everything is a quiet no-op until js/config.js sets window.FIREBASE_CONFIG.
(() => {
  const R = Retro, CFG = window.FIREBASE_CONFIG;
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';

  // every leaderboard: game id, variant, label, and whether lower is better (times)
  const NAMES = { blocks: '方塊遊戲', bubbles: '泡泡射擊', snake: '貪食蛇', marbles: '連珠射手', pinball: '彈珠檯', solitaire: '接龍', spider: '蜘蛛紙牌', freecell: '新接龍', mahjong: '麻將', minesweeper: '踩地雷' };
  const BOARDS = [
    ['blocks', ''], ['bubbles', ''], ['snake', ''], ['marbles', ''], ['pinball', ''],
    ['solitaire', 'd1', '抽一張'], ['solitaire', 'd3', '抽三張'],
    ['spider', 's1', '1 種花色'], ['spider', 's2', '2 種花色'], ['spider', 's4', '4 種花色'],
    ['freecell', '', '', 1],
    ['mahjong', 'pyramid', '金字塔', 1], ['mahjong', 'fortress', '城堡', 1], ['mahjong', 'cross', '十字', 1], ['mahjong', 'bridge', '橋', 1],
    ['minesweeper', 'b', '初級', 1], ['minesweeper', 'i', '中級', 1], ['minesweeper', 'e', '高級', 1]
  ].map(([game, v, vn = '', low = 0]) => ({ game, v, vn, low: !!low, name: NAMES[game], id: v ? game + '_' + v : game }));
  const board = (g, v) => BOARDS.find(b => b.game === g && b.v === v);
  const NICK = /^[^\s<>&"'/]{2,12}$/;

  let fb = null, user = null, prof = R.store.get('cloud.profile', null);
  const C = R.cloud = {
    on: !!(CFG && CFG.apiKey), NAMES, BOARDS, board, NICK,
    label: (g, v) => { const b = board(g, v); return b ? b.name + (b.vn ? `（${b.vn}）` : '') : g; },
    fmt: (g, v, x) => board(g, v)?.low ? (x >= 60 ? R.fmt(x) : x + ' 秒') : Number(x).toLocaleString(),
    // the cached profile lets the lobby show who is signed in before the SDK has loaded
    user: () => user ? { id: user.uid, email: user.email || '', nickname: prof && prof.uid === user.uid ? prof.nickname : '' }
      : !fb && prof ? { id: prof.uid, email: prof.email || '', nickname: prof.nickname } : null,
    needNick: () => !C.busy && !!user && !(prof && prof.uid === user.uid && prof.nickname),
    onChange: f => { addEventListener('cloud:change', f); return () => removeEventListener('cloud:change', f); }
  };
  const named = () => !!(user && prof && prof.uid === user.uid && prof.nickname);
  const emit = () => dispatchEvent(new Event('cloud:change'));
  const keep = p => { prof = p; R.store.set('cloud.profile', p); emit(); };

  // ---- errors in plain words ----
  const MSG = {
    'auth/invalid-email': 'Email 格式不正確',
    'auth/missing-password': '請輸入密碼',
    'auth/user-not-found': 'Email 或密碼不正確',
    'auth/wrong-password': 'Email 或密碼不正確',
    'auth/invalid-credential': 'Email 或密碼不正確',
    'auth/invalid-login-credentials': 'Email 或密碼不正確',
    'auth/email-already-in-use': '這個 Email 已經註冊過了，請直接登入',
    'auth/weak-password': '密碼太短，至少要 6 個字元',
    'auth/too-many-requests': '嘗試太多次了，請過幾分鐘再試',
    'auth/network-request-failed': '連不上網路，請確認網路後再試',
    'auth/popup-closed-by-user': '登入視窗被關掉了，沒有登入',
    'auth/cancelled-popup-request': '登入視窗被關掉了，沒有登入',
    'auth/unauthorized-domain': '這個網址還沒加入 Firebase 的授權網域',
    'auth/account-exists-with-different-credential': '這個 Email 已經用另一種方式註冊過，請改用原本的方式登入',
    'unavailable': '連不上排行榜伺服器，請檢查網路'
  };
  const nice = e => new Error(MSG[e && e.code] || (e && e.message ? e.message : String(e)));

  // ---- SDK ----
  const load = window.__fbLoad || (() => Promise.all(['app', 'auth', 'firestore'].map(m => import(SDK + 'firebase-' + m + '.js'))));
  let readyResolve;
  C.ready = new Promise(r => readyResolve = r);
  async function boot() {
    try {
      const [A, U, F] = await load();
      const app = A.initializeApp(CFG), auth = U.getAuth(app), db = F.getFirestore(app);
      try { auth.languageCode = 'zh-TW'; } catch (e) { }
      fb = { U, F, auth, db };
      let first = true;
      U.onAuthStateChanged(auth, async u => {
        user = u;
        if (u) {
          try {
            const s = await F.getDoc(F.doc(db, 'profiles', u.uid));
            const had = prof && prof.uid === u.uid ? prof.nickname : '';
            keep({ uid: u.uid, email: u.email || '', nickname: s.exists() ? s.data().nickname : had });
            syncLocal();
          } catch (e) { emit(); }
        } else { if (prof) keep(null); else emit(); }
        if (first) { first = false; readyResolve(); }
      });
    } catch (e) { C.error = '連不上排行榜伺服器'; C.on = false; emit(); readyResolve(); }
  }
  if (C.on) boot(); else readyResolve();
  const need = async () => { await C.ready; if (!fb) throw new Error(C.error || '排行榜尚未開放'); return fb; };

  // ---- account ----
  async function claim(nick) {
    // reserve the nickname and write the profile together, so two players can never share one
    const { F, db } = await need(); nick = nick.trim();
    if (!NICK.test(nick)) throw new Error('暱稱要 2～12 個字，不能有空白或 < > & / 等符號');
    const key = nick.toLowerCase(), old = prof && prof.uid === user.uid ? prof.nickname : '';
    if (old === nick) return;
    const taken = await F.getDoc(F.doc(db, 'nicknames', key));
    if (taken.exists() && taken.data().uid !== user.uid) throw new Error('這個暱稱已經有人用了');
    const b = F.writeBatch(db);
    if (old && old.toLowerCase() !== key) b.delete(F.doc(db, 'nicknames', old.toLowerCase()));
    if (!taken.exists()) b.set(F.doc(db, 'nicknames', key), { uid: user.uid, nick });
    b.set(F.doc(db, 'profiles', user.uid), { nickname: nick, updatedAt: F.serverTimestamp() });
    // my existing leaderboard rows carry the nickname too
    if (old) {
      const mineNow = await Promise.all(BOARDS.map(x => F.getDoc(F.doc(db, 'boards', x.id, 'entries', user.uid))));
      mineNow.forEach((s, i) => { if (s.exists()) b.set(s.ref, { value: s.data().value, nickname: nick, updatedAt: F.serverTimestamp() }); });
    }
    try { await b.commit(); } catch (e) { throw e.code === 'permission-denied' ? new Error('這個暱稱已經有人用了') : nice(e); }
    keep({ uid: user.uid, email: user.email || '', nickname: nick });
    syncLocal();
  }
  C.setNickname = claim;
  C.rename = claim;
  C.signUp = async (email, password, nick) => {
    const { U, F, auth, db } = await need();
    if (!NICK.test(nick.trim())) throw new Error('暱稱要 2～12 個字，不能有空白或 < > & / 等符號');
    const taken = await F.getDoc(F.doc(db, 'nicknames', nick.trim().toLowerCase())).catch(e => { throw nice(e); });
    if (taken.exists()) throw new Error('這個暱稱已經有人用了');
    C.busy = true;
    try {
      try { await U.createUserWithEmailAndPassword(auth, email, password); } catch (e) { throw nice(e); }
      user = auth.currentUser;
      try { await claim(nick); } catch (e) { throw new Error('帳號已建立，但暱稱沒設定成功：' + e.message); }
    } finally { C.busy = false; emit(); }
  };
  C.signIn = async (email, password) => { const { U, auth } = await need(); try { await U.signInWithEmailAndPassword(auth, email, password); user = auth.currentUser; await C.refreshProfile(); } catch (e) { throw nice(e); } };
  C.google = async () => {
    const { U, auth } = await need(), p = new U.GoogleAuthProvider();
    try { p.setCustomParameters({ prompt: 'select_account' }); } catch (e) { }
    try { await U.signInWithPopup(auth, p); user = auth.currentUser; await C.refreshProfile(); }
    catch (e) {
      if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') { await U.signInWithRedirect(auth, p); return; }
      throw nice(e);
    }
  };
  C.refreshProfile = async () => {
    const { F, db } = await need(); if (!user) return;
    const s = await F.getDoc(F.doc(db, 'profiles', user.uid));
    keep({ uid: user.uid, email: user.email || '', nickname: s.exists() ? s.data().nickname : '' });
  };
  C.signOut = async () => { const { U, auth } = await need(); await U.signOut(auth); user = null; keep(null); };
  C.forgot = async email => { const { U, auth } = await need(); try { await U.sendPasswordResetEmail(auth, email); } catch (e) { if (e.code !== 'auth/user-not-found') throw nice(e); } };

  // ---- leaderboards ----
  const when = x => x && x.toDate ? x.toDate() : new Date();
  C.top = async (g, v) => {
    const { F, db } = await need(), b = board(g, v);
    try {
      const s = await F.getDocs(F.query(F.collection(db, 'boards', b.id, 'entries'), F.orderBy('value', b.low ? 'asc' : 'desc'), F.limit(50)));
      return s.docs.map(d => ({ uid: d.id, nickname: d.data().nickname, value: d.data().value, at: when(d.data().updatedAt) }))
        .sort((x, y) => (b.low ? x.value - y.value : y.value - x.value) || x.at - y.at);
    } catch (e) { throw nice(e); }
  };
  async function rankOf(b, value) {
    const { F, db } = fb;
    const s = await F.getCountFromServer(F.query(F.collection(db, 'boards', b.id, 'entries'), F.where('value', b.low ? '<' : '>', value)));
    return s.data().count + 1;
  }
  C.mine = async () => {
    const { F, db } = await need(); if (!user) return [];
    const docs = await Promise.all(BOARDS.map(b => F.getDoc(F.doc(db, 'boards', b.id, 'entries', user.uid))));
    const have = BOARDS.map((b, i) => [b, docs[i]]).filter(([, s]) => s.exists());
    return Promise.all(have.map(async ([b, s]) => ({ game: b.game, variant: b.v, value: s.data().value, rank: await rankOf(b, s.data().value) })));
  };
  C.send = async (g, v, value) => {
    const { F, db } = await need(), b = board(g, v);
    if (!named()) throw new Error('not signed in');
    const ref = F.doc(db, 'boards', b.id, 'entries', user.uid), s = await F.getDoc(ref);
    const old = s.exists() ? s.data().value : null;
    const improved = old === null || (b.low ? value < old : value > old);
    if (improved) await F.setDoc(ref, { value, nickname: prof.nickname, updatedAt: F.serverTimestamp() });
    const best = improved ? value : old;
    return { improved, best, rank: await rankOf(b, best) };
  };

  // ---- toast ----
  R.css(`.cl-toast{position:fixed;left:50%;bottom:58px;z-index:200;transform:translate(-50%,20px);opacity:0;pointer-events:none;transition:.3s;
  padding:9px 16px 9px 12px;border-radius:10px;color:#fff;font-size:14px;display:flex;gap:9px;align-items:center;max-width:calc(100vw - 24px);
  background:linear-gradient(180deg,rgba(40,70,120,.92),rgba(12,30,64,.94));border:1px solid rgba(255,255,255,.35);box-shadow:0 8px 26px rgba(0,0,0,.45),inset 0 1px rgba(255,255,255,.35)}
  .cl-toast.on{opacity:1;transform:translate(-50%,0)} .cl-toast svg{width:22px;height:22px;flex:none}`);
  let tEl = null, tT = 0;
  const TROPHY = '<svg viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="#ffd23a" stroke="#a8740a"/><path d="M7 5H4q0 5 4 6M17 5h3q0 5-4 6" fill="none" stroke="#ffd23a" stroke-width="1.6"/><path d="M10 13h4v4h-4zM8 18h8v3H8z" fill="#e0a92a" stroke="#a8740a"/></svg>';
  C.toast = msg => {
    if (!tEl) { tEl = document.createElement('div'); tEl.className = 'cl-toast'; tEl.setAttribute('role', 'status'); document.body.appendChild(tEl); }
    tEl.innerHTML = TROPHY + '<span></span>'; tEl.lastChild.textContent = msg;
    requestAnimationFrame(() => tEl.classList.add('on'));
    clearTimeout(tT); tT = setTimeout(() => tEl.classList.remove('on'), 3600);
  };

  // ---- games report results here ----
  let nudged = false;
  R.submit = (g, v, value) => {
    value = Math.round(value);
    if (!C.on || !board(g, v) || !(value >= 0)) return;
    C.ready.then(() => {
      if (!named()) {
        if (!nudged) { nudged = true; setTimeout(() => C.toast(user ? '設定暱稱後，成績就能上排行榜' : '登入帳號，成績就能上排行榜'), 900); }
        return;
      }
      C.send(g, v, value).then(r => {
        mark(g, v, value);
        if (r.improved) setTimeout(() => C.toast(`${C.label(g, v)} 新紀錄 ${C.fmt(g, v, r.best)}，排行榜第 ${r.rank} 名`), 900);
      }).catch(() => { });
    });
  };

  // after signing in, upload the bests this browser already holds
  const syncKey = () => 'cloud.synced.' + (user && user.uid);
  const mark = (g, v, x) => { const m = R.store.get(syncKey(), {}); m[g + ':' + v] = x; R.store.set(syncKey(), m); };
  function localBests() {
    const s = (k, d) => R.store.get(k, d), out = [];
    const add = (g, v, x) => { if (typeof x === 'number' && (x > 0 || (x === 0 && board(g, v)?.low))) out.push([g, v, Math.round(x)]); };
    add('blocks', '', s('bk.best', 0)); add('bubbles', '', s('bb.best', 0)); add('snake', '', s('sn.best', 0));
    add('marbles', '', s('mz.best', 0)); add('pinball', '', s('pb.best', 0));
    const sp = s('sp.stats', {}); for (const k of ['s1', 's2', 's4']) if (sp[k] && sp[k].best) add('spider', k, sp[k].best);
    const fc = s('fc.stats', {}); if (fc.best) add('freecell', '', fc.best);
    const mj = s('mj.stats', {}); for (const [k, x] of Object.entries(mj.best || {})) if (x) add('mahjong', k, x);
    const ms = s('ms.best', {}); for (const [k, x] of Object.entries(ms)) add('minesweeper', k, x);
    return out.filter(([g, v]) => board(g, v));
  }
  let syncing = false;
  async function syncLocal() {
    if (!named() || syncing) return; syncing = true;
    try {
      const done = R.store.get(syncKey(), {});
      for (const [g, v, x] of localBests()) {
        if (done[g + ':' + v] === x) continue;
        try { await C.send(g, v, x); mark(g, v, x); } catch (e) { }
      }
    } finally { syncing = false; dispatchEvent(new Event('cloud:synced')); }
  }
})();
