// Hearts: you (south) against three computer players
(() => {
  const R = Retro;
  R.css(`
.hr{position:absolute;inset:0;display:grid;grid-template:"n n n" auto "w t e" minmax(0,1fr) "h h h" auto "b b b" auto/auto minmax(0,1fr) auto;background:var(--felt);color:#fff;overflow:hidden}
.hr .seat{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 10px}
.hr .seat.n{grid-area:n}.hr .seat.w{grid-area:w;justify-content:center}.hr .seat.e{grid-area:e;justify-content:center}
.hr .nm{font-weight:700;padding:3px 14px;border-radius:13px;white-space:nowrap;border:1px solid rgba(255,255,255,.35);background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.04) 50%,rgba(0,0,0,.18) 51%,rgba(0,0,0,.3));box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 2px 6px rgba(0,0,0,.3);text-shadow:0 1px 2px rgba(0,0,0,.5)}
.hr .nm.turn{background:linear-gradient(#fff3b0,#ffd24a 50%,#f2b51c 51%,#ffd24a);color:#3a2600;text-shadow:none;border-color:#c98a00;box-shadow:0 0 14px rgba(255,210,74,.8)}
.hr .pts{font-size:13px;white-space:nowrap;opacity:.92}
.hr .mini{position:relative}
.hr .mini .card{box-shadow:none}
.hr .trick{grid-area:t;position:relative}
.hr .trick .card{transition:left .4s ease,top .4s ease,opacity .4s ease}
.hr .msg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:linear-gradient(rgba(10,40,25,.72),rgba(0,20,10,.78));border:1px solid rgba(255,255,255,.3);box-shadow:0 4px 14px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.2);padding:7px 16px;border-radius:10px;font-size:15px;text-align:center;width:max-content;max-width:min(260px,62vw);z-index:20;pointer-events:none}
.hr .msg:empty{display:none}
.hr .hand{grid-area:h;position:relative;height:calc(var(--cw)*1.4 + 24px);margin:0 8px}
.hr .hand .card{top:18px;transition:top .12s,filter .12s;cursor:default}
.hr .hand .card.ok,.hr .hand .card.pick{cursor:pointer}
.hr .hand .card.ok:hover{top:8px}
.hr .hand .card.up{top:0}
.hr .hand .card.dim{filter:brightness(.62)}
.hr .hb{grid-area:b;display:flex;align-items:center;justify-content:center;gap:14px;padding:6px 8px 10px;flex-wrap:wrap}
.hr .hb .btn{color:#111;min-width:120px}
.hr .hb .btn[hidden]{display:none}
`);
  const NAMES = ['你', '阿明', '小華', '美玲'];
  const DIRS = ['傳給左手邊', '傳給右手邊', '傳給對家', '這局不傳牌'];
  const ORD = { 3: 0, 2: 1, 0: 2, 1: 3 };
  const isQ = c => c.s === 0 && c.r === 12, pts = c => c.s === 1 ? 1 : isQ(c) ? 13 : 0;
  const sortH = h => h.sort((a, b) => ORD[a.s] - ORD[b.s] || a.r - b.r);
  const face = c => R.face(c.s, c.r === 14 ? 1 : c.r);

  Games.hearts = {
    title: '傷心小棧', w: 880, h: 680,
    mount(host, api) {
      host.innerHTML = `<div class="hr"><div class="seat n"></div><div class="seat w"></div><div class="trick"></div><div class="seat e"></div><div class="hand"></div><div class="hb"><span class="me"></span><button class="btn act" hidden></button></div></div>`;
      const root = host.firstChild, q = s => root.querySelector(s);
      const seat = [null, q('.seat.w'), q('.seat.n'), q('.seat.e')], trickEl = q('.trick'), handEl = q('.hand'), meEl = q('.me'), actBtn = q('.act');
      const deck = []; for (let s = 0; s < 4; s++) for (let r = 2; r <= 14; r++) deck.push({ s, r, id: s * 13 + r - 2 });
      let scores, round, hands, rp, trick, turn, broken, first, phase, played, hist, note = '', cw = 70;
      const sel = new Set(), recv = new Set(), timers = [];
      const later = (fn, ms) => timers.push(setTimeout(fn, ms));
      const target = p => (p + [1, 3, 2][round % 4]) % 4;

      function newGame() { timers.forEach(clearTimeout); timers.length = 0; scores = [0, 0, 0, 0]; round = 0; hist = []; startRound(); }
      function startRound() {
        const d = R.shuffle(deck.slice());
        hands = [0, 1, 2, 3].map(i => sortH(d.slice(i * 13, i * 13 + 13)));
        rp = [0, 0, 0, 0]; trick = []; broken = false; first = true; played = new Set(); sel.clear(); recv.clear(); turn = -1;
        if (round % 4 === 3) { note = '這局不傳牌'; beginPlay(); }
        else { phase = 'pass'; note = `選三張牌${DIRS[round % 4]}（${NAMES[target(0)]}）`; render(); }
      }
      function aiPass(p) {
        const h = hands[p], cnt = s => h.filter(c => c.s === s).length;
        const sc = c => isQ(c) ? 100 : (c.s === 0 && c.r > 12) ? 90 : c.s === 1 ? c.r * 2 + 6 : c.r + (cnt(c.s) <= 3 ? 12 : 0);
        return h.slice().sort((a, b) => sc(b) - sc(a)).slice(0, 3);
      }
      function doPass() {
        const out = [0, 1, 2, 3].map(p => p === 0 ? hands[0].filter(c => sel.has(c.id)) : aiPass(p));
        out.forEach((cs, p) => hands[p] = hands[p].filter(c => !cs.includes(c)));
        out.forEach((cs, p) => hands[target(p)].push(...cs));
        hands.forEach(sortH);
        const from = [1, 2, 3].find(p => target(p) === 0);
        sel.clear(); out[from].forEach(c => recv.add(c.id));
        phase = 'recv'; note = `${NAMES[from]} 傳給你這三張牌`; R.sfx(500, .08, 'triangle', .05); render();
      }
      function beginPlay() {
        recv.clear(); phase = 'play';
        turn = hands.findIndex(h => h.some(c => c.s === 3 && c.r === 2));
        step();
      }
      function legal(p) {
        const h = hands[p];
        if (!trick.length) {
          if (first) return h.filter(c => c.s === 3 && c.r === 2);
          if (!broken) { const nh = h.filter(c => c.s !== 1); if (nh.length) return nh; }
          return h.slice();
        }
        const f = h.filter(c => c.s === trick[0].c.s); if (f.length) return f;
        if (first) { const np = h.filter(c => !pts(c)); if (np.length) return np; }
        return h.slice();
      }
      function ai(p) {
        const lg = legal(p).sort((a, b) => a.r - b.r); if (lg.length === 1) return lg[0];
        const h = hands[p], qGone = played.has(10), hasQ = h.some(isQ), cnt = s => h.filter(c => c.s === s).length;
        if (!trick.length) {
          let c = lg.filter(c => !(c.s === 0 && c.r >= 12 && !qGone) && c.s !== 1);
          if (hasQ) { const ns = c.filter(x => x.s !== 0); if (ns.length) c = ns; }
          if (!c.length) c = lg;
          return c.slice().sort((a, b) => a.r - b.r || cnt(a.s) - cnt(b.s))[0];
        }
        const L = trick[0].c.s; let hi = 0; for (const t of trick) if (t.c.s === L && t.c.r > hi) hi = t.c.r;
        const tp = trick.reduce((a, t) => a + pts(t.c), 0);
        if (lg[0].s === L) {
          const Q = lg.find(isQ); if (Q && hi > 12) return Q;
          const under = lg.filter(c => c.r < hi && !isQ(c)); if (under.length) return under.at(-1);
          const nq = lg.filter(c => !isQ(c)), pool = nq.length ? nq : lg;
          return trick.length === 3 && tp === 0 ? pool.at(-1) : pool[0];
        }
        const Q = lg.find(isQ); if (Q) return Q;
        if (!qGone) { const big = lg.filter(c => c.s === 0 && c.r > 12); if (big.length) return big.at(-1); }
        const hs = lg.filter(c => c.s === 1); if (hs.length) return hs.at(-1);
        return lg.slice().sort((a, b) => b.r - a.r || cnt(a.s) - cnt(b.s))[0];
      }
      function step() {
        if (trick.length === 4) { render(); later(resolve, 850); return; }
        if (turn === 0) { note = first && !trick.length ? '由你先出梅花 2' : '輪到你出牌'; render(); return; }
        note = ''; render();
        later(() => play(turn, ai(turn)), 480 + Math.random() * 280);
      }
      function play(p, c) {
        hands[p] = hands[p].filter(x => x !== c); trick.push({ p, c }); played.add(c.id);
        if (c.s === 1 && !broken) { broken = true; later(() => { if (!note) { note = '紅心破了！'; render(); } }, 10); }
        R.sfx(isQ(c) ? 180 : c.s === 1 ? 620 : 420, .07, 'triangle', .06);
        turn = (p + 1) % 4; note = ''; step();
      }
      function resolve() {
        const L = trick[0].c.s; let w = trick[0];
        for (const t of trick) if (t.c.s === L && t.c.r > w.c.r) w = t;
        const p = trick.reduce((a, t) => a + pts(t.c), 0); rp[w.p] += p;
        note = `${NAMES[w.p]} 吃下這墩${p ? `（${p} 分）` : ''}`;
        render();
        const W = trickEl.clientWidth, H = trickEl.clientHeight, to = [[W / 2 - cw / 2, H + cw * 2], [-cw * 2, H / 2], [W / 2 - cw / 2, -cw * 2.5], [W + cw, H / 2]][w.p];
        void trickEl.offsetWidth;
        trickEl.querySelectorAll('.card').forEach(e => { e.style.left = to[0] + 'px'; e.style.top = to[1] + 'px'; e.style.opacity = '0'; });
        if (p) R.sfx(w.p === 0 ? 200 : 320, .15, 'square', .04, 120);
        later(() => {
          trick = []; first = false; turn = w.p;
          if (!hands[0].length) endRound(); else step();
        }, 650);
      }
      function endRound() {
        phase = 'between'; turn = -1; note = ''; render();
        const moon = rp.indexOf(26), add = moon >= 0 ? rp.map((x, i) => i === moon ? 0 : 26) : rp.slice();
        scores = scores.map((s, i) => s + add[i]); hist.push(add);
        const over = Math.max(...scores) >= 100, low = Math.min(...scores), winners = [0, 1, 2, 3].filter(i => scores[i] === low);
        let html = moon >= 0 ? `<p><b>${NAMES[moon]} 全收了！</b>其他三人各加 26 分。</p>` : '';
        html += `<table><tr><th>玩家</th><th>本局</th><th>總分</th></tr>${[0, 1, 2, 3].map(i => `<tr><td>${NAMES[i]}</td><td>${add[i]}</td><td>${scores[i]}</td></tr>`).join('')}</table>`;
        if (over) {
          html += winners.includes(0) ? '<p><b>你贏了這場牌局！</b></p>' : `<p>${winners.map(i => NAMES[i]).join('、')} 以 ${low} 分獲勝。</p>`;
          const st = R.store.get('hr.stats', { played: 0, won: 0 }); st.played++; if (winners.includes(0)) st.won++; R.store.set('hr.stats', st);
          if (winners.includes(0)) R.tune([523, 659, 784, 1047]);
        }
        api.dialog({ title: over ? '牌局結束' : `第 ${round + 1} 局結算`, html, buttons: [over ? { label: '新牌局', act: newGame } : { label: '下一局', act: () => { round++; startRound(); } }], onClose: over ? newGame : () => { round++; startRound(); } });
      }

      function mini(p) {
        const n = hands[p].length, sw = Math.round(cw * .5), sh = Math.round(sw * 1.4), vert = p !== 2, st = vert ? Math.round(sh * .15) : Math.round(sw * .3);
        const W = vert ? sw : sw + st * Math.max(0, n - 1), H = vert ? sh + st * Math.max(0, n - 1) : sh;
        return `<div class="mini" style="width:${W}px;height:${H}px;--cw:${sw}px">${Array.from({ length: n }, (_, i) => `<div class="card back" style="left:${vert ? 0 : i * st}px;top:${vert ? i * st : 0}px"></div>`).join('')}</div>`;
      }
      function render() {
        if (!hands) return;
        root.style.setProperty('--cw', cw + 'px');
        for (const p of [1, 2, 3]) seat[p].innerHTML = `<div class="nm${turn === p && phase === 'play' ? ' turn' : ''}">${NAMES[p]}</div><div class="pts">總分 ${scores[p]} · 本局 ${rp[p]}</div>${mini(p)}`;
        meEl.innerHTML = `<span class="nm${turn === 0 && phase === 'play' && trick.length < 4 ? ' turn' : ''}">你</span> <span class="pts">總分 ${scores[0]} · 本局 ${rp[0]}</span>`;
        // trick
        const W = trickEl.clientWidth, H = trickEl.clientHeight, ch = cw * 1.4, cx = W / 2, cy = H / 2;
        const pos = [[cx - cw / 2, cy + ch * .02], [cx - cw * 1.45, cy - ch / 2], [cx - cw / 2, cy - ch * 1.02], [cx + cw * .45, cy - ch / 2]];
        trickEl.innerHTML = trick.map((t, i) => `<div class="card${R.isRed(t.c.s) ? ' red' : ''}" style="left:${pos[t.p][0]}px;top:${pos[t.p][1]}px;z-index:${i + 1}">${face(t.c)}</div>`).join('') + `<div class="msg">${note}</div>`;
        // hand
        const h = hands[0], n = h.length, HW = handEl.clientWidth;
        const stp = n > 1 ? Math.min(cw * .62, (HW - cw) / (n - 1)) : 0, x0 = (HW - (stp * (n - 1) + cw)) / 2;
        const lg = phase === 'play' && turn === 0 && trick.length < 4 ? new Set(legal(0)) : null;
        handEl.innerHTML = h.map((c, i) => {
          const cls = (R.isRed(c.s) ? ' red' : '') + (lg ? (lg.has(c) ? ' ok' : ' dim') : '') + (phase === 'pass' ? ' pick' : '') + (sel.has(c.id) || recv.has(c.id) ? ' up' : '');
          return `<div class="card${cls}" data-id="${c.id}" style="left:${x0 + i * stp}px;z-index:${i + 1}">${face(c)}</div>`;
        }).join('');
        actBtn.hidden = !(phase === 'pass' || phase === 'recv');
        actBtn.textContent = phase === 'pass' ? `傳出 ${sel.size}/3 張` : '開始出牌';
        actBtn.disabled = phase === 'pass' && sel.size !== 3;
        api.status([`第 ${round + 1} 局 · ${DIRS[round % 4]}`, broken ? '紅心已破' : '紅心未破']);
      }

      handEl.addEventListener('click', e => {
        const el = e.target.closest('.card'); if (!el) return;
        const c = hands[0].find(x => x.id === +el.dataset.id); if (!c) return;
        if (phase === 'pass') { if (sel.has(c.id)) sel.delete(c.id); else if (sel.size < 3) sel.add(c.id); R.sfx(700, .03, 'square', .02); render(); }
        else if (phase === 'play' && turn === 0 && trick.length < 4 && legal(0).includes(c)) play(0, c);
      });
      actBtn.onclick = () => { if (phase === 'pass' && sel.size === 3) doPass(); else if (phase === 'recv') beginPlay(); };

      const help = () => api.dialog({
        title: '傷心小棧玩法', html: `<ul>
<li>每局發 13 張牌。開局前先挑三張傳給別人（依序：左手邊、右手邊、對家、不傳）。</li>
<li>拿到梅花 2 的人先出。輪到你時，必須跟出同花色；沒有該花色才能出別的牌。</li>
<li>每墩由出最大「首出花色」的人吃下。每張紅心 1 分，黑桃 Q 13 分。</li>
<li>紅心要在有人墊過之後才能拿來首出；第一墩不能出分數牌。</li>
<li>如果一個人吃下全部 26 分（全收），他得 0 分，其他人各加 26 分。</li>
<li>有人總分達到 100 分時結束，總分最低的人獲勝。</li></ul>`
      });
      const board = () => api.dialog({
        title: '計分表', html: hist.length ? `<table><tr><th>局</th>${NAMES.map(n => `<th>${n}</th>`).join('')}</tr>${hist.map((r, i) => `<tr><td>${i + 1}</td>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}<tr><th>總分</th>${scores.map(x => `<th>${x}</th>`).join('')}</tr></table>` : '<p>還沒有完成任何一局。</p>'
      });
      const stats = () => { const st = R.store.get('hr.stats', { played: 0, won: 0 }); api.dialog({ title: '傷心小棧紀錄', html: `<table><tr><td>完成牌局</td><td>${st.played}</td></tr><tr><td>獲勝</td><td>${st.won}</td></tr></table>` }); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新牌局', key: 'F2', act: newGame }, { label: '計分表', key: 'F4', act: board }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      const ro = new ResizeObserver(() => {
        const W = root.clientWidth, H = root.clientHeight;
        cw = Math.round(Math.max(42, Math.min(86, W / 9.6, H / 6.4)));
        if (!trick.length || trickEl.querySelector('.card')?.style.opacity !== '0') render();
      });
      ro.observe(root);
      newGame();
      return { unmount() { ro.disconnect(); timers.forEach(clearTimeout); } };
    }
  };
})();
