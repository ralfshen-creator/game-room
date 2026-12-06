// 連珠射手: an original marble-chain shooter (Aero styling)
(() => {
  const R = Retro;
  R.css(`
.mz{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;background:radial-gradient(ellipse 80% 60% at 50% 20%,#2f8a8f,#14535a 55%,#08282d);color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}
.mz-hud{display:flex;gap:8px;padding:8px 8px 6px;flex:none}
.mz-hud div{background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.38);border-radius:8px;padding:3px 12px;min-width:72px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 3px 10px rgba(0,20,30,.3)}
.mz-hud small{display:block;font-size:11px;color:#c8f4f4;letter-spacing:1px}
.mz-hud b{font:700 19px/1.25 "Segoe UI",Tahoma,sans-serif;font-variant-numeric:tabular-nums}
.mz-stage{position:relative;flex:1;width:100%;min-height:0}
.mz-stage canvas{position:absolute;border-radius:8px;touch-action:none;cursor:crosshair;box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 0 4px rgba(170,240,240,.35),0 12px 30px rgba(0,0,0,.5)}
.mz-ov{position:absolute;display:grid;place-content:center;text-align:center;gap:4px;background:rgba(4,30,34,.62);border-radius:8px;font-size:15px;padding:12px}
.mz-ov[hidden]{display:none}
.mz-ov h2{margin:0 0 4px;font-size:30px;letter-spacing:3px;text-shadow:0 0 16px rgba(120,240,255,.9)}
.mz-ov .btn{color:#111;margin:10px auto 0;min-width:120px}
`);
  const BW = 640, BH = 520, RAD = 15, D = 2 * RAD, SHOT = 950;
  const PAL = ['#ff4d5e', '#ffd23a', '#3d8bff', '#4fd16a', '#b06bff', '#ff9b2f'];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };

  // ---- tracks: dense points resampled to one point per pixel of length ----
  function resample(raw) {
    const out = [raw[0].slice()]; let px = raw[0][0], py = raw[0][1];
    for (let i = 1; i < raw.length; i++) {
      const [x1, y1] = raw[i]; let d = Math.hypot(x1 - px, y1 - py);
      while (d >= 1) { px += (x1 - px) / d; py += (y1 - py) / d; out.push([px, py]); d = Math.hypot(x1 - px, y1 - py); }
    }
    const p2 = new Path2D(); out.forEach(([x, y], i) => i ? p2.lineTo(x, y) : p2.moveTo(x, y));
    return { pts: out, L: out.length - 1, p2 };
  }
  function spiral() {
    const cx = 320, cy = 258, raw = [], T = 2.25 * 2 * Math.PI;
    for (let t = 0; t <= T; t += .004) { const r = 245 - 132 * t / T; raw.push([cx + Math.cos(t) * r * 1.18, cy + Math.sin(t) * r * .95]); }
    return { ...resample(raw), sx: cx, sy: cy, name: '漩渦' };
  }
  function serpent() {
    const rows = [50, 135, 220, 305], xl = 64, xr = 576, r = (rows[1] - rows[0]) / 2, raw = [];
    const line = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2); for (let i = 0; i <= n; i++) raw.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]); };
    const arc = (cx, cy, a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) * r / 2); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; raw.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    const P = Math.PI;
    line(-10, rows[0], xr, rows[0]); arc(xr, rows[0] + r, -P / 2, P / 2);
    line(xr, rows[1], xl, rows[1]); arc(xl, rows[1] + r, -P / 2, -3 * P / 2);
    line(xl, rows[2], xr, rows[2]); arc(xr, rows[2] + r, -P / 2, P / 2);
    line(xr, rows[3], 250, rows[3]);
    return { ...resample(raw), sx: 320, sy: 438, name: '蛇行' };
  }
  function loops() {
    const raw = [], P = Math.PI;
    for (let t = 0; t <= 1; t += .0008) {
      const a = P / 2 + t * P * 2 * 1.75, r = 230 - t * 120;
      raw.push([320 + Math.cos(a) * r * 1.2, 262 + Math.sin(a) * r * .92]);
    }
    return { ...resample(raw.reverse()), sx: 320, sy: 262, name: '反漩渦' };
  }
  // portrait screens get the same tracks mirrored across the diagonal
  function transpose(tr) {
    const pts = tr.pts.map(([x, y]) => [y, x]), p2 = new Path2D();
    pts.forEach(([x, y], i) => i ? p2.lineTo(x, y) : p2.moveTo(x, y));
    return { pts, L: tr.L, p2, sx: tr.sy, sy: tr.sx, name: tr.name };
  }
  let TRACKS = null;

  Games.marbles = {
    title: '連珠射手', w: 700, h: 690,
    mount(host, api) {
      if (!TRACKS) { const land = [spiral(), serpent(), loops()]; TRACKS = { land, port: land.map(transpose) }; }
      let BW = 640, BH = 520, portrait = false, ti = 0;
      host.innerHTML = `<div class="mz"><div class="mz-hud"><div><small>分數</small><b class="sc">0</b></div><div><small>關卡</small><b class="lv">1</b></div><div><small>最高分</small><b class="bs">0</b></div></div><div class="mz-stage"><canvas></canvas><div class="mz-ov"></div></div></div>`;
      const root = host.firstChild, q = s => root.querySelector(s), stage = q('.mz-stage'), cv = q('canvas'), ctx = cv.getContext('2d'), ov = q('.mz-ov');
      const el = { sc: q('.sc'), lv: q('.lv'), bs: q('.bs') };
      let best = R.store.get('mz.best', 0), guide = R.store.get('mz.guide', true);
      let track = TRACKS.land[0], balls = [], shot = null, cur = 0, nxt = 0, ang = -Math.PI / 2, turn = 0;
      let level = 1, score = 0, combo = 0, state = 'ready', intro = true, endT = 0, warnT = 0;
      let recoil = 0, flash = 0, parts = [], texts = [], toastMsg = '', toastT = 0, k = 1, dpr = 1, raf = 0, last = performance.now(), sprites = new Map();
      el.bs.textContent = best;

      const pos = s => { const P = track.pts, i = Math.max(0, Math.min(track.L - 1, Math.floor(s))), f = Math.min(1, Math.max(0, s - i)); return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
      const tan = s => { const P = track.pts, a = P[Math.max(0, Math.floor(s) - 3)], b = P[Math.min(track.L, Math.floor(s) + 3)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const ncol = () => Math.min(4 + Math.floor((level - 1) / 2), 6);
      const speed = () => Math.min(62, 24 + level * 3.5);
      const present = () => [...new Set(balls.map(b => b.c))];
      const pick = () => { const p = present(); return p.length ? p[Math.floor(Math.random() * p.length)] : Math.floor(Math.random() * ncol()); };
      const front = () => balls.length ? balls[balls.length - 1].s : 0;

      function setupLevel() {
        ti = (level - 1) % 3; track = TRACKS[portrait ? 'port' : 'land'][ti];
        const n = 40 + level * 6, nc = ncol(); balls = []; shot = null; intro = true; combo = 0;
        let prev = -1, run = 0;
        for (let i = 0; i < n; i++) {
          let c = prev >= 0 && run < 2 && Math.random() < .5 ? prev : Math.floor(Math.random() * nc);
          if (c === prev && run >= 2) c = (c + 1 + Math.floor(Math.random() * (nc - 1))) % nc;
          run = c === prev ? run + 1 : 1; prev = c;
          balls.push({ c, s: -D - i * D, x: 0, y: 0, gap: false });
        }
        balls.reverse();
        cur = pick(); nxt = pick();
        ang = Math.atan2(BH / 2 - track.sy, BW / 2 - track.sx) || -Math.PI / 2;
      }
      function newGame() {
        level = 1; score = 0; parts = []; texts = []; setupLevel(); state = 'play'; last = performance.now(); overlay(); hud();
        const st = R.store.get('mz.stats', { played: 0, level: 1, popped: 0, combo: 0 }); st.played++; R.store.set('mz.stats', st);
      }
      const muzzle = () => [track.sx + Math.cos(ang) * 64, track.sy + Math.sin(ang) * 64];
      function fire() {
        if (state !== 'play' || shot || intro) return;
        const [x, y] = muzzle(); shot = { x, y, vx: Math.cos(ang) * SHOT, vy: Math.sin(ang) * SHOT, c: cur };
        cur = nxt; nxt = pick(); recoil = 1; flash = .12;
        for (let n = 0; n < 5; n++) { const a = ang + (Math.random() - .5) * 1.2, v = 30 + Math.random() * 50; parts.push({ smoke: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 4 + Math.random() * 4, life: .6 }); }
        R.sfx(150, .14, 'sawtooth', .07, 55); R.sfx(520, .05, 'triangle', .04, 300);
      }
      function swap() { if (state !== 'play' || shot) return; [cur, nxt] = [nxt, cur]; R.sfx(700, .04, 'square', .03); }

      function insert(i, sh) {
        const b = balls[i], [tx, ty] = tan(b.s), ahead = (sh.x - b.x) * tx + (sh.y - b.y) * ty > 0;
        const nb = { c: sh.c, s: ahead ? b.s + D : b.s, x: sh.x, y: sh.y, gap: false, ins: { x: sh.x, y: sh.y, t: .12 }, chk: .12 };
        balls.splice(ahead ? i + 1 : i, 0, nb); R.sfx(260, .04, 'square', .03);
      }
      function match(k, fromContact) {
        const c = balls[k].c; let a = k, z = k;
        while (a > 0 && balls[a - 1].c === c && balls[a].s - balls[a - 1].s <= D + 2) a--;
        while (z < balls.length - 1 && balls[z + 1].c === c && balls[z + 1].s - balls[z].s <= D + 2) z++;
        const n = z - a + 1;
        if (n < 3) { if (!fromContact) combo = 0; return; }
        combo = fromContact ? combo + 1 : 1;
        const gained = n * 10 * combo; score += gained;
        let mx = 0, my = 0;
        for (let j = a; j <= z; j++) {
          const b = balls[j]; mx += b.x; my += b.y;
          for (let p = 0; p < 6; p++) { const t = Math.random() * 7, v = 60 + Math.random() * 120; parts.push({ x: b.x, y: b.y, vx: Math.cos(t) * v, vy: Math.sin(t) * v, c: b.c, life: .5 }); }
          parts.push({ ring: 1, x: b.x, y: b.y, c: b.c, life: .3 });
        }
        texts.push({ x: mx / n, y: my / n, txt: '+' + gained, life: 1 });
        balls.splice(a, n);
        if (combo >= 2) toast(`連鎖 ×${combo}！`);
        R.tune(combo >= 2 ? [660, 880, 1100, 1320].slice(0, Math.min(4, combo + 1)) : [784, 1047], .05, 'triangle', .05);
        const st = R.store.get('mz.stats', { played: 1, level: 1, popped: 0, combo: 0 }); st.popped += n; st.combo = Math.max(st.combo, combo); R.store.set('mz.stats', st);
        if (!present().includes(cur)) cur = pick();
        if (!present().includes(nxt)) nxt = pick();
        hud();
      }
      function levelClear() {
        const bonus = 1000 * level; score += bonus; state = 'clear'; endT = 2; shot = null;
        toast(`第 ${level} 關完成！+${bonus}`); R.tune([523, 659, 784, 1047, 1319], .09); hud();
        const st = R.store.get('mz.stats', { played: 1, level: 1, popped: 0, combo: 0 }); st.level = Math.max(st.level, level + 1); R.store.set('mz.stats', st);
      }
      function gameOver() {
        state = 'over'; const rec = score > best; if (rec) { best = score; R.store.set('mz.best', best); el.bs.textContent = best; }
        R.submit && R.submit('marbles', '', score);
        overlay(); hud();
        api.dialog({ title: '遊戲結束', html: `<p>彈珠滾進洞裡了。得分 <b>${score}</b>，打到第 ${level} 關。</p>${rec ? '<p><b>新的最高分！</b></p>' : `<p>最高分：${best}</p>`}`, buttons: [{ label: '再玩一次', act: newGame }, { label: '關閉' }] });
      }
      function pause(on) {
        if (on && state === 'play') { state = 'pause'; turn = 0; overlay(); hud(); }
        else if (!on && state === 'pause') { state = 'play'; last = performance.now(); overlay(); hud(); }
      }
      const toast = m => { toastMsg = m; toastT = 1.5; };
      function overlay() {
        const tip = matchMedia('(pointer: coarse)').matches ? '手指按住瞄準，放開發射' : '移動滑鼠瞄準、左鍵發射、右鍵交換';
        if (state === 'ready') { ov.hidden = false; ov.innerHTML = `<h2>連珠射手</h2><div>把彈珠射進滾動的珠鏈，三顆同色就消掉</div><div>別讓珠鏈滾進終點的洞</div><div style="opacity:.8;font-size:13px">${tip}</div><button class="btn" data-o="start">開始</button>`; }
        else if (state === 'pause') { ov.hidden = false; ov.innerHTML = `<h2>暫停</h2><button class="btn" data-o="resume">繼續</button>`; }
        else if (state === 'over') { ov.hidden = false; ov.innerHTML = `<h2>遊戲結束</h2><div>得分 ${score}</div><button class="btn" data-o="start">再玩一次</button>`; }
        else ov.hidden = true;
      }
      ov.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'start') newGame(); else if (o === 'resume') pause(false); });
      function hud() {
        el.sc.textContent = score; el.lv.textContent = level;
        api.status([`分數 ${score}`, `第 ${level} 關 · ${track.name} · 剩 ${balls.length} 顆`, state === 'pause' ? '暫停中' : state === 'over' ? '遊戲結束' : state === 'ready' ? '準備開始' : `最高分 ${best}`]);
      }

      // ---- simulation ----
      function update(dt) {
        if (turn) ang += turn * 2.6 * dt;
        if (state === 'lose') {
          for (const b of balls) b.s += 700 * dt;
          const before = balls.length; balls = balls.filter(b => b.s < track.L);
          if (balls.length < before && Math.random() < .5) R.sfx(120, .05, 'sine', .04, 80);
          balls.forEach(b => { if (b.s >= 0) [b.x, b.y] = pos(b.s); });
          if (!balls.length) gameOver();
          return;
        }
        if (!balls.length) { levelClear(); return; }
        // the back of the chain is pushed forward
        if (intro && front() >= track.L * .2) intro = false;
        let v = intro ? 380 : speed();
        if (!intro && front() > track.L * .85) v *= .6;
        balls[0].s += v * dt;
        // a gap whose two ends share a colour pulls the front part back
        for (let i = 0; i < balls.length - 1; i++) {
          const gap = balls[i + 1].s - balls[i].s;
          if (gap > D + .5 && balls[i].c === balls[i + 1].c) {
            let j = i + 1; while (j < balls.length - 1 && balls[j + 1].s - balls[j].s <= D + .5) j++;
            const m = Math.min(520 * dt, gap - D);
            for (let t = i + 1; t <= j; t++) balls[t].s -= m;
          }
        }
        // touching balls push the ones in front
        for (let i = 0; i < balls.length - 1; i++) {
          const o = balls[i].s + D - balls[i + 1].s;
          if (o > 0) balls[i + 1].s += o < 8 ? o : Math.min(o, 700 * dt);
        }
        // two parts meeting can set off a combo
        for (let i = 0; i < balls.length - 1; i++) {
          const b = balls[i + 1], touching = b.s - balls[i].s <= D + .5;
          if (touching && b.gap && balls[i].c === b.c && b.chk === undefined) { b.chk = 0; b.combo = true; }
          b.gap = !touching;
        }
        for (const b of balls) { if (b.chk !== undefined) b.chk -= dt; if (b.ins) { b.ins.t -= dt; if (b.ins.t <= 0) b.ins = null; } }
        let i;
        while ((i = balls.findIndex(b => b.chk !== undefined && b.chk <= 0)) >= 0) { const b = balls[i], cmb = !!b.combo; delete b.chk; delete b.combo; match(i, cmb); }
        for (const b of balls) if (b.s >= 0) [b.x, b.y] = pos(b.s);
        if (!balls.length) { levelClear(); return; }
        if (front() >= track.L - 2) { state = 'lose'; shot = null; R.sfx(160, .8, 'sawtooth', .06, 40); toast('彈珠掉進洞裡了！'); return; }
        if (front() > track.L * .82) { warnT -= dt; if (warnT <= 0) { warnT = .7; R.sfx(330, .06, 'square', .03); } }
        // flying marble
        if (shot) {
          const steps = Math.ceil(SHOT * dt / 5);
          for (let s = 0; s < steps && shot; s++) {
            shot.x += shot.vx * dt / steps; shot.y += shot.vy * dt / steps;
            if (shot.x < -RAD || shot.y < -RAD || shot.x > BW + RAD || shot.y > BH + RAD) { shot = null; break; }
            let hit = -1, hd = (D * .95) ** 2;
            balls.forEach((b, n) => { if (b.s >= 0) { const d = (b.x - shot.x) ** 2 + (b.y - shot.y) ** 2; if (d < hd) { hd = d; hit = n; } } });
            if (hit >= 0) { insert(hit, shot); shot = null; }
          }
        }
      }

      // ---- drawing ----
      function sprite(col) {
        const S = Math.max(4, Math.round(D * k * dpr)), key = col + ':' + S; let sp = sprites.get(key); if (sp) return sp;
        sp = document.createElement('canvas'); sp.width = sp.height = S; const c = sp.getContext('2d'), r = S / 2, hex = PAL[col];
        const g = c.createRadialGradient(r * .7, r * .62, r * .08, r, r, r * .98);
        g.addColorStop(0, shade(hex, .6)); g.addColorStop(.4, hex); g.addColorStop(1, shade(hex, -.6));
        c.beginPath(); c.arc(r, r, r * .95, 0, 7); c.fillStyle = g; c.fill();
        c.lineWidth = Math.max(1, r * .07); c.strokeStyle = shade(hex, -.7); c.stroke();
        c.beginPath(); c.ellipse(r * .72, r * .58, r * .36, r * .22, -.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
        c.beginPath(); c.arc(r * 1.33, r * 1.36, r * .14, 0, 7); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill();
        sprites.set(key, sp); return sp;
      }
      const ball = (x, y, col, s = 1, a = 1) => { ctx.globalAlpha = a; ctx.drawImage(sprite(col), x - RAD * s, y - RAD * s, D * s, D * s); ctx.globalAlpha = 1; };
      function aimPoints() {
        const pts = []; let [x, y] = muzzle(); const dx = Math.cos(ang) * 6, dy = Math.sin(ang) * 6;
        for (let n = 0; n < 160; n++) {
          x += dx; y += dy; if (x < 0 || y < 0 || x > BW || y > BH) break;
          if (balls.some(b => b.s >= 0 && (b.x - x) ** 2 + (b.y - y) ** 2 < (D * .95) ** 2)) break;
          if (n % 3 === 0) pts.push([x, y]);
        }
        return pts;
      }
      function draw() {
        ctx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        const now = performance.now() / 1000;
        let g = ctx.createRadialGradient(BW / 2, BH / 2, 40, BW / 2, BH / 2, BW * .7); g.addColorStop(0, '#24575b'); g.addColorStop(1, '#0c2a2e');
        ctx.fillStyle = g; ctx.fillRect(0, 0, BW, BH);
        ctx.strokeStyle = 'rgba(255,255,255,.04)'; ctx.lineWidth = 1;
        for (let y = 0; y < BH; y += 40) for (let x = (y / 40) % 2 * 40; x < BW; x += 80) ctx.strokeRect(x + .5, y + .5, 40, 40);
        // groove
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.lineWidth = D + 12; ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.stroke(track.p2);
        ctx.lineWidth = D + 6; ctx.strokeStyle = '#7a6440'; ctx.stroke(track.p2);
        ctx.lineWidth = D; ctx.strokeStyle = '#4a3a22'; ctx.stroke(track.p2);
        ctx.setLineDash([2, 10]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,220,150,.25)'; ctx.stroke(track.p2); ctx.setLineDash([]);
        // danger glow near the end
        if (balls.length && front() > track.L * .7 && state !== 'over') {
          const a = .2 + .2 * Math.sin(now * 8);
          ctx.save(); ctx.beginPath(); const P = track.pts; for (let s = Math.floor(track.L * .82); s <= track.L; s += 2) ctx.lineTo(P[s][0], P[s][1]);
          ctx.lineWidth = D + 6; ctx.strokeStyle = `rgba(255,60,60,${a})`; ctx.stroke(); ctx.restore();
        }
        // start gate and end hole
        const [gx, gy] = track.pts[0];
        if (gx > 0 && gy > 0) { ctx.fillStyle = '#3a2c18'; ctx.beginPath(); ctx.arc(gx, gy, RAD + 7, 0, 7); ctx.fill(); ctx.strokeStyle = '#c9a25a'; ctx.lineWidth = 3; ctx.stroke(); }
        const [hx, hy] = track.pts[track.L];
        g = ctx.createRadialGradient(hx, hy, 2, hx, hy, RAD + 10); g.addColorStop(0, '#000'); g.addColorStop(.7, '#1a1208'); g.addColorStop(1, '#5a4320');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx, hy, RAD + 10, 0, 7); ctx.fill();
        ctx.strokeStyle = '#e2b866'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(226,184,102,.5)'; ctx.lineWidth = 1.5;
        for (let n = 0; n < 3; n++) { ctx.beginPath(); ctx.arc(hx, hy, 6 + n * 5, now * 2 + n * 2, now * 2 + n * 2 + 2.4); ctx.stroke(); }
        // chain
        for (const b of balls) {
          if (b.s < 0) continue;
          if (b.ins) { const f = 1 - b.ins.t / .12; ball(b.ins.x + (b.x - b.ins.x) * f, b.ins.y + (b.y - b.ins.y) * f, b.c); }
          else ball(b.x, b.y, b.c);
        }
        // aim guide
        if (guide && state === 'play' && !shot && !intro) {
          ctx.fillStyle = 'rgba(255,255,255,.5)';
          for (const [x, y] of aimPoints()) { ctx.beginPath(); ctx.arc(x, y, 2, 0, 7); ctx.fill(); }
        }
        if (shot) ball(shot.x, shot.y, shot.c);
        // cannon turret
        const { sx, sy } = track, rc = recoil * 9;
        ctx.save(); ctx.translate(sx, sy);
        // fixed octagonal base with rivets
        ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4 + Math.PI / 8; ctx.lineTo(3 + Math.cos(a) * 40, 5 + Math.sin(a) * 40); } ctx.fill();
        g = ctx.createLinearGradient(0, -38, 0, 38); g.addColorStop(0, '#9aa6b4'); g.addColorStop(.5, '#5d6977'); g.addColorStop(1, '#2f3842');
        ctx.fillStyle = g; ctx.strokeStyle = '#1b2229'; ctx.lineWidth = 2;
        ctx.beginPath(); for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4 + Math.PI / 8; ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); } ctx.closePath(); ctx.fill(); ctx.stroke();
        for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4; ctx.fillStyle = '#c7d0da'; ctx.beginPath(); ctx.arc(Math.cos(a) * 31, Math.sin(a) * 31, 2, 0, 7); ctx.fill(); }
        ctx.rotate(ang);
        // barrel, kicked back while recoiling
        ctx.translate(-rc, 0);
        g = ctx.createLinearGradient(0, -15, 0, 15); g.addColorStop(0, '#6c7682'); g.addColorStop(.3, '#dfe6ee'); g.addColorStop(.55, '#59636f'); g.addColorStop(1, '#232a31');
        ctx.fillStyle = g; ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(6, -15); ctx.lineTo(52, -12); ctx.lineTo(52, 12); ctx.lineTo(6, 15); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (const bx of [22, 36]) { ctx.beginPath(); ctx.roundRect(bx, -14.5, 5, 29, 1.5); ctx.fill(); ctx.stroke(); }
        ctx.beginPath(); ctx.roundRect(50, -17, 10, 34, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0b0e11'; ctx.beginPath(); ctx.ellipse(60, 0, 3, 11, 0, 0, 7); ctx.fill();
        ctx.translate(rc, 0);
        // turret dome with a window showing the next marble
        g = ctx.createRadialGradient(-8, -9, 2, 0, 0, 25); g.addColorStop(0, '#e9eef3'); g.addColorStop(.45, '#7d8996'); g.addColorStop(1, '#2c343d');
        ctx.fillStyle = g; ctx.strokeStyle = '#141a1f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c99a3a'; ctx.fillRect(-26, -4, 6, 8);
        ctx.fillStyle = '#11161b'; ctx.beginPath(); ctx.arc(0, 0, 12.5, 0, 7); ctx.fill();
        ctx.restore();
        if (state === 'play' || state === 'pause' || state === 'clear') {
          if (!shot && recoil < .35) ball(sx + Math.cos(ang) * 64, sy + Math.sin(ang) * 64, cur, .9);
          ball(sx, sy, nxt, .6);
        }
        if (flash > 0) {
          const [mx, my] = [sx + Math.cos(ang) * 64, sy + Math.sin(ang) * 64];
          ctx.save(); ctx.translate(mx, my); ctx.rotate(ang); ctx.globalAlpha = flash / .12;
          g = ctx.createRadialGradient(4, 0, 1, 8, 0, 22); g.addColorStop(0, '#fffbe0'); g.addColorStop(.4, '#ffc23a'); g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(28, -14); ctx.lineTo(18, 0); ctx.lineTo(30, 13); ctx.lineTo(0, 10); ctx.closePath(); ctx.fill();
          ctx.restore(); ctx.globalAlpha = 1;
        }
        // effects
        for (const p of parts) {
          if (p.smoke) { ctx.globalAlpha = p.life * .6; ctx.fillStyle = '#d8dde2'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
          else if (p.ring) { const f = 1 - p.life / .3; ctx.strokeStyle = PAL[p.c]; ctx.globalAlpha = 1 - f; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, RAD * (1 + f), 0, 7); ctx.stroke(); }
          else { ctx.globalAlpha = Math.min(1, p.life * 2.5); ctx.fillStyle = PAL[p.c]; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); }
        }
        ctx.globalAlpha = 1; ctx.textAlign = 'center'; ctx.font = '700 17px "Segoe UI",sans-serif';
        for (const t of texts) { ctx.globalAlpha = Math.min(1, t.life * 2); ctx.fillStyle = '#fff6a8'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 3; ctx.strokeText(t.txt, t.x, t.y - (1 - t.life) * 30); ctx.fillText(t.txt, t.x, t.y - (1 - t.life) * 30); }
        ctx.globalAlpha = 1;
        if (toastT > 0) {
          ctx.globalAlpha = Math.min(1, toastT * 2); ctx.font = '700 28px "Noto Sans TC",sans-serif';
          ctx.fillStyle = '#fff'; ctx.shadowColor = '#4cf0ff'; ctx.shadowBlur = 16; ctx.fillText(toastMsg, BW / 2, 36); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
      }

      // ---- loop ----
      const blocked = () => !!document.querySelector('.veil');
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (state === 'play' && (document.hidden || root.offsetParent === null || blocked())) pause(true);
        if (state === 'play' || state === 'lose') { update(dt); if (Math.random() < .1) hud(); }
        else if (state === 'clear') { endT -= dt; if (endT <= 0) { level++; setupLevel(); state = 'play'; hud(); } }
        for (const p of parts) { p.life -= dt; if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; } if (p.smoke) p.r += 14 * dt; }
        if (recoil > 0) recoil = Math.max(0, recoil - dt * 4); if (flash > 0) flash -= dt;
        parts = parts.filter(p => p.life > 0);
        for (const t of texts) t.life -= dt; texts = texts.filter(t => t.life > 0);
        if (toastT > 0) toastT -= dt;
        draw();
      }

      // ---- input ----
      const toLogical = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * BW, (e.clientY - r.top) / r.height * BH]; };
      const aimAt = (x, y) => { if (Math.hypot(x - track.sx, y - track.sy) > 8) ang = Math.atan2(y - track.sy, x - track.sx); };
      let ptr = null;
      cv.addEventListener('pointerdown', e => {
        if (state !== 'play') return;
        e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { }
        if (e.button === 2) { swap(); return; }
        const [x, y] = toLogical(e);
        if (Math.hypot(x - track.sx, y - track.sy) < 30) { swap(); return; }
        ptr = e.pointerId; aimAt(x, y);
      });
      cv.addEventListener('pointermove', e => { if (state !== 'play') return; if (e.pointerType === 'mouse' || ptr === e.pointerId) aimAt(...toLogical(e)); });
      const up = e => { if (ptr !== e.pointerId) return; ptr = null; if (e.type === 'pointerup') fire(); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.addEventListener('contextmenu', e => e.preventDefault());
      const KEY = { ArrowLeft: 'l', ArrowRight: 'r', a: 'l', A: 'l', d: 'r', D: 'r', ' ': 'fire', ArrowUp: 'fire', w: 'fire', W: 'fire', c: 'swap', C: 'swap', Shift: 'swap', ArrowDown: 'swap', Enter: 'start' };
      const kd = e => {
        if (blocked() || e.ctrlKey || e.metaKey || e.altKey) return;
        const a = KEY[e.key]; if (!a) return; e.preventDefault();
        if (a === 'l') turn = -1; else if (a === 'r') turn = 1;
        if (e.repeat) return;
        if (turn && state === 'play') ang += turn * .05;
        if (a === 'fire') fire(); else if (a === 'swap') swap(); else if (a === 'start' && (state === 'ready' || state === 'over')) newGame();
      };
      const ku = e => { const a = KEY[e.key]; if ((a === 'l' && turn === -1) || (a === 'r' && turn === 1)) turn = 0; };
      addEventListener('keydown', kd); addEventListener('keyup', ku);

      // ---- sizing ----
      function fit() {
        const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        // use whichever board orientation comes out bigger on this screen
        const port = Math.min((W - 16) / 520, (H - 12) / 640) > Math.min((W - 16) / 640, (H - 12) / 520) * 1.05;
        if (port !== portrait) {
          portrait = port; [BW, BH] = portrait ? [520, 640] : [640, 520];
          track = TRACKS[portrait ? 'port' : 'land'][ti]; ang = Math.PI / 2 - ang;
          for (const b of balls) { if (b.s >= 0) [b.x, b.y] = pos(b.s); b.ins = null; }
          shot = null;
        }
        dpr = devicePixelRatio || 1; k = Math.min((W - 16) / BW, (H - 12) / BH);
        const w = BW * k, h = BH * k, l = (W - w) / 2, t = Math.max(2, (H - h) / 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        Object.assign(ov.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        sprites = new Map(); draw();
      }
      const ro = new ResizeObserver(fit); ro.observe(stage);

      const help = () => api.dialog({
        title: '連珠射手玩法', html: `<ul>
<li>一串彈珠會沿著軌道慢慢滾向終點的洞。用中間的砲台把彈珠射進珠鏈裡。</li>
<li>三顆以上同色連在一起就會消掉。消掉後，如果缺口兩邊顏色相同，前面那段會被吸回來，接上後再消就是「連鎖」，分數加倍。</li>
<li>把整串彈珠清光就過關；只要有一顆滾進洞裡就結束。軌道快到終點時會閃紅光提醒。</li>
<li>關卡會換不同的軌道，彈珠更多、顏色更多、速度更快。</li>
<li>操作：移動滑鼠瞄準、左鍵發射、右鍵（或點砲台中央）交換目前和下一顆。手機按住瞄準、放開發射。</li>
<li>鍵盤：← → 或 A／D 旋轉、空白鍵／↑ 發射、C／↓ 交換、P 暫停。</li></ul>`
      });
      const stats = () => { const st = R.store.get('mz.stats', { played: 0, level: 1, popped: 0, combo: 0 }); api.dialog({ title: '連珠射手紀錄', html: `<table><tr><td>最高分</td><td>${best}</td></tr><tr><td>最遠關卡</td><td>第 ${st.level} 關</td></tr><tr><td>最高連鎖</td><td>×${st.combo}</td></tr><tr><td>玩過局數</td><td>${st.played}</td></tr><tr><td>總共消掉</td><td>${st.popped} 顆</td></tr></table>`, buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => { R.store.set('mz.stats', { played: 0, level: 1, popped: 0, combo: 0 }); R.store.set('mz.best', 0); best = 0; el.bs.textContent = 0; hud(); } }] }); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: newGame }, { label: '暫停／繼續', key: 'P', act: () => pause(state === 'play'), disabled: () => state !== 'play' && state !== 'pause' }, { sep: 1 }, { label: '顯示瞄準線', checked: () => guide, act: () => { guide = !guide; R.store.set('mz.guide', guide); } }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      setupLevel(); overlay(); hud(); fit();
      raf = requestAnimationFrame(frame);
      return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
    }
  };
})();
