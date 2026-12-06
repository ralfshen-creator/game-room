// 方塊遊戲: an original falling-block puzzle (Aero styling)
(() => {
  const R = Retro;
  R.css(`
.bk{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px;padding:12px;background:radial-gradient(ellipse 80% 60% at 50% 25%,#2a78cf,#11408a 55%,#081f4c);color:#fff;overflow:hidden;user-select:none;-webkit-user-select:none}
.bk-side{display:flex;flex-direction:column;gap:10px;width:calc(var(--mc)*4.6 + 22px)}
.bk-box{background:linear-gradient(rgba(255,255,255,.2),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.38);border-radius:8px;padding:7px 10px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 4px 14px rgba(0,10,40,.35)}
.bk-box small{display:block;font-size:12px;color:#c3e2ff;letter-spacing:1px}
.bk-box b{display:block;font:700 22px/1.25 "Segoe UI",Tahoma,sans-serif;font-variant-numeric:tabular-nums;text-shadow:0 1px 3px rgba(0,0,0,.5)}
.bk-box canvas{display:block;margin:4px auto 0}
.bk-well{position:relative;flex:none;border-radius:6px;box-shadow:0 0 0 1px rgba(0,0,0,.7),0 0 0 4px rgba(170,215,255,.4),0 12px 34px rgba(0,0,0,.55)}
.bk-well canvas{display:block;border-radius:6px}
.bk-ov{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:4px;background:rgba(4,18,48,.62);border-radius:6px;font-size:15px;padding:12px}
.bk-ov[hidden]{display:none}
.bk-ov h2{margin:0 0 4px;font-size:30px;letter-spacing:4px;text-shadow:0 0 16px rgba(90,190,255,.9)}
.bk-ov .btn{color:#111;margin:10px auto 0;min-width:120px}
.bk-keys{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#d2e6fa;padding:9px 8px;border:1px solid rgba(255,255,255,.22);border-radius:8px;background:rgba(0,20,60,.25)}
.bk-keys div{display:flex;align-items:center;gap:3px;white-space:nowrap}
.bk-keys div kbd:last-of-type{margin-right:4px}
.bk-keys kbd{display:inline-block;min-width:18px;padding:1px 5px;border-radius:4px;background:linear-gradient(rgba(255,255,255,.32),rgba(255,255,255,.12));border:1px solid rgba(255,255,255,.4);box-shadow:0 1px 0 rgba(0,0,0,.35);font:inherit;line-height:1.3;text-align:center;color:#fff}
.bk-pad{display:none;gap:6px;width:100%;max-width:440px}
.bk-pad button{flex:1;height:54px;border-radius:9px;border:1px solid #0b1a30;background:linear-gradient(#6b95cc,#2d5a96 49%,#1c4378 50%,#3473bd);color:#fff;font:700 18px/1 sans-serif;text-shadow:0 1px 2px #000;box-shadow:inset 0 1px rgba(255,255,255,.55);touch-action:none}
.bk-pad button.on{background:linear-gradient(#a9e4ff,#3fa1e6 49%,#1f7fcc 50%,#56c2ff)}
.bk-pad .hd{font-size:14px;background:linear-gradient(#f2c36b,#c9871d 49%,#a86a0c 50%,#e0a43b)}
.bk.touch .bk-pad{display:flex}.bk.touch .bk-keys{display:none}
.bk.narrow{flex-direction:column;justify-content:flex-start;gap:8px;padding:8px}
.bk.narrow .bk-top{display:flex;gap:6px;width:100%;justify-content:center}
.bk.narrow .bk-side{display:contents}
.bk.narrow .bk-box{padding:4px 7px}
.bk.narrow .bk-box{flex:none;text-align:center}
.bk.narrow .bk-box b{font-size:16px;min-width:3.4em}
@media (max-width:520px){.bk.narrow .bk-ln{display:none}}
.bk.narrow .bk-keys,.bk.narrow .bk-best,.bk.narrow .bk-lv{display:none}
.bk:not(.narrow) .bk-top{display:contents}
.bk .l{order:1}.bk-well{order:2}.bk .r{order:3}.bk-pad{order:4}
.bk.narrow .bk-top{order:0}
`);
  const W = 10, H = 22, HID = 2;
  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
  };
  const COL = { I: '#36c9f5', O: '#ffc93a', T: '#b07cff', S: '#5ad56a', Z: '#ff5468', J: '#4c78ff', L: '#ff9638' };
  const KICKS = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0]];
  const DAS = .16, ARR = .045, LOCK = .5, MAXRESET = 15;
  const rotCW = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
  const rotCCW = m => m[0].map((_, i) => m.map(r => r[r.length - 1 - i]));
  const rot180 = m => m.slice().reverse().map(r => r.slice().reverse());
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };

  Games.blocks = {
    title: '方塊遊戲', w: 620, h: 760,
    mount(host, api) {
      host.innerHTML = `<div class="bk">
<div class="bk-top">
<div class="bk-side l"><div class="bk-box"><small>保留</small><canvas class="hold"></canvas></div><div class="bk-box"><small>分數</small><b class="sc">0</b></div><div class="bk-box bk-ln"><small>行數</small><b class="ln">0</b></div><div class="bk-box bk-lv"><small>等級</small><b class="lv">1</b></div></div>
<div class="bk-side r"><div class="bk-box"><small>下一個</small><canvas class="next"></canvas></div><div class="bk-box bk-best"><small>最高分</small><b class="bs">0</b></div>
<div class="bk-keys"><div><kbd>←</kbd><kbd>→</kbd>移動</div><div><kbd>↓</kbd>加速</div><div><kbd>空白</kbd><kbd>↑</kbd>落下</div><div><kbd>Z</kbd>左轉</div><div><kbd>X</kbd><kbd>W</kbd>右轉</div><div><kbd>A</kbd><kbd>Q</kbd>轉 180°</div><div><kbd>C</kbd><kbd>Shift</kbd>保留</div><div><kbd>P</kbd>暫停</div></div></div>
</div>
<div class="bk-well"><canvas class="bd"></canvas><div class="bk-ov"></div></div>
<div class="bk-pad"><button class="hd" data-b="hold">保留</button><button data-b="left">◀</button><button data-b="down">▼</button><button data-b="right">▶</button><button data-b="cw">⟳</button><button class="hd" data-b="drop">落下</button></div>
</div>`;
      const root = host.firstChild, q = s => root.querySelector(s);
      const cv = q('.bd'), ctx = cv.getContext('2d'), hcv = q('.hold'), ncv = q('.next'), ov = q('.bk-ov');
      const el = { sc: q('.sc'), ln: q('.ln'), lv: q('.lv'), bs: q('.bs') };
      const touch = matchMedia('(pointer: coarse)').matches;
      root.classList.toggle('touch', touch);

      let board, cur, queue, bag, hold, canHold, score, lines, level, state = 'ready', fallT, lockT, resets, lowest, clearRows = [], clearT = 0;
      let cs = 28, mc = 17, dpr = 1, narrow = false, ghost = R.store.get('bk.ghost', true), best = R.store.get('bk.best', 0);
      let soft = false, dir = 0, dasT = 0, raf = 0, last = performance.now(), sprites = new Map(), flash = 0, parts = [];
      el.bs.textContent = best;

      const gInt = () => Math.max(.05, Math.pow(.82, level - 1));
      const nextFromBag = () => { if (!bag.length) bag = R.shuffle(Object.keys(SHAPES)); return bag.pop(); };
      const make = t => { const m = SHAPES[t].map(r => r.slice()); return { t, m, x: Math.floor((W - m.length) / 2), y: 1 }; };
      const collide = (m, x, y) => { for (let r = 0; r < m.length; r++) for (let c = 0; c < m.length; c++) if (m[r][c]) { const X = x + c, Y = y + r; if (X < 0 || X >= W || Y >= H) return true; if (Y >= 0 && board[Y][X]) return true; } return false; };
      const grounded = () => collide(cur.m, cur.x, cur.y + 1);

      function newGame() {
        board = Array.from({ length: H }, () => Array(W).fill(null));
        bag = []; queue = [nextFromBag(), nextFromBag(), nextFromBag()]; hold = null;
        score = 0; lines = 0; level = 1; clearRows = []; soft = false; dir = 0;
        state = 'play'; spawn(); overlay(); hud();
        const st = R.store.get('bk.stats', { played: 0, lines: 0 }); st.played++; R.store.set('bk.stats', st);
      }
      function spawn(t) {
        cur = make(t || queue.shift()); if (!t) queue.push(nextFromBag());
        canHold = t ? false : true; fallT = 0; lockT = 0; resets = 0; lowest = cur.y;
        if (collide(cur.m, cur.x, cur.y)) { gameOver(); return; }
        drawPreviews();
      }
      function afterMove() { if (grounded() && resets < MAXRESET) { lockT = 0; resets++; } }
      function move(dx) {
        if (state !== 'play' || collide(cur.m, cur.x + dx, cur.y)) return false;
        cur.x += dx; afterMove(); R.sfx(300, .02, 'square', .02); return true;
      }
      function rotate(how) {
        if (state !== 'play' || cur.t === 'O') return;
        const m = how === 'cw' ? rotCW(cur.m) : how === 'ccw' ? rotCCW(cur.m) : rot180(cur.m);
        for (const [dx, dy] of KICKS) if (!collide(m, cur.x + dx, cur.y + dy)) { cur.m = m; cur.x += dx; cur.y += dy; afterMove(); R.sfx(520, .03, 'triangle', .03); return; }
      }
      function hardDrop() {
        if (state !== 'play') return;
        let n = 0; while (!collide(cur.m, cur.x, cur.y + 1)) { cur.y++; n++; }
        score += n * 2; flash = .12; R.sfx(180, .08, 'square', .05, 90); lock();
      }
      function doHold() {
        if (state !== 'play' || !canHold) return;
        const t = cur.t; R.sfx(660, .05, 'triangle', .04);
        if (hold) { const h = hold; hold = t; spawn(h); } else { hold = t; spawn(); canHold = false; }
        drawPreviews();
      }
      function lock() {
        let above = true;
        cur.m.forEach((row, r) => row.forEach((v, c) => { if (v) { const Y = cur.y + r; if (Y >= 0) board[Y][cur.x + c] = cur.t; if (Y >= HID) above = false; } }));
        if (above) { gameOver(); return; }
        const full = []; for (let y = 0; y < H; y++) if (board[y].every(Boolean)) full.push(y);
        if (full.length) {
          const n = full.length; score += [0, 100, 300, 500, 800][n] * level;
          clearRows = full; clearT = .24; state = 'clear';
          for (const y of full) for (let x = 0; x < W; x++) {
            const c = COL[board[y][x]] || '#fff';
            for (let i = 0; i < 2; i++) { const q = Math.random() * 7, v = (60 + Math.random() * 220) * cs / 28; parts.push({ x: (x + .5) * cs, y: (y - HID + .5) * cs, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 80 * cs / 28, c, r: (1.5 + Math.random() * 2.5) * cs / 28, life: .5 + Math.random() * .45 }); }
          }
          if (n >= 2) { toast(['', '', '雙消！', '三消！', '四消！太強了'][n]); if (n === 4) flash = .2; }
          R.tune(n === 4 ? [523, 659, 784, 1047] : [659, 880].slice(0, Math.min(2, n)), .06, 'triangle', .05);
        } else { R.sfx(140, .05, 'triangle', .04); spawn(); }
        hud();
      }
      function finishClear() {
        for (const y of clearRows) { board.splice(y, 1); board.unshift(Array(W).fill(null)); }
        const n = clearRows.length; clearRows = []; lines += n;
        const nl = Math.floor(lines / 10) + 1; if (nl > level) { level = nl; R.tune([784, 988, 1175], .07); toast(`等級 ${level}`); }
        const st = R.store.get('bk.stats', { played: 1, lines: 0 }); st.lines += n; R.store.set('bk.stats', st);
        state = 'play'; spawn(); hud();
      }
      function gameOver() {
        state = 'over'; soft = false; dir = 0; R.sfx(200, .7, 'sawtooth', .05, 50);
        const rec = score > best; if (rec) { best = score; R.store.set('bk.best', best); el.bs.textContent = best; }
        R.submit && R.submit('blocks', '', score);
        hud(); overlay();
        api.dialog({ title: '遊戲結束', html: `<p>得分 <b>${score}</b>，消了 ${lines} 行，到達等級 ${level}。</p>${rec ? '<p><b>新的最高分！</b></p>' : `<p>最高分：${best}</p>`}`, buttons: [{ label: '再玩一次', act: newGame }, { label: '關閉' }] });
      }
      function pause(on) {
        if (on && state === 'play') { state = 'pause'; soft = false; dir = 0; overlay(); hud(); }
        else if (!on && state === 'pause') { state = 'play'; last = performance.now(); overlay(); hud(); }
      }
      let toastT = 0, toastMsg = '';
      const toast = m => { toastMsg = m; toastT = 1.4; };

      function overlay() {
        const k = touch ? '點「開始」' : '按 Enter 或點「開始」';
        if (state === 'ready') { ov.hidden = false; ov.innerHTML = `<h2>方塊遊戲</h2><div>排滿一整行就會消掉</div><div style="opacity:.8;font-size:13px">${k}</div><button class="btn" data-o="start">開始</button>`; }
        else if (state === 'pause') { ov.hidden = false; ov.innerHTML = `<h2>暫停</h2><button class="btn" data-o="resume">繼續</button>`; }
        else if (state === 'over') { ov.hidden = false; ov.innerHTML = `<h2>遊戲結束</h2><div>得分 ${score}</div><button class="btn" data-o="start">再玩一次</button>`; }
        else ov.hidden = true;
      }
      ov.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'start') newGame(); else if (o === 'resume') pause(false); });
      function hud() {
        el.sc.textContent = score ?? 0; el.ln.textContent = lines ?? 0; el.lv.textContent = level ?? 1;
        api.status([`分數 ${score ?? 0}`, `行數 ${lines ?? 0} · 等級 ${level ?? 1}`, state === 'pause' ? '暫停中' : state === 'over' ? '遊戲結束' : state === 'ready' ? '準備開始' : `最高分 ${best}`]);
      }

      // ---- drawing ----
      function sprite(t, s, alpha) {
        const key = t + s + (alpha || ''); let sp = sprites.get(key); if (sp) return sp;
        const S = Math.max(2, Math.round(s * dpr)); sp = document.createElement('canvas'); sp.width = sp.height = S;
        const c = sp.getContext('2d'), col = COL[t] || '#8a97ad', r = S * .14;
        const rr = (x, y, w, h, rad) => { c.beginPath(); c.moveTo(x + rad, y); c.arcTo(x + w, y, x + w, y + h, rad); c.arcTo(x + w, y + h, x, y + h, rad); c.arcTo(x, y + h, x, y, rad); c.arcTo(x, y, x + w, y, rad); c.closePath(); };
        if (alpha === 'ghost') {
          rr(S * .08, S * .08, S * .84, S * .84, r); c.fillStyle = shade(col, -.2).replace('rgb', 'rgba').replace(')', ',.22)'); c.fill();
          c.lineWidth = Math.max(1, S * .07); c.strokeStyle = shade(col, .3); c.globalAlpha = .7; c.stroke();
        } else {
          const g = c.createLinearGradient(0, 0, S, S); g.addColorStop(0, shade(col, .45)); g.addColorStop(.5, col); g.addColorStop(1, shade(col, -.4));
          rr(S * .04, S * .04, S * .92, S * .92, r); c.fillStyle = g; c.fill();
          c.lineWidth = Math.max(1, S * .04); c.strokeStyle = shade(col, -.55); c.stroke();
          const hg = c.createLinearGradient(0, S * .08, 0, S * .52); hg.addColorStop(0, 'rgba(255,255,255,.62)'); hg.addColorStop(1, 'rgba(255,255,255,.06)');
          rr(S * .13, S * .1, S * .74, S * .4, r * .8); c.fillStyle = hg; c.fill();
        }
        sprites.set(key, sp); return sp;
      }
      function drawPiece(c, m, t, ox, oy, s, alpha) {
        const sp = sprite(t, s, alpha);
        m.forEach((row, r) => row.forEach((v, k) => { if (v) c.drawImage(sp, (ox + k * s) * dpr, (oy + r * s) * dpr, s * dpr, s * dpr); }));
      }
      function mini(c, t, cx, cy, s) {
        if (!t) return;
        const m = SHAPES[t]; let x0 = 9, x1 = -1, y0 = 9, y1 = -1;
        m.forEach((row, r) => row.forEach((v, k) => { if (v) { x0 = Math.min(x0, k); x1 = Math.max(x1, k); y0 = Math.min(y0, r); y1 = Math.max(y1, r); } }));
        drawPiece(c, m, t, cx - (x0 + (x1 - x0 + 1) / 2) * s, cy - (y0 + (y1 - y0 + 1) / 2) * s, s);
      }
      function drawPreviews() {
        if (!queue) return;
        const hc = hcv.getContext('2d'); hc.clearRect(0, 0, hcv.width, hcv.height);
        hc.globalAlpha = canHold ? 1 : .4; mini(hc, hold, hcv.width / dpr / 2, hcv.height / dpr / 2, mc); hc.globalAlpha = 1;
        const nc = ncv.getContext('2d'); nc.clearRect(0, 0, ncv.width, ncv.height);
        const nw = ncv.width / dpr, nh = ncv.height / dpr;
        queue.slice(0, 3).forEach((t, i) => {
          const s = i ? mc * .8 : mc;
          if (narrow) mini(nc, t, nw * (i + .5) / 3, nh / 2, s); else mini(nc, t, nw / 2, nh * (i + .5) / 3, s);
        });
      }
      function draw() {
        const bw = W * cs, bh = (H - HID) * cs;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        const g = ctx.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#0d1f45'); g.addColorStop(1, '#050d22');
        ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
        const gl = ctx.createRadialGradient(cv.width / 2, cv.height, 0, cv.width / 2, cv.height, cv.height * .8); gl.addColorStop(0, 'rgba(60,130,255,.18)'); gl.addColorStop(1, 'rgba(60,130,255,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = 'rgba(140,190,255,.08)'; ctx.lineWidth = 1;
        ctx.beginPath(); for (let x = 1; x < W; x++) { ctx.moveTo(x * cs * dpr + .5, 0); ctx.lineTo(x * cs * dpr + .5, bh * dpr); } for (let y = 1; y < H - HID; y++) { ctx.moveTo(0, y * cs * dpr + .5); ctx.lineTo(bw * dpr, y * cs * dpr + .5); } ctx.stroke();
        if (board) {
          for (let y = HID; y < H; y++) for (let x = 0; x < W; x++) { const t = board[y][x]; if (t) ctx.drawImage(sprite(t, cs), x * cs * dpr, (y - HID) * cs * dpr, cs * dpr, cs * dpr); }
          if (state === 'clear') {
            const a = Math.max(0, clearT / .24);
            for (const y of clearRows) { ctx.fillStyle = `rgba(255,255,255,${.85 * a})`; ctx.fillRect(0, (y - HID) * cs * dpr, bw * dpr, cs * dpr); }
          }
          if (cur && (state === 'play' || state === 'pause')) {
            if (ghost) { let gy = cur.y; while (!collide(cur.m, cur.x, gy + 1)) gy++; if (gy !== cur.y) drawPiece(ctx, cur.m, cur.t, cur.x * cs, (gy - HID) * cs, cs, 'ghost'); }
            drawPiece(ctx, cur.m, cur.t, cur.x * cs, (cur.y - HID) * cs, cs);
          }
        }
        for (const p of parts) { ctx.globalAlpha = Math.min(1, p.life * 2.2); ctx.fillStyle = p.life > .7 ? '#fff' : p.c; ctx.fillRect((p.x - p.r) * dpr, (p.y - p.r) * dpr, p.r * 2 * dpr, p.r * 2 * dpr); }
        ctx.globalAlpha = 1;
        if (flash > 0) { ctx.fillStyle = `rgba(170,220,255,${flash * 1.2})`; ctx.fillRect(0, 0, cv.width, cv.height); }
        if (toastT > 0) {
          ctx.globalAlpha = Math.min(1, toastT * 2); ctx.font = `700 ${cs * 1.1 * dpr}px "Segoe UI",sans-serif`; ctx.textAlign = 'center';
          ctx.fillStyle = '#fff'; ctx.shadowColor = '#4cc8ff'; ctx.shadowBlur = 16 * dpr; ctx.fillText(toastMsg, bw * dpr / 2, bh * dpr * .35); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
      }

      // ---- loop ----
      const blocked = () => !!document.querySelector('.veil');
      function update(dt) {
        if (dir) { dasT += dt; while (dasT >= ARR) { dasT -= ARR; if (!move(dir)) { dasT = 0; break; } } }
        const gi = soft ? Math.min(gInt(), .035) : gInt();
        fallT += dt;
        while (fallT >= gi) {
          fallT -= gi;
          if (collide(cur.m, cur.x, cur.y + 1)) { fallT = 0; break; }
          cur.y++; if (soft) score++;
          if (cur.y > lowest) { lowest = cur.y; resets = 0; }
        }
        if (grounded()) { lockT += dt; if (lockT >= LOCK) lock(); } else lockT = 0;
        if (soft) hud();
      }
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (state === 'play' && (document.hidden || root.offsetParent === null || blocked())) pause(true);
        if (state === 'play') update(dt);
        else if (state === 'clear') { clearT -= dt; if (clearT <= 0) finishClear(); }
        if (flash > 0) flash -= dt; if (toastT > 0) toastT -= dt;
        if (parts.length) { for (const p of parts) { p.life -= dt; p.vy += 520 * dt * cs / 28; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.life > 0); }
        draw();
      }

      // ---- input ----
      const press = a => {
        if (state === 'ready' || state === 'over') { if (a === 'start') newGame(); return; }
        if (state !== 'play') return;
        if (a === 'left' || a === 'right') { const d = a === 'left' ? -1 : 1; move(d); dir = d; dasT = -DAS; }
        else if (a === 'down') soft = true;
        else if (a === 'cw' || a === 'ccw' || a === '180') rotate(a);
        else if (a === 'drop') hardDrop();
        else if (a === 'hold') doHold();
      };
      const release = a => {
        if ((a === 'left' && dir === -1) || (a === 'right' && dir === 1)) dir = 0;
        if (a === 'down') { soft = false; hud(); }
      };
      // left hand: Z ccw, X/W cw, A/Q 180, C/Shift hold; right hand: arrows move / soft drop, Space or Up hard drop
      const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'drop', ' ': 'drop', z: 'ccw', Z: 'ccw', x: 'cw', X: 'cw', w: 'cw', W: 'cw', a: '180', A: '180', q: '180', Q: '180', c: 'hold', C: 'hold', Shift: 'hold', Enter: 'start' };
      const kd = e => {
        if (blocked() || e.ctrlKey || e.metaKey || e.altKey) return;
        const a = KEYMAP[e.key]; if (!a) return;
        e.preventDefault(); if (e.repeat) return;
        press(a);
      };
      const ku = e => { const a = KEYMAP[e.key]; if (a) release(a); };
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      const padHeld = new Map(), pad = q('.bk-pad');
      pad.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { } b.classList.add('on'); padHeld.set(e.pointerId, b); press(state === 'play' ? b.dataset.b : 'start'); });
      const padUp = e => { const b = padHeld.get(e.pointerId); if (!b) return; padHeld.delete(e.pointerId); b.classList.remove('on'); release(b.dataset.b); };
      pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
      pad.addEventListener('contextmenu', e => e.preventDefault());

      // ---- sizing ----
      function fit() {
        const Wd = root.clientWidth, Hd = root.clientHeight; if (!Wd || !Hd) return;
        dpr = devicePixelRatio || 1;
        narrow = Wd < 560 || touch;
        root.classList.toggle('narrow', narrow);
        const padH = touch ? 66 : 0;
        if (narrow) cs = Math.floor(Math.min((Hd - 62 - padH - 24) / ((H - HID) + 1.4), (Wd - 20) / W));
        else cs = Math.floor(Math.min((Hd - 28) / (H - HID), (Wd - 84) / (W + 2 * 4.6 * .6)));
        cs = Math.max(12, Math.min(36, cs)); mc = Math.round(cs * (narrow ? .55 : .6));
        root.style.setProperty('--mc', mc + 'px');
        cv.width = W * cs * dpr; cv.height = (H - HID) * cs * dpr; cv.style.width = W * cs + 'px'; cv.style.height = (H - HID) * cs + 'px';
        const hw = Math.round(mc * 4.4), hh = Math.round(mc * 2.8);
        hcv.width = hw * dpr; hcv.height = hh * dpr; hcv.style.width = hw + 'px'; hcv.style.height = hh + 'px';
        const nw = narrow ? Math.round(mc * 12) : hw, nh = narrow ? hh : Math.round(mc * 7.6);
        ncv.width = nw * dpr; ncv.height = nh * dpr; ncv.style.width = nw + 'px'; ncv.style.height = nh + 'px';
        sprites = new Map(); drawPreviews(); draw();
      }
      const ro = new ResizeObserver(fit); ro.observe(root);

      const help = () => api.dialog({
        title: '方塊遊戲玩法', html: `<ul>
<li>七種方塊從上方一個個落下。移動、旋轉它們，把底下排滿一整行，那一行就會消掉。</li>
<li>方塊堆到頂端就結束。每消 10 行升一級，落下速度會變快。</li>
<li>一次消越多行分數越高：1 行 100、2 行 300、3 行 500、4 行 800（再乘上等級）。</li>
<li>「保留」可以把目前的方塊先收起來，之後再換出來用，每個方塊只能保留一次。</li>
<li>鍵盤（左手轉、右手移）：Z 左轉、X 或 W 右轉、A 或 Q 轉 180°、C 或 Shift 保留；← → 移動、↓ 加速、空白鍵或 ↑ 直接落下；P 暫停。</li>
<li>手機：使用畫面下方的按鈕，按住 ◀ ▶ ▼ 會連續移動。</li></ul>`
      });
      const stats = () => { const st = R.store.get('bk.stats', { played: 0, lines: 0 }); api.dialog({ title: '方塊遊戲紀錄', html: `<table><tr><td>最高分</td><td>${best}</td></tr><tr><td>玩過局數</td><td>${st.played}</td></tr><tr><td>總共消掉</td><td>${st.lines} 行</td></tr></table>`, buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => { R.store.set('bk.stats', { played: 0, lines: 0 }); R.store.set('bk.best', 0); best = 0; el.bs.textContent = 0; hud(); } }] }); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: newGame }, { label: '暫停／繼續', key: 'P', act: () => pause(state === 'play'), disabled: () => state !== 'play' && state !== 'pause' }, { sep: 1 }, { label: '顯示落點', checked: () => ghost, act: () => { ghost = !ghost; R.store.set('bk.ghost', ghost); } }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      overlay(); hud(); fit();
      raf = requestAnimationFrame(frame);
      return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
    }
  };
})();
