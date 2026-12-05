// Shared helpers: card faces, sound, storage, small utilities
(() => {
  const R = window.Retro = {};
  window.Games = window.Games || {};

  // Suit shapes in a 0..100 box: spade, heart, diamond, club
  R.SUIT = [
    'M50 4C30 28 6 42 6 62C6 76 17 84 28 84C37 84 44 80 47 74C46 84 42 92 34 96L66 96C58 92 54 84 53 74C56 80 63 84 72 84C83 84 94 76 94 62C94 42 70 28 50 4Z',
    'M50 90C20 66 4 49 4 31C4 15 16 5 29 5C39 5 46 11 50 19C54 11 61 5 71 5C84 5 96 15 96 31C96 49 80 66 50 90Z',
    'M50 3L86 50L50 97L14 50Z',
    'M30 28a20 20 0 1 0 40 0a20 20 0 1 0-40 0M7 60a20 20 0 1 0 40 0a20 20 0 1 0-40 0M53 60a20 20 0 1 0 40 0a20 20 0 1 0-40 0M38 54a12 12 0 1 0 24 0a12 12 0 1 0-24 0M47 50L43 74Q41 88 32 96L68 96Q59 88 57 74L53 50Z'
  ];
  R.SUIT_NAME = ['黑桃', '紅心', '方塊', '梅花'];
  R.RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  R.isRed = s => s === 1 || s === 2;
  R.svg = s => `<svg viewBox="0 0 100 100"><path d="${R.SUIT[s]}"/></svg>`;

  const A = .5, L = .2, Rt = .8;
  const PIPS = {
    2: [[A, .12], [A, .88]],
    3: [[A, .12], [A, .5], [A, .88]],
    4: [[L, .12], [Rt, .12], [L, .88], [Rt, .88]],
    5: [[L, .12], [Rt, .12], [A, .5], [L, .88], [Rt, .88]],
    6: [[L, .12], [Rt, .12], [L, .5], [Rt, .5], [L, .88], [Rt, .88]],
    7: [[L, .12], [Rt, .12], [A, .31], [L, .5], [Rt, .5], [L, .88], [Rt, .88]],
    8: [[L, .12], [Rt, .12], [A, .31], [L, .5], [Rt, .5], [A, .69], [L, .88], [Rt, .88]],
    9: [[L, .12], [Rt, .12], [L, .37], [Rt, .37], [A, .5], [L, .63], [Rt, .63], [L, .88], [Rt, .88]],
    10: [[L, .12], [Rt, .12], [A, .25], [L, .37], [Rt, .37], [L, .63], [Rt, .63], [A, .75], [L, .88], [Rt, .88]]
  };
  // original court-card art: headwear, letter and suit, mirrored top and bottom like a real card
  const HEAD = {
    13: '<path d="M17 24L15 9l8 6 7-10 7 10 8-6-2 15z" fill="#f0c23e" stroke="#7a5200" stroke-width="1" stroke-linejoin="round"/><circle cx="15" cy="9" r="2" fill="#ffe07a" stroke="#7a5200" stroke-width=".8"/><circle cx="30" cy="5" r="2.2" fill="#ffe07a" stroke="#7a5200" stroke-width=".8"/><circle cx="45" cy="9" r="2" fill="#ffe07a" stroke="#7a5200" stroke-width=".8"/><rect x="16" y="22" width="28" height="5" rx="1" fill="#f0c23e" stroke="#7a5200" stroke-width="1"/><circle cx="30" cy="24.5" r="1.7" fill="var(--acc)"/><circle cx="22" cy="24.5" r="1.1" fill="var(--acc)"/><circle cx="38" cy="24.5" r="1.1" fill="var(--acc)"/>',
    12: '<path d="M17 24Q16 10 30 9Q44 10 43 24z" fill="#f0c23e" stroke="#7a5200" stroke-width="1"/><path d="M22 23Q22 14 30 12Q38 14 38 23M30 12V23" fill="none" stroke="#7a5200" stroke-width=".8"/><circle cx="30" cy="6.5" r="2.4" fill="#fff" stroke="#7a5200" stroke-width=".8"/><circle cx="19" cy="13" r="1.4" fill="#fff" stroke="#7a5200" stroke-width=".6"/><circle cx="41" cy="13" r="1.4" fill="#fff" stroke="#7a5200" stroke-width=".6"/><rect x="16" y="22" width="28" height="5" rx="2.5" fill="var(--acc)" stroke="#7a5200" stroke-width=".8"/>',
    11: '<path d="M39 17Q47 7 54 3Q50 12 42 19z" fill="currentColor" opacity=".85"/><ellipse cx="28" cy="18" rx="13" ry="7" fill="var(--acc)" stroke="#1d2a44" stroke-width="1"/><rect x="16" y="21" width="27" height="5" rx="2" fill="#f0c23e" stroke="#7a5200" stroke-width=".9"/><circle cx="28" cy="12" r="1.6" fill="#f0c23e"/>'
  };
  function court(s, r) {
    const red = R.isRed(s), acc = red ? '#2a56b8' : '#c8102e', suit = d => `<path d="${R.SUIT[s]}" transform="translate(${d} 33) scale(.1)"/>`;
    const half = `${HEAD[r]}<text x="30" y="47" text-anchor="middle" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="17" fill="currentColor">${R.RANK[r]}</text>${suit(7)}${suit(43)}`;
    return `<svg viewBox="0 0 60 104" style="--acc:${acc}"><rect x="1" y="1" width="58" height="102" rx="3" fill="#fdf6e3" stroke="currentColor" stroke-width="1.4"/><rect x="4" y="4" width="52" height="96" rx="2" fill="none" stroke="#d9b45e" stroke-width="1"/><path d="M4 52H56" stroke="currentColor" stroke-width=".8" opacity=".35"/>${half}<g transform="rotate(180 30 52)">${half}</g></svg>`;
  }
  // r: 1 (A) .. 13 (K)
  R.face = (s, r) => {
    const sv = R.svg(s), rk = R.RANK[r];
    let mid;
    if (r === 1) mid = `<div class="c-ace">${sv}</div>`;
    else if (r > 10) mid = `<div class="c-pic">${court(s, r)}</div>`;
    else mid = PIPS[r].map(([x, y]) => `<i style="left:${x * 100}%;top:${y * 100}%"${y > .5 ? ' class="f"' : ''}>${sv}</i>`).join('');
    return `<div class="c-cor"><b>${rk}</b>${sv}</div><div class="c-mid">${mid}</div><div class="c-cor c-br"><b>${rk}</b>${sv}</div>`;
  };

  const P2 = R.SUIT.map(d => new Path2D(d));
  R.drawCard = (c, s, r, x, y, w) => {
    const h = w * 1.4;
    c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 1;
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, w * .07); else c.rect(x, y, w, h);
    c.fill(); c.stroke();
    c.fillStyle = R.isRed(s) ? '#c8102e' : '#141414';
    c.font = `700 ${w * .22}px Georgia,serif`; c.textBaseline = 'top'; c.textAlign = 'left';
    c.fillText(R.RANK[r], x + w * .07, y + w * .07);
    c.save(); c.translate(x + w * .28, y + h * .34); c.scale(w * .44 / 100, w * .44 / 100); c.fill(P2[s]); c.restore();
  };

  R.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  R.led = (n, d = 3) => { n = Math.max(-99, Math.min(10 ** d - 1, Math.round(n))); return n < 0 ? '-' + String(-n).padStart(d - 1, '0') : String(n).padStart(d, '0'); };
  R.fmt = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  R.css = t => { const s = document.createElement('style'); s.textContent = t; document.head.appendChild(s); };

  R.store = {
    get(k, d) { try { const v = localStorage.getItem('retro.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('retro.' + k, JSON.stringify(v)); } catch (e) { } }
  };

  // Tiny synth
  let ac = null;
  R.muted = R.store.get('muted', false);
  R.audio = () => {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
    if (ac.state === 'suspended') ac.resume().catch(() => { });
    return ac;
  };
  R.sfx = (f = 440, d = .08, type = 'square', v = .05, f2) => {
    if (R.muted || !ac || ac.state !== 'running') return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  };
  R.tune = (notes, step = .09, type = 'square', v = .04) => notes.forEach((f, i) => setTimeout(() => R.sfx(f, step * 1.6, type, v), i * step * 1000));
  addEventListener('pointerdown', R.audio, true);
  addEventListener('keydown', R.audio, true);
})();
