// Mahjong solitaire: match free pairs of tiles until the board is clear
(() => {
  const R = Retro;
  R.css(`
.mj{position:absolute;inset:0;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,rgba(255,255,230,.16),transparent 60%),radial-gradient(ellipse at 50% 40%,#2c7a74,#175450 55%,#0a2c2c);--tw:48px;--th:64px;--d:5px}
.mj::before{content:"";position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44'%3E%3Cg fill='none' stroke='%23ffffff' stroke-opacity='.05' stroke-width='1.2'%3E%3Cpath d='M22 4 40 22 22 40 4 22z'/%3E%3Ccircle cx='22' cy='22' r='5'/%3E%3Cpath d='M0 0h6M38 0h6M0 44h6M38 44h6'/%3E%3C/g%3E%3C/svg%3E"),repeating-linear-gradient(45deg,rgba(255,255,255,.02) 0 1px,transparent 1px 4px);pointer-events:none}
.mj::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.45));pointer-events:none;z-index:0}
.mj-b{z-index:1}
@keyframes mjGlow{50%{filter:drop-shadow(0 0 9px rgba(90,190,255,.95)) brightness(1.04)}}
.mj-b{position:absolute;inset:0}
.mj-t{position:absolute;left:0;top:0;width:var(--tw);height:var(--th);border-radius:calc(var(--tw)*.11);background:linear-gradient(150deg,#ffffff,#f6f2e6 55%,#e6dec8);border:1px solid #8f8266;cursor:pointer;
  box-shadow:calc(var(--d)*-.33) calc(var(--d)*.33) 0 #e2d8bb,calc(var(--d)*-.66) calc(var(--d)*.66) 0 #cdbf96,calc(var(--d)*-1) var(--d) 0 #a89770,calc(var(--d)*-1) var(--d) 0 1px #6f6146,calc(var(--d)*-1.6) calc(var(--d)*1.9) calc(var(--d)*1.6) rgba(0,0,0,.4);transition:opacity .22s,transform .22s,filter .12s}
.mj-t svg{position:absolute;inset:4% 6%;width:88%;height:92%;display:block;pointer-events:none}
.mj-t::after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(160deg,rgba(255,255,255,.6),rgba(255,255,255,0) 40%);pointer-events:none}
.mj-t::before{content:"";position:absolute;inset:0;border-radius:inherit;background:rgba(20,40,70,var(--sh,0));pointer-events:none;z-index:1}
.mj-t.free:hover{filter:brightness(1.06)}
.mj-t.sel{background:linear-gradient(150deg,#e9f6ff,#bfe2ff 55%,#93c9f5);border-color:#2b6fb3;outline:2px solid #4fb0ff;outline-offset:1px;filter:drop-shadow(0 0 5px rgba(90,190,255,.7));animation:mjGlow 1.1s ease-in-out infinite}
.mj-t.hint{background:linear-gradient(150deg,#fffbe2,#ffeaa0 55%,#f5d56a);outline:2px solid #ffc52e;outline-offset:1px}
.mj-t.gone{opacity:0;transform:scale(1.25);pointer-events:none}
.mj-t.nope{animation:mjnope .25s}
@keyframes mjnope{25%{margin-left:-3px}75%{margin-left:3px}}
.mj.dimlock .mj-t:not(.free){filter:brightness(.8) saturate(.8)}
.mj-fx{position:absolute;inset:0;pointer-events:none;z-index:99999}
`);

  // ---- faces ----
  const NUM = '一二三四五六七八九';
  const ink = '#1d2a6b', red = '#c8102e', grn = '#13804a', blu = '#1d5fb3';
  const T = (x, y, s, c, ch, w = 700) => `<text x="${x}" y="${y}" font-size="${s}" fill="${c}" font-weight="${w}" text-anchor="middle" dominant-baseline="central" font-family="'Noto Sans TC',sans-serif">${ch}</text>`;
  const DOTS = {
    1: [[30, 40, 17]], 2: [[30, 21, 11], [30, 59, 11]], 3: [[14, 15, 9], [30, 40, 9], [46, 65, 9]],
    4: [[17, 22, 10], [43, 22, 10], [17, 58, 10], [43, 58, 10]], 5: [[16, 18, 9], [44, 18, 9], [30, 40, 9], [16, 62, 9], [44, 62, 9]],
    6: [[18, 15, 8.5], [42, 15, 8.5], [18, 40, 8.5], [42, 40, 8.5], [18, 65, 8.5], [42, 65, 8.5]],
    7: [[13, 11, 7], [30, 19, 7], [47, 27, 7], [18, 48, 7.5], [42, 48, 7.5], [18, 68, 7.5], [42, 68, 7.5]],
    8: [[18, 11, 7.5], [42, 11, 7.5], [18, 30, 7.5], [42, 30, 7.5], [18, 50, 7.5], [42, 50, 7.5], [18, 69, 7.5], [42, 69, 7.5]],
    9: [[13, 15, 8], [30, 15, 8], [47, 15, 8], [13, 40, 8], [30, 40, 8], [47, 40, 8], [13, 65, 8], [30, 65, 8], [47, 65, 8]]
  };
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y}" r="${r * .72}" fill="none" stroke="#fff" stroke-width="${r * .16}"/><circle cx="${x}" cy="${y}" r="${r * .28}" fill="#fff"/>`;
  const dotCol = (n, i) => n === 1 ? red : [blu, grn, red][(i + (n === 7 ? 0 : 1)) % 3];
  const STICKS = {
    2: [[30, 21], [30, 59]], 3: [[30, 21], [18, 59], [42, 59]], 4: [[18, 21], [42, 21], [18, 59], [42, 59]],
    5: [[16, 21], [44, 21], [30, 40, 1], [16, 59], [44, 59]], 6: [[14, 21], [30, 21], [46, 21], [14, 59], [30, 59], [46, 59]],
    7: [[30, 13, 1], [14, 44], [30, 44], [46, 44], [14, 68], [30, 68], [46, 68]],
    8: [[12, 21], [24, 21], [36, 21], [48, 21], [12, 59], [24, 59], [36, 59], [48, 59]],
    9: [[14, 14], [30, 14, 1], [46, 14], [14, 40], [30, 40, 1], [46, 40], [14, 66], [30, 66, 1], [46, 66]]
  };
  const stick = (x, y, h, c) => `<rect x="${x - 3.6}" y="${y - h / 2}" width="7.2" height="${h}" rx="3.2" fill="${c}"/><rect x="${x - 1.2}" y="${y - h / 2 + 2}" width="1.6" height="${h - 4}" rx=".8" fill="rgba(255,255,255,.5)"/><rect x="${x - 4.2}" y="${y - .9}" width="8.4" height="1.8" rx=".9" fill="${c}" opacity=".7"/>`;
  function face(id) {
    const k = id[0], n = +id.slice(1);
    if (k === 'm') return T(30, 24, 26, ink, NUM[n - 1]) + T(30, 60, 28, red, '萬');
    if (k === 'p') return DOTS[n].map(([x, y, r], i) => dot(x, y, r, dotCol(n, i))).join('');
    if (k === 's') {
      if (n === 1) return `<path d="M30 74V24" stroke="${grn}" stroke-width="5" stroke-linecap="round"/><path d="M30 46Q14 40 10 24Q24 28 30 40M30 38Q46 30 50 14Q36 20 30 32" fill="${grn}"/><path d="M30 60Q18 58 14 48Q26 50 30 56" fill="#2aa866"/><circle cx="30" cy="16" r="6" fill="${red}"/><circle cx="30" cy="16" r="2.4" fill="#fff"/>`;
      const h = n >= 7 ? 20 : 30;
      return STICKS[n].map(([x, y, r]) => stick(x, y, h, r ? red : n === 8 && x > 30 ? blu : grn)).join('');
    }
    if (k === 'w') return T(30, 42, 42, ink, '東南西北'[n - 1]);
    if (k === 'd') return n === 3 ? `<rect x="9" y="12" width="42" height="56" rx="4" fill="none" stroke="${blu}" stroke-width="4"/><rect x="16" y="19" width="28" height="42" rx="2" fill="none" stroke="${blu}" stroke-width="2"/>` : T(30, 42, 44, n === 1 ? red : grn, n === 1 ? '中' : '發');
    if (k === 'f') { const c = ['#c2185b', '#7b3fb5', '#13804a', '#c77700'][n - 1]; return `<g fill="${c}" opacity=".85">${[0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 - 1.57; return `<circle cx="${30 + Math.cos(a) * 7}" cy="${18 + Math.sin(a) * 7}" r="5"/>`; }).join('')}</g><circle cx="30" cy="18" r="3.5" fill="#ffd24a"/>` + T(30, 56, 30, c, '梅蘭竹菊'[n - 1]); }
    if (k === 'q') { const c = ['#13804a', '#c8102e', '#c77700', '#1d5fb3'][n - 1]; return `<circle cx="30" cy="18" r="7" fill="#ffb300"/><g stroke="#ffb300" stroke-width="2.4" stroke-linecap="round">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * .785; return `<path d="M${30 + Math.cos(a) * 10} ${18 + Math.sin(a) * 10}L${30 + Math.cos(a) * 13} ${18 + Math.sin(a) * 13}"/>`; }).join('')}</g>` + T(30, 56, 30, c, '春夏秋冬'[n - 1]); }
    return '';
  }
  const FACES = {};
  const svgOf = id => FACES[id] || (FACES[id] = `<svg viewBox="0 0 60 80">${face(id)}</svg>`);
  const key = id => id[0] === 'f' || id[0] === 'q' ? id[0] : id;
  const NAME = id => { const k = id[0], n = +id.slice(1); return k === 'm' ? NUM[n - 1] + '萬' : k === 'p' ? NUM[n - 1] + '筒' : k === 's' ? NUM[n - 1] + '條' : k === 'w' ? '東南西北'[n - 1] + '風' : k === 'd' ? ['紅中', '青發', '白板'][n - 1] : k === 'f' ? '花牌' : '季節牌'; };
  // all 72 matching pairs of a full 144-tile set
  function allPairs() {
    const p = [];
    for (const s of 'mps') for (let n = 1; n <= 9; n++) p.push([s + n, s + n], [s + n, s + n]);
    for (let n = 1; n <= 4; n++) p.push(['w' + n, 'w' + n], ['w' + n, 'w' + n]);
    for (let n = 1; n <= 3; n++) p.push(['d' + n, 'd' + n], ['d' + n, 'd' + n]);
    p.push(['f1', 'f2'], ['f3', 'f4'], ['q1', 'q2'], ['q3', 'q4']);
    return p;
  }

  // ---- layouts (half-tile units: a tile spans x..x+2, y..y+2) ----
  function build(parts) {
    const m = new Map();
    for (const [x0, y0, c, r, z] of parts) for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const x = x0 + 2 * i, y = y0 + 2 * j; m.set(`${x},${y},${z}`, { x, y, z }); }
    return [...m.values()];
  }
  const LAYOUTS = {
    pyramid: { name: '金字塔', pos: build([[0, 0, 10, 8, 0], [2, 2, 8, 6, 1], [6, 4, 4, 4, 2]]) },
    fortress: {
      name: '城堡', pos: build([[0, 0, 12, 8, 0], [2, 2, 10, 1, 1], [2, 12, 10, 1, 1], [2, 4, 1, 4, 1], [20, 4, 1, 4, 1], [10, 6, 2, 2, 1],
        [2, 2, 1, 1, 2], [20, 2, 1, 1, 2], [2, 12, 1, 1, 2], [20, 12, 1, 1, 2], [2, 2, 1, 1, 3], [20, 2, 1, 1, 3], [2, 12, 1, 1, 3], [20, 12, 1, 1, 3]])
    },
    cross: { name: '十字', pos: build([[0, 8, 14, 4, 0], [10, 0, 4, 12, 0], [2, 10, 12, 2, 1], [12, 2, 2, 10, 1], [10, 10, 4, 2, 2], [12, 10, 2, 2, 3]]) },
    bridge: {
      name: '雙橋', pos: build([[0, 0, 4, 8, 0], [20, 0, 4, 8, 0], [8, 2, 6, 2, 0], [8, 10, 6, 2, 0], [10, 6, 2, 2, 0],
        [1, 1, 3, 7, 1], [21, 1, 3, 7, 1], [12, 6, 2, 2, 1], [2, 5, 2, 1, 2], [22, 5, 2, 1, 2]])
    }
  };
  for (const L of Object.values(LAYOUTS)) { L.pos.length = Math.min(144, L.pos.length & ~1); }

  Games.mahjong = {
    title: '麻將', w: 980, h: 720,
    mount(host, api) {
      host.innerHTML = '<div class="mj"><div class="mj-b"></div></div>';
      const root = host.firstChild, board = root.firstChild;
      let lay = R.store.get('mj.layout', 'pyramid'); if (!LAYOUTS[lay]) lay = 'pyramid';
      let tiles = [], sel = null, hist = [], secs = 0, timer = 0, started = false, done = false, shuffles = 0, hintI = 0, hintT = 0, nmT = 0, counted = false;

      // ---- rules ----
      const live = () => tiles.filter(t => t.on);
      const over = (a, b) => Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
      function isFree(t, set) {
        let L = false, Rr = false;
        for (const o of set) {
          if (o === t) continue;
          if (o.z === t.z + 1 && over(o, t)) return false;
          if (o.z === t.z && Math.abs(o.y - t.y) < 2) { if (o.x === t.x - 2) L = true; else if (o.x === t.x + 2) Rr = true; }
        }
        return !(L && Rr);
      }
      const freeOf = set => set.filter(t => isFree(t, set));
      function pairsOf(set) {
        const g = {}, out = [];
        for (const t of freeOf(set)) (g[key(t.id)] ||= []).push(t);
        for (const k in g) { const a = g[k]; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) out.push([a[i], a[j]]); }
        return out;
      }
      // assign faces by playing the board backwards, so a solution always exists
      function assign(pos, pairs) {
        for (let tries = 0; tries < 400; tries++) {
          let rest = pos.slice(); const out = new Map(), pr = R.shuffle(pairs.slice()); let ok = true, k = 0;
          while (rest.length) {
            const fr = freeOf(rest); if (fr.length < 2) { ok = false; break; }
            // prefer high and central tiles first so the end of the game stays open
            fr.sort((a, b) => b.z - a.z || Math.random() - .5);
            const pickFrom = fr.slice(0, Math.max(2, Math.ceil(fr.length * .6)));
            const i = Math.random() * pickFrom.length | 0; let j = Math.random() * (pickFrom.length - 1) | 0; if (j >= i) j++;
            const a = pickFrom[i], b = pickFrom[j], p = pr[k++];
            out.set(a, p[0]); out.set(b, p[1]); rest = rest.filter(t => t !== a && t !== b);
          }
          if (ok) return out;
        }
        const out = new Map(), fl = R.shuffle(pairs.flat()); pos.forEach((p, i) => out.set(p, fl[i])); return out;
      }

      // ---- render ----
      let tw = 48, th = 64, d = 5, ox = 0, oy = 0, maxZ = 0;
      function measure() {
        const pos = LAYOUTS[lay].pos; let mx = 0, my = 0; maxZ = 0;
        for (const p of pos) { mx = Math.max(mx, p.x); my = Math.max(my, p.y); maxZ = Math.max(maxZ, p.z); }
        const W = root.clientWidth - 24, H = root.clientHeight - 24; if (W <= 0 || H <= 0) return;
        const a = (mx + 2) / 2 + .16 * (maxZ + 1.5), b = 1.32 * (my + 2) / 2 + .16 * (maxZ + 1.5);
        tw = Math.max(18, Math.min(68, W / a, H / b)); th = tw * 1.32; d = tw * .16;
        ox = (root.clientWidth - tw * a) / 2 + d * 1.5; oy = (root.clientHeight - tw * b) / 2 + d * (maxZ + .5);
        root.style.setProperty('--tw', tw + 'px'); root.style.setProperty('--th', th + 'px'); root.style.setProperty('--d', d + 'px');
        for (const t of tiles) place(t);
      }
      function place(t) { t.el.style.transform = `translate(${ox + t.x * tw / 2 + t.z * d}px,${oy + t.y * th / 2 - t.z * d}px)`; }
      function paint() {
        const L = live(), fr = new Set(freeOf(L));
        for (const t of tiles) { t.el.classList.toggle('free', fr.has(t)); t.el.classList.toggle('sel', t === sel); }
        stat();
      }
      function stat() {
        const L = live();
        api.status([`剩下 ${L.length} 張 · 可配對 ${pairsOf(L).length} 組`, `時間：${R.fmt(secs)}`, `${LAYOUTS[lay].name}${shuffles ? ` · 洗牌 ${shuffles} 次` : ''}`]);
      }

      function deal() {
        clearInterval(timer); started = false; done = false; secs = 0; sel = null; hist = []; shuffles = 0; counted = false;
        clearTimeout(nmT); const fxc = root.querySelector('.mj-fx'); fxc?._stop?.(); fxc?.remove();
        const pos = LAYOUTS[lay].pos.map(p => ({ ...p })), pairs = R.shuffle(allPairs()).slice(0, pos.length / 2);
        const f = assign(pos, pairs);
        board.innerHTML = ''; maxZ = Math.max(...pos.map(p => p.z));
        tiles = pos.map(p => ({ ...p, id: f.get(p), on: true }));
        tiles.sort((a, b) => a.z - b.z || b.x - a.x || a.y - b.y);
        for (const t of tiles) {
          const e = document.createElement('div'); e.className = 'mj-t'; e.innerHTML = svgOf(t.id); e.title = NAME(t.id);
          e.style.zIndex = t.z * 10000 + (100 - t.x) * 60 + t.y; e.style.setProperty('--sh', ((maxZ - t.z) * .07).toFixed(2)); e._t = t; t.el = e; board.appendChild(e);
        }
        measure(); paint();
      }
      const startT = () => {
        if (started || done) return; started = true; timer = setInterval(() => { secs++; stat(); }, 1000);
        if (!counted) { counted = true; const st = R.store.get('mj.stats', { played: 0, won: 0, best: {} }); st.played++; R.store.set('mj.stats', st); }
      };

      function clearHint() { clearTimeout(hintT); tiles.forEach(t => t.el.classList.remove('hint')); }
      function remove(a, b) {
        startT(); clearHint();
        a.on = b.on = false; sel = null; hist.push({ t: 'pair', a, b });
        a.el.classList.add('gone'); b.el.classList.add('gone');
        R.sfx(880, .07, 'triangle', .05); setTimeout(() => R.sfx(1320, .08, 'triangle', .04), 60);
        paint(); check();
      }
      function check() {
        const L = live();
        if (!L.length) return win();
        clearTimeout(nmT);
        if (!pairsOf(L).length) nmT = setTimeout(() => {
          if (done || pairsOf(live()).length) return;
          api.dialog({ title: '沒有可配對的牌', html: '<p>目前沒有可以配對的牌。要把剩下的牌重新洗一次、復原一步，還是開新局？</p>', buttons: [{ label: '洗牌', act: shuffle }, { label: '復原一步', act: undo }, { label: '新局', act: deal }] });
        }, 350);
      }
      function shuffle() {
        const L = live(); if (L.length < 2 || done) return;
        clearHint(); sel = null;
        const g = {}; for (const t of L) (g[key(t.id)] ||= []).push(t.id);
        const pairs = []; for (const k in g) { const a = g[k]; for (let i = 0; i + 1 < a.length; i += 2) pairs.push([a[i], a[i + 1]]); }
        const f = assign(L, pairs);
        hist.push({ t: 'shuf', prev: L.map(t => [t, t.id]) });
        for (const t of L) { t.id = f.get(t); t.el.innerHTML = svgOf(t.id); t.el.title = NAME(t.id); t.el.animate([{ transform: t.el.style.transform + ' rotateY(90deg)' }, { transform: t.el.style.transform }], { duration: 260 }); }
        shuffles++; R.sfx(500, .18, 'sawtooth', .03, 900); paint();
      }
      function undo() {
        const h = hist.pop(); if (!h || done) return;
        clearHint(); sel = null;
        if (h.t === 'pair') { for (const t of [h.a, h.b]) { t.on = true; t.el.classList.remove('gone'); } }
        else { for (const [t, id] of h.prev) { t.id = id; t.el.innerHTML = svgOf(id); t.el.title = NAME(id); } shuffles--; }
        R.sfx(300, .06, 'square', .03); paint();
      }
      function hint() {
        const ps = pairsOf(live()); clearHint();
        if (!ps.length) { check(); return; }
        const [a, b] = ps[hintI++ % ps.length]; a.el.classList.add('hint'); b.el.classList.add('hint');
        hintT = setTimeout(clearHint, 1800);
      }
      function win() {
        done = true; clearInterval(timer);
        const st = R.store.get('mj.stats', { played: 1, won: 0, best: {} }); st.won++; st.best ||= {};
        const rec = !st.best[lay] || secs < st.best[lay]; if (rec) st.best[lay] = secs; R.store.set('mj.stats', st);
        R.submit && R.submit('mahjong', lay, secs);
        R.tune([523, 659, 784, 1047, 784, 1047, 1319], .09);
        fireworks(() => api.dialog({ title: '恭喜清盤！', html: `<p>「${LAYOUTS[lay].name}」全部配對完成，用時 <b>${R.fmt(secs)}</b>${shuffles ? `，洗牌 ${shuffles} 次` : ''}。</p>${rec ? '<p>這是這個版面最快的一次！</p>' : ''}`, buttons: [{ label: '再玩一局', act: deal }, { label: '關閉' }] }));
      }
      function fireworks(then) {
        const c = document.createElement('canvas'); c.className = 'mj-fx'; root.appendChild(c);
        const W = c.width = root.clientWidth, H = c.height = root.clientHeight, x = c.getContext('2d'), ps = [];
        let n = 0, raf = 0, t0 = performance.now(), called = false;
        const boom = () => { const cx = W * (.2 + Math.random() * .6), cy = H * (.15 + Math.random() * .4), hue = Math.random() * 360; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, v = 60 + Math.random() * 180; ps.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, h: hue + Math.random() * 40 }); } R.sfx(200 + Math.random() * 200, .3, 'sine', .04, 60); };
        let last = t0;
        const step = now => {
          const dt = Math.min(.05, (now - last) / 1000); last = now;
          if (now - t0 > n * 420 && n < 7) { boom(); n++; }
          x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
          for (const p of ps) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.vx *= .985; p.l -= dt * .7; if (p.l > 0) { x.fillStyle = `hsla(${p.h},100%,65%,${p.l})`; x.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); } }
          if (now - t0 > 1600 && !called) { called = true; then(); }
          if (now - t0 < 4200) raf = requestAnimationFrame(step); else c.remove();
        };
        raf = requestAnimationFrame(step);
        c._stop = () => { called = true; cancelAnimationFrame(raf); };
      }

      board.addEventListener('click', e => {
        const el = e.target.closest('.mj-t'); if (!el || done) return;
        const t = el._t; if (!t.on) return;
        if (!isFree(t, live())) { el.classList.remove('nope'); void el.offsetWidth; el.classList.add('nope'); R.sfx(150, .08, 'square', .03); return; }
        if (sel === t) { sel = null; paint(); return; }
        if (sel && key(sel.id) === key(t.id)) { remove(sel, t); return; }
        sel = t; R.sfx(660, .04, 'square', .03); paint();
      });

      const setLay = l => { lay = l; R.store.set('mj.layout', l); deal(); };
      const stats = () => {
        const st = R.store.get('mj.stats', { played: 0, won: 0, best: {} }), b = st.best || {};
        api.dialog({
          title: '麻將紀錄', html: `<table><tr><th>項目</th><th>數值</th></tr><tr><td>玩過</td><td>${st.played}</td></tr><tr><td>清盤</td><td>${st.won}</td></tr><tr><td>勝率</td><td>${st.played ? Math.round(st.won / st.played * 100) : 0}%</td></tr>${Object.entries(LAYOUTS).map(([k, L]) => `<tr><td>最快：${L.name}</td><td>${b[k] ? R.fmt(b[k]) : '—'}</td></tr>`).join('')}</table>`,
          buttons: [{ label: '確定' }, { label: '清除紀錄', act: () => R.store.set('mj.stats', { played: 0, won: 0, best: {} }) }]
        });
      };
      const help = () => api.dialog({
        title: '麻將玩法', html: `<ul>
<li>點兩張相同的牌就能把它們一起拿掉，清空整個版面就過關。</li>
<li>只有「自由」的牌能點：上面沒有壓著別的牌，而且左邊或右邊至少一側是空的。</li>
<li>花牌（梅蘭竹菊）彼此可以互配，季節牌（春夏秋冬）也可以互配。</li>
<li>每局發牌都保證有解。卡住時可以洗牌，或按 Ctrl+Z 復原。</li>
<li>H：提示一組可配對的牌；S：洗牌；F2：新局。</li></ul>`
      });
      api.setMenu([
        { label: '遊戲', items: [{ label: '新局', key: 'F2', act: deal }, { label: '復原', key: 'Ctrl+Z', act: undo, disabled: () => !hist.length || done }, { label: '提示', key: 'H', act: hint }, { label: '洗牌', key: 'S', act: shuffle, disabled: () => done }, { sep: 1 }, ...Object.entries(LAYOUTS).map(([k, L]) => ({ label: `版面：${L.name}`, checked: () => lay === k, act: () => setLay(k) })), { sep: 1 }, { label: '紀錄', act: stats }] },
        { label: '說明', items: [{ label: '玩法', key: 'F1', act: help }] }
      ]);
      const ro = new ResizeObserver(() => measure()); ro.observe(root);
      deal();
      return { unmount() { clearInterval(timer); clearTimeout(hintT); clearTimeout(nmT); ro.disconnect(); root.querySelector('.mj-fx')?._stop?.(); } };
    }
  };
})();
