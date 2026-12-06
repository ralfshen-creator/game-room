// 泡泡射擊: an original bubble shooter (Aero styling)
(() => {
  const R = Retro;
  R.css(`
.bb{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;background:radial-gradient(ellipse 80% 60% at 50% 20%,#3a8be0,#14489a 55%,#0a2557);color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}
.bb-hud{display:flex;gap:8px;padding:8px 8px 6px;flex:none}
.bb-hud div{background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.38);border-radius:8px;padding:3px 12px;min-width:72px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 3px 10px rgba(0,10,40,.3)}
.bb-hud small{display:block;font-size:11px;color:#c8e4ff;letter-spacing:1px}
.bb-hud b{font:700 19px/1.25 "Segoe UI",Tahoma,sans-serif;font-variant-numeric:tabular-nums}
.bb-stage{position:relative;flex:1;width:100%;min-height:0}
.bb-stage canvas{position:absolute;border-radius:8px;touch-action:none;cursor:crosshair;box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 0 4px rgba(170,215,255,.4),0 12px 30px rgba(0,0,0,.5)}
.bb-ov{position:absolute;display:grid;place-content:center;text-align:center;gap:4px;background:rgba(4,18,48,.62);border-radius:8px;font-size:15px;padding:12px}
.bb-ov[hidden]{display:none}
.bb-ov h2{margin:0 0 4px;font-size:30px;letter-spacing:3px;text-shadow:0 0 16px rgba(90,190,255,.9)}
.bb-ov .btn{color:#111;margin:10px auto 0;min-width:120px}
`);
  const COLS = 8, RAD = 20, BW = COLS * RAD * 2, ROWH = RAD * Math.sqrt(3), LIMIT = 12;
  const DEAD = LIMIT * ROWH, BH = 540, LX = BW / 2, LY = 488, SPD = 820;
  const NX = 46, NY = 506;
  const PAL = ['#ff4d5e', '#ffd23a', '#3d8bff', '#4fd16a', '#b06bff', '#ff9b2f'];
  const NAMES = ['紅', '黃', '藍', '綠', '紫', '橘'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const cols = i => i % 2 ? COLS - 1 : COLS;
  const nbrs = (i, c) => (i % 2 ? [[i, c - 1], [i, c + 1], [i - 1, c], [i - 1, c + 1], [i + 1, c], [i + 1, c + 1]] : [[i, c - 1], [i, c + 1], [i - 1, c - 1], [i - 1, c], [i + 1, c - 1], [i + 1, c]]).filter(([a, b]) => a >= 0 && b >= 0 && b < cols(a));

  Games.bubbles = {
    title: '泡泡射擊', w: 520, h: 780,
    mount(host, api) {
      host.innerHTML = `<div class="bb"><div class="bb-hud"><div><small>分數</small><b class="sc">0</b></div><div><small>關卡</small><b class="lv">1</b></div><div><small>最高分</small><b class="bs">0</b></div></div><div class="bb-stage"><canvas></canvas><div class="bb-ov"></div></div></div>`;
      const root = host.firstChild, q = s => root.querySelector(s), stage = q('.bb-stage'), cv = q('canvas'), ctx = cv.getContext('2d'), ov = q('.bb-ov');
      const el = { sc: q('.sc'), lv: q('.lv'), bs: q('.bs') };
      let grid = [], drop = 0, shots = 0, level = 1, score = 0, best = R.store.get('bb.best', 0), state = 'ready';
      let ang = Math.PI / 2, cur = 0, nxt = 0, shot = null, anims = [], toastMsg = '', toastT = 0, clearT = 0, shake = 0;
      let guide = R.store.get('bb.guide', true), turn = 0, k = 1, dpr = 1, raf = 0, last = performance.now(), sprites = new Map();
      el.bs.textContent = best;

      const cx = (i, c) => RAD + 2 * RAD * c + (i % 2 ? RAD : 0);
      const cy = i => RAD + (i + drop) * ROWH;
      const perDrop = () => Math.max(5, 9 - Math.floor(level / 2));
      const palette = () => Math.min(3 + Math.floor((level - 1) / 2), 6);
      const row = i => { while (grid.length <= i) grid.push(Array(cols(grid.length)).fill(-1)); return grid[i]; };
      const each = fn => grid.forEach((r, i) => r.forEach((v, c) => { if (v >= 0) fn(i, c, v); }));
      const present = () => { const s = new Set(); each((i, c, v) => s.add(v)); return [...s]; };
      const pick = () => { const p = present(); return p.length ? p[Math.floor(Math.random() * p.length)] : Math.floor(Math.random() * palette()); };

      function setupLevel() {
        grid = []; drop = 0; shots = 0; shot = null;
        const rows = Math.min(3 + level, 8), n = palette();
        for (let i = 0; i < rows; i++) {
          const r = row(i);
          for (let c = 0; c < r.length; c++) {
            const nb = nbrs(i, c).filter(([a, b]) => a < i || (a === i && b < c)).map(([a, b]) => grid[a][b]).filter(v => v >= 0);
            r[c] = nb.length && Math.random() < .55 ? nb[Math.floor(Math.random() * nb.length)] : Math.floor(Math.random() * n);
          }
        }
        cur = pick(); nxt = pick();
      }
      function newGame() {
        level = 1; score = 0; anims = []; setupLevel(); state = 'play'; overlay(); hud();
        const st = R.store.get('bb.stats', { played: 0, popped: 0, level: 1 }); st.played++; R.store.set('bb.stats', st);
      }
      function fire() {
        if (state !== 'play' || shot) return;
        shot = { x: LX, y: LY, vx: Math.cos(ang) * SPD, vy: -Math.sin(ang) * SPD, col: cur };
        cur = nxt; nxt = pick(); R.sfx(520, .06, 'triangle', .04, 820);
      }
      function swap() { if (state !== 'play' || shot) return; [cur, nxt] = [nxt, cur]; R.sfx(700, .04, 'square', .03); }

      // does a moving bubble at (x, y) touch the ceiling or a bubble?
      function hits(x, y) {
        if (y - RAD <= drop * ROWH) return true;
        const lim = (2 * RAD * .86) ** 2; let hit = false;
        each((i, c) => { if (!hit) { const dx = x - cx(i, c), dy = y - cy(i); if (dx * dx + dy * dy < lim) hit = true; } });
        return hit;
      }
      function snap(x, y) {
        const r0 = Math.max(0, Math.round((y - RAD) / ROWH - drop));
        let best = null;
        for (let i = Math.max(0, r0 - 1); i <= r0 + 1; i++) {
          for (let c = 0; c < cols(i); c++) {
            if ((grid[i]?.[c] ?? -1) >= 0) continue;
            if (i > 0 && !nbrs(i, c).some(([a, b]) => (grid[a]?.[b] ?? -1) >= 0)) continue;
            const d = (x - cx(i, c)) ** 2 + (y - cy(i)) ** 2;
            if (!best || d < best.d) best = { i, c, d };
          }
        }
        if (!best) { const c = Math.max(0, Math.min(cols(r0) - 1, Math.round((x - RAD - (r0 % 2 ? RAD : 0)) / (2 * RAD)))); best = { i: r0, c }; }
        return best;
      }
      function place(col, i, c) {
        row(i)[c] = col;
        // pop a same-colour group of three or more
        const seen = new Set([i + ',' + c]), grp = [[i, c]];
        for (let n = 0; n < grp.length; n++) for (const [a, b] of nbrs(...grp[n])) { const key = a + ',' + b; if (!seen.has(key) && grid[a]?.[b] === col) { seen.add(key); grp.push([a, b]); } }
        let popped = 0, fell = 0;
        if (grp.length >= 3) {
          for (const [a, b] of grp) {
            anims.push({ t: 'pop', x: cx(a, b), y: cy(a), col, life: .28 }); grid[a][b] = -1;
            for (let i = 0; i < 5; i++) { const q = Math.random() * 7, v = 60 + Math.random() * 140; anims.push({ t: 'spark', x: cx(a, b), y: cy(a), vx: Math.cos(q) * v, vy: Math.sin(q) * v - 40, col, r: 1.6 + Math.random() * 2.2, life: .4 + Math.random() * .3 }); }
          }
          popped = grp.length;
          // anything no longer hanging from the ceiling falls
          const keep = new Set(), st = [];
          (grid[0] || []).forEach((v, b) => { if (v >= 0) { keep.add('0,' + b); st.push([0, b]); } });
          while (st.length) { const [a, b] = st.pop(); for (const [p, r] of nbrs(a, b)) { const key = p + ',' + r; if (!keep.has(key) && (grid[p]?.[r] ?? -1) >= 0) { keep.add(key); st.push([p, r]); } } }
          each((a, b, v) => { if (!keep.has(a + ',' + b)) { anims.push({ t: 'fall', x: cx(a, b), y: cy(a), vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 80, col: v, life: 1.4 }); grid[a][b] = -1; fell++; } });
          score += popped * 10 + fell * 20 + (fell >= 5 ? fell * 30 : 0);
          R.tune(fell ? [784, 988, 1319] : [784, 1047], .05, 'triangle', .04);
          if (fell >= 5) toast(`掉落 ${fell} 顆！`);
          const st2 = R.store.get('bb.stats', { played: 1, popped: 0, level: 1 }); st2.popped += popped + fell; R.store.set('bb.stats', st2);
        } else R.sfx(300, .05, 'triangle', .04);
        while (grid.length && grid.at(-1).every(v => v < 0)) grid.pop();
        shots++;
        if (shots >= perDrop()) { shots = 0; drop++; shake = .35; R.sfx(110, .3, 'sawtooth', .05, 70); }
        if (!present().length) { levelClear(); return; }
        if (!present().includes(cur)) cur = pick();
        if (!present().includes(nxt)) nxt = pick();
        let over = false; each(a => { if (a + drop >= LIMIT) over = true; });
        if (over) gameOver();
        hud();
      }
      function levelClear() {
        const bonus = 500 * level; score += bonus; state = 'clear'; clearT = 1.6;
        toast(`第 ${level} 關完成！+${bonus}`); R.tune([523, 659, 784, 1047, 1319], .08); hud();
        const st = R.store.get('bb.stats', { played: 1, popped: 0, level: 1 }); st.level = Math.max(st.level, level + 1); R.store.set('bb.stats', st);
      }
      function gameOver() {
        state = 'over'; shot = null; R.sfx(200, .7, 'sawtooth', .05, 50);
        const rec = score > best; if (rec) { best = score; R.store.set('bb.best', best); el.bs.textContent = best; }
        R.submit && R.submit('bubbles', '', score);
        overlay(); hud();
        api.dialog({ title: '遊戲結束', html: `<p>泡泡碰到底線了。得分 <b>${score}</b>，打到第 ${level} 關。</p>${rec ? '<p><b>新的最高分！</b></p>' : `<p>最高分：${best}</p>`}`, buttons: [{ label: '再玩一次', act: newGame }, { label: '關閉' }] });
      }
      function pause(on) {
        if (on && state === 'play') { state = 'pause'; turn = 0; overlay(); hud(); }
        else if (!on && state === 'pause') { state = 'play'; last = performance.now(); overlay(); hud(); }
      }
      const toast = m => { toastMsg = m; toastT = 1.5; };
      function overlay() {
        const tip = matchMedia('(pointer: coarse)').matches ? '手指按住瞄準，放開發射' : '移動滑鼠瞄準、點一下發射';
        if (state === 'ready') { ov.hidden = false; ov.innerHTML = `<h2>泡泡射擊</h2><div>三顆以上同色相連就會消掉</div><div style="opacity:.8;font-size:13px">${tip}</div><button class="btn" data-o="start">開始</button>`; }
        else if (state === 'pause') { ov.hidden = false; ov.innerHTML = `<h2>暫停</h2><button class="btn" data-o="resume">繼續</button>`; }
        else if (state === 'over') { ov.hidden = false; ov.innerHTML = `<h2>遊戲結束</h2><div>得分 ${score}</div><button class="btn" data-o="start">再玩一次</button>`; }
        else ov.hidden = true;
      }
      ov.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'start') newGame(); else if (o === 'resume') pause(false); });
      function hud() {
        el.sc.textContent = score; el.lv.textContent = level;
        api.status([`分數 ${score}`, `第 ${level} 關 · 再 ${perDrop() - shots} 發天花板下降`, state === 'pause' ? '暫停中' : state === 'over' ? '遊戲結束' : state === 'ready' ? '準備開始' : `最高分 ${best}`]);
      }

      // ---- drawing ----
      function sprite(col) {
        const S = Math.max(4, Math.round(2 * RAD * k * dpr)), key = col + ':' + S; let sp = sprites.get(key); if (sp) return sp;
        sp = document.createElement('canvas'); sp.width = sp.height = S; const c = sp.getContext('2d'), r = S / 2, hex = PAL[col];
        const g = c.createRadialGradient(r * .68, r * .6, r * .1, r, r, r * .98);
        g.addColorStop(0, shade(hex, .55)); g.addColorStop(.45, hex); g.addColorStop(1, shade(hex, -.5));
        c.beginPath(); c.arc(r, r, r * .95, 0, 7); c.fillStyle = g; c.fill();
        c.lineWidth = Math.max(1, r * .06); c.strokeStyle = shade(hex, -.6); c.stroke();
        const h = c.createLinearGradient(0, r * .15, 0, r * .9); h.addColorStop(0, 'rgba(255,255,255,.85)'); h.addColorStop(1, 'rgba(255,255,255,0)');
        c.beginPath(); c.ellipse(r * .78, r * .55, r * .5, r * .32, -.5, 0, 7); c.fillStyle = h; c.fill();
        c.beginPath(); c.arc(r * 1.35, r * 1.4, r * .13, 0, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
        sprites.set(key, sp); return sp;
      }
      const ball = (x, y, col, s = 1, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(sprite(col), x - RAD * s, y - RAD * s, 2 * RAD * s, 2 * RAD * s); ctx.globalAlpha = 1; };
      function path() {
        let x = LX, y = LY, vx = Math.cos(ang), vy = -Math.sin(ang); const pts = [];
        for (let s = 0; s < 900; s++) {
          x += vx * 4; y += vy * 4;
          if (x < RAD) { x = 2 * RAD - x; vx = -vx; } else if (x > BW - RAD) { x = 2 * (BW - RAD) - x; vx = -vx; }
          if (s % 4 === 0) pts.push([x, y]);
          if (hits(x, y)) break;
        }
        return pts;
      }
      function draw() {
        ctx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        const sx = shake > 0 ? (Math.random() - .5) * 6 * shake : 0;
        ctx.save(); ctx.translate(sx, 0);
        let g = ctx.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, '#13306a'); g.addColorStop(1, '#071636');
        ctx.fillStyle = g; ctx.fillRect(-10, 0, BW + 20, BH);
        ctx.fillStyle = 'rgba(160,210,255,.06)'; for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.arc((i * 73) % BW, (i * 131) % BH, 1 + (i % 3), 0, 7); ctx.fill(); }
        { const tt = performance.now() / 1000; ctx.lineWidth = 1.2;
          for (let i = 0; i < 10; i++) {
            const r = 5 + (i % 4) * 5, y = BH + 30 - ((tt * (10 + (i % 3) * 6) + i * 97) % (BH + 60)), x = (i * 61 + 20) % BW + Math.sin(tt * .8 + i) * 10;
            ctx.strokeStyle = 'rgba(170,220,255,.13)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
            ctx.fillStyle = 'rgba(220,240,255,.12)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .35, r * .25, 0, 7); ctx.fill();
          } }
        g = ctx.createRadialGradient(BW / 2, BH * .45, BW * .3, BW / 2, BH * .5, BW * .9); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,5,20,.45)');
        ctx.fillStyle = g; ctx.fillRect(-10, 0, BW + 20, BH);
        // ceiling plate that comes down every few shots
        const ch = drop * ROWH;
        if (ch > 0) {
          g = ctx.createLinearGradient(0, 0, 0, ch); g.addColorStop(0, '#5c6f8f'); g.addColorStop(1, '#2b3a55');
          ctx.fillStyle = g; ctx.fillRect(-10, 0, BW + 20, ch);
          ctx.strokeStyle = 'rgba(255,255,255,.12)'; for (let y = 8; y < ch; y += 10) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(BW, y); ctx.stroke(); }
        }
        ctx.fillStyle = '#c9d8ec'; ctx.fillRect(-10, ch - 3, BW + 20, 3);
        // dead line
        ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255,90,110,.75)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, DEAD); ctx.lineTo(BW, DEAD); ctx.stroke(); ctx.setLineDash([]);
        // bubbles
        each((i, c, v) => ball(cx(i, c), cy(i), v));
        // aim guide
        if (guide && state === 'play' && !shot) {
          ctx.fillStyle = 'rgba(255,255,255,.55)';
          path().forEach(([x, y], n) => { if (n % 2 === 0) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); } });
        }
        // launcher
        ctx.save(); ctx.translate(LX, LY); ctx.rotate(-ang + Math.PI / 2);
        g = ctx.createLinearGradient(-8, 0, 8, 0); g.addColorStop(0, '#9fb3cf'); g.addColorStop(.5, '#f4f8ff'); g.addColorStop(1, '#7b8fae');
        ctx.fillStyle = g; ctx.strokeStyle = '#2b3a55'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-7, -18); ctx.lineTo(-7, -46); ctx.lineTo(-14, -46); ctx.lineTo(0, -64); ctx.lineTo(14, -46); ctx.lineTo(7, -46); ctx.lineTo(7, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
        g = ctx.createRadialGradient(LX - 8, LY - 10, 4, LX, LY, 30); g.addColorStop(0, '#eef5ff'); g.addColorStop(.6, '#8ea6c8'); g.addColorStop(1, '#3b4d6d');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(LX, LY, 27, 0, 7); ctx.fill(); ctx.strokeStyle = '#1d2b45'; ctx.stroke();
        if (state === 'play' || state === 'pause' || state === 'clear') {
          if (!shot) ball(LX, LY, cur);
          ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(NX, NY, 22, 0, 7); ctx.fill();
          ball(NX, NY, nxt, .8);
          ctx.fillStyle = '#c8e4ff'; ctx.font = '700 11px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('下一顆', NX, NY + 32);
          // shots left before the ceiling drops
          const left = perDrop() - shots;
          for (let n = 0; n < perDrop(); n++) { ctx.beginPath(); ctx.arc(BW - 22 - n * 11, NY + 14, 4, 0, 7); ctx.fillStyle = n < left ? (left <= 2 ? '#ff6b7c' : '#7fe3ff') : 'rgba(255,255,255,.15)'; ctx.fill(); }
          ctx.fillStyle = '#c8e4ff'; ctx.textAlign = 'right'; ctx.fillText('天花板', BW - 14, NY - 2);
        }
        if (shot) ball(shot.x, shot.y, shot.col);
        for (const a of anims) {
          if (a.t === 'spark') { ctx.globalAlpha = Math.min(1, a.life * 2.5); ctx.fillStyle = a.life > .45 ? '#fff' : PAL[a.col]; ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
          else if (a.t === 'pop') { const p = 1 - a.life / .28; ball(a.x, a.y, a.col, 1 + p * .5, 1 - p); ctx.globalAlpha = 1 - p; ctx.strokeStyle = PAL[a.col]; ctx.lineWidth = 2.5 * (1 - p) + .5; ctx.beginPath(); ctx.arc(a.x, a.y, RAD * (1 + p * 1.1), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
          else ball(a.x, a.y, a.col, 1, Math.min(1, a.life));
        }
        if (toastT > 0) {
          ctx.globalAlpha = Math.min(1, toastT * 2); ctx.font = '700 24px "Noto Sans TC",sans-serif'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fff'; ctx.shadowColor = '#4cc8ff'; ctx.shadowBlur = 16; ctx.fillText(toastMsg, BW / 2, BH * .52); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
        ctx.restore();
      }

      // ---- loop ----
      const blocked = () => !!document.querySelector('.veil');
      function update(dt) {
        if (turn) ang = Math.max(.12 * Math.PI, Math.min(.88 * Math.PI, ang + turn * 1.7 * dt));
        if (shot) {
          const steps = Math.ceil(SPD * dt / 4);
          for (let s = 0; s < steps; s++) {
            shot.x += shot.vx * dt / steps; shot.y += shot.vy * dt / steps;
            if (shot.x < RAD) { shot.x = 2 * RAD - shot.x; shot.vx = -shot.vx; R.sfx(900, .02, 'square', .02); }
            else if (shot.x > BW - RAD) { shot.x = 2 * (BW - RAD) - shot.x; shot.vx = -shot.vx; R.sfx(900, .02, 'square', .02); }
            if (hits(shot.x, shot.y)) { const s0 = shot; shot = null; const p = snap(s0.x, s0.y); place(s0.col, p.i, p.c); break; }
          }
        }
      }
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (state === 'play' && (document.hidden || root.offsetParent === null || blocked())) pause(true);
        if (state === 'play') update(dt);
        else if (state === 'clear') { clearT -= dt; if (clearT <= 0) { level++; setupLevel(); state = 'play'; hud(); } }
        for (const a of anims) { a.life -= dt; if (a.t === 'fall') { a.vy += 900 * dt; a.x += a.vx * dt; a.y += a.vy * dt; } else if (a.t === 'spark') { a.vy += 260 * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.vx *= .96; } }
        anims = anims.filter(a => a.life > 0 && a.y < BH + 40);
        if (toastT > 0) toastT -= dt; if (shake > 0) shake -= dt;
        draw();
      }

      // ---- input ----
      const toLogical = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
      const aimAt = (x, y) => { const a = Math.atan2(LY - y, x - LX); ang = Math.max(.12 * Math.PI, Math.min(.88 * Math.PI, a < -Math.PI / 2 ? Math.PI : a < 0 ? 0 : a)); };
      let ptr = null;
      cv.addEventListener('pointerdown', e => {
        if (state !== 'play') return;
        e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
        const [x, y] = toLogical(e);
        if (Math.hypot(x - NX, y - NY) < 28) { swap(); return; }
        ptr = e.pointerId; aimAt(x, y);
      });
      cv.addEventListener('pointermove', e => { if (state !== 'play') return; if (e.pointerType === 'mouse' || ptr === e.pointerId) aimAt(...toLogical(e)); });
      const up = e => { if (ptr !== e.pointerId) return; ptr = null; if (e.type === 'pointerup') { const [, y] = toLogical(e); if (y < LY + 30) fire(); } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', e => e.preventDefault());
      const KEY = { ArrowLeft: 'l', ArrowRight: 'r', a: 'l', A: 'l', d: 'r', D: 'r', ' ': 'fire', ArrowUp: 'fire', w: 'fire', W: 'fire', c: 'swap', C: 'swap', Shift: 'swap', ArrowDown: 'swap', Enter: 'start' };
      const kd = e => {
        if (blocked() || e.ctrlKey || e.metaKey || e.altKey) return;
        const a = KEY[e.key]; if (!a) return; e.preventDefault();
        if (a === 'l') turn = 1; else if (a === 'r') turn = -1;
        if (e.repeat) return;
        if (turn && state === 'play') ang = Math.max(.12 * Math.PI, Math.min(.88 * Math.PI, ang + turn * .035));
        if (a === 'fire') fire(); else if (a === 'swap') swap(); else if (a === 'start' && (state === 'ready' || state === 'over')) newGame();
      };
      const ku = e => { const a = KEY[e.key]; if ((a === 'l' && turn === 1) || (a === 'r' && turn === -1)) turn = 0; };
      addEventListener('keydown', kd); addEventListener('keyup', ku);

      // ---- sizing ----
      function fit() {
        const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        dpr = devicePixelRatio || 1; k = Math.min((W - 16) / BW, (H - 12) / BH);
        const w = BW * k, h = BH * k, l = (W - w) / 2, t = Math.max(2, (H - h) / 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        Object.assign(ov.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        sprites = new Map(); draw();
      }
      const ro = new ResizeObserver(fit); ro.observe(stage);

      const help = () => api.dialog({
        title: '泡泡射擊玩法', html: `<ul>
<li>瞄準後發射泡泡，讓三顆以上同顏色的泡泡連在一起，它們就會破掉。</li>
<li>破掉之後，沒有連到天花板的泡泡會整串掉下來，分數更多。</li>
<li>泡泡可以碰牆反彈，用來打到角落。</li>
<li>每發射幾次，天花板就會往下降一格（右下角的燈號是剩下的次數）。泡泡碰到紅色虛線就結束。</li>
<li>把全部泡泡清光就過關，下一關顏色和排數會變多。</li>
<li>操作：滑鼠移動瞄準、點一下發射；手機按住瞄準、放開發射。點左下角的「下一顆」可以和目前的泡泡交換。</li>
<li>鍵盤：← → 或 A／D 瞄準、空白鍵／↑／W 發射、C／Shift／↓ 交換、P 暫停。</li></ul>
<p>計分：破掉每顆 10 分，掉落每顆 20 分（一次掉 5 顆以上再加碼），過關獎勵 500 × 關卡。</p>`
      });
      const stats = () => { const st = R.store.get('bb.stats', { played: 0, popped: 0, level: 1 }); api.dialog({ title: '泡泡射擊紀錄', html: `<table><tr><td>最高分</td><td>${best}</td></tr><tr><td>最遠關卡</td><td>第 ${st.level} 關</td></tr><tr><td>玩過局數</td><td>${st.played}</td></tr><tr><td>總共消掉</td><td>${st.popped} 顆</td></tr></table>`, buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => { R.store.set('bb.stats', { played: 0, popped: 0, level: 1 }); R.store.set('bb.best', 0); best = 0; el.bs.textContent = 0; hud(); } }] }); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: newGame }, { label: '暫停／繼續', key: 'P', act: () => pause(state === 'play'), disabled: () => state !== 'play' && state !== 'pause' }, { sep: 1 }, { label: '顯示瞄準線', checked: () => guide, act: () => { guide = !guide; R.store.set('bb.guide', guide); } }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      setupLevel(); overlay(); hud(); fit();
      raf = requestAnimationFrame(frame);
      return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
    }
  };
})();
