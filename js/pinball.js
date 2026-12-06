// Pinball: original "Neon Comet" table
(() => {
  const R = Retro;
  R.css(`
.pb{position:absolute;inset:0;display:flex;flex-direction:column;background:#070d1a;color:#eaf2ff}
.pb-hud{display:flex;align-items:center;gap:14px;padding:6px 12px;background:linear-gradient(180deg,#43618a 0%,#1d3050 48%,#0d1830 52%,#0b1426 100%);border-bottom:1px solid #000;box-shadow:inset 0 1px rgba(255,255,255,.4);flex-wrap:wrap;flex:none}
.pb-hud small{display:block;font-size:12px;color:#b7cdea;line-height:1.3;text-shadow:0 1px #000}
.pb-hud .sc{font:34px/1 VT323,monospace;color:#c8f7ff;text-shadow:0 0 8px #2fd0ff;min-width:7ch;text-align:right;padding:2px 8px;border-radius:5px;background:linear-gradient(#01040a,#0c1830);border:1px solid #000;box-shadow:inset 0 2px 4px rgba(0,0,0,.9),0 1px rgba(255,255,255,.25)}
.pb-hud .v{font:24px/1 VT323,monospace;color:#ffd75a;text-shadow:0 0 6px #ff9d00}
.pb-word{display:flex;gap:3px;font:700 14px/1 Arial,sans-serif}
.pb-word span{padding:3px 5px;border:1px solid #000;color:#4f6690;border-radius:4px;background:linear-gradient(#2c3a58,#141c2e);box-shadow:inset 0 1px rgba(255,255,255,.18)}
.pb-word span.on{color:#4a2200;background:linear-gradient(#fff3c2,#ffc537 50%,#f09600 51%,#ffd45a);box-shadow:0 0 9px #ffae00,inset 0 1px #fff}
.pb-keys{font-size:12px;color:#b7cdea;margin-left:auto;text-align:right}
.pb-stage{flex:1;position:relative;min-height:0;background:radial-gradient(ellipse at 50% 40%,#16284a,#050912)}
.pb-stage canvas{position:absolute;touch-action:none;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.7)}
.pb-pad{display:none;gap:8px;padding:8px;flex:none;background:#0a1222}
.pb-pad button{flex:1;height:60px;border-radius:9px;border:1px solid #0b1a30;background:linear-gradient(#6b95cc,#2d5a96 49%,#1c4378 50%,#3473bd);color:#fff;font-weight:700;text-shadow:0 1px 2px #000;box-shadow:inset 0 1px rgba(255,255,255,.55);touch-action:none}
.pb-pad button.on{background:linear-gradient(#a9e4ff,#3fa1e6 49%,#1f7fcc 50%,#56c2ff);box-shadow:0 0 12px #4cc8ff,inset 0 1px #fff}
.pb-pad .go{flex:.8;background:linear-gradient(#f09bd2,#c2357f 49%,#a01a63 50%,#d64c9a)}
@media (pointer:coarse){.pb-pad{display:flex}.pb-keys{display:none}}
`);
  const TW = 400, TH = 700, BR = 8, G = 1150, DT = 1 / 600, FLL = 58, PI = Math.PI, PLY = 672;

  Games.pinball = {
    title: '彈珠檯 — 霓虹彗星 Aero', w: 560, h: 2000,
    mount(host, api) {
      host.innerHTML = `<div class="pb"><div class="pb-hud"><div><small>分數</small><div class="sc">0</div></div><div><small>球</small><div class="v bl"></div></div><div><small>倍率</small><div class="v mu"></div></div><div><small>彗星</small><div class="pb-word">${'COMET'.split('').map(c => `<span>${c}</span>`).join('')}</div></div><div class="pb-keys">Z／← 左擋板 · /／→ 右擋板<br>空白鍵按住蓄力、放開發射 · P 暫停</div></div><div class="pb-stage"><canvas></canvas></div><div class="pb-pad"><button data-b="l">左擋板</button><button data-b="p" class="go">發射</button><button data-b="r">右擋板</button></div></div>`;
      const root = host.firstChild, stage = root.querySelector('.pb-stage'), cv = stage.firstChild, ctx = cv.getContext('2d');
      const hud = { sc: root.querySelector('.sc'), bl: root.querySelector('.bl'), mu: root.querySelector('.mu'), w: [...root.querySelectorAll('.pb-word span')] };

      // ---- table geometry ----
      const walls = [];
      const seg = (a, b, o = {}) => { const w = { x1: a[0], y1: a[1], x2: b[0], y2: b[1], e: o.e ?? .4, kick: o.kick || 0, tag: o.tag || '', on: true, f: 0 }; walls.push(w); return w; };
      const line = (pts, o) => { for (let i = 0; i < pts.length - 1; i++) seg(pts[i], pts[i + 1], o); };
      const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
      const outer = [[10, 505], ...arc(130, 140, 120, PI, 1.5 * PI, 16), ...arc(275, 140, 120, 1.5 * PI, 2 * PI, 16), [395, 700]];
      line(outer, { e: .35 });
      line([[10, 505], [128.1, 604.7]], { e: .3 }); // inlane guides end just above the flipper pivot cap so the ball can't wedge there
      line([[368, 700], [368, 205]], { e: .3 });
      line([[368, 505], [249.9, 604.7]], { e: .3 });
      const gate = seg([368, 205], [395, 177], { tag: 'gate', e: .3 });
      const slings = [];
      const sling = (A, B, C) => { seg(A, B, { e: .5 }); seg(B, C, { e: .5 }); slings.push({ pts: [A, B, C], w: seg(C, A, { e: .3, kick: 430, tag: 'sling' }) }); };
      sling([52, 440], [52, 505], [100, 540]); sling([326, 440], [326, 505], [278, 540]);
      for (const x of [140, 180, 220, 260]) seg([x, 46], [x, 80], { e: .4, tag: 'post' });
      const drops = [152, 178, 204].map(x => seg([x, 400], [x + 22, 400], { e: .25, tag: 'drop' }));
      const bumpers = [{ x: 150, y: 215, r: 22, f: 0 }, { x: 240, y: 215, r: 22, f: 0 }, { x: 195, y: 292, r: 22, f: 0 }];
      const sau = { x: 310, y: 330, cd: 0 };
      const lanes = [160, 200, 240].map(x => ({ x, lit: false, inside: false }));
      const FL = [{ x: 122, y: 612, sg: 1, a: .5, w: 0, on: false }, { x: 256, y: 612, sg: -1, a: .5, w: 0, on: false }];

      // ---- state ----
      const b = { x: 381.5, y: PLY - BR, vx: 0, vy: 0, st: 'ready', out: false, held: 0 };
      let score = 0, balls = 3, mult = 1, letters = 0, charge = 0, holding = false, over = false, paused = false, saveT = 0, dropReset = 0, laneReset = 0, stall = 0, slingRun = 0;
      let msg = '按住空白鍵蓄力，放開發射', msgT = 0, pops = [], best = R.store.get('pb.best', 0), t = 0;
      const say = (m, d = 2.2) => { msg = m; msgT = d; };
      const add = (n, x, y) => { n *= mult; score += n; if (x != null) pops.push({ x, y, s: '+' + n, t: 1 }); };

      function restart() {
        score = 0; balls = 3; mult = 1; letters = 0; over = false;
        drops.forEach(d => d.on = true); lanes.forEach(l => l.lit = false); toReady(); say('按住空白鍵蓄力，放開發射', 0);
      }
      function toReady() { stall = 0; slingRun = 0; b.st = 'ready'; b.out = false; b.vx = b.vy = 0; b.x = 381.5; charge = 0; b.y = PLY - BR; }
      function launch() {
        if (b.st !== 'ready' || charge < .04) { charge = 0; return; }
        b.st = 'play'; b.vx = 0; b.vy = -(780 + 1420 * charge); charge = 0;
        R.sfx(180, .18, 'triangle', .07, 520);
      }
      function drain() {
        if (saveT > 0) { say('球已保留，再來一次！'); toReady(); R.sfx(660, .15, 'triangle', .05); return; }
        balls--; mult = 1; R.sfx(320, .55, 'sawtooth', .05, 60);
        if (balls <= 0) {
          over = true; b.st = 'gone';
          if (score > best) { best = score; R.store.set('pb.best', best); say('新紀錄！', 0); } else say('遊戲結束', 0);
          R.submit && R.submit('pinball', '', score);
        } else { say(`剩下 ${balls} 顆球`); toReady(); }
      }

      // ---- physics ----
      function hitSeg(w) {
        const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy;
        let u = ((b.x - w.x1) * dx + (b.y - w.y1) * dy) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const qx = w.x1 + dx * u, qy = w.y1 + dy * u;
        let nx = b.x - qx, ny = b.y - qy; const d2 = nx * nx + ny * ny;
        if (d2 >= BR * BR) return;
        const d = Math.sqrt(d2) || 1e-6; nx /= d; ny /= d;
        b.x = qx + nx * BR; b.y = qy + ny * BR;
        const vn = b.vx * nx + b.vy * ny;
        if (vn >= 0) return;
        b.vx -= (1 + w.e) * vn * nx; b.vy -= (1 + w.e) * vn * ny;
        // slings kick with a little variation, and go dead after 4 sling-only hits in a row so the ball can't ping-pong forever
        if (w.tag === 'sling' && vn < -60 && slingRun < 4) { slingRun++; const k = w.kick * (.85 + Math.random() * .3); b.vx += nx * k + (Math.random() - .5) * 70; b.vy += ny * k; w.f = 1; add(10, qx, qy); burst(qx, qy, [255, 120, 220], 8); R.sfx(420, .06, 'square', .05, 260); }
        else if (w.tag === 'drop' && vn < -40) {
          slingRun = 0;
          w.on = false; add(500, qx, qy - 10); burst(qx, qy, [255, 180, 60], 12, 120); R.sfx(990, .07, 'square', .05);
          if (drops.every(x => !x.on)) {
            add(3000, 189, 380); letters++; dropReset = 1.2;
            if (letters >= 5) { letters = 0; balls++; say('COMET 完成！額外一球', 3); R.tune([523, 659, 784, 1047, 1319], .08); }
            else { say(`點亮「${'COMET'[letters - 1]}」`); R.tune([784, 988, 1175], .07); }
          }
        }
      }
      function hitFlip(f) {
        const cs = Math.cos(f.a), sn = Math.sin(f.a), dx = f.sg * cs, dy = sn;
        let u = ((b.x - f.x) * dx + (b.y - f.y) * dy) / FLL; u = u < 0 ? 0 : u > 1 ? 1 : u;
        const qx = f.x + dx * FLL * u, qy = f.y + dy * FLL * u, fr = 9 - 4 * u;
        let nx = b.x - qx, ny = b.y - qy; const d = Math.hypot(nx, ny);
        if (d >= BR + fr || d === 0) return;
        slingRun = 0;
        nx /= d; ny /= d; b.x = qx + nx * (BR + fr); b.y = qy + ny * (BR + fr);
        const dist = FLL * u, vsx = dist * f.w * (-f.sg * sn), vsy = dist * f.w * cs;
        const vn = (b.vx - vsx) * nx + (b.vy - vsy) * ny;
        if (vn < 0) { b.vx -= 1.3 * vn * nx; b.vy -= 1.3 * vn * ny; }
      }
      function physics(dt) {
        for (const f of FL) {
          const tg = f.on ? -.5 : .5, sp = f.on ? 26 : 15;
          const na = f.a > tg ? Math.max(tg, f.a - sp * dt) : Math.min(tg, f.a + sp * dt);
          f.w = (na - f.a) / dt; f.a = na;
        }
        if (b.st === 'ready') { if (holding) charge = Math.min(1, charge + dt / 1.1); b.x = 381.5; b.y = PLY + charge * 24 - BR; return; }
        if (b.st === 'gone') return;
        if (b.st === 'held') { b.held -= dt; if (b.held <= 0) { b.st = 'play'; b.vx = -300; b.vy = -520; sau.cd = .7; R.sfx(300, .2, 'triangle', .06, 900); } return; }
        b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (!b.out && b.x < 360 && b.y < 230) { b.out = true; saveT = 7; }
        gate.on = b.out;
        for (const w of walls) if (w.on) hitSeg(w);
        for (const k of bumpers) {
          let nx = b.x - k.x, ny = b.y - k.y; const d = Math.hypot(nx, ny), m = BR + k.r;
          if (d < m && d > 0) {
            nx /= d; ny /= d; b.x = k.x + nx * m; b.y = k.y + ny * m;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) { slingRun = 0; b.vx -= 1.6 * vn * nx; b.vy -= 1.6 * vn * ny; b.vx += nx * 360; b.vy += ny * 360; k.f = 1; add(100, k.x, k.y - k.r); burst(b.x, b.y, [120, 230, 255], 10, 200); R.sfx(560 + Math.random() * 200, .08, 'square', .05, 300); }
          }
        }
        for (const f of FL) hitFlip(f);
        // saucer
        if (sau.cd > 0) sau.cd -= dt;
        else if (Math.hypot(b.x - sau.x, b.y - sau.y) < 11 && Math.hypot(b.vx, b.vy) < 1200) { b.st = 'held'; b.held = 1.1; b.x = sau.x; b.y = sau.y; b.vx = b.vy = 0; add(2500, sau.x, sau.y - 16); burst(sau.x, sau.y, [180, 140, 255], 24, 150); say('黑洞捕獲！'); R.sfx(900, .5, 'sine', .06, 120); }
        // top lanes
        for (const l of lanes) {
          const inside = b.y > 46 && b.y < 82 && Math.abs(b.x - l.x) < 13;
          if (inside && !l.inside && !l.lit) {
            l.lit = true; add(500, l.x, 40); R.sfx(1200, .06, 'square', .04);
            if (lanes.every(x => x.lit)) { mult = Math.min(5, mult + 1); add(2000, 200, 100); say(`倍率提升 ×${mult}`); laneReset = .8; R.tune([660, 880, 1100], .06); }
          }
          l.inside = inside;
        }
        const sp = Math.hypot(b.vx, b.vy); if (sp > 2300) { b.vx *= 2300 / sp; b.vy *= 2300 / sp; }
        if (!b.out && b.x > 368 && b.y >= PLY - BR && b.vy > 0) toReady();
        if (b.y > TH + 20) drain();
        // safety net: a ball resting anywhere (not cradled on a held flipper) gets a gentle nudge
        if (b.st === 'play' && b.out && Math.hypot(b.vx, b.vy) < 20 && !FL[0].on && !FL[1].on) {
          stall += dt;
          if (stall > 1.5) { stall = 0; b.vx = (b.x < 189 ? 1 : -1) * (70 + Math.random() * 60); b.vy = -170; say('輕推一下'); R.sfx(240, .08, 'triangle', .04); }
        } else stall = 0;
      }

      // ---- drawing (Aero edition: glossy, lit, layered) ----
      let K = 1, bg = null, gl = null, raf = 0, last = performance.now(), acc = 0;
      const sparks = [], trail = [];
      const burst = (x, y, rgb, n = 10, sp = 160) => { for (let i = 0; i < n; i++) { const a = Math.random() * 2 * PI, v = sp * (.4 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, rgb }); } if (sparks.length > 160) sparks.splice(0, sparks.length - 160); };
      const poly = (c, pts) => { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); };
      const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
      const rgba = (a, o) => `rgba(${a[0]},${a[1]},${a[2]},${o})`;
      const blank = () => { const e = document.createElement('canvas'); e.width = cv.width; e.height = cv.height; const c = e.getContext('2d'); c.scale(K, K); return [e, c]; };
      // lamp inserts on the playfield
      const inserts = [
        ...lanes.map(l => ({ x: l.x, y: 64, r: 6, rgb: [255, 196, 60], on: () => l.lit })),
        ...'COMET'.split('').map((ch, i) => ({ x: 157 + 16 * i, y: 366, r: 6.5, rgb: [255, 80, 200], txt: ch, on: () => i < letters })),
        ...[2, 3, 4, 5].map((n, i) => ({ x: 159 + 20 * i, y: 532, r: 7.5, rgb: [70, 215, 255], txt: '×' + n, on: () => mult >= n })),
        { x: 189, y: 674, r: 6, rgb: [110, 255, 140], txt: '', on: () => saveT > 0 && b.st === 'play' && (saveT > 2 || (t * 6 | 0) % 2 === 0) }
      ];
      const arrows = [[60, 560, 1], [318, 560, -1]];
      function fitCanvas() {
        const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        const k = Math.min((W - 8) / TW, (H - 8) / TH), dpr = devicePixelRatio || 1;
        cv.style.width = TW * k + 'px'; cv.style.height = TH * k + 'px';
        cv.style.left = (W - TW * k) / 2 + 'px'; cv.style.top = (H - TH * k) / 2 + 'px';
        cv.width = Math.round(TW * k * dpr); cv.height = Math.round(TH * k * dpr); K = k * dpr;
        buildBG(); buildGlass();
      }
      function buildBG() {
        let c; [bg, c] = blank();
        // cabinet surround: brushed dark steel
        let g = c.createLinearGradient(0, 0, TW, 0); g.addColorStop(0, '#0a111f'); g.addColorStop(.5, '#22324f'); g.addColorStop(1, '#0a111f');
        c.fillStyle = g; c.fillRect(0, 0, TW, TH);
        // playfield
        c.save(); poly(c, [[10, 700], ...outer]); c.clip();
        g = c.createRadialGradient(200, 300, 20, 200, 340, 500); g.addColorStop(0, '#2350a0'); g.addColorStop(.45, '#102a62'); g.addColorStop(1, '#050b22');
        c.fillStyle = g; c.fillRect(0, 0, TW, TH);
        c.globalCompositeOperation = 'lighter';
        for (const [x, y, r, col] of [[85, 235, 170, [255, 60, 190, .22]], [320, 520, 200, [40, 215, 255, .17]], [225, 105, 150, [150, 95, 255, .25]], [190, 640, 150, [60, 120, 255, .2]], [300, 300, 90, [255, 120, 220, .1]]]) {
          g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, col[3])); g.addColorStop(1, rgba(col, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
        let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let i = 0; i < 140; i++) {
          const x = rnd() * TW, y = rnd() * TH, a = .15 + rnd() * .6, big = rnd() < .08;
          c.fillStyle = `rgba(220,235,255,${a})`; c.beginPath(); c.arc(x, y, big ? 1.4 : .7, 0, 7); c.fill();
          if (big) { c.strokeStyle = `rgba(200,225,255,${a * .5})`; c.lineWidth = .6; c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.moveTo(x, y - 6); c.lineTo(x, y + 6); c.stroke(); }
        }
        // comet artwork
        const tg = c.createLinearGradient(40, 560, 262, 338); tg.addColorStop(0, 'rgba(255,79,195,0)'); tg.addColorStop(.6, 'rgba(160,120,255,.22)'); tg.addColorStop(1, 'rgba(124,249,255,.45)');
        c.fillStyle = tg; c.beginPath(); c.moveTo(50, 545); c.quadraticCurveTo(150, 430, 258, 330); c.quadraticCurveTo(272, 354, 74, 560); c.fill();
        const hg = c.createRadialGradient(262, 338, 0, 262, 338, 30); hg.addColorStop(0, 'rgba(255,255,255,.7)'); hg.addColorStop(.35, 'rgba(124,249,255,.3)'); hg.addColorStop(1, 'rgba(124,249,255,0)');
        c.fillStyle = hg; c.beginPath(); c.arc(262, 338, 30, 0, 7); c.fill();
        c.globalCompositeOperation = 'source-over';
        // title print
        c.textAlign = 'center'; c.textBaseline = 'middle';
        g = c.createLinearGradient(0, 462, 0, 498); g.addColorStop(0, 'rgba(210,235,255,.26)'); g.addColorStop(1, 'rgba(120,170,255,.12)');
        c.fillStyle = g; c.font = '700 34px "Noto Sans TC",sans-serif'; c.fillText('霓虹彗星', 189, 480);
        c.fillStyle = 'rgba(170,200,240,.22)'; c.font = '700 9px Arial,sans-serif'; c.fillText('N E O N   C O M E T', 189, 504);
        // plunger lane floor + label
        g = c.createLinearGradient(368, 0, 395, 0); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(.5, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
        c.fillStyle = g; c.fillRect(368, 200, 27, 500);
        c.fillStyle = 'rgba(170,200,240,.4)'; c.font = '700 9px Arial,sans-serif'; c.save(); c.translate(381, 560); c.rotate(-PI / 2); c.fillText('LAUNCH', 0, 0); c.restore();
        // insert bases (unlit plastic)
        for (const n of inserts) {
          c.beginPath(); c.arc(n.x, n.y, n.r + 1.6, 0, 7); c.fillStyle = 'rgba(0,0,0,.6)'; c.fill();
          g = c.createRadialGradient(n.x - n.r * .35, n.y - n.r * .4, 0, n.x, n.y, n.r);
          g.addColorStop(0, rgba(n.rgb.map(v => v * .55 | 0), 1)); g.addColorStop(1, rgba(n.rgb.map(v => v * .18 | 0), 1));
          c.beginPath(); c.arc(n.x, n.y, n.r, 0, 7); c.fillStyle = g; c.fill();
          c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = .8; c.stroke();
          if (n.txt) { c.fillStyle = 'rgba(255,255,255,.35)'; c.font = `700 ${n.txt.length > 1 ? 7 : 8}px Arial,sans-serif`; c.fillText(n.txt, n.x, n.y + .5); }
        }
        c.fillStyle = 'rgba(170,255,190,.35)'; c.font = '700 7px Arial,sans-serif'; c.fillText('SAVE', 189, 686);
        for (const [x, y, d] of arrows) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 * d, y + 13); c.lineTo(x + 4 * d, y + 13); c.lineTo(x - 10 * d, y); c.closePath(); c.fillStyle = 'rgba(90,60,0,.8)'; c.fill(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 1; c.stroke(); }
        // saucer hole
        g = c.createRadialGradient(sau.x, sau.y + 2, 1, sau.x, sau.y, 16); g.addColorStop(0, '#000'); g.addColorStop(.6, '#0b0724'); g.addColorStop(1, '#4b3aa0');
        c.beginPath(); c.arc(sau.x, sau.y, 16, 0, 7); c.fillStyle = g; c.fill();
        g = c.createLinearGradient(sau.x - 16, sau.y - 16, sau.x + 16, sau.y + 16); g.addColorStop(0, '#eef5ff'); g.addColorStop(.5, '#7c8fb3'); g.addColorStop(1, '#2a3556');
        c.strokeStyle = g; c.lineWidth = 3; c.stroke();
        c.fillStyle = 'rgba(200,190,255,.55)'; c.font = '700 10px "Noto Sans TC",sans-serif'; c.fillText('黑洞', sau.x, sau.y + 29);
        c.restore();
        // aprons
        for (const pts of [[[10, 505], [128.1, 604.7], [114, 620], [114, 700], [10, 700]], [[368, 505], [249.9, 604.7], [264, 620], [264, 700], [368, 700]]]) {
          poly(c, pts); g = c.createLinearGradient(0, 505, 0, 700); g.addColorStop(0, '#3a5583'); g.addColorStop(.15, '#22365a'); g.addColorStop(1, '#0d1628');
          c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(170,205,250,.35)'; c.lineWidth = 1; c.stroke();
        }
        c.fillStyle = 'rgba(170,205,250,.4)'; c.font = '700 10px Arial,sans-serif'; c.fillText('Z ◀', 48, 660); c.fillText('▶ /', 330, 660);
        // chrome rails with neon underglow
        const path = new Path2D();
        for (const w of walls) { if (['drop', 'gate', 'sling'].includes(w.tag)) continue; path.moveTo(w.x1, w.y1); path.lineTo(w.x2, w.y2); }
        c.lineCap = 'round'; c.lineJoin = 'round';
        c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 6 * K; c.shadowOffsetX = 3 * K; c.shadowOffsetY = 5 * K; c.strokeStyle = '#08101e'; c.lineWidth = 7; c.stroke(path); c.restore();
        c.save(); c.shadowColor = '#2de2ff'; c.shadowBlur = 12 * K; c.strokeStyle = '#2b6d9e'; c.lineWidth = 6; c.stroke(path); c.restore();
        g = c.createLinearGradient(0, 0, TW, TH); g.addColorStop(0, '#dcecff'); g.addColorStop(.5, '#7fa2cf'); g.addColorStop(1, '#b5d1f2');
        c.strokeStyle = g; c.lineWidth = 4; c.stroke(path);
        c.save(); c.translate(-.7, -.9); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.1; c.stroke(path); c.restore();
      }
      function buildGlass() {
        let c; [gl, c] = blank();
        let g = c.createLinearGradient(0, 0, TW, TH * .7);
        [[0, 0], [.26, 0], [.32, .1], [.4, .035], [.47, 0], [.6, 0], [.64, .06], [.68, 0], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`));
        c.fillStyle = g; c.fillRect(0, 0, TW, TH);
        g = c.createLinearGradient(0, 0, 0, 90); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, TW, 90);
        g = c.createRadialGradient(200, 360, 200, 200, 360, 500); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g; c.fillRect(0, 0, TW, TH);
      }
      function capsule(c, f) {
        const cs = Math.cos(f.a), sn = Math.sin(f.a), dx = f.sg * cs, dy = sn, tx = f.x + dx * FLL, ty = f.y + dy * FLL, px = -dy, py = dx;
        c.beginPath(); c.moveTo(f.x + px * 9, f.y + py * 9); c.lineTo(tx + px * 5, ty + py * 5);
        c.arc(tx, ty, 5, Math.atan2(py, px), Math.atan2(-py, -px), true);
        c.lineTo(f.x - px * 9, f.y - py * 9); c.arc(f.x, f.y, 9, Math.atan2(-py, -px), Math.atan2(py, px), true); c.closePath();
      }
      const shadow = (c, x, y, rx, ry, a = .45) => { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = `rgba(0,0,0,${a})`; c.fill(); };
      const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(rgb, a)); g.addColorStop(1, rgba(rgb, 0)); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
      const chrome = (c, x, y, r) => { const g = c.createRadialGradient(x - r * .4, y - r * .4, 0, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#a9b8cf'); g.addColorStop(1, '#2c3650'); c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill(); };
      function draw() {
        const c = ctx;
        c.setTransform(1, 0, 0, 1, 0, 0); if (bg) c.drawImage(bg, 0, 0); c.setTransform(K, 0, 0, K, 0, 0);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        // lit inserts + pulsing inlane arrows
        c.globalCompositeOperation = 'lighter';
        const pulse = .5 + .5 * Math.sin(t * 4);
        for (const [x, y, d] of arrows) { glow(c, x + 2 * d, y + 7, 22, [255, 190, 40], .25 + .3 * pulse); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 * d, y + 13); c.lineTo(x + 4 * d, y + 13); c.lineTo(x - 10 * d, y); c.closePath(); c.fillStyle = `rgba(255,200,60,${.35 + .5 * pulse})`; c.fill(); }
        for (const n of inserts) if (n.on()) {
          glow(c, n.x, n.y, n.r * 3.2, n.rgb, .55);
          const g = c.createRadialGradient(n.x - n.r * .3, n.y - n.r * .35, 0, n.x, n.y, n.r); g.addColorStop(0, '#fff'); g.addColorStop(.45, rgba(n.rgb, 1)); g.addColorStop(1, rgba(n.rgb.map(v => v * .6 | 0), 1));
          c.beginPath(); c.arc(n.x, n.y, n.r, 0, 7); c.fillStyle = g; c.fill();
        }
        c.globalCompositeOperation = 'source-over';
        for (const n of inserts) if (n.txt && n.on()) { c.fillStyle = '#3a1640'; c.font = `700 ${n.txt.length > 1 ? 7 : 8}px Arial,sans-serif`; c.fillText(n.txt, n.x, n.y + .5); }
        // slingshots: frosted plastic, lamp inside, white rubber on the kicker edge
        for (const s of slings) {
          const [A, B, C] = s.pts, f = s.w.f, cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
          c.save(); c.translate(3, 5); poly(c, s.pts); c.fillStyle = 'rgba(0,0,0,.4)'; c.fill(); c.restore();
          poly(c, s.pts); let g = c.createLinearGradient(B[0], B[1], (A[0] + C[0]) / 2, (A[1] + C[1]) / 2); g.addColorStop(0, 'rgba(70,95,150,.95)'); g.addColorStop(1, 'rgba(190,215,250,.9)');
          c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(20,30,60,.9)'; c.lineWidth = 1.5; c.stroke();
          poly(c, s.pts.map(p => [cx + (p[0] - cx) * .5, cy + (p[1] - cy) * .5])); c.fillStyle = `rgba(255,${90 + 120 * f | 0},210,${.45 + .55 * f})`; c.fill();
          if (f > .05) { c.globalCompositeOperation = 'lighter'; glow(c, cx, cy, 40, [255, 80, 200], .6 * f); c.globalCompositeOperation = 'source-over'; }
          c.lineCap = 'round'; c.beginPath(); c.moveTo(C[0], C[1]); c.lineTo(A[0], A[1]);
          c.strokeStyle = '#141414'; c.lineWidth = 5.5; c.stroke(); c.strokeStyle = f > .1 ? '#ffd1f0' : '#f1f1f1'; c.lineWidth = 3.5; c.stroke();
          for (const p of s.pts) chrome(c, p[0], p[1], 3.4);
        }
        // drop targets: standing blocks that fall into slots
        for (const d of drops) {
          const x = d.x1, w = d.x2 - d.x1;
          if (d.on) {
            c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(x + 3, d.y1 + 1, w, 7);
            let g = c.createLinearGradient(0, d.y1 - 3, 0, d.y1 + 5); g.addColorStop(0, '#ffd889'); g.addColorStop(.5, '#ff9a1f'); g.addColorStop(1, '#b85a00');
            c.fillStyle = g; c.fillRect(x, d.y1 - 3, w, 8); c.fillStyle = '#fff1cf'; c.fillRect(x, d.y1 - 7, w, 4);
            c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(x + 2, d.y1 - 2, w - 4, 1.4);
          } else { c.fillStyle = '#03050c'; c.fillRect(x, d.y1 - 1, w, 3); c.strokeStyle = 'rgba(160,190,230,.45)'; c.lineWidth = .8; c.strokeRect(x, d.y1 - 1, w, 3); }
        }
        // saucer swirl
        c.save(); c.translate(sau.x, sau.y); c.rotate(t * 3); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = b.st === 'held' ? '#ffcf3f' : 'rgba(140,110,255,.9)'; c.lineWidth = 2;
        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, 10, i * 2.1, i * 2.1 + 1.2); c.stroke(); }
        c.restore();
        // pop bumpers: metal skirt, coloured body, white cap, specular highlight
        for (const k of bumpers) {
          const { x, y, r } = k, f = k.f;
          shadow(c, x + 4, y + 7, r + 3, r + 1);
          let g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#e9f2ff'); g.addColorStop(.5, '#7184aa'); g.addColorStop(1, '#202b45');
          c.beginPath(); c.arc(x, y, r + 3, 0, 7); c.fillStyle = g; c.fill();
          g = c.createRadialGradient(x - r * .3, y - r * .3, 1, x, y, r); g.addColorStop(0, f > .1 ? '#ffe2f6' : '#ff8fd6'); g.addColorStop(.7, f > .1 ? '#ff5fc8' : '#c3127c'); g.addColorStop(1, '#5e0638');
          c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = g; c.fill();
          g = c.createRadialGradient(x - 3, y - 5, 1, x, y - 2, r * .72); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#e6eefa'); g.addColorStop(1, '#9fb0cc');
          c.beginPath(); c.arc(x, y - 2, r * .7, 0, 7); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(40,50,80,.5)'; c.lineWidth = 1; c.stroke();
          c.save(); c.translate(x, y - 2); c.rotate(t * .6); c.beginPath();
          for (let i = 0; i < 10; i++) { const a = i * PI / 5, rr2 = i % 2 ? 3.2 : 7.5; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
          c.closePath(); c.fillStyle = f > .1 ? '#ff4fc3' : '#2fb8ff'; c.fill(); c.restore();
          c.beginPath(); c.ellipse(x - r * .32, y - r * .48, r * .32, r * .17, -.6, 0, 7); c.fillStyle = 'rgba(255,255,255,.85)'; c.fill();
          if (f > .02) { c.globalCompositeOperation = 'lighter'; glow(c, x, y, r * 2.6, [255, 90, 210], .7 * f); c.beginPath(); c.arc(x, y, r + 3 + 6 * (1 - f), 0, 7); c.strokeStyle = `rgba(150,240,255,${f})`; c.lineWidth = 2; c.stroke(); c.globalCompositeOperation = 'source-over'; }
        }
        // one-way gate
        if (gate.on) { c.strokeStyle = '#d8e6f8'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(gate.x1, gate.y1); c.lineTo(gate.x2, gate.y2); c.stroke(); chrome(c, gate.x1, gate.y1, 2.5); }
        // flippers: white plastic, red rubber, chrome pivot
        for (const f of FL) {
          c.save(); c.translate(3, 6); capsule(c, f); c.fillStyle = 'rgba(0,0,0,.42)'; c.fill(); c.restore();
          capsule(c, f); const g = c.createLinearGradient(f.x, f.y - 12, f.x, f.y + 14); g.addColorStop(0, '#ffffff'); g.addColorStop(.55, '#dce7f5'); g.addColorStop(1, '#93a8c6');
          c.fillStyle = g; c.fill(); c.strokeStyle = '#c8102e'; c.lineWidth = 2.6; c.stroke();
          const cs = Math.cos(f.a), sn = Math.sin(f.a), dx = f.sg * cs, dy = sn;
          c.beginPath(); c.moveTo(f.x + dx * 6 + dy * 4, f.y + dy * 6 - dx * 4); c.lineTo(f.x + dx * (FLL - 6) + dy * 2.5, f.y + dy * (FLL - 6) - dx * 2.5);
          c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.6; c.lineCap = 'round'; c.stroke();
          chrome(c, f.x, f.y, 3.8);
        }
        // plunger: chrome rod, spring and glossy knob
        const py = PLY + (b.st === 'ready' ? charge * 24 : 0);
        c.strokeStyle = '#8ea2c2'; c.lineWidth = 1.4; c.beginPath();
        for (let y = py + 12; y < TH; y += 4.5) { c.moveTo(374, y); c.lineTo(389, y + 2.2); } c.stroke();
        let g = c.createLinearGradient(377, 0, 386, 0); g.addColorStop(0, '#4d5a72'); g.addColorStop(.45, '#f4f8ff'); g.addColorStop(1, '#69779a');
        c.fillStyle = g; c.fillRect(378, py + 9, 7, TH - py);
        rr(c, 372, py, 19, 11, 4); g = c.createLinearGradient(0, py, 0, py + 11); g.addColorStop(0, '#ffb3e6'); g.addColorStop(.5, '#e0258f'); g.addColorStop(1, '#8a0b52');
        c.fillStyle = g; c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(375, py + 2, 13, 2);
        if (b.st === 'ready' && charge > 0) {
          g = c.createLinearGradient(0, TH, 0, TH - 120); g.addColorStop(0, '#3dff8a'); g.addColorStop(.6, '#ffe23d'); g.addColorStop(1, '#ff3d3d');
          c.fillStyle = g; c.fillRect(395, TH - charge * 120, 4, charge * 120);
        }
        // sparks
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (const p of sparks) { c.strokeStyle = rgba(p.rgb, p.l); c.lineWidth = 1.6; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); c.stroke(); }
        // ball trail
        trail.forEach((p, i) => { c.beginPath(); c.arc(p[0], p[1], BR * (.5 + .5 * i / trail.length), 0, 7); c.fillStyle = `rgba(150,210,255,${.12 * i / trail.length})`; c.fill(); });
        c.globalCompositeOperation = 'source-over';
        // chrome ball
        if (b.st !== 'gone') {
          shadow(c, b.x + 3, b.y + 5.5, BR, BR * .8, .5);
          g = c.createRadialGradient(b.x - 2.5, b.y - 3, .5, b.x, b.y, BR);
          g.addColorStop(0, '#ffffff'); g.addColorStop(.3, '#e3eaf4'); g.addColorStop(.75, '#7f8ea8'); g.addColorStop(1, '#262f42');
          c.beginPath(); c.arc(b.x, b.y, BR, 0, 7); c.fillStyle = g; c.fill();
          c.save(); c.clip();
          g = c.createLinearGradient(0, b.y - BR, 0, b.y + BR); g.addColorStop(0, 'rgba(255,255,255,.25)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(.53, 'rgba(20,40,90,.45)'); g.addColorStop(1, 'rgba(60,140,255,.35)');
          c.fillStyle = g; c.fillRect(b.x - BR, b.y - BR, BR * 2, BR * 2); c.restore();
          c.beginPath(); c.arc(b.x - 2.8, b.y - 3.2, 1.9, 0, 7); c.fillStyle = '#fff'; c.fill();
          c.beginPath(); c.arc(b.x, b.y, BR, 0, 7); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = .7; c.stroke();
        }
        // score pop-ups
        c.font = '800 14px Arial,sans-serif'; c.lineJoin = 'round';
        for (const p of pops) { const y = p.y - (1 - p.t) * 30; c.globalAlpha = Math.max(0, p.t); c.strokeStyle = 'rgba(0,10,40,.85)'; c.lineWidth = 3; c.strokeText(p.s, p.x, y); c.fillStyle = '#ffe37a'; c.fillText(p.s, p.x, y); }
        c.globalAlpha = 1;
        // glass over the table
        c.setTransform(1, 0, 0, 1, 0, 0); if (gl) c.drawImage(gl, 0, 0); c.setTransform(K, 0, 0, K, 0, 0);
        // messages: Aero glass toast
        let m = paused ? '暫停中 — 按 P 繼續' : over ? `${msg}  分數 ${score}` : msgT > 0 || (b.st === 'ready' && !msgT) ? msg : '';
        if (b.st === 'ready' && !msgT && !paused) m = '按住空白鍵蓄力，放開發射';
        if (m) {
          c.font = '700 16px "Noto Sans TC",sans-serif'; const w = c.measureText(m).width + 32, x = 189 - w / 2, h = over ? 62 : 38;
          c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12 * K; c.shadowOffsetY = 4 * K;
          rr(c, x, 428, w, h, 9); g = c.createLinearGradient(0, 428, 0, 428 + h); g.addColorStop(0, 'rgba(70,115,175,.9)'); g.addColorStop(1, 'rgba(12,26,58,.92)'); c.fillStyle = g; c.fill(); c.restore();
          c.save(); rr(c, x, 428, w, h, 9); c.clip(); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x, 428, w, 17); c.restore();
          rr(c, x + .5, 428.5, w - 1, h - 1, 9); c.strokeStyle = 'rgba(190,225,255,.85)'; c.lineWidth = 1; c.stroke();
          c.fillStyle = '#fff'; c.shadowColor = '#5fd0ff'; c.shadowBlur = 6 * K; c.fillText(m, 189, 447); c.shadowBlur = 0;
          if (over) { c.font = '13px "Noto Sans TC",sans-serif'; c.fillStyle = '#c9dcf5'; c.fillText(`最高分 ${best} · 按發射鍵重新開始`, 189, 472); }
        }
      }
      let hudKey = '';
      function updHud() {
        const k = `${score}|${balls}|${mult}|${letters}`; if (k === hudKey) return; hudKey = k;
        hud.sc.textContent = score; hud.bl.textContent = '●'.repeat(Math.max(0, Math.min(balls, 9))) || '—'; hud.mu.textContent = '×' + mult;
        hud.w.forEach((e, i) => e.classList.toggle('on', i < letters));
        api.status([`最高分：${Math.max(best, score)}`, over ? '遊戲結束' : paused ? '暫停' : '']);
      }
      function frame(now) {
        raf = requestAnimationFrame(frame);
        const el = Math.min(.05, (now - last) / 1000); last = now;
        if (!paused) {
          t += el; acc += el;
          while (acc >= DT) { physics(DT); acc -= DT; }
          if (saveT > 0 && b.st === 'play') saveT -= el;
          if (msgT > 0) msgT = Math.max(0, msgT - el);
          bumpers.forEach(k => k.f = Math.max(0, k.f - el * 4)); slings.forEach(s => s.w.f = Math.max(0, s.w.f - el * 4));
          pops.forEach(p => p.t -= el * 1.2); pops = pops.filter(p => p.t > 0);
          if (dropReset > 0 && (dropReset -= el) <= 0) { if (Math.abs(b.y - 400) < 20 && b.x > 140 && b.x < 238) dropReset = .3; else drops.forEach(d => d.on = true); }
          for (const p of sparks) { p.x += p.vx * el; p.y += p.vy * el; p.vy += 400 * el; p.l -= el * 2.4; }
          for (let i = sparks.length; i--;) if (sparks[i].l <= 0) sparks.splice(i, 1);
          if (b.st === 'play') { trail.push([b.x, b.y]); if (trail.length > 7) trail.shift(); } else trail.length = 0;
          if (laneReset > 0 && (laneReset -= el) <= 0) lanes.forEach(l => l.lit = false);
        }
        draw(); updHud();
      }

      // ---- input ----
      const flip = (i, on) => {
        if (FL[i].on === on) return; FL[i].on = on;
        if (on && !paused) {
          R.sfx(130, .05, 'square', .04);
          const lit = lanes.map(l => l.lit); if (i === 0) lit.push(lit.shift()); else lit.unshift(lit.pop()); lanes.forEach((l, j) => l.lit = lit[j]);
        }
      };
      const plunge = on => {
        if (on) { if (over) { restart(); return; } if (b.st === 'ready') holding = true; }
        else if (holding) { holding = false; launch(); }
      };
      const kind = e => (e.key === 'z' || e.key === 'Z' || e.key === 'ArrowLeft' || e.code === 'ShiftLeft') ? 'l' : (e.key === '/' || e.key === 'm' || e.key === 'M' || e.key === 'ArrowRight' || e.code === 'ShiftRight') ? 'r' : (e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') ? 'p' : null;
      const kd = e => {
        if (document.querySelector('.veil') || host.closest('.win')?.hidden) return;
        if (e.key === 'p' || e.key === 'P') { paused = !paused; hudKey = ''; return; }
        const k = kind(e); if (!k) return; e.preventDefault(); if (e.repeat) return;
        if (k === 'l') flip(0, true); else if (k === 'r') flip(1, true); else plunge(true);
      };
      const ku = e => { const k = kind(e); if (!k) return; e.preventDefault(); if (k === 'l') flip(0, false); else if (k === 'r') flip(1, false); else plunge(false); };
      addEventListener('keydown', kd); addEventListener('keyup', ku);
      const pad = root.querySelector('.pb-pad'), held = new Map();
      const act = (k, on) => { if (k === 'l') flip(0, on); else if (k === 'r') flip(1, on); else plunge(on); };
      pad.addEventListener('pointerdown', e => { const bt = e.target.closest('button'); if (!bt) return; e.preventDefault(); try { bt.setPointerCapture(e.pointerId); } catch (_) { } bt.classList.add('on'); held.set(e.pointerId, bt.dataset.b); act(bt.dataset.b, true); });
      const padUp = e => { const k = held.get(e.pointerId); if (!k) return; held.delete(e.pointerId); pad.querySelector(`[data-b=${k}]`).classList.remove('on'); act(k, false); };
      pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
      cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { } const r = cv.getBoundingClientRect(), k = (e.clientX - r.left) < r.width / 2 ? 'l' : 'r'; held.set(e.pointerId, k); act(k, true); });
      const cvUp = e => { const k = held.get(e.pointerId); if (!k) return; held.delete(e.pointerId); act(k, false); };
      cv.addEventListener('pointerup', cvUp); cv.addEventListener('pointercancel', cvUp);
      cv.addEventListener('contextmenu', e => e.preventDefault());

      const help = () => api.dialog({
        title: '霓虹彗星玩法', html: `<ul>
<li>按住空白鍵（手機按「發射」）蓄力，放開把球射上去。發射後 7 秒內掉球會免費重來。</li>
<li>左擋板：Z 或 ←；右擋板：/ 或 →。按擋板也會讓上方三個燈號輪轉。</li>
<li>點亮上方三條通道：倍率 +1（最多 ×5）。</li>
<li>射倒中間三個橘色標靶：點亮 COMET 的一個字母；五個字母全亮送一顆額外球。</li>
<li>球掉進右側「黑洞」：+2500 分，然後彈回場上。</li>
<li>P 暫停。</li></ul>`
      });
      api.setMenu([
        { label: '遊戲', items: [{ label: '新遊戲', key: 'F2', act: restart }, { label: '暫停／繼續', act: () => { paused = !paused; hudKey = ''; } }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);
      const ro = new ResizeObserver(fitCanvas); ro.observe(stage);
      fitCanvas(); restart(); raf = requestAnimationFrame(frame);
      return { unmount() { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); } };
    }
  };
})();
