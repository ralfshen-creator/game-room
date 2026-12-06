// Spider solitaire: two decks, ten columns, 1 / 2 / 4 suits
(() => {
  const R = Retro;
  R.css(`
.spd{position:absolute;inset:0;overflow:auto;background:var(--felt)}
.spd-b{position:relative;min-height:100%}
.spd .slot{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*1.4);border-radius:calc(var(--cw)*.07);border:2px solid rgba(255,255,255,.28)}
.spd .slot.st{cursor:pointer}
.spd .slot.fd::after{content:"K";position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.25);font:700 calc(var(--cw)*.42)/1 Georgia,serif}
.spd .card{transition:transform .17s ease;cursor:pointer;touch-action:none}
.spd .card.drag{transition:none;cursor:grabbing;box-shadow:4px 8px 12px rgba(0,0,0,.45)}
.spd .card.nope{animation:nope .25s}
.spd .card.hint{box-shadow:0 0 0 3px #ffd24a,0 0 14px #ffd24a}
.spd .left{position:absolute;color:rgba(255,255,255,.8);font-size:13px;white-space:nowrap;transform:translateX(-50%)}
.spd-fx{position:absolute;left:0;top:0;cursor:pointer;z-index:3000}
`);
  const COLS = 10, SUITSETS = { 1: [0], 2: [0, 1], 4: [0, 1, 2, 3] };

  Games.spider = {
    title: '蜘蛛紙牌', w: 940, h: 700,
    mount(host, api) {
      host.innerHTML = '<div class="spd"><div class="spd-b"></div><canvas class="spd-fx" hidden></canvas></div>';
      const wrap = host.firstChild, B = wrap.firstChild, fx = wrap.lastChild;
      let suits = R.store.get('sp.suits', 1), S, hist = [], timer = null, secs = 0, started = false, done = false, geo, drag = null, cards = [], els = [], fxRaf = 0, fxEnd = null, hintT = 0;
      if (!SUITSETS[suits]) suits = 1;
      const mk = cls => { const e = document.createElement('div'); e.className = cls; B.appendChild(e); return e; };
      const sStock = mk('slot st'), sFd = mk('slot fd'), sT = Array.from({ length: COLS }, () => mk('slot'));
      const col = i => S.t[i];
      const snap = () => ({ t: S.t.map(p => p.map(c => c.id + (c.up ? 1000 : 0))), stock: S.stock.map(c => c.id), done: S.done.map(c => c.id), score: S.score, moves: S.moves });
      const restore = sn => {
        const g = v => { const c = cards[v % 1000]; c.up = v >= 1000; return c; };
        S.t = sn.t.map(p => p.map(g)); S.stock = sn.stock.map(v => { const c = cards[v]; c.up = false; return c; });
        S.done = sn.done.map(v => { const c = cards[v]; c.up = true; return c; }); S.score = sn.score; S.moves = sn.moves;
      };
      const push = () => { hist.push(snap()); if (hist.length > 300) hist.shift(); };

      function build() {
        els.forEach(e => e.remove());
        const set = SUITSETS[suits]; cards = [];
        for (let i = 0; i < 104; i++) cards.push({ id: i, s: set[Math.floor(i / 13) % set.length], r: i % 13 + 1, up: false });
        els = cards.map(c => { const e = mk('card back'); e.dataset.id = c.id; e._up = false; return e; });
      }
      function deal() {
        fxEnd = null; stopFx(); clearInterval(timer); clearHint();
        build();
        const d = R.shuffle(cards.slice());
        S = { t: Array.from({ length: COLS }, () => []), stock: [], done: [], score: 500, moves: 0 };
        for (let i = 0; i < 54; i++) S.t[i % COLS].push(d.pop());
        S.t.forEach(p => p.at(-1).up = true);
        S.stock = d; hist = []; secs = 0; started = false; done = false;
        const st = R.store.get('sp.stats', {}); const k = 's' + suits; st[k] = st[k] || { played: 0, won: 0, best: 0 }; st[k].played++; R.store.set('sp.stats', st);
        layout(); stat();
      }
      const startT = () => { if (started || done) return; started = true; timer = setInterval(() => { secs++; stat(); }, 1000); };
      const stat = () => api.status([`分數：${S.score}`, `移動：${S.moves} · 時間：${R.fmt(secs)}`, `${suits} 種花色 · 已完成 ${S.done.length / 13}/8 · 剩 ${S.stock.length / COLS} 次發牌`]);

      function layout() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const gap = Math.max(4, Math.min(14, W * .012));
        const cw = Math.max(32, Math.min(92, (W - gap * (COLS + 1)) / COLS, (H - gap * 3) / 4.6)), ch = cw * 1.4;
        const x0 = (W - (COLS * cw + (COLS - 1) * gap)) / 2, X = i => x0 + i * (cw + gap), yT = gap, yTab = gap * 2 + ch;
        geo = { cw, ch, X, yTab };
        B.style.setProperty('--cw', cw + 'px');
        const at = (e, x, y) => e.style.transform = `translate(${x}px,${y}px)`;
        const stX = X(COLS - 1), fdX = X(0);
        at(sStock, stX, yT); at(sFd, fdX, yT); sT.forEach((e, i) => at(e, X(i), yTab));
        let maxY = 0;
        const put = (c, x, y, z) => {
          const e = els[c.id];
          if (e._up !== c.up) { e._up = c.up; e.className = 'card' + (c.up ? (R.isRed(c.s) ? ' red' : '') : ' back'); e.innerHTML = c.up ? R.face(c.s, c.r) : ''; }
          e._x = x; e._y = y; at(e, x, y); e.style.zIndex = z; e.style.visibility = '';
          maxY = Math.max(maxY, y + ch);
        };
        // stock: one visible back per remaining deal, fanned to the left
        const deals = Math.ceil(S.stock.length / COLS);
        S.stock.forEach((c, i) => { const g = Math.floor(i / COLS); put(c, stX - (deals - 1 - g) * cw * .18, yT, i + 1); });
        sStock.style.visibility = S.stock.length ? 'hidden' : '';
        // completed suits: K on top, fanned to the right
        for (let k = 0; k < S.done.length / 13; k++) for (let j = 0; j < 13; j++) put(S.done[k * 13 + j], fdX + k * cw * .3, yT, k * 13 + j + 1);
        for (let i = 0; i < COLS; i++) {
          const p = col(i), d = p.filter(c => !c.up).length, u = p.length - d;
          let dd = ch * .09, du = ch * .26; const avail = H - yTab - gap;
          if (u > 1 && d * dd + (u - 1) * du + ch > avail) { dd = Math.min(dd, ch * .05); du = Math.max(ch * .13, (avail - ch - d * dd) / (u - 1)); }
          let y = yTab;
          p.forEach((c, j) => { put(c, X(i), y, j + 1); y += c.up ? du : dd; });
        }
        B.style.height = Math.max(H, maxY + gap) + 'px';
      }

      // a run from idx to the end is movable if face up, same suit, descending by one
      const runOk = (p, idx) => { if (!p[idx] || !p[idx].up) return false; for (let j = idx; j < p.length - 1; j++) if (p[j + 1].s !== p[j].s || p[j + 1].r !== p[j].r - 1) return false; return true; };
      const canPut = (c, i) => { const top = col(i).at(-1); return !top || (top.up && top.r === c.r + 1); };
      function move(from, idx, to) {
        push(); startT(); clearHint();
        S.t[to].push(...S.t[from].splice(idx));
        S.score = Math.max(0, S.score - 1); S.moves++;
        flip(from); R.sfx(392, .05, 'triangle', .05);
        collect(to); layout(); stat(); check();
      }
      function flip(i) { const top = col(i).at(-1); if (top && !top.up) top.up = true; }
      function collect(i) {
        const p = col(i); if (p.length < 13) return;
        const k = p.length - 13;
        if (p[k].r !== 13 || !runOk(p, k)) return;
        S.done.push(...p.splice(k).reverse()); S.score += 100; flip(i);
        R.tune([523, 659, 784], .07, 'triangle', .05);
      }
      function dealRow() {
        if (!S.stock.length || done) return;
        if (S.t.some(p => !p.length)) { api.dialog({ title: '還不能發牌', html: '<p>每一欄至少要有一張牌才能從牌堆發新的一排。</p>' }); return; }
        push(); startT(); clearHint();
        for (let i = 0; i < COLS; i++) { const c = S.stock.pop(); c.up = true; S.t[i].push(c); }
        S.moves++; S.score = Math.max(0, S.score - 1);
        for (let i = 0; i < COLS; i++) collect(i);
        R.sfx(260, .05, 'square', .03); layout(); stat(); check();
      }
      function smart(d) {
        const c = d.list[0], cands = [];
        for (let i = 0; i < COLS; i++) {
          if (i === d.k) continue; const top = col(i).at(-1);
          if (top && canPut(c, i)) cands.push([top.s === c.s ? 0 : 1, i]);
        }
        cands.sort((a, b) => a[0] - b[0]);
        if (cands.length) return move(d.k, d.idx, cands[0][1]);
        if (d.idx > 0) { const e = S.t.findIndex(p => !p.length); if (e >= 0) return move(d.k, d.idx, e); }
        const e = els[c.id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope');
      }
      function undo() { if (!hist.length || done) return; clearHint(); restore(hist.pop()); S.score = Math.max(0, S.score - 1); layout(); stat(); }
      function clearHint() { clearTimeout(hintT); els.forEach(e => e.classList.remove('hint', 'hint-from')); }
      function hint() {
        clearHint();
        let best = null;
        for (let i = 0; i < COLS; i++) {
          const p = col(i);
          for (let idx = 0; idx < p.length; idx++) {
            if (!runOk(p, idx)) continue;
            for (let j = 0; j < COLS; j++) {
              const top = col(j).at(-1); if (j === i || !top || !canPut(p[idx], j)) continue;
              const under = p[idx - 1];
              // moving off a card it already sits on only helps if it gains a same-suit link it lacked
              if (under && under.up && under.r === p[idx].r + 1 && (under.s === p[idx].s || top.s !== p[idx].s)) continue;
              const sc = (top.s === p[idx].s ? 3 : 1) + (under && !under.up ? 2 : 0) + (idx === 0 ? 1 : 0);
              if (!best || sc > best.sc) best = { sc, from: p.slice(idx), to: top };
            }
            break;
          }
        }
        const empty = S.t.findIndex(p => !p.length);
        if (!best && empty >= 0) {
          // nothing stacks: suggest moving a run that uncovers a face-down card into the empty column
          for (let i = 0; i < COLS && !best; i++) {
            const p = col(i); let idx = p.length - 1;
            while (idx > 0 && runOk(p, idx - 1)) idx--;
            if (idx > 0 && p[idx].up) best = { sc: 0, from: p.slice(idx), to: null };
          }
        }
        if (best && !best.to) {
          best.from.forEach(c => els[c.id].classList.add('hint')); els[best.from[0].id].classList.add('hint-from');
          api.status([`分數：${S.score}`, '可以把這串移到空欄']); hintT = setTimeout(clearHint, 1600); return;
        }
        if (!best || best.sc < 0) { api.status([`分數：${S.score}`, S.stock.length ? '沒有明顯的移動，試試從牌堆發牌' : '沒有可移動的牌了']); return; }
        [...best.from, best.to].forEach(c => els[c.id].classList.add('hint'));
        els[best.from[0].id].classList.add('hint-from');
        hintT = setTimeout(clearHint, 1600);
      }
      function check() {
        if (S.done.length < 104 || done) return;
        done = true; clearInterval(timer);
        const st = R.store.get('sp.stats', {}), k = 's' + suits; st[k] = st[k] || { played: 1, won: 0, best: 0 }; st[k].won++;
        const rec = S.score > st[k].best; if (rec) st[k].best = S.score; R.store.set('sp.stats', st);
        R.submit && R.submit('spider', k, S.score);
        R.tune([523, 659, 784, 1047, 1319]); stat();
        cascade(() => api.dialog({ title: '恭喜完成！', html: `<p>${suits} 種花色，用時 <b>${R.fmt(secs)}</b>、${S.moves} 步，得分 <b>${S.score}</b>。</p>${rec ? '<p>這是這個難度的新最高分！</p>' : ''}`, buttons: [{ label: '再玩一局', act: deal }, { label: '關閉' }] }));
      }
      function cascade(onEnd) {
        const W = wrap.clientWidth, H = wrap.clientHeight, dpr = devicePixelRatio || 1;
        fx.hidden = false; fx.width = W * dpr; fx.height = H * dpr; fx.style.width = W + 'px'; fx.style.height = H + 'px'; fx.style.top = wrap.scrollTop + 'px';
        const c = fx.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const { cw, ch } = geo, sc = cw / 70, seq = [];
        for (let k = 7; k >= 0; k--) seq.push(S.done[k * 13 + 12]);
        let cur = null, n = 0; fxEnd = onEnd;
        const tick = () => {
          for (let s = 0; s < 2; s++) {
            if (!cur) {
              if (n >= seq.length) { stopFx(); return; }
              const card = seq[n++], e = els[card.id];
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
        if (!fx.hidden) { fx.hidden = true; fx.getContext('2d').clearRect(0, 0, fx.width, fx.height); }
        const f = fxEnd; fxEnd = null; f && f();
      }
      fx.addEventListener('pointerdown', stopFx);

      // pointer input
      B.addEventListener('pointerdown', e => {
        if (done || e.button > 0) return;
        if (e.target === sStock) { dealRow(); return; }
        const ce = e.target.closest('.card'); if (!ce) return;
        const c = cards[+ce.dataset.id];
        if (S.stock.includes(c)) { dealRow(); return; }
        const k = S.t.findIndex(p => p.includes(c)); if (k < 0) return;
        const p = S.t[k], idx = p.indexOf(c);
        if (!c.up) return;
        if (!runOk(p, idx)) { ce.classList.remove('nope'); void ce.offsetWidth; ce.classList.add('nope'); return; }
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
        if (!d.moved) { smart(d); return; }
        const el = els[d.c.id], x = el._x + d.dx, y = el._y + d.dy, { cw, ch, X, yTab } = geo;
        let best = -1, bo = 0;
        for (let i = 0; i < COLS; i++) {
          if (i === d.k || !canPut(d.c, i)) continue;
          const last = col(i).at(-1), r = { x: X(i), y: yTab, w: cw, h: last ? els[last.id]._y + ch - yTab : ch };
          const ov = Math.max(0, Math.min(x + cw, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + ch, r.y + r.h) - Math.max(y, r.y));
          if (ov > bo) { bo = ov; best = i; }
        }
        if (best >= 0) move(d.k, d.idx, best); else layout();
      };
      B.addEventListener('pointerup', e => end(e, false));
      B.addEventListener('pointercancel', e => end(e, true));

      const help = () => api.dialog({
        title: '蜘蛛紙牌玩法', html: `<ul>
<li>使用兩副牌共 104 張。目標是在下方十欄裡，把同一花色從 K 依序排到 A，排滿 13 張就會自動收走。收齊 8 組就過關。</li>
<li>任何牌都可以放在大一點的牌上（不分花色），例如 7 放在任何 8 上。</li>
<li>只有「同花色、連續遞減」的一串才能一起移動。</li>
<li>空欄可以放任何牌或一串牌。</li>
<li>點右上角牌堆，每欄各發一張新牌；發牌前每一欄都必須有牌。</li>
<li>H 鍵提示下一步，Ctrl+Z 復原。</li></ul>
<p>計分：從 500 分開始，每次移動 −1，每收走一組 +100。</p>`
      });
      const stats = () => {
        const st = R.store.get('sp.stats', {});
        api.dialog({ title: '蜘蛛紙牌紀錄', html: `<table><tr><th>難度</th><th>開局</th><th>完成</th><th>最高分</th></tr>${[1, 2, 4].map(n => { const x = st['s' + n] || { played: 0, won: 0, best: 0 }; return `<tr><td>${n} 種花色</td><td>${x.played}</td><td>${x.won}</td><td>${x.best || '—'}</td></tr>`; }).join('')}</table>` });
      };
      const setSuits = n => { suits = n; R.store.set('sp.suits', n); deal(); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: deal }, { label: '復原', key: 'Ctrl+Z', act: undo, disabled: () => !hist.length || done }, { label: '提示', key: 'H', act: hint }, { label: '發牌', key: 'D', act: dealRow, disabled: () => !S.stock.length }, { sep: 1 }, { label: '初級：1 種花色', checked: () => suits === 1, act: () => setSuits(1) }, { label: '中級：2 種花色', checked: () => suits === 2, act: () => setSuits(2) }, { label: '高級：4 種花色', checked: () => suits === 4, act: () => setSuits(4) }, { sep: 1 }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      const ro = new ResizeObserver(() => { if (!drag && S) layout(); }); ro.observe(wrap);
      deal();
      return { unmount() { ro.disconnect(); clearInterval(timer); clearTimeout(hintT); cancelAnimationFrame(fxRaf); fxEnd = null; } };
    }
  };
})();
