// FreeCell: numbered deals, four free cells, multi-card moves
(() => {
  const R = Retro;
  R.css(`
.fc{position:absolute;inset:0;overflow:auto;background:radial-gradient(ellipse at 50% 20%,#23964a,#11702f 65%,#0b5624)}
.fc-b{position:relative;min-height:100%}
.fc .slot{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*1.4);border-radius:calc(var(--cw)*.07);border:2px solid rgba(255,255,255,.3)}
.fc .slot.cell{background:rgba(0,0,0,.12)}
.fc .slot.f::after{content:"A";position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.28);font:700 calc(var(--cw)*.42)/1 Georgia,serif}
.fc .card{transition:transform .17s ease;cursor:pointer;touch-action:none}
.fc .card.drag{transition:none;cursor:grabbing;box-shadow:4px 8px 12px rgba(0,0,0,.45)}
.fc .card.nope{animation:nope .25s}
.fc .card.hint{box-shadow:0 0 0 3px #ffd24a,0 0 14px #ffd24a}
.fc-fx{position:absolute;left:0;top:0;cursor:pointer;z-index:3000}
.dbody input{font:inherit;font-size:16px;width:100%;padding:6px 8px;margin:4px 0 10px;border:2px solid;border-color:#818181 #fff #fff #818181;background:#fff}
`);
  const KEYS = ['c0', 'c1', 'c2', 'c3', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6', 't7'];
  const TAB = KEYS.slice(8), CELLS = KEYS.slice(0, 4), FOUND = KEYS.slice(4, 8);
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  Games.freecell = {
    title: '新接龍', w: 900, h: 700,
    mount(host, api) {
      host.innerHTML = '<div class="fc"><div class="fc-b"></div><canvas class="fc-fx" hidden></canvas></div>';
      const wrap = host.firstChild, B = wrap.firstChild, fx = wrap.lastChild;
      let S, hist = [], timer = null, secs = 0, started = false, done = false, geo, drag = null, auto = null, fxRaf = 0, fxEnd = null, hintT = 0, gameNo = 1, hintMove = null, chkT = 0;
      const seen = new Set();
      const sig = () => KEYS.map(k => S.p[k].map(c => c.id).join(',')).join('|');
      const after = m => { const from = S.p[m.k], to = S.p[m.t], L = from.splice(m.idx); to.push(...L); const r = sig(); to.splice(to.length - L.length); from.push(...L); return r; };
      const cards = Array.from({ length: 52 }, (_, id) => ({ id, s: Math.floor(id / 13), r: id % 13 + 1 }));
      const mk = cls => { const e = document.createElement('div'); e.className = cls; B.appendChild(e); return e; };
      const slots = {}; KEYS.forEach(k => slots[k] = mk('slot' + (k[0] === 'c' ? ' cell' : k[0] === 'f' ? ' f' : '')));
      const els = cards.map(c => { const e = mk('card' + (R.isRed(c.s) ? ' red' : '')); e.dataset.id = c.id; e.innerHTML = R.face(c.s, c.r); return e; });

      const where = c => KEYS.find(k => S.p[k].includes(c));
      const snap = () => ({ p: KEYS.map(k => S.p[k].map(c => c.id)), moves: S.moves });
      const restore = sn => { KEYS.forEach((k, i) => S.p[k] = sn.p[i].map(v => cards[v])); S.moves = sn.moves; };
      const push = () => { hist.push(snap()); if (hist.length > 500) hist.shift(); };
      const fcount = () => FOUND.reduce((a, k) => a + S.p[k].length, 0);
      const opp = (a, b) => R.isRed(a.s) !== R.isRed(b.s);

      function deal(n) {
        fxEnd = null; stopFx(); clearInterval(auto); auto = null; clearInterval(timer); clearHint(); clearTimeout(chkT);
        gameNo = n ?? Math.floor(Math.random() * 32000) + 1;
        const d = cards.slice(), rnd = rng(gameNo * 7919);
        for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
        S = { p: {}, moves: 0 }; KEYS.forEach(k => S.p[k] = []); seen.clear();
        d.forEach((c, i) => S.p['t' + (i % 8)].push(c));
        hist = []; secs = 0; started = false; done = false;
        const st = R.store.get('fc.stats', { played: 0, won: 0, streak: 0, best: 0 }); st.played++; R.store.set('fc.stats', st);
        api.setTitle?.(`新接龍 — 第 ${gameNo} 局`);
        layout(); stat(); chkT = setTimeout(check, 400);
      }
      const startT = () => { if (started || done) return; started = true; timer = setInterval(() => { secs++; stat(); }, 1000); };
      const stat = () => api.status([`第 ${gameNo} 局`, `移動：${S.moves} · 時間：${R.fmt(secs)}`, `剩 ${52 - fcount()} 張 · 可一次移動 ${capacity(false)} 張`]);

      function layout() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const gap = Math.max(5, Math.min(16, W * .015));
        const cw = Math.max(36, Math.min(100, (W - gap * 9) / 8, (H - gap * 3) / 5.1)), ch = cw * 1.4;
        const x0 = (W - (8 * cw + 7 * gap)) / 2, X = i => x0 + i * (cw + gap), yT = gap, yTab = gap * 2 + ch + gap;
        geo = { cw, ch, X, yT, yTab };
        B.style.setProperty('--cw', cw + 'px');
        const at = (e, x, y) => e.style.transform = `translate(${x}px,${y}px)`;
        const pos = k => k[0] === 't' ? [X(+k[1]), yTab] : [X((k[0] === 'f' ? 4 : 0) + +k[1]), yT];
        KEYS.forEach(k => at(slots[k], ...pos(k)));
        let maxY = 0;
        const put = (c, x, y, z) => { const e = els[c.id]; e._x = x; e._y = y; at(e, x, y); e.style.zIndex = z; e.style.visibility = ''; maxY = Math.max(maxY, y + ch); };
        [...CELLS, ...FOUND].forEach(k => S.p[k].forEach((c, j) => put(c, ...pos(k), j + 1)));
        TAB.forEach((k, i) => {
          const p = S.p[k]; let du = ch * .27; const avail = H - yTab - gap;
          if (p.length > 1 && (p.length - 1) * du + ch > avail) du = Math.max(ch * .14, (avail - ch) / (p.length - 1));
          p.forEach((c, j) => put(c, X(i), yTab + j * du, j + 1));
        });
        B.style.height = Math.max(H, maxY + gap) + 'px';
        seen.add(sig());
      }

      // how many cards can move at once with the free cells and empty columns available
      const capacity = toEmpty => {
        const fc = CELLS.filter(k => !S.p[k].length).length, ec = TAB.filter(k => !S.p[k].length).length - (toEmpty ? 1 : 0);
        return (fc + 1) * 2 ** Math.max(0, ec);
      };
      const runOk = (p, idx) => { for (let j = idx; j < p.length - 1; j++) if (!opp(p[j], p[j + 1]) || p[j].r !== p[j + 1].r + 1) return false; return true; };
      function canPut(list, k) {
        const c = list[0], p = S.p[k], top = p.at(-1);
        if (k[0] === 'c') return list.length === 1 && !p.length;
        if (k[0] === 'f') return list.length === 1 && (top ? top.s === c.s && top.r === c.r - 1 : c.r === 1);
        if (top) return opp(top, c) && top.r === c.r + 1 && list.length <= capacity(false);
        return list.length <= capacity(true);
      }
      function move(from, idx, to, silent) {
        push(); startT(); clearHint();
        S.p[to].push(...S.p[from].splice(idx)); S.moves++;
        if (!silent) R.sfx(to[0] === 'f' ? 784 : to[0] === 'c' ? 520 : 392, .05, 'triangle', .05);
        layout(); stat(); check();
      }
      function smart(d) {
        const L = d.list;
        if (L.length === 1 && d.k[0] !== 'f') for (const f of FOUND) if (canPut(L, f)) return move(d.k, d.idx, f);
        const full = TAB.filter(k => k !== d.k && S.p[k].length && canPut(L, k));
        if (full.length) return move(d.k, d.idx, full[0]);
        const emptyOk = !(d.k[0] === 't' && d.idx === 0);
        if (emptyOk) { const e = TAB.find(k => !S.p[k].length && canPut(L, k)); if (e && (d.k[0] === 'c' || L.length > 1)) return move(d.k, d.idx, e); }
        if (L.length === 1 && d.k[0] === 't') { const c = CELLS.find(k => !S.p[k].length); if (c) return move(d.k, d.idx, c); }
        if (emptyOk) { const e = TAB.find(k => !S.p[k].length && canPut(L, k)); if (e) return move(d.k, d.idx, e); }
        const el = els[d.c.id]; el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope');
      }
      // a card is safe to auto-play when nothing in play could still need it
      function safe(c) {
        if (c.r <= 2) return true;
        const fr = s => { const f = FOUND.find(k => S.p[k][0]?.s === s); return f ? S.p[f].length : 0; };
        const others = [0, 1, 2, 3].filter(s => R.isRed(s) !== R.isRed(c.s));
        return others.every(s => fr(s) >= c.r - 1);
      }
      function autoStep() {
        for (const k of [...CELLS, ...TAB]) {
          const c = S.p[k].at(-1); if (!c || !safe(c)) continue;
          const f = FOUND.find(f => canPut([c], f));
          if (f) { S.p[k].pop(); S.p[f].push(c); R.sfx(500 + c.r * 40, .04, 'triangle', .04); layout(); stat(); return true; }
        }
        return false;
      }
      function check() {
        if (!auto) auto = setInterval(() => {
          if (!autoStep()) { clearInterval(auto); auto = null; if (fcount() === 52) win(); else if (!anyMove()) stuck(); }
          else if (fcount() === 52) { clearInterval(auto); auto = null; win(); }
        }, 90);
      }
      function moves() {
        const out = [];
        for (const k of [...CELLS, ...TAB]) {
          const p = S.p[k]; if (!p.length) continue;
          let start = p.length - 1; if (k[0] === 't') while (start > 0 && runOk(p, start - 1)) start--;
          for (let idx = start; idx < p.length; idx++) {
            const L = p.slice(idx);
            for (const t of [...FOUND, ...TAB, ...CELLS]) if (t !== k && canPut(L, t)) out.push({ k, idx, t, L });
          }
        }
        return out;
      }
      const anyMove = () => moves().some(m => !(m.k[0] === 'c' && m.t[0] === 'c') && !(m.k[0] === 't' && m.idx === 0 && m.t[0] === 't' && !S.p[m.t].length));
      function stuck() {
        api.dialog({ title: '沒有路可走了', html: '<p>已經沒有任何可以移動的牌。要復原幾步再試，還是重玩這一局？</p>', buttons: [{ label: '復原一步', act: undo }, { label: '重玩這局', act: () => deal(gameNo) }, { label: '新的一局', act: () => deal() }] });
        const st = R.store.get('fc.stats', {}); st.streak = 0; R.store.set('fc.stats', st);
      }
      function hint() {
        clearHint();
        const ms = moves().filter(m => m.t[0] !== 'c' && !(m.t[0] === 't' && !S.p[m.t].length && m.idx === 0));
        const score = m => (m.t[0] === 'f' ? 10 : 0) + (m.t[0] === 't' ? (S.p[m.t].length ? (m.k[0] === 'c' ? 2 : 5) : 1) : 0) + (m.k[0] === 't' && m.idx === 0 ? 2 : 0) - (m.k[0] === 't' && m.idx > 0 && runOk(S.p[m.k], m.idx - 1) ? 8 : 0);
        const fresh = m => !seen.has(after(m));
        ms.sort((a, b) => score(b) - score(a));
        let m = ms.find(x => score(x) > 0 && fresh(x)) || null;
        const cell = CELLS.find(k => !S.p[k].length);
        if (!m && cell) {
          // park a card in a free cell: prefer one that uncovers a playable card, else dig toward the lowest card
          const tops = TAB.filter(k => S.p[k].length > 1);
          const frees = k => {
            const p = S.p[k], u = p.at(-2), par = p.at(-3);
            if (FOUND.some(f => canPut([u], f))) return true;
            if (par && opp(par, u) && par.r === u.r + 1) return false; // already on its natural parent
            return TAB.some(t => t !== k && S.p[t].length && canPut([u], t));
          };
          const park = k => fresh({ k, idx: S.p[k].length - 1, t: cell });
          let k = tops.find(t => frees(t) && park(t));
          if (!k) {
            let bestD = 99, bestR = 99;
            for (const t of tops) { const p = S.p[t]; p.forEach((c, j) => { const d = p.length - 1 - j; if (d > 0 && park(t) && (c.r < bestR || (c.r === bestR && d < bestD))) { bestR = c.r; bestD = d; k = t; } }); }
          }
          if (k) m = { k, idx: S.p[k].length - 1, L: [S.p[k].at(-1)], t: cell };
        }
        if (!m) { api.status([`第 ${gameNo} 局`, CELLS.some(k => !S.p[k].length) ? '試著把牌暫放到左上角的空格' : '沒有好的移動了，考慮復原']); return; }
        [...m.L, S.p[m.t].at(-1)].filter(Boolean).forEach(c => els[c.id].classList.add('hint'));
        els[m.L[0].id].classList.add('hint-from'); hintMove = m;
        hintT = setTimeout(clearHint, 1600);
      }
      function clearHint() { clearTimeout(hintT); hintMove = null; els.forEach(e => e.classList.remove('hint', 'hint-from')); }
      function undo() { if (!hist.length || done) return; clearInterval(auto); auto = null; clearHint(); restore(hist.pop()); layout(); stat(); }
      function win() {
        if (done) return; done = true; clearInterval(timer);
        const st = R.store.get('fc.stats', { played: 1, won: 0, streak: 0, best: 0 }); st.won++; st.streak = (st.streak || 0) + 1;
        const rec = !st.best || secs < st.best; if (rec) st.best = secs; R.store.set('fc.stats', st);
        R.tune([523, 659, 784, 1047]); stat();
        cascade(() => api.dialog({ title: '恭喜完成！', html: `<p>第 ${gameNo} 局完成，用時 <b>${R.fmt(secs)}</b>、${S.moves} 步。</p>${rec ? '<p>這是你最快的一次！</p>' : ''}<p>目前連勝 ${st.streak} 局。</p>`, buttons: [{ label: '再玩一局', act: () => deal() }, { label: '關閉' }] }));
      }
      function cascade(onEnd) {
        const W = wrap.clientWidth, H = wrap.clientHeight, dpr = devicePixelRatio || 1;
        fx.hidden = false; fx.width = W * dpr; fx.height = H * dpr; fx.style.width = W + 'px'; fx.style.height = H + 'px'; fx.style.top = wrap.scrollTop + 'px';
        const c = fx.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const { cw, ch } = geo, sc = cw / 70, seq = [];
        for (let r = 13; r >= 1; r--) for (const f of FOUND) { const card = S.p[f][r - 1]; if (card) seq.push(card); }
        let cur = null, n = 0; fxEnd = onEnd;
        const tick = () => {
          for (let s = 0; s < 2; s++) {
            if (!cur) {
              if (n >= seq.length) { stopFx(); return; }
              const card = seq[n++], e = els[card.id]; e.style.visibility = 'hidden';
              cur = { card, x: e._x, y: e._y - wrap.scrollTop, vx: (Math.random() * 5 + 3) * sc * (Math.random() < .5 ? -1 : 1), vy: -Math.random() * 7 * sc };
            }
            cur.vy += .45 * sc; cur.x += cur.vx; cur.y += cur.vy;
            if (cur.y + ch > H) { cur.y = H - ch; cur.vy *= -.78; }
            R.drawCard(c, cur.card.s, cur.card.r, cur.x, cur.y, cw);
            if (cur.x < -cw || cur.x > W) cur = null;
          }
          fxRaf = requestAnimationFrame(tick);
        };
        tick();
      }
      function stopFx() {
        cancelAnimationFrame(fxRaf); fxRaf = 0;
        if (!fx.hidden) { fx.hidden = true; fx.getContext('2d').clearRect(0, 0, fx.width, fx.height); els.forEach(e => e.style.visibility = ''); }
        const f = fxEnd; fxEnd = null; f && f();
      }
      fx.addEventListener('pointerdown', stopFx);

      // pointer input
      B.addEventListener('pointerdown', e => {
        if (auto || done || e.button > 0) return;
        const ce = e.target.closest('.card'); if (!ce) return;
        const c = cards[+ce.dataset.id], k = where(c), p = S.p[k], idx = p.indexOf(c);
        if (k[0] !== 't' && idx !== p.length - 1) return;
        if (k[0] === 't' && !runOk(p, idx)) { ce.classList.remove('nope'); void ce.offsetWidth; ce.classList.add('nope'); return; }
        drag = { c, k, idx, list: p.slice(idx), sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId };
        try { B.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault();
      });
      B.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        if (!drag.moved) { drag.moved = true; clearHint(); drag.list.forEach((c, i) => { const el = els[c.id]; el.classList.add('drag'); el.style.zIndex = 1000 + i; }); }
        drag.dx = dx; drag.dy = dy;
        drag.list.forEach(c => { const el = els[c.id]; el.style.transform = `translate(${el._x + dx}px,${el._y + dy}px)`; });
      });
      const end = (e, cancel) => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        d.list.forEach(c => els[c.id].classList.remove('drag'));
        if (cancel) { layout(); return; }
        if (!d.moved) { const h = hintMove; if (h && h.L[0] === d.c && h.k === d.k) return move(h.k, h.idx, h.t); smart(d); return; }
        const el = els[d.c.id], x = el._x + d.dx, y = el._y + d.dy, { cw, ch, X, yT, yTab } = geo;
        let best = null, bo = 0, tooMany = false;
        for (const k of KEYS) {
          if (k === d.k) continue;
          const i = +k[1], p = S.p[k], last = p.at(-1);
          const r = k[0] === 't' ? { x: X(i), y: yTab, w: cw, h: last ? els[last.id]._y + ch - yTab : ch } : { x: X((k[0] === 'f' ? 4 : 0) + i), y: yT, w: cw, h: ch };
          const ov = Math.max(0, Math.min(x + cw, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + ch, r.y + r.h) - Math.max(y, r.y));
          if (!ov) continue;
          if (canPut(d.list, k)) { if (ov > bo) { bo = ov; best = k; } }
          else if (k[0] === 't' && d.list.length > 1 && (!last || (opp(last, d.c) && last.r === d.c.r + 1))) tooMany = true;
        }
        if (best) move(d.k, d.idx, best);
        else { layout(); if (tooMany) api.status([`第 ${gameNo} 局`, `空位不夠：目前一次只能移動 ${capacity(false)} 張`]); }
      };
      B.addEventListener('pointerup', e => end(e, false));
      B.addEventListener('pointercancel', e => end(e, true));

      function pick() {
        api.dialog({
          title: '選擇牌局', html: `<p>輸入 1 到 32000 之間的牌局編號。同一個編號永遠是同一副牌，可以和朋友比賽同一局。</p><input type="number" min="1" max="32000" inputmode="numeric" value="${gameNo}">`,
          buttons: [{ label: '開始', act: () => { const v = Math.round(+inp.value); deal(v >= 1 && v <= 32000 ? v : undefined); } }, { label: '取消' }]
        });
        const inp = document.querySelector('.veil input'); inp.focus(); inp.select();
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') document.querySelector('.veil .dbtns .btn').click(); });
      }
      const help = () => api.dialog({
        title: '新接龍玩法', html: `<ul>
<li>52 張牌全部翻開，分成八欄。目標是把四種花色各自由 A 疊到 K，放上右上角的收牌區。</li>
<li>下方各欄要「紅黑交錯、點數遞減」才能接上。空欄可以放任何牌。</li>
<li>左上角四個空格各能暫放一張牌。</li>
<li>一次只能真正移動一張牌，但空格和空欄夠多時，可以直接拖動一整串：能移動的張數 =（空格數 + 1）× 2<sup>空欄數</sup>。</li>
<li>點一下卡牌會自動找位置；用不到的牌會自動收到收牌區。</li>
<li>H 提示、Ctrl+Z 復原。幾乎每一局都有解。</li></ul>`
      });
      const stats = () => { const st = R.store.get('fc.stats', { played: 0, won: 0, streak: 0, best: 0 }); api.dialog({ title: '新接龍紀錄', html: `<table><tr><td>已開局</td><td>${st.played}</td></tr><tr><td>完成</td><td>${st.won}</td></tr><tr><td>勝率</td><td>${st.played ? Math.round(st.won / st.played * 100) : 0}%</td></tr><tr><td>目前連勝</td><td>${st.streak || 0}</td></tr><tr><td>最快時間</td><td>${st.best ? R.fmt(st.best) : '—'}</td></tr></table>` }); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: () => deal() }, { label: '選擇牌局…', key: 'F3', act: pick }, { label: '重玩這局', act: () => deal(gameNo) }, { sep: 1 }, { label: '復原', key: 'Ctrl+Z', act: undo, disabled: () => !hist.length || done }, { label: '提示', key: 'H', act: hint }, { sep: 1 }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      const ro = new ResizeObserver(() => { if (!drag && S) layout(); }); ro.observe(wrap);
      deal();
      return { unmount() { ro.disconnect(); clearTimeout(chkT); clearInterval(timer); clearInterval(auto); clearTimeout(hintT); cancelAnimationFrame(fxRaf); fxEnd = null; } };
    }
  };
})();
