// Accounts + leaderboards on Supabase, spoken to with plain fetch (no library).
// Everything is a quiet no-op until js/config.js has a project URL and key.
(() => {
  const R = Retro, CFG = window.CLOUD || {};
  const BASE = String(CFG.url || '').replace(/\/+$/, ''), KEY = String(CFG.key || '');

  // every leaderboard: game id, variant, label, and whether lower is better (times)
  const NAMES = { blocks: '方塊遊戲', bubbles: '泡泡射擊', snake: '貪食蛇', marbles: '連珠射手', pinball: '彈珠檯', solitaire: '接龍', spider: '蜘蛛紙牌', freecell: '新接龍', mahjong: '麻將', minesweeper: '踩地雷' };
  const BOARDS = [
    ['blocks', ''], ['bubbles', ''], ['snake', ''], ['marbles', ''], ['pinball', ''],
    ['solitaire', 'd1', '抽一張'], ['solitaire', 'd3', '抽三張'],
    ['spider', 's1', '1 種花色'], ['spider', 's2', '2 種花色'], ['spider', 's4', '4 種花色'],
    ['freecell', '', '', 1],
    ['mahjong', 'pyramid', '金字塔', 1], ['mahjong', 'fortress', '城堡', 1], ['mahjong', 'cross', '十字', 1], ['mahjong', 'bridge', '橋', 1],
    ['minesweeper', 'b', '初級', 1], ['minesweeper', 'i', '中級', 1], ['minesweeper', 'e', '高級', 1]
  ].map(([game, v, vn = '', low = 0]) => ({ game, v, vn, low: !!low, name: NAMES[game] }));
  const board = (g, v) => BOARDS.find(b => b.game === g && b.v === v);

  const C = R.cloud = {
    on: !!(BASE && KEY), NAMES, BOARDS, board, notice: '', recovery: false,
    label: (g, v) => { const b = board(g, v); return b ? b.name + (b.vn ? `（${b.vn}）` : '') : g; },
    fmt: (g, v, x) => board(g, v)?.low ? (x >= 60 ? R.fmt(x) : x + ' 秒') : Number(x).toLocaleString(),
    user: () => ses && { email: ses.email, id: ses.id, nickname: prof?.nickname || '' }
  };

  let ses = R.store.get('cloud.session', null), prof = R.store.get('cloud.profile', null);
  const subs = new Set();
  C.onChange = f => { subs.add(f); return () => subs.delete(f); };
  const save = () => { R.store.set('cloud.session', ses); R.store.set('cloud.profile', prof); subs.forEach(f => { try { f(); } catch (e) { } }); };

  // ---- HTTP ----
  const MSG = [
    [/invalid login credentials/i, 'Email 或密碼不正確'],
    [/email not confirmed/i, '這個帳號還沒完成信箱確認，請到信箱點確認連結'],
    [/already (registered|been registered)|user_already_exists/i, '這個 Email 已經註冊過了，請直接登入'],
    [/password.*(at least|characters)|weak_password/i, '密碼太短，至少要 6 個字元'],
    [/rate limit|too many|over_email_send_rate_limit/i, '動作太頻繁了，請稍候再試'],
    [/unable to validate email|invalid.*email|email_address_invalid/i, 'Email 格式不正確'],
    [/signups? not allowed|signup_disabled/i, '目前暫停開放註冊'],
    [/not signed in|jwt|session/i, '登入已過期，請重新登入']
  ];
  function niceError(data, status) {
    if (data && data.code === '23505') return '這個暱稱已經有人用了';
    if (data && data.code === '23514') return '暱稱要 2～12 個字，不能有空白或 < > & 等符號';
    const raw = (data && (data.error_description || data.msg || data.message || data.error_code || data.error)) || '';
    for (const [re, m] of MSG) if (re.test(raw)) return m;
    return raw ? `伺服器回應：${raw}` : `伺服器錯誤（${status}）`;
  }
  async function req(path, { method = 'GET', body, auth = true } = {}) {
    if (!C.on) throw new Error('排行榜尚未啟用');
    if (auth && ses) await fresh();
    const headers = { apikey: KEY, 'Content-Type': 'application/json' };
    if (auth && ses) headers.Authorization = 'Bearer ' + ses.access_token;
    let r;
    try { r = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }); }
    catch (e) { throw new Error('連不上排行榜伺服器，請檢查網路'); }
    const txt = await r.text(); let data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = txt; }
    if (!r.ok) { const err = new Error(niceError(data, r.status)); err.status = r.status; throw err; }
    return data;
  }
  const rpc = (fn, body, auth = true) => req('/rest/v1/rpc/' + fn, { method: 'POST', body: body || {}, auth });

  // ---- session ----
  const take = d => {
    ses = {
      access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: +d.expires_at || Math.floor(Date.now() / 1000) + (+d.expires_in || 3600),
      email: d.user?.email || ses?.email || '', id: d.user?.id || ses?.id || ''
    };
  };
  let refreshing = null;
  async function fresh() {
    if (!ses || ses.expires_at * 1000 - Date.now() > 60000) return;
    refreshing ||= (async () => {
      try {
        const d = await req('/auth/v1/token?grant_type=refresh_token', { method: 'POST', auth: false, body: { refresh_token: ses.refresh_token } });
        take(d); save();
      } catch (e) { if (e.status) { ses = null; prof = null; save(); } throw e; }
      finally { refreshing = null; }
    })();
    return refreshing;
  }
  async function loadProfile() {
    const rows = await req(`/rest/v1/profiles?select=nickname&id=eq.${encodeURIComponent(ses.id)}`);
    prof = { nickname: (rows && rows[0] && rows[0].nickname) || '' };
  }
  async function afterLogin() { await loadProfile(); save(); syncLocal(); }
  const back = () => location.origin + location.pathname + location.search;

  C.signUp = async (email, password, nickname) => {
    const free = await rpc('nickname_free', { p_nick: nickname }, false);
    if (free === false) throw new Error('這個暱稱已經有人用了');
    const d = await req('/auth/v1/signup?redirect_to=' + encodeURIComponent(back()), { method: 'POST', auth: false, body: { email, password, data: { nickname } } });
    if (d && d.access_token) { take(d); await afterLogin(); return 'in'; }
    if (d && d.user && Array.isArray(d.user.identities) && !d.user.identities.length) throw new Error('這個 Email 已經註冊過了，請直接登入');
    return 'confirm';
  };
  C.signIn = async (email, password) => {
    const d = await req('/auth/v1/token?grant_type=password', { method: 'POST', auth: false, body: { email, password } });
    take(d); await afterLogin();
  };
  C.signOut = async () => { try { await req('/auth/v1/logout', { method: 'POST' }); } catch (e) { } ses = null; prof = null; save(); };
  C.forgot = email => req('/auth/v1/recover?redirect_to=' + encodeURIComponent(back()), { method: 'POST', auth: false, body: { email } });
  C.setPassword = async password => { await req('/auth/v1/user', { method: 'PUT', body: { password } }); C.recovery = false; };
  C.rename = async nick => { await rpc('set_nickname', { p_nick: nick }); prof = { ...prof, nickname: nick.trim() }; save(); };
  C.top = (g, v) => {
    const b = board(g, v);
    return req(`/rest/v1/best?select=user_id,value,updated_at,profiles(nickname)&game=eq.${g}&variant=eq.${encodeURIComponent(v)}&order=value.${b && b.low ? 'asc' : 'desc'},updated_at.asc&limit=50`, { auth: false });
  };
  C.mine = () => rpc('my_ranks');
  C.send = (g, v, value) => rpc('submit_score', { p_game: g, p_variant: v, p_value: Math.round(value) });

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
    if (!C.on || !board(g, v) || !(value >= 0)) return;
    if (!ses) { if (!nudged) { nudged = true; setTimeout(() => C.toast('登入帳號，成績就能上排行榜'), 900); } return; }
    C.send(g, v, value).then(r => {
      mark(g, v, value);
      if (r && r.improved) setTimeout(() => C.toast(`${C.label(g, v)} 新紀錄 ${C.fmt(g, v, r.best)}，排行榜第 ${r.rank} 名`), 900);
    }).catch(() => { });
  };

  // after signing in, upload the bests this browser already holds
  const syncKey = () => 'cloud.synced.' + (ses && ses.id);
  const mark = (g, v, x) => { const m = R.store.get(syncKey(), {}); m[g + ':' + v] = x; R.store.set(syncKey(), m); };
  function localBests() {
    const s = (k, d) => R.store.get(k, d), out = [];
    const add = (g, v, x) => { if (x > 0 || (x === 0 && board(g, v)?.low)) out.push([g, v, x]); };
    add('blocks', '', s('bk.best', 0)); add('bubbles', '', s('bb.best', 0)); add('snake', '', s('sn.best', 0));
    add('marbles', '', s('mz.best', 0)); add('pinball', '', s('pb.best', 0));
    const sp = s('sp.stats', {}); for (const k of ['s1', 's2', 's4']) if (sp[k] && sp[k].best) add('spider', k, sp[k].best);
    const fc = s('fc.stats', {}); if (fc.best) add('freecell', '', fc.best);
    const mj = s('mj.stats', {}); for (const [k, x] of Object.entries(mj.best || {})) if (x) add('mahjong', k, x);
    const ms = s('ms.best', {}); for (const [k, x] of Object.entries(ms)) if (x != null) add('minesweeper', k, x);
    return out.filter(([g, v]) => board(g, v));
  }
  let syncing = false;
  async function syncLocal() {
    if (!ses || syncing) return; syncing = true;
    try {
      const done = R.store.get(syncKey(), {});
      for (const [g, v, x] of localBests()) {
        if (done[g + ':' + v] === x) continue;
        try { await C.send(g, v, x); mark(g, v, x); } catch (e) { if (e.status === 401) break; }
      }
    } finally { syncing = false; }
  }

  // ---- coming back from an email link (#access_token=… or #error=…) ----
  const h = location.hash.slice(1);
  if (/(^|&)(access_token|error)=/.test(h)) {
    const p = new URLSearchParams(h);
    try { history.replaceState(null, '', location.pathname + location.search + '#ranks'); } catch (e) { }
    if (p.get('error')) C.notice = '連結已失效或過期：' + (p.get('error_description') || p.get('error')).replace(/\+/g, ' ');
    else if (C.on) {
      take({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: p.get('expires_in'), expires_at: p.get('expires_at') });
      const type = p.get('type');
      C.recovery = type === 'recovery';
      C.notice = C.recovery ? '請設定新密碼' : type === 'signup' ? '信箱確認完成，已經登入！' : '';
      C.ready = req('/auth/v1/user').then(u => { ses.id = u.id; ses.email = u.email; return afterLogin(); })
        .catch(e => { ses = null; prof = null; save(); C.notice = e.message; });
    }
  }
  if (C.on && ses && !C.ready) C.ready = Promise.resolve().then(() => { syncLocal(); loadProfile().then(save).catch(() => { }); });
  C.ready ||= Promise.resolve();
})();
