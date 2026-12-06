// Klondike solitaire
(() => {
  const R = Retro;
  R.css(`
.sol{position:absolute;inset:0;overflow:auto;background:var(--felt)}
.sol-b{position:relative;min-height:100%}
.slot{position:absolute;left:0;top:0;width:var(--cw);height:calc(var(--cw)*1.4);border-radius:calc(var(--cw)*.07);border:2px solid rgba(255,255,255,.3)}
.slot.f::after{content:"A";position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.28);font:700 calc(var(--cw)*.42)/1 Georgia,serif}
.slot.st{cursor:pointer}
.slot.st::after{content:"";position:absolute;left:30%;top:36%;width:40%;height:28%;border:calc(var(--cw)*.05) solid rgba(255,255,255,.4);border-radius:50%}
.sol .card{transition:transform .17s ease;cursor:pointer;touch-action:none}
.sol .card.drag{transition:none;cursor:grabbing;box-shadow:4px 8px 12px rgba(0,0,0,.45)}
.sol .card.nope{animation:nope .25s}
@keyframes nope{25%{margin-left:-4px}75%{margin-left:4px}}
.sol-fx{position:absolute;left:0;top:0;cursor:pointer;z-index:2000}
`);
  const KEYS = ['stock', 'waste', 'f0', 'f1', 'f2', 'f3', 't0', 't1', 't2', 't3', 't4', 't5', 't6'];

  Games.solitaire = {
    title: '接龍', w: 860, h: 660,
    mount(host, api) {
      host.innerHTML = '<div class="sol"><div class="sol-b"></div><canvas class="sol-fx" hidden></canvas></div>';
      const wrap = host.firstChild, B = wrap.firstChild, fx = wrap.lastChild;
      let mode = R.store.get('sol.draw', 1), S, hist = [], timer = null, secs = 0, started = false, done = false, auto = null, geo, drag = null, fxRaf = 0, fxEnd = null;
      const cards = Array.from({ length: 52 }, (_, id) => ({ id, s: Math.floor(id / 13), r: id % 13 + 1, up: false }));
      const mk = cls => { const e = document.createElement('div'); e.className = cls; B.appendChild(e); return e; };
      const sStock = mk('slot st'), sWaste = mk('slot'), sF = [0, 1, 2, 3].map(() => mk('slot f')), sT = Array.from({ length: 7 }, () => mk('slot'));
      const els = cards.map(c => { const e = mk('card back'); e.dataset.id = c.id; e._up = false; return e; });

      const where = c => KEYS.find(k => S.p[k].includes(c));
      const snap = () => ({ p: KEYS.map(k => S.p[k].map(c => c.id + (c.up ? 100 : 0))), score: S.score, passes: S.passes });
      const restore = sn => { KEYS.forEach((k, i) => S.p[k] = sn.p[i].map(v => { const c = cards[v % 100]; c.up = v >= 100; return c; })); S.score = sn.score; S.passes = sn.passes; };
      const push = () => { hist.push(snap()); if (hist.length > 400) hist.shift(); };
      const fcount = () => S.p.f0.length + S.p.f1.length + S.p.f2.length + S.p.f3.length;

      function deal() {
        fxEnd = null; stopFx(); clearInterval(auto); auto = null; clearInterval(timer);
        const d = R.shuffle(cards.slice()); d.forEach(c => c.up = false);
        S = { p: {}, score: 0, passes: 0 }; KEYS.forEach(k => S.p[k] = []);
        for (let i = 0; i < 7; i++) for (let j = i; j < 7; j++) S.p['t' + j].push(d.pop());
        for (let j = 0; j < 7; j++) S.p['t' + j].at(-1).up = true;
        S.p.stock = d; hist = []; secs = 0; started = false; done = false;
        const st = R.store.get('sol.stats', { played: 0, won: 0, best: 0 }); st.played++; R.store.set('sol.stats', st);
        layout(); stat();
      }
      function startT() { if (started || done) return; started = true; timer = setInterval(() => { secs++; stat(); }, 1000); }
      function stat() { api.status([`分數：${S.score}`, `時間：${R.fmt(secs)}`, mode === 1 ? '抽一張' : '抽三張']); }

      function layout() {
        const W = wrap.clientWidth, H = wrap.clientHeight;
        const gap = Math.max(5, Math.min(16, W * .016));
        const cw = Math.max(40, Math.min(104, (W - gap * 8) / 7, (H - gap * 3) / 5.1)), ch = cw * 1.4;
        const x0 = (W - (7 * cw + 6 * gap)) / 2, X = i => x0 + i * (cw + gap), yT = gap, yTab = gap * 2 + ch;
        geo = { cw, ch, gap, X, yT, yTab };
        B.style.setProperty('--cw', cw + 'px');
        const at = (e, x, y) => e.style.transform = `translate(${x}px,${y}px)`;
        at(sStock, X(0), yT); at(sWaste, X(1), yT); sF.forEach((e, i) => at(e, X(3 + i), yT)); sT.forEach((e, i) => at(e, X(i), yTab));
        let maxY = 0;
        const put = (c, x, y, z) => {
          const e = els[c.id];
          if (e._up !== c.up) { e._up = c.up; e.className = 'card' + (c.up ? (R.isRed(c.s) ? ' red' : '') : ' back'); e.innerHTML = c.up ? R.face(c.s, c.r) : ''; }
          e._x = x; e._y = y; at(e, x, y); e.style.zIndex = z; e.style.visibility = '';
          maxY = Math.max(maxY, y + ch);
        };
        S.p.stock.forEach((c, i) => put(c, X(0), yT, i + 1));
        const wa = S.p.waste, fan = mode === 3 ? Math.min(3, wa.length) : 1;
        wa.forEach((c, i) => { const j = i - (wa.length - fan); put(c, X(1) + Math.max(0, j) * cw * .24, yT, i + 1); });
        for (let i = 0; i < 4; i++) S.p['f' + i].forEach((c, j) => put(c, X(3 + i), yT, j + 1));
        for (let i = 0; i < 7; i++) {
          const p = S.p['t' + i], d = p.filter(c => !c.up).length, u = p.length - d;
          const dd = ch * .1, avail = H - yTab - gap;
          let du = ch * .27;
          if (u > 1 && d * dd + (u - 1) * du + ch > avail) du = Math.max(ch * .15, (avail - ch - d * dd) / (u - 1));
          let y = yTab;
          p.forEach((c, j) => { put(c, X(i), y, j + 1); y += c.up ? du : dd; });
        }
        B.style.height = Math.max(H, maxY + gap) + 'px';
      }

      const canPut = (list, k) => {
        const c = list[0], p = S.p[k], top = p.at(-1);
        if (k[0] === 'f') return list.length === 1 && (top ? top.s === c.s && top.r === c.r - 1 : c.r === 1);
        if (k[0] === 't') return top ? top.up && R.isRed(top.s) !== R.isRed(c.s) && top.r === c.r + 1 : c.r === 13;
        return false;
      };
      function rect(k) {
        const { X, yT, yTab, cw, ch } = geo;
        if (k[0] === 'f') return { x: X(3 + +k[1]), y: yT, w: cw, h: ch };
        const p = S.p[k], last = p.at(-1);
        return { x: X(+k[1]), y: yTab, w: cw, h: last ? els[last.id]._y + ch - yTab : ch };
      }
      const overlap = (x, y, w, h, r) => Math.max(0, Math.min(x + w, r.x + r.w) - Math.max(x, r.x)) * Math.max(0, Math.min(y + h, r.y + r.h) - Math.max(y, r.y));

      function move(from, idx, to) {
        push(); startT();
        const list = S.p[from].splice(idx);
        S.p[to].push(...list);
        const F = from[0], T = to[0];
        if (F === 'w' && T === 't') S.score += 5;
        else if (T === 'f' && F !== 'f') S.score += 10;
        else if (F === 'f' && T === 't') S.score = Math.max(0, S.score - 15);
        for (let i = 0; i < 7; i++) { const top = S.p['t' + i].at(-1); if (top && !top.up) { top.up = true; S.score += 5; } }
        R.sfx(T === 'f' ? 784 : 392, .06, 'triangle', .06);
        layout(); stat(); check();
      }
      function drawStock() {
        const st = S.p.stock, wa = S.p.waste;
        if (!st.length) {
          if (!wa.length) return;
          push(); S.p.stock = wa.reverse(); S.p.stock.forEach(c => c.up = false); S.p.waste = []; S.passes++;
          S.score = Math.max(0, S.score - (mode === 1 ? 100 : (S.passes > 3 ? 20 : 0)));
        } else { push(); startT(); for (let i = 0; i < mode && st.length; i++) { const c = st.pop(); c.up = true; wa.push(c); } }
        R.sfx(260, .03, 'square', .03); layout(); stat(); check();
      }
      function smart(d) {
        if (d.list.length === 1 && d.k[0] !== 'f') for (let i = 0; i < 4; i++) if (canPut(d.list, 'f' + i)) return move(d.k, d.idx, 'f' + i);
        const ts = [0, 1, 2, 3, 4, 5, 6].map(i => 't' + i).filter(k => k !== d.k);
        const full = ts.filter(k => S.p[k].length && canPut(d.list, k));
        if (full.length) return move(d.k, d.idx, full[0]);
        if (!(d.k[0] === 't' && d.idx === 0)) { const empty = ts.find(k => !S.p[k].length && canPut(d.list, k)); if (empty) return move(d.k, d.idx, empty); }
        const e = els[d.c.id]; e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope');
      }
      function undo() { if (!hist.length || auto || done) return; restore(hist.pop()); layout(); stat(); }

      function check() {
        if (fcount() === 52) { win(); return; }
        if (!auto && !S.p.stock.length && !S.p.waste.length && [0, 1, 2, 3, 4, 5, 6].every(i => S.p['t' + i].every(c => c.up))) auto = setInterval(autoStep, 110);
      }
      function autoStep() {
        let best = null;
        for (const k of ['waste', 't0', 't1', 't2', 't3', 't4', 't5', 't6']) {
          const c = S.p[k].at(-1); if (!c) continue;
          for (let i = 0; i < 4; i++) if (canPut([c], 'f' + i) && (!best || c.r < best.c.r)) best = { c, k, f: 'f' + i };
        }
        if (!best) { clearInterval(auto); auto = null; return; }
        S.p[best.k].pop(); S.p[best.f].push(best.c); S.score += 10;
        R.sfx(500 + best.c.r * 40, .05, 'triangle', .05); layout(); stat();
        if (fcount() === 52) { clearInterval(auto); auto = null; win(); }
      }
      function win() {
        if (done) return; done = true; clearInterval(timer);
        const bonus = secs > 30 ? Math.round(700000 / secs) : 0; S.score += bonus; stat();
        const st = R.store.get('sol.stats', { played: 1, won: 0, best: 0 }); st.won++; const rec = S.score > st.best; if (rec) st.best = S.score; R.store.set('sol.stats', st);
        R.submit && R.submit('solitaire', 'd' + mode, S.score);
        R.tune([523, 659, 784, 1047]);
        const show = () => api.dialog({
          title: '恭喜完成！',
          html: `<p>用時 <b>${R.fmt(secs)}</b>，得分 <b>${S.score}</b>${bonus ? `（含時間獎勵 ${bonus}）` : ''}。</p>${rec ? '<p>這是你的新最高分！</p>' : ''}`,
          buttons: [{ label: '再玩一局', act: deal }, { label: '關閉' }]
        });
        cascade(show);
        api.status([`分數：${S.score}`, '點一下畫面可跳過動畫']);
      }
      function cascade(onEnd) {
        const W = wrap.clientWidth, H = wrap.clientHeight, dpr = devicePixelRatio || 1;
        fx.hidden = false; fx.width = W * dpr; fx.height = H * dpr; fx.style.width = W + 'px'; fx.style.height = H + 'px'; fx.style.top = wrap.scrollTop + 'px';
        const c = fx.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
        const { cw, ch } = geo, sc = cw / 70, seq = [];
        for (let r = 13; r >= 1; r--) for (let i = 0; i < 4; i++) { const card = S.p['f' + i][r - 1]; if (card) seq.push({ card, x: geo.X(3 + i), y: geo.yT - wrap.scrollTop }); }
        let cur = null, n = 0; fxEnd = onEnd;
        const tick = () => {
          for (let k = 0; k < 2; k++) {
            if (!cur) {
              if (n >= seq.length) { stopFx(); return; }
              cur = { ...seq[n++], vx: (Math.random() * 5 + 3) * sc * (Math.random() < .5 ? -1 : 1), vy: -Math.random() * 7 * sc };
              els[cur.card.id].style.visibility = 'hidden';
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
        const ce = e.target.closest('.card');
        if (!ce) { if (e.target === sStock) drawStock(); return; }
        const c = cards[+ce.dataset.id], k = where(c), p = S.p[k], idx = p.indexOf(c);
        if (k === 'stock') { drawStock(); return; }
        if (!c.up) { if (k[0] === 't' && idx === p.length - 1) { push(); c.up = true; S.score += 5; startT(); layout(); stat(); } return; }
        if ((k === 'waste' || k[0] === 'f') && idx !== p.length - 1) return;
        drag = { c, k, idx, list: p.slice(idx), sx: e.clientX, sy: e.clientY, dx: 0, dy: 0, moved: false, id: e.pointerId };
        try { B.setPointerCapture(e.pointerId); } catch (_) { } e.preventDefault();
      });
      B.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.hypot(dx, dy) < 6) return;
        if (!drag.moved) { drag.moved = true; drag.list.forEach((c, i) => { const el = els[c.id]; el.classList.add('drag'); el.style.zIndex = 1000 + i; }); }
        drag.dx = dx; drag.dy = dy;
        drag.list.forEach(c => { const el = els[c.id]; el.style.transform = `translate(${el._x + dx}px,${el._y + dy}px)`; });
      });
      const end = (e, cancel) => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null;
        d.list.forEach(c => els[c.id].classList.remove('drag'));
        if (cancel) { layout(); return; }
        if (!d.moved) { smart(d); return; }
        const el = els[d.c.id], x = el._x + d.dx, y = el._y + d.dy;
        let best = null, bo = 0;
        for (const k of KEYS) {
          if (k === 'stock' || k === 'waste' || k === d.k || !canPut(d.list, k)) continue;
          const ov = overlap(x, y, geo.cw, geo.ch, rect(k)); if (ov > bo) { bo = ov; best = k; }
        }
        if (best) move(d.k, d.idx, best); else layout();
      };
      B.addEventListener('pointerup', e => end(e, false));
      B.addEventListener('pointercancel', e => end(e, true));

      const help = () => api.dialog({
        title: '接龍玩法', html: `<ul>
<li>目標：把四種花色各自由 A 依序疊到 K，放上右上角的四個收牌區。</li>
<li>下方七疊牌要「紅黑交錯、點數遞減」才能接上，例如黑 9 接在紅 10 上。可以整串一起移動。</li>
<li>空的欄位只能放 K（或以 K 開頭的一串）。</li>
<li>點左上角的牌堆翻牌；翻完後再點一次可以重新使用。</li>
<li>拖曳卡牌移動，或點一下讓它自動找位置。Ctrl+Z 可以復原。</li></ul>
<p>計分：翻牌區到下方 +5、放入收牌區 +10、翻開蓋牌 +5、從收牌區拿回 −15。</p>`
      });
      const stats = () => { const st = R.store.get('sol.stats', { played: 0, won: 0, best: 0 }); api.dialog({ title: '接龍紀錄', html: `<table><tr><td>已開局</td><td>${st.played}</td></tr><tr><td>完成</td><td>${st.won}</td></tr><tr><td>勝率</td><td>${st.played ? Math.round(st.won / st.played * 100) : 0}%</td></tr><tr><td>最高分</td><td>${st.best}</td></tr></table>` }); };
      const setMode = m => { mode = m; R.store.set('sol.draw', m); deal(); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: deal }, { label: '復原', key: 'Ctrl+Z', act: undo, disabled: () => !hist.length || done }, { sep: 1 }, { label: '抽一張', checked: () => mode === 1, act: () => setMode(1) }, { label: '抽三張', checked: () => mode === 3, act: () => setMode(3) }, { sep: 1 }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      const ro = new ResizeObserver(() => { if (!drag && S) layout(); }); ro.observe(wrap);
      deal();
      return { unmount() { ro.disconnect(); clearInterval(timer); clearInterval(auto); cancelAnimationFrame(fxRaf); fxEnd = null; } };
    }
  };
})();
