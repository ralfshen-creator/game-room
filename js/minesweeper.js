// Minesweeper
(() => {
  const R = Retro;
  R.css(`
.win .wb:has(>.ms){background:radial-gradient(ellipse 80% 60% at 50% 15%,#4aa3ec,#1d62b5 55%,#0d3a78)}
.ms{display:block;width:max-content;margin:14px auto;padding:12px;background:linear-gradient(#f7faff,#dae5f2);border:1px solid rgba(255,255,255,.9);border-radius:12px;box-shadow:0 0 0 1px rgba(10,40,90,.45),0 14px 34px rgba(0,15,50,.45),inset 0 1px 0 #fff;--cs:26px}
.ms-top{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px 8px;margin-bottom:10px;background:linear-gradient(#fdfeff,#e2eaf4);border-color:#9fb1c8;border-radius:5px}
.ms .led{border-radius:4px;background:linear-gradient(#07111f,#122540);color:#7fe3ff;text-shadow:0 0 6px rgba(80,200,255,.7);box-shadow:inset 0 2px 4px rgba(0,0,0,.8)}
.ms-mid{display:flex;gap:6px}
.ms-mid .btn{width:44px;height:44px;min-height:0;padding:0;display:grid;place-items:center;border-radius:6px}
.ms-mid .btn svg{width:30px;height:30px}
.ms-grid{display:grid;width:max-content;touch-action:manipulation;padding:3px;gap:1px;background:#3d5a80;border:1px solid #1d3352;border-radius:4px;box-shadow:0 2px 8px rgba(0,30,70,.35)}
.cl{width:var(--cs);height:var(--cs);display:grid;place-items:center;border-radius:3px;background:linear-gradient(160deg,#a6d4fb 0,#5aa2e8 45%,#2f74c9 55%,#4b97e3 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),inset 0 -2px 3px rgba(0,30,80,.25);font:700 calc(var(--cs)*.66)/1 Tahoma,Verdana,"Segoe UI",sans-serif;cursor:pointer}
.cl:not(.o):not(.p):hover{background:linear-gradient(160deg,#d9f0ff 0,#8cc8ff 45%,#4f97e6 55%,#7bbaf5 100%)}
.cl svg{width:72%;height:72%;display:block}
.cl.o,.cl.p{background:linear-gradient(#dfe7f1,#eef3f9);box-shadow:inset 0 1px 3px rgba(30,60,100,.35),inset 0 0 0 1px rgba(120,145,175,.4);cursor:default;text-shadow:0 1px 0 #fff}
.cl.x{background:radial-gradient(#ff8a7a,#d8261a)}
.n1{color:#3346c4}.n2{color:#1f7a1f}.n3{color:#b5241b}.n4{color:#1d2a8a}.n5{color:#7a1a12}.n6{color:#0f7676}.n7{color:#222}.n8{color:#666}
`);
  const LV = { b: { c: 9, r: 9, m: 10, n: '初級' }, i: { c: 16, r: 16, m: 40, n: '中級' }, e: { c: 30, r: 16, m: 99, n: '高級' } };
  const FLAG = '<svg viewBox="0 0 20 20"><path d="M10.5 3v12" stroke="#000" stroke-width="2"/><path d="M11 2.5L3.5 6.3 11 10z" fill="#e00"/><path d="M5 15h11v3H5z"/></svg>';
  const MINE = '<svg viewBox="0 0 20 20"><g stroke="#000" stroke-width="2"><path d="M10 1.5v17M1.5 10h17M4 4l12 12M16 4L4 16"/></g><circle cx="10" cy="10" r="5.8"/><circle cx="8" cy="8" r="1.7" fill="#fff"/></svg>';
  const WRONG = MINE.replace('</svg>', '<path d="M3 3l14 14M17 3L3 17" stroke="#e00" stroke-width="2.2"/></svg>');
  const ln = 'fill="none" stroke="#000" stroke-width="1.4"';
  const FACE = s => `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.3" fill="#ffd700" stroke="#000" stroke-width="1.4"/>${s === 'dead' ? `<path d="M6.5 7.5l3 3m0-3l-3 3M14.5 7.5l3 3m0-3l-3 3" ${ln}/><path d="M7.5 17.5q4.5-4 9 0" ${ln}/>`
    : s === 'win' ? `<path d="M3.5 9h17" ${ln}/><path d="M5.5 9h5.5l-.8 3.4H6.3zM13 9h5.5l-.8 3.4h-3.9z"/><path d="M7.5 15q4.5 4 9 0" ${ln}/>`
      : `<circle cx="8.6" cy="9" r="1.5"/><circle cx="15.4" cy="9" r="1.5"/>${s === 'o' ? `<circle cx="12" cy="16" r="2.6" ${ln}/>` : `<path d="M7.5 14.5q4.5 4 9 0" ${ln}/>`}`}</svg>`;

  Games.minesweeper = {
    title: '踩地雷', fit: 'content',
    mount(host, api) {
      host.innerHTML = `<div class="ms"><div class="ms-top bv-in"><div class="led c"></div><div class="ms-mid"><button class="btn face" aria-label="新遊戲"></button><button class="btn flg" aria-label="插旗模式" aria-pressed="false" title="插旗模式：開啟後點一下就是插旗">${FLAG}</button></div><div class="led t"></div></div><div class="ms-grid bv-in"></div></div>`;
      const ms = host.firstChild, grid = ms.querySelector('.ms-grid'), cEl = ms.querySelector('.led.c'), tEl = ms.querySelector('.led.t'), faceBtn = ms.querySelector('.face'), flgBtn = ms.querySelector('.flg');
      let lv = R.store.get('ms.lv', 'b'); if (!LV[lv]) lv = 'b';
      let C, Rw, M, mine, open, flag, adj, state, secs, timer, flags, opened, cells, flagMode = false, press = null, lp = 0;

      const nb = i => { const x = i % C, y = (i / C) | 0, o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const X = x + dx, Y = y + dy; if (X >= 0 && X < C && Y >= 0 && Y < Rw) o.push(Y * C + X); } return o; };
      const face = s => faceBtn.innerHTML = FACE(s);
      const counters = () => { cEl.textContent = R.led(M - flags); tEl.textContent = R.led(secs); };
      const stat = () => api.status([`${LV[lv].n} · ${C}×${Rw} · ${M} 顆雷`, state === 'won' ? '過關！' : state === 'over' ? '踩到地雷了' : flagMode ? '插旗模式' : '']);
      function size() {
        const a = api.avail();
        const cs = Math.max(18, Math.min(matchMedia('(pointer: coarse)').matches ? 56 : 32, Math.floor(Math.min((a.w - 34) / C, (a.h - 92) / Rw))));
        ms.style.setProperty('--cs', cs + 'px');
      }
      function init() {
        const L = LV[lv]; C = L.c; Rw = L.r; M = L.m; const N = C * Rw;
        mine = new Uint8Array(N); open = new Uint8Array(N); flag = new Uint8Array(N); adj = new Uint8Array(N);
        state = 'ready'; secs = 0; clearInterval(timer); flags = 0; opened = 0;
        size(); grid.style.gridTemplateColumns = `repeat(${C},var(--cs))`;
        grid.innerHTML = '<div class="cl"></div>'.repeat(N); cells = [...grid.children]; cells.forEach((e, i) => e.dataset.i = i);
        face('ok'); counters(); stat(); api.fit();
      }
      function plant(safe) {
        const ban = new Set([safe, ...nb(safe)]), pool = [];
        for (let i = 0; i < C * Rw; i++) if (!ban.has(i)) pool.push(i);
        R.shuffle(pool); for (let j = 0; j < M; j++) mine[pool[j]] = 1;
        for (let i = 0; i < C * Rw; i++) adj[i] = nb(i).reduce((a, j) => a + mine[j], 0);
      }
      function upd(j) {
        const e = cells[j];
        if (open[j]) { e.className = 'cl o' + (adj[j] ? ' n' + adj[j] : ''); e.textContent = adj[j] || ''; }
        else { e.className = 'cl'; e.innerHTML = flag[j] ? FLAG : ''; }
      }
      function reveal(i) {
        if (state === 'over' || state === 'won' || open[i] || flag[i]) return;
        if (state === 'ready') { plant(i); state = 'play'; secs = 1; counters(); timer = setInterval(() => { secs = Math.min(999, secs + 1); counters(); }, 1000); }
        if (mine[i]) { lose(i); return; }
        const st = [i];
        while (st.length) { const j = st.pop(); if (open[j] || flag[j]) continue; open[j] = 1; opened++; upd(j); if (!adj[j]) for (const k of nb(j)) if (!open[k] && !mine[k]) st.push(k); }
        if (opened === C * Rw - M) winG();
      }
      function chord(i) {
        if (!open[i] || !adj[i]) return;
        const n = nb(i); if (n.filter(j => flag[j]).length !== adj[i]) return;
        n.forEach(j => { if (!open[j] && !flag[j]) reveal(j); });
      }
      function toggleFlag(i) {
        if (open[i] || state === 'over' || state === 'won') return;
        flag[i] ^= 1; flags += flag[i] ? 1 : -1; upd(i); counters(); R.sfx(flag[i] ? 880 : 440, .04, 'square', .03);
      }
      function lose(i) {
        state = 'over'; clearInterval(timer);
        for (let j = 0; j < C * Rw; j++) { if (mine[j] && !flag[j]) { cells[j].className = 'cl o'; cells[j].innerHTML = MINE; } else if (flag[j] && !mine[j]) { cells[j].className = 'cl o'; cells[j].innerHTML = WRONG; } }
        cells[i].classList.add('x'); face('dead'); stat(); R.sfx(160, .6, 'sawtooth', .07, 40);
      }
      function winG() {
        state = 'won'; clearInterval(timer);
        for (let j = 0; j < C * Rw; j++) if (mine[j] && !flag[j]) { flag[j] = 1; upd(j); }
        flags = M; counters(); face('win'); stat(); R.tune([659, 784, 1047, 1319]);
        const best = R.store.get('ms.best', {}); R.submit && R.submit('minesweeper', lv, secs);
        if (!best[lv] || secs < best[lv]) {
          best[lv] = secs; R.store.set('ms.best', best);
          api.dialog({ title: '新紀錄！', html: `<p>你用 <b>${secs} 秒</b>完成了${LV[lv].n}，是這台瀏覽器上的最快紀錄。</p>`, buttons: [{ label: '再玩一次', act: init }, { label: '關閉' }] });
        }
      }
      const pv = (i, on) => { if (!open[i] && !flag[i]) cells[i].classList.toggle('p', on); };

      grid.addEventListener('contextmenu', e => e.preventDefault());
      grid.addEventListener('pointerdown', e => {
        const c = e.target.closest('.cl'); if (!c || state === 'over' || state === 'won') return;
        const i = +c.dataset.i; e.preventDefault();
        if (e.button === 2) { toggleFlag(i); return; }
        if (e.button > 2) return;
        press = { i, done: false, chord: e.button === 1 }; pv(i, true); if (!open[i]) face('o');
        if (e.pointerType !== 'mouse') {
          clearTimeout(lp);
          lp = setTimeout(() => { if (press && press.i === i && !press.done) { press.done = true; pv(i, false); face('ok'); if (!open[i]) toggleFlag(i); else chord(i); navigator.vibrate?.(25); } }, 380);
        }
      });
      const up = e => {
        if (!press) return; clearTimeout(lp);
        const p = press; press = null; pv(p.i, false);
        if (state === 'play' || state === 'ready') face('ok');
        if (p.done || e.type === 'pointercancel') return;
        const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('.cl');
        if (!el || !grid.contains(el) || +el.dataset.i !== p.i) return;
        const i = p.i;
        if (open[i] || p.chord) chord(i);
        else if (flagMode) toggleFlag(i);
        else { reveal(i); if (state === 'play') R.sfx(520, .025, 'square', .025); }
      };
      addEventListener('pointerup', up); addEventListener('pointercancel', up);
      faceBtn.onclick = init;
      flgBtn.onclick = () => { flagMode = !flagMode; flgBtn.setAttribute('aria-pressed', flagMode); stat(); };

      const setLv = l => { lv = l; R.store.set('ms.lv', l); init(); };
      const bestD = () => { const b = R.store.get('ms.best', {}); api.dialog({ title: '最快紀錄', html: `<table>${Object.keys(LV).map(k => `<tr><td>${LV[k].n}</td><td>${b[k] ? b[k] + ' 秒' : '—'}</td></tr>`).join('')}</table>`, buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => R.store.set('ms.best', {}) }] }); };
      const help = () => api.dialog({
        title: '踩地雷玩法', html: `<ul>
<li>翻開所有沒有地雷的格子就過關。第一下一定安全。</li>
<li>數字代表周圍八格裡有幾顆地雷。</li>
<li>右鍵（手機長按）插旗標記地雷；也可以開啟笑臉旁的插旗模式。</li>
<li>在數字上點一下：如果周圍旗子數已經等於數字，會一次翻開其餘的格子。</li>
<li>按笑臉或 F2 重新開始。</li></ul>`
      });
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: init }, { sep: 1 }, ...Object.keys(LV).map(k => ({ label: `${LV[k].n}（${LV[k].c}×${LV[k].r}，${LV[k].m} 雷）`, checked: () => lv === k, act: () => setLv(k) })), { sep: 1 }, { label: '插旗模式', checked: () => flagMode, act: () => flgBtn.click() }, { label: '最快紀錄', act: bestD }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);
      const onResize = () => { size(); api.fit(); };
      addEventListener('resize', onResize);
      init();
      return { unmount() { clearInterval(timer); clearTimeout(lp); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('resize', onResize); } };
    }
  };
})();
