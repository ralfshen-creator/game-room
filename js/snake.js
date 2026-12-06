// 貪食蛇: snake game (Aero styling)
(() => {
  const R = Retro;
  R.css(`
.sn{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;background:radial-gradient(ellipse 80% 60% at 50% 20%,#3a9a6a,#16603e 55%,#0a3322);color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden}
.sn-hud{display:flex;gap:8px;padding:8px 8px 6px;flex:none}
.sn-hud div{background:linear-gradient(rgba(255,255,255,.22),rgba(255,255,255,.06));border:1px solid rgba(255,255,255,.38);border-radius:8px;padding:3px 12px;min-width:72px;text-align:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.4),0 3px 10px rgba(0,30,10,.3)}
.sn-hud small{display:block;font-size:11px;color:#c8f0d8;letter-spacing:1px}
.sn-hud b{font:700 19px/1.25 "Segoe UI",Tahoma,sans-serif;font-variant-numeric:tabular-nums}
.sn-stage{position:relative;flex:1;width:100%;min-height:0;touch-action:none}
.sn-stage canvas{position:absolute;border-radius:8px;box-shadow:0 0 0 1px rgba(0,0,0,.6),0 0 0 4px rgba(170,255,210,.35),0 12px 30px rgba(0,0,0,.5)}
.sn-ov{position:absolute;display:grid;place-content:center;text-align:center;gap:4px;background:rgba(4,36,20,.6);border-radius:8px;font-size:15px;padding:12px}
.sn-ov[hidden]{display:none}
.sn-ov h2{margin:0 0 4px;font-size:30px;letter-spacing:3px;text-shadow:0 0 16px rgba(120,255,170,.9)}
.sn-ov .btn{color:#111;margin:10px auto 0;min-width:120px}
.sn-pad{display:none;grid-template-columns:repeat(3,64px);grid-template-rows:repeat(2,50px);gap:6px;padding:6px 0 10px;flex:none}
.sn-pad button{border-radius:10px;border:1px solid #0b2a18;background:linear-gradient(#6fcf98,#2e9a5c 49%,#1d7c45 50%,#38b56b);color:#fff;font:700 20px/1 sans-serif;text-shadow:0 1px 2px #000;box-shadow:inset 0 1px rgba(255,255,255,.55);touch-action:none}
.sn-pad button.on{background:linear-gradient(#b4ffd2,#4fd68a 49%,#2cb86a 50%,#66e39c)}
.sn-pad [data-d=u]{grid-column:2}.sn-pad [data-d=l]{grid-column:1;grid-row:2}.sn-pad [data-d=d]{grid-column:2;grid-row:2}.sn-pad [data-d=r]{grid-column:3;grid-row:2}
.sn.touch .sn-pad{display:grid}
`);
  const N = 20, C = 24, BW = N * C, BH = N * C;
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const SPEEDS = [{ name: '慢', t: .17 }, { name: '標準', t: .13 }, { name: '快', t: .095 }];

  Games.snake = {
    title: '貪食蛇', w: 560, h: 740,
    mount(host, api) {
      const touch = matchMedia('(pointer: coarse)').matches;
      host.innerHTML = `<div class="sn${touch ? ' touch' : ''}"><div class="sn-hud"><div><small>分數</small><b class="sc">0</b></div><div><small>長度</small><b class="ln">3</b></div><div><small>最高分</small><b class="bs">0</b></div></div><div class="sn-stage"><canvas></canvas><div class="sn-ov"></div></div><div class="sn-pad"><button data-d="u">▲</button><button data-d="l">◀</button><button data-d="d">▼</button><button data-d="r">▶</button></div></div>`;
      const root = host.firstChild, q = s => root.querySelector(s), stage = q('.sn-stage'), cv = q('canvas'), ctx = cv.getContext('2d'), ov = q('.sn-ov');
      const el = { sc: q('.sc'), ln: q('.ln'), bs: q('.bs') };
      let best = R.store.get('sn.best', 0), wrap = R.store.get('sn.wrap', false), speed = R.store.get('sn.speed', 1);
      let snake = [], prev = [], dir = 'r', queue = [], food = null, bonus = null, pend = 0, eaten = 0, score = 0;
      let state = 'ready', acc = 0, dieT = 0, toastMsg = '', toastT = 0, pops = [], sparks = [], bg = null, k = 1, dpr = 1, raf = 0, last = performance.now();
      el.bs.textContent = best;

      const interval = () => Math.max(SPEEDS[speed].t * .55, SPEEDS[speed].t - eaten * .0022);
      const occupied = (x, y) => snake.some(s => s[0] === x && s[1] === y);
      function freeCell() {
        const free = [];
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!occupied(x, y) && !(food && food[0] === x && food[1] === y) && !(bonus && bonus.x === x && bonus.y === y)) free.push([x, y]);
        return free.length ? free[Math.floor(Math.random() * free.length)] : null;
      }
      function newGame() {
        const y = N >> 1; snake = [[6, y], [5, y], [4, y]]; prev = snake.map(s => [...s]);
        dir = 'r'; queue = []; pend = 0; eaten = 0; score = 0; bonus = null; food = null; pops = []; acc = 0;
        food = freeCell(); state = 'play'; last = performance.now(); overlay(); hud();
        const st = R.store.get('sn.stats', { played: 0, longest: 3, eaten: 0 }); st.played++; R.store.set('sn.stats', st);
      }
      function turn(d) {
        if (state !== 'play') return;
        const lastDir = queue.length ? queue[queue.length - 1] : dir;
        const [ax, ay] = DIRS[lastDir], [bx, by] = DIRS[d];
        if (d === lastDir || (ax === -bx && ay === -by) || queue.length >= 3) return;
        queue.push(d);
      }
      function step() {
        if (queue.length) dir = queue.shift();
        const [dx, dy] = DIRS[dir]; let x = snake[0][0] + dx, y = snake[0][1] + dy;
        if (wrap) { x = (x + N) % N; y = (y + N) % N; }
        else if (x < 0 || y < 0 || x >= N || y >= N) return die('撞到牆了');
        const body = pend > 0 ? snake : snake.slice(0, -1);
        if (body.some(s => s[0] === x && s[1] === y)) return die('咬到自己了');
        prev = snake.map(s => [...s]);
        snake.unshift([x, y]);
        if (pend > 0) pend--; else snake.pop();
        if (food && x === food[0] && y === food[1]) {
          eaten++; pend++; const pts = 10 * (speed + 1); score += pts;
          pops.push({ x, y, txt: '+' + pts, life: .8 }); burst(x, y, ['#ff4d5e', '#ffd23a', '#9ff0b4'], 12);
          R.sfx(660, .06, 'square', .04, 990);
          food = freeCell();
          if (eaten % 5 === 0 && !bonus) { const c = freeCell(); if (c) bonus = { x: c[0], y: c[1], t: 6, max: 6 }; }
          if (!food) return win();
        }
        if (bonus && x === bonus.x && y === bonus.y) {
          const pts = (30 + Math.ceil(bonus.t) * 10) * (speed + 1); score += pts; pend += 2;
          pops.push({ x, y, txt: '+' + pts, life: 1 }); burst(x, y, ['#fff6a8', '#ffd23a', '#ffb020'], 22); toast('星星加分！'); R.tune([784, 988, 1175, 1568], .05, 'triangle', .05);
          bonus = null;
        }
        hud();
      }
      function burst(x, y, cols, n) {
        for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 40 + Math.random() * 110; sparks.push({ x: x * C + C / 2, y: y * C + C / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: cols[i % cols.length], r: 1.5 + Math.random() * 2, life: .45 + Math.random() * .3 }); }
      }
      function die(why) {
        state = 'dying'; dieT = .9; queue = []; R.sfx(220, .5, 'sawtooth', .06, 60); toast(why);
      }
      function record() {
        const st = R.store.get('sn.stats', { played: 1, longest: 3, eaten: 0 });
        st.longest = Math.max(st.longest, snake.length); st.eaten += eaten; R.store.set('sn.stats', st);
        const rec = score > best; if (rec) { best = score; R.store.set('sn.best', best); el.bs.textContent = best; }
        R.submit && R.submit('snake', '', score);
        return rec;
      }
      function gameOver() {
        state = 'over'; const rec = record(); overlay(); hud();
        api.dialog({ title: '遊戲結束', html: `<p>得分 <b>${score}</b>，蛇長到 ${snake.length} 節，吃了 ${eaten} 顆蘋果。</p>${rec ? '<p><b>新的最高分！</b></p>' : `<p>最高分：${best}</p>`}`, buttons: [{ label: '再玩一次', act: newGame }, { label: '關閉' }] });
      }
      function win() {
        state = 'over'; score += 1000; const rec = record(); overlay(); hud(); R.tune([523, 659, 784, 1047, 1319], .1);
        api.dialog({ title: '全部填滿了！', html: `<p>蛇已經塞滿整個場地，太厲害了！得分 <b>${score}</b>。</p>${rec ? '<p><b>新的最高分！</b></p>' : ''}`, buttons: [{ label: '再玩一次', act: newGame }, { label: '關閉' }] });
      }
      function pause(on) {
        if (on && state === 'play') { state = 'pause'; overlay(); hud(); }
        else if (!on && state === 'pause') { state = 'play'; last = performance.now(); overlay(); hud(); }
      }
      const toast = m => { toastMsg = m; toastT = 1.4; };
      function overlay() {
        const tip = touch ? '在場地上滑動，或用下方方向鍵' : '方向鍵或 W A S D 控制方向';
        if (state === 'ready') { ov.hidden = false; ov.innerHTML = `<h2>貪食蛇</h2><div>吃蘋果長大，別撞牆、別咬到自己</div><div style="opacity:.8;font-size:13px">${tip}</div><button class="btn" data-o="start">開始</button>`; }
        else if (state === 'pause') { ov.hidden = false; ov.innerHTML = `<h2>暫停</h2><button class="btn" data-o="resume">繼續</button>`; }
        else if (state === 'over') { ov.hidden = false; ov.innerHTML = `<h2>遊戲結束</h2><div>得分 ${score}</div><button class="btn" data-o="start">再玩一次</button>`; }
        else ov.hidden = true;
      }
      ov.addEventListener('click', e => { const o = e.target.closest('[data-o]')?.dataset.o; if (o === 'start') newGame(); else if (o === 'resume') pause(false); });
      function hud() {
        el.sc.textContent = score; el.ln.textContent = snake.length || 3;
        api.status([`分數 ${score}`, `速度：${SPEEDS[speed].name}${wrap ? ' · 穿牆' : ''}`, state === 'pause' ? '暫停中' : state === 'over' ? '遊戲結束' : state === 'ready' ? '準備開始' : `最高分 ${best}`]);
      }

      // ---- drawing ----
      function apple(x, y, s) {
        const cx = x * C + C / 2, cy = y * C + C / 2 + 1, r = C * .38 * s;
        const g = ctx.createRadialGradient(cx - r * .35, cy - r * .4, r * .1, cx, cy, r * 1.05);
        g.addColorStop(0, '#ffb3b3'); g.addColorStop(.35, '#f2343f'); g.addColorStop(1, '#8a0f18');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx - r * .3, cy, r * .8, 0, 7); ctx.arc(cx + r * .3, cy, r * .8, 0, 7); ctx.fill();
        ctx.strokeStyle = '#5a3412'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy - r * .6); ctx.quadraticCurveTo(cx + 1, cy - r * 1.1, cx + 3, cy - r * 1.25); ctx.stroke();
        ctx.fillStyle = '#4fd16a'; ctx.beginPath(); ctx.ellipse(cx + r * .45, cy - r * .95, r * .4, r * .18, -.5, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(cx - r * .45, cy - r * .3, r * .2, r * .12, -.6, 0, 7); ctx.fill();
      }
      function star(x, y, r, a) {
        ctx.beginPath();
        for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, t = a + i * Math.PI / 5 - Math.PI / 2; ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); }
        ctx.closePath();
      }
      // the lawn is painted once per size into an offscreen canvas
      function buildBg() {
        bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height;
        const b = bg.getContext('2d'); b.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        b.fillStyle = '#2b5a35'; b.fillRect(0, 0, BW, BH);
        b.fillStyle = '#31663c'; for (let y = 0; y < N; y++) for (let x = y % 2; x < N; x += 2) b.fillRect(x * C, y * C, C, C);
        b.lineCap = 'round';
        for (let i = 0; i < 1400; i++) {
          const x = rnd() * BW, y = rnd() * BH, h = 2.5 + rnd() * 4, lean = (rnd() - .5) * 3;
          b.strokeStyle = rnd() < .55 ? `rgba(150,230,140,${.12 + rnd() * .14})` : `rgba(8,36,14,${.18 + rnd() * .15})`;
          b.lineWidth = .9; b.beginPath(); b.moveTo(x, y); b.lineTo(x + lean, y - h); b.stroke();
        }
        for (let i = 0; i < 12; i++) {
          const x = rnd() * BW, y = rnd() * BH, r = 2.4 + rnd() * 1.6;
          b.fillStyle = `rgba(150,150,140,${.35 + rnd() * .2})`; b.beginPath(); b.ellipse(x, y, r * 1.3, r, rnd() * 3, 0, 7); b.fill();
          b.fillStyle = 'rgba(255,255,255,.18)'; b.beginPath(); b.ellipse(x - r * .3, y - r * .3, r * .5, r * .3, 0, 0, 7); b.fill();
        }
        const petals = ['#ffffff', '#ffe56b', '#ffb3d1', '#b9d7ff'];
        for (let i = 0; i < 16; i++) {
          const x = rnd() * BW, y = rnd() * BH, c = petals[i % 4];
          b.globalAlpha = .55; b.fillStyle = c;
          for (let p = 0; p < 5; p++) { const a = p * 1.2566; b.beginPath(); b.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 1.6, 0, 7); b.fill(); }
          b.fillStyle = '#f2b51c'; b.beginPath(); b.arc(x, y, 1.1, 0, 7); b.fill(); b.globalAlpha = 1;
        }
        let g = b.createRadialGradient(BW / 2, BH * .4, BW * .2, BW / 2, BH / 2, BW * .75); g.addColorStop(0, 'rgba(255,255,220,.06)'); g.addColorStop(1, 'rgba(0,20,5,.45)');
        b.fillStyle = g; b.fillRect(0, 0, BW, BH);
      }
      function draw(t) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (!bg || bg.width !== cv.width || bg.height !== cv.height) buildBg();
        ctx.drawImage(bg, 0, 0);
        ctx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
        if (!wrap) { ctx.strokeStyle = 'rgba(70,35,10,.55)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, BW - 6, BH - 6); ctx.strokeStyle = 'rgba(255,140,110,.55)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, BW - 2, BH - 2); }
        const now = performance.now() / 1000;
        if (food) apple(food[0], food[1], 1 + Math.sin(now * 5) * .05);
        if (bonus) {
          const bx = bonus.x * C + C / 2, by = bonus.y * C + C / 2, blink = bonus.t < 2 && Math.floor(now * 8) % 2;
          if (!blink) {
            const sg = ctx.createRadialGradient(bx - 3, by - 4, 1, bx, by, C * .55); sg.addColorStop(0, '#fff8c4'); sg.addColorStop(.5, '#ffd23a'); sg.addColorStop(1, '#d88a00');
            ctx.fillStyle = sg; ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 12; star(bx, by, C * .5, now * 1.5); ctx.fill(); ctx.shadowBlur = 0;
            ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 1.2; ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(255,230,120,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, C * .68, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * bonus.t / bonus.max); ctx.stroke();
        }
        // snake: interpolate each segment from its previous cell
        if (snake.length) {
          const f = state === 'play' ? Math.min(1, acc / interval()) : 1;
          const pts = snake.map((s, i) => {
            const p = prev[i] || s; if (Math.abs(p[0] - s[0]) + Math.abs(p[1] - s[1]) > 1) return [s[0] * C + C / 2, s[1] * C + C / 2, true];
            return [(p[0] + (s[0] - p[0]) * f) * C + C / 2, (p[1] + (s[1] - p[1]) * f) * C + C / 2, false];
          });
          const dead = state === 'dying' || state === 'over', flash = state === 'dying' && Math.floor(dieT * 10) % 2;
          const stroke = (w, col) => {
            ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath();
            pts.forEach(([x, y, jump], i) => { const pp = pts[i - 1]; if (i === 0 || jump || (pp && Math.hypot(pp[0] - x, pp[1] - y) > C * 1.5)) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
            if (pts.length === 1) ctx.lineTo(pts[0][0] + .01, pts[0][1]); ctx.stroke();
          };
          ctx.save(); ctx.translate(2, 3.5); stroke(C * .82, 'rgba(0,15,5,.35)'); ctx.restore();
          stroke(C * .86, '#0b3a1c');
          stroke(C * .74, flash ? '#ff6b6b' : dead ? '#6f9a7e' : '#3fc46a');
          stroke(C * .4, flash ? '#ffb0b0' : dead ? '#9fc4ab' : '#7fe89c');
          ctx.fillStyle = dead ? 'rgba(60,80,65,.35)' : 'rgba(12,90,40,.4)';
          pts.forEach(([x, y], i) => { if (i) { ctx.beginPath(); ctx.arc(x + C * .08, y + C * .1, C * .1, 0, 7); ctx.fill(); } });
          ctx.save(); ctx.translate(-C * .1, -C * .14); stroke(C * .14, 'rgba(255,255,255,.45)'); ctx.restore();
          // head
          const [hx, hy] = pts[0], [dx, dy] = DIRS[dir];
          const hg = ctx.createRadialGradient(hx - 4, hy - 5, 2, hx, hy, C * .55); hg.addColorStop(0, '#b5ffc9'); hg.addColorStop(.5, dead ? '#6f9a7e' : '#34b85e'); hg.addColorStop(1, '#14602e');
          ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(hx, hy, C * .48, 0, 7); ctx.fill(); ctx.strokeStyle = '#0b3a1c'; ctx.lineWidth = 1.5; ctx.stroke();
          const px = -dy, py = dx;
          for (const sgn of [-1, 1]) {
            const ex = hx + dx * C * .14 + px * sgn * C * .2, ey = hy + dy * C * .14 + py * sgn * C * .2;
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, C * .13, 0, 7); ctx.fill();
            ctx.fillStyle = '#111'; ctx.beginPath(); if (dead) { ctx.lineWidth = 1.6; ctx.strokeStyle = '#111'; ctx.moveTo(ex - 3, ey - 3); ctx.lineTo(ex + 3, ey + 3); ctx.moveTo(ex + 3, ey - 3); ctx.lineTo(ex - 3, ey + 3); ctx.stroke(); } else { ctx.arc(ex + dx * 1.5, ey + dy * 1.5, C * .065, 0, 7); ctx.fill(); }
          }
          if (!dead && Math.floor(now * 2.5) % 3 === 0) {
            ctx.strokeStyle = '#e8344a'; ctx.lineWidth = 1.6; const tx = hx + dx * C * .48, ty = hy + dy * C * .48;
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + dx * 6, ty + dy * 6); ctx.lineTo(tx + dx * 8 + px * 2.5, ty + dy * 8 + py * 2.5); ctx.moveTo(tx + dx * 6, ty + dy * 6); ctx.lineTo(tx + dx * 8 - px * 2.5, ty + dy * 8 - py * 2.5); ctx.stroke();
          }
        }
        ctx.textAlign = 'center'; ctx.font = '700 15px "Segoe UI",sans-serif';
        for (const p of sparks) { ctx.globalAlpha = Math.min(1, p.life * 2.5); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        for (const p of pops) { ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = '#fff6a8'; ctx.fillText(p.txt, p.x * C + C / 2, p.y * C - (1 - p.life) * 26); }
        ctx.globalAlpha = 1;
        if (toastT > 0) {
          ctx.globalAlpha = Math.min(1, toastT * 2); ctx.font = '700 26px "Noto Sans TC",sans-serif';
          ctx.fillStyle = '#fff'; ctx.shadowColor = '#5cff9a'; ctx.shadowBlur = 16; ctx.fillText(toastMsg, BW / 2, BH * .45); ctx.shadowBlur = 0; ctx.globalAlpha = 1;
        }
      }

      // ---- loop ----
      const blocked = () => !!document.querySelector('.veil');
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(.1, (now - last) / 1000); last = now;
        if (state === 'play' && (document.hidden || root.offsetParent === null || blocked())) pause(true);
        if (state === 'play') {
          acc += dt;
          while (state === 'play' && acc >= interval()) { acc -= interval(); step(); }
          if (bonus) { bonus.t -= dt; if (bonus.t <= 0) bonus = null; }
        } else if (state === 'dying') { dieT -= dt; if (dieT <= 0) gameOver(); }
        for (const p of pops) p.life -= dt; pops = pops.filter(p => p.life > 0);
        for (const p of sparks) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy *= .93; } sparks = sparks.filter(p => p.life > 0);
        if (toastT > 0) toastT -= dt;
        draw();
      }

      // ---- input ----
      const KEY = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r', w: 'u', W: 'u', s: 'd', S: 'd', a: 'l', A: 'l', d: 'r', D: 'r', Enter: 'start', ' ': 'start' };
      const kd = e => {
        if (blocked() || e.ctrlKey || e.metaKey || e.altKey) return;
        const a = KEY[e.key]; if (!a) return; e.preventDefault();
        if (a === 'start') { if (state === 'ready' || state === 'over') newGame(); else if (state === 'pause') pause(false); return; }
        if (state === 'pause') pause(false);
        turn(a);
      };
      addEventListener('keydown', kd);
      let sw = null;
      stage.addEventListener('pointerdown', e => { if (e.target.closest('.btn')) return; sw = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
      stage.addEventListener('pointermove', e => {
        if (!sw || sw.id !== e.pointerId) return;
        const dx = e.clientX - sw.x, dy = e.clientY - sw.y; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
        turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u')); sw.x = e.clientX; sw.y = e.clientY;
      });
      const swEnd = e => { if (sw && sw.id === e.pointerId) sw = null; };
      stage.addEventListener('pointerup', swEnd); stage.addEventListener('pointercancel', swEnd);
      const pad = q('.sn-pad');
      pad.addEventListener('pointerdown', e => {
        const b = e.target.closest('button'); if (!b) return; e.preventDefault(); b.classList.add('on');
        if (state === 'ready' || state === 'over') newGame(); else if (state === 'pause') pause(false); else turn(b.dataset.d);
      });
      const padUp = e => e.target.closest?.('button')?.classList.remove('on');
      pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp); pad.addEventListener('pointerleave', padUp, true);
      pad.addEventListener('contextmenu', e => e.preventDefault());

      // ---- sizing ----
      function fit() {
        const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        dpr = devicePixelRatio || 1; k = Math.min((W - 16) / BW, (H - 12) / BH);
        const w = BW * k, h = BH * k, l = (W - w) / 2, t = Math.max(2, (H - h) / 2);
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        Object.assign(cv.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        Object.assign(ov.style, { width: w + 'px', height: h + 'px', left: l + 'px', top: t + 'px' });
        draw();
      }
      const ro = new ResizeObserver(fit); ro.observe(stage);

      const help = () => api.dialog({
        title: '貪食蛇玩法', html: `<ul>
<li>控制蛇的方向去吃蘋果，每吃一顆身體就長一節，速度也會慢慢變快。</li>
<li>撞到牆壁或咬到自己的身體就結束。開啟「穿牆模式」後，從一邊出去會從另一邊回來。</li>
<li>每吃 5 顆蘋果會出現一顆星星，限時 6 秒，越早吃到分數越高，蛇也會多長兩節。</li>
<li>速度越快，每顆蘋果的分數越高（慢 ×1、標準 ×2、快 ×3）。</li>
<li>鍵盤：方向鍵或 W A S D 轉向、P 暫停、Enter 或空白鍵開始。</li>
<li>手機：在場地上滑動轉向，或按下方的方向按鈕。</li></ul>`
      });
      const stats = () => { const st = R.store.get('sn.stats', { played: 0, longest: 3, eaten: 0 }); api.dialog({ title: '貪食蛇紀錄', html: `<table><tr><td>最高分</td><td>${best}</td></tr><tr><td>最長紀錄</td><td>${st.longest} 節</td></tr><tr><td>玩過局數</td><td>${st.played}</td></tr><tr><td>總共吃掉</td><td>${st.eaten} 顆蘋果</td></tr></table>`, buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => { R.store.set('sn.stats', { played: 0, longest: 3, eaten: 0 }); R.store.set('sn.best', 0); best = 0; el.bs.textContent = 0; hud(); } }] }); };
      const setSpeed = i => { speed = i; R.store.set('sn.speed', i); hud(); };
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: newGame }, { label: '暫停／繼續', key: 'P', act: () => pause(state === 'play'), disabled: () => state !== 'play' && state !== 'pause' }, { sep: 1 },
          ...SPEEDS.map((s, i) => ({ label: `速度：${s.name}`, checked: () => speed === i, act: () => setSpeed(i) })), { sep: 1 },
          { label: '穿牆模式', checked: () => wrap, act: () => { wrap = !wrap; R.store.set('sn.wrap', wrap); hud(); } }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);

      overlay(); hud(); fit();
      raf = requestAnimationFrame(frame);
      return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); } };
    }
  };
})();
