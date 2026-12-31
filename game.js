const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('vi-VN');
const BETS = [100, 200, 500, 1000, 2000, 5000], GIFT = 50000, SYMS = Object.keys(WEIGHT);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const pick = a => a[Math.random() * a.length | 0];

// ---- Trạng thái lưu lại ----
let st = { coins: GIFT, bet: 500, free: 0, freeWin: 0, snd: 0, turbo: false };
try { Object.assign(st, JSON.parse(localStorage.getItem('lauchimse'))); } catch {}
const hot = window.claude && window.claude.hot;
if (hot) { Object.assign(st, hot.data); if (hot.snapshot) hot.snapshot(() => st); }
const save = () => { try { localStorage.setItem('lauchimse', JSON.stringify(st)); } catch {} };
let shown = st.coins, busy = false, auto = false, skip = false;

// ---- Âm thanh: dựng sẵn khi rảnh, mở khoá ở lần chạm đầu ----
let snd = null;
const AC = window.AudioContext || window.webkitAudioContext, ac = AC && new AC();
const initSound = () => { if (ac && !snd) { snd = makeSound(ac, true); applySnd(); setInterval(() => ac.state === 'running' && !st.snd && snd.tick(), 100); } };
function applySnd() {
  $('snd').setAttribute('aria-label', 'Âm thanh: ' + ['có nhạc', 'chỉ tiếng', 'im lặng'][st.snd]);
  $('son').innerHTML = ['<path d="M9 18V6l10-2v12"/><ellipse cx="6.500" cy="18" rx="2.500" ry="2" fill="currentColor"/><ellipse cx="16.500" cy="16" rx="2.500" ry="2" fill="currentColor"/>', '<path d="M4 10v4h4l5 4V6L8 10Z" fill="currentColor"/><path d="M16.500 9a4 4 0 0 1 0 6"/>', '<path d="M4 10v4h4l5 4V6L8 10Z" fill="currentColor"/><path d="M16 9.500l5 5M21 9.500l-5 5"/>'][st.snd];
  if (snd) { snd.music.gain.value = st.snd ? 0 : .3; snd.sfx.gain.value = st.snd < 2 ? 1 : 0; }
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, () => { if (ac && ac.state !== 'running' && !document.hidden) { initSound(); ac.resume().catch(() => {}); } }, true);
document.addEventListener('visibilitychange', () => { if (ac && snd) document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
const sfx = (k, o) => snd && ac.state === 'running' && snd.play(k, o);
const tone = (...a) => snd && ac.state === 'running' && snd.tone(...a);
const run = (...a) => snd && ac.state === 'running' && snd.run(...a);

// ---- Đồng hồ hoạt cảnh ----
const jobs = new Set();
const tween = (ms, fn) => new Promise(done => jobs.add({ t: 0, ms, fn, done }));
const wait = ms => tween(ms, () => {});

// ---- Vẽ cột ----
const cv = $('reels'), g = cv.getContext('2d'), fx = $('fx'), f = fx.getContext('2d');
const RATIO = 1.04;
let cw = 0, ch = 0, dpr = 1, sprites = {}, smears = {};
const tile = s => ({ s, dy: 0, a: 1, k: 1, glow: 0 });
const cols = Array.from({ length: COLS }, (_, c) => ({ tiles: Array.from({ length: ROWS }, () => tile(draw(c))), strip: null, pos: 0, blur: 0, hot: 0 }));

function build() {
  if (!(window.CSS && CSS.supports('height', '100svh'))) document.documentElement.style.setProperty('--vh', innerHeight + 'px'); // iOS dưới 15.4
  const w = cv.clientWidth; if (!w) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  cw = w / COLS; ch = cw * RATIO;
  cv.width = Math.round(w * dpr); cv.height = Math.round(ch * ROWS * dpr);
  const W = Math.round(cw * dpr), H = Math.round(ch * dpr), pad = W * .04;
  for (const s of SYMS) {
    const c = sprites[s] = Object.assign(document.createElement('canvas'), { width: W, height: Math.round(H * 1.06) }), q = c.getContext('2d');
    q.translate(pad, H * .02); paintTile(q, s, W - pad * 2, H * .95);
    const m = smears[s] = Object.assign(document.createElement('canvas'), { width: W, height: Math.round(H * 1.5) }), z = m.getContext('2d');
    for (let i = 0; i < 9; i++) { z.globalAlpha = 1 / (i + 1); z.drawImage(c, 0, H * .055 * i); }
  }
  fx.width = innerWidth * Math.min(dpr, 1.5); fx.height = innerHeight * Math.min(dpr, 1.5);
  // Hình trong bảng thưởng dùng lại đúng quân bài đang chơi
  document.querySelectorAll('#pays img').forEach(i => i.src = sprites[i.dataset.s].toDataURL());
}

function render() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const put = (img, x, y, h) => g.drawImage(img, x, y, cw, h);
  cols.forEach((c, x) => {
    if (c.hot) { g.fillStyle = `rgba(255,205,96,${.2 + .14 * Math.sin(performance.now() / 70)})`; g.fillRect(x * cw, 0, cw, ch * ROWS); }
    if (c.strip) {
      const D = c.strip.length - ROWS - 1;
      for (let k = c.strip.length - 1; k >= 0; k--) {
        const y = (k - 1 - D + c.pos) * ch; if (y < -ch * 1.5 || y > ch * ROWS) continue;
        c.blur ? put(smears[c.strip[k]], x * cw, y - ch * .2, ch * 1.5) : put(sprites[c.strip[k]], x * cw, y, ch * 1.06);
      }
    } else for (let r = ROWS - 1; r >= 0; r--) {
      const t = c.tiles[r]; if (!t || t.a <= 0) continue;
      g.save(); g.globalAlpha = t.a; g.translate((x + .5) * cw, (r + .5) * ch + t.dy); g.scale(t.k, t.k);
      if (t.glow) { g.fillStyle = `rgba(255,214,102,${t.glow})`; g.beginPath(); g.roundRect(-cw * .5, -ch * .5, cw, ch, cw * .16); g.fill(); }
      if (t.s === 'scatter' && !calm) { // quân Ù luôn toả sáng nhịp nhàng
        const p = .5 + .5 * Math.sin(performance.now() / 260 + x), z = g.createRadialGradient(0, 0, cw * .3, 0, 0, cw * .72);
        z.addColorStop(0, `rgba(255,190,60,${.55 + .4 * p})`); z.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = z; g.fillRect(-cw * .75, -cw * .75, cw * 1.5, cw * 1.5); g.scale(1 + .035 * p, 1 + .035 * p);
      }
      g.drawImage(sprites[t.s], -cw / 2, -ch / 2, cw, ch * 1.06); g.restore();
    }
  });
}

// ---- Mảnh vỡ và xu ----
let bits = [];
const at = (c, r) => { const b = cv.getBoundingClientRect(); return [b.left + (c + .5) * cw, b.top + (r + .5) * ch]; };
function burst(c, r, s) {
  if (calm) return;
  const [x, y] = at(c, r), skin = SKIN[s] || SKIN.base;
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * TAU, v = rand(.08, .42) * cw / 60, n = 3 + (Math.random() * 3 | 0), R = cw * rand(.06, .17);
    bits.push({ x: x + Math.cos(a) * cw * .25, y: y + Math.sin(a) * ch * .25, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .25, a, va: rand(-.012, .012), life: rand(450, 850), c: pick([skin[0], skin[0], skin[1], skin[2], skin[3]]),
      p: Array.from({ length: n }, (_, j) => { const q = (j + Math.random() * .6) * TAU / n, z = R * rand(.6, 1); return [Math.cos(q) * z, Math.sin(q) * z]; }) });
  }
  for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; bits.push({ x, y, vx: Math.cos(a) * .5, vy: Math.sin(a) * .5, a: 0, va: 0, life: 380, c: '#ffe48a', r: cw * .035 }); }
}
function shower(n) {
  if (calm) return;
  for (let i = 0; i < n && bits.length < 260; i++) bits.push({ x: innerWidth * rand(.3, .7), y: innerHeight * 1.02, vx: rand(-.38, .38), vy: -rand(.85, 1.35) * Math.sqrt(innerHeight / 800), a: rand(0, 6), va: rand(.006, .014), life: 2600, coin: rand(10, 19) });
}
function stepBits(dt) {
  f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, fx.width, fx.height);
  if (!bits.length) return;
  const z = fx.width / innerWidth;
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 60);
  for (const b of bits) {
    b.vy += .0011 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    f.setTransform(z, 0, 0, z, b.x * z, b.y * z); f.globalAlpha = Math.min(1, b.life / 250);
    if (b.coin) { // đồng xu lỗ vuông xoay quanh trục đứng
      const k = Math.cos(b.a), R = b.coin, w = Math.max(.12, Math.abs(k)); f.scale(w, 1);
      disc(f, 0, 0, R, '#96591a'); disc(f, 0, -1, R * .93, k > 0 ? '#ffd257' : '#e3a02f'); disc(f, 0, -1, R * .7, k > 0 ? '#eeb03a' : '#c98422');
      f.fillStyle = '#6b3a10'; f.fillRect(-R * .24, -R * .24 - 1, R * .48, R * .48);
    } else if (b.r) disc(f, 0, 0, b.r, b.c);
    else { f.rotate(b.a); f.fillStyle = b.c; f.beginPath(); b.p.forEach(([x, y]) => f.lineTo(x, y)); f.fill(); }
  }
  f.globalAlpha = 1;
}

let last = 0;
function frame(now) {
  const dt = Math.min(40, now - last); last = now;
  const sp = (st.turbo ? 1.8 : 1) * (skip ? 3.5 : 1);
  for (const j of [...jobs]) { j.t += dt * sp; const u = Math.min(1, j.t / j.ms); j.fn(u, j.t); if (u === 1) { jobs.delete(j); j.done(); } }
  if (cw) render(); stepBits(dt); requestAnimationFrame(frame);
}

// ---- Giao diện ----
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const say = (t, w = '') => { const o = $('won'); $('say').textContent = t; if (w && w !== o.textContent) again(o, 'pop'); o.textContent = w; };
const lamps = (i, free) => $('eave').innerHTML = (free ? FREE_MULT : MULT).map((m, k) => `<span class="lamp${k === i ? ' on' : ''}">×${m}</span>`).join('');
function ui() {
  const broke = !busy && !st.free && st.coins < st.bet;
  $('coins').textContent = fmt(shown); $('bet').textContent = fmt(st.bet);
  $('less').disabled = busy || st.free > 0 || st.bet === BETS[0]; $('more').disabled = busy || st.free > 0 || st.bet === BETS[BETS.length - 1];
  const go = $('go'), text = broke ? 'Nhận xu' : st.free ? st.free : '';
  $('gl').textContent = text; $('gl').className = broke ? 'sm' : ''; go.classList.toggle('txt', text !== ''); go.classList.toggle('run', busy);
  go.setAttribute('aria-label', broke ? 'Nhận xu' : busy ? 'Lướt nhanh' : st.free ? `Quay miễn phí, còn ${st.free}` : 'Quay');
  $('auto').setAttribute('aria-pressed', auto); $('turbo').setAttribute('aria-pressed', st.turbo);
}
const countUp = (from, to, ms, show) => tween(ms, u => show(from + (to - from) * u));
const cover = on => { $('over').classList.toggle('on', on); document.body.classList.toggle('dim', on); };
async function overlay(title, big, sub, ms) {
  const o = $('over'), [h, b, p] = o.children; h.textContent = title; b.textContent = big; p.textContent = sub;
  cover(true); skip = false; await wait(ms); cover(false); skip = false; await wait(200);
}

// ---- Quay cột ----
async function spinCols(grid) {
  let birds = 0; const V = .026, A = 140, plan = [];
  let extra = 0;
  for (let c = 0; c < COLS; c++) { // đã thấy 2 quân Ù thì các cột sau quay lâu hơn
    const hot = birds >= 2; if (hot) extra += 22;
    plan.push([12 + c * 4 + extra, hot]); birds += grid[c].filter(s => s === 'scatter').length;
  }
  let lastTick = 0, seen = 0;
  await Promise.all(cols.map(async (c, x) => {
    const [D, hot] = plan[x];
    if (calm) { await wait(80 + x * 60); c.tiles = grid[x].map(tile); }
    else {
      c.strip = [draw(x), ...grid[x], ...Array.from({ length: D - ROWS }, () => draw(x)), ...c.tiles.map(t => t.s)];
      const L = c.strip.length - ROWS - 1; let cell = 0, tense = false;
      await tween(L / V + A / 2, (u, t) => {
        c.pos = Math.min(L, t < A ? V * t * t / 2 / A : V * (t - A / 2)); c.blur = t > A * .7 && u < 1; c.hot = hot && L - c.pos < 24 && u < 1;
        if (cell !== (cell = c.pos | 0) && performance.now() - lastTick > 42) { lastTick = performance.now(); sfx('tick', { vol: .13, pan: (x - 2) * .3, rate: rand(.9, 1.15) }); }
        if (c.hot && !tense) { tense = true; sfx('riser', { vol: .45, rate: 1.5 }); }
      });
      sfx('thunk', { vol: .5, pan: (x - 2) * .3 }); sfx('kick', { vol: .5, rate: 1.25 }); tone('marimba', [67, 69, 71, 74, 76][x], { vol: .42, pan: (x - 2) * .3 });
      const n = grid[x].filter(s => s === 'scatter').length;
      if (n) { seen += n; sfx('gong', { vol: .3, rate: 1.5 + seen * .15 }); sfx('drum', { vol: .7 }); run([[67, 74], [71, 79], [74, 83, 86], [79, 86, 91]][Math.min(seen, 4) - 1], .07, .6); }
      await tween(210, u => c.pos = L + .13 * Math.sin(Math.PI * u) * (1 - u));
      c.tiles = grid[x].map(tile); c.strip = null; c.hot = 0;
    }
  }));
}

async function cascade(step, i, before) {
  const gone = [...step.gone].map(k => k.split(',').map(Number)), hit = gone.map(([c, r]) => cols[c].tiles[r]);
  const rest = cols.flatMap(c => c.tiles).filter(t => !hit.includes(t));
  lamps(i, st.playFree); run([0, 4, 7, 12, 16].map(n => n + 67 + [0, 2, 4, 5, 7, 9, 11, 12][Math.min(i, 7)]), .06, .55);
  const best = step.wins.reduce((a, b) => b.pay > a.pay ? b : a), win = step.win * st.bet / UNIT;
  say(`${NAMES[best.s]} ${best.n} cột, ${best.ways} cách${step.mult > 1 ? `, nhân ${step.mult}` : ''}`, '+' + fmt(before + win));
  await tween(620, u => { const p = Math.abs(Math.sin(u * TAU)); hit.forEach(t => { t.glow = .35 + .6 * p; t.k = 1 + .05 * p; }); rest.forEach(t => t.a = 1 - .5 * Math.min(1, u * 4)); });
  sfx('boom', { vol: Math.min(1, .7 + i * .1), rate: 1 + i * .04 }); again($('house'), i > 1 ? 'quake' : 'shake');
  gone.forEach(([c, r]) => burst(c, r, cols[c].tiles[r].s)); hit.forEach(t => t.a = 0);
  await tween(170, u => rest.forEach(t => t.a = .5 + .5 * u));
  // Quân còn lại rơi xuống, quân mới rơi từ trên vào
  await Promise.all(cols.map(async (c, x) => {
    const keep = c.tiles.filter(t => t.a), n = ROWS - keep.length; if (!n) return;
    const next = [...step.next[x].slice(0, n).map(tile), ...keep], from = next.map((t, r) => r < n ? -n * ch : (c.tiles.indexOf(t) - r) * ch);
    c.tiles = next; next.forEach((t, r) => t.dy = from[r]);
    const landed = new Set();
    await tween(230 + n * 55 + x * 45 + 160, (u, ms) => next.forEach((t, r) => {
      if (!from[r]) return;
      const q = Math.max(0, ms - x * 45 - (ROWS - 1 - r) * 16) / (150 + 45 * -from[r] / ch);
      t.dy = u === 1 ? 0 : q < 1 ? from[r] * (1 - q * q) : -ch * .06 * Math.max(0, Math.sin((q - 1) * 7)) * Math.max(0, 1 - (q - 1) * 2.2);
      if (q >= 1 && !landed.has(r)) { landed.add(r); sfx('clack', { vol: .3, pan: (x - 2) * .3, rate: rand(.82, 1.05) }); sfx('pop', { vol: .16, pan: (x - 2) * .3, rate: .8 + x * .08 + (ROWS - r) * .05 }); if (r === ROWS - 1 || r === n - 1) sfx('thunk', { vol: .22, pan: (x - 2) * .3 }); }
    }));
  }));
}

async function spin() {
  if (busy) { skip = true; return; }
  if (!st.free && st.coins < st.bet) { auto = false; st.coins = shown = GIFT; save(); sfx('coin', { vol: .5 }); say(`Đã nhận, bạn có ${fmt(GIFT)} xu ảo`); ui(); return; }
  busy = true; skip = false;
  const free = st.playFree = st.free > 0, bet = st.bet;
  if (free) st.free--; else { st.coins -= bet; shown = st.coins; }
  const res = playSpin(free), award = res.points * bet / UNIT;
  // Chốt kết quả ngay, để tải lại trang giữa chừng không mất xu
  st.coins += award; if (free) st.freeWin += award; st.free += res.freeWon; save();
  const freeTotal = st.freeWin, left = st.free;
  if (res.freeWon) st.free = left - res.freeWon;
  ui(); lamps(0, free); say(free ? `Quay miễn phí, còn ${st.free} lượt` : 'Đang quay');
  $('last').textContent = 0; sfx('whoosh', { vol: .5 });
  await spinCols(res.start);
  let got = 0;
  for (const [i, s] of res.steps.entries()) { await cascade(s, i, got); got += s.win * bet / UNIT; $('last').textContent = fmt(got); }
  cv.setAttribute('aria-label', 'Các cột: ' + cols.map(c => c.tiles.map(t => NAMES[t.s]).join(', ')).join('; '));

  const x = award / bet;
  if (x >= 10) {
    skip = false; sfx('gong', { vol: .4, rate: 1 });
    const o = $('over'), tier = x >= 60 ? 2 : x >= 25 ? 1 : 0, ms = 1900 + tier * 1100; let n = 0;
    if (ac && ac.state === 'running' && snd) snd.fanfare(tier);
    o.children[0].textContent = ['Thắng lớn', 'Ù!', 'Thập tam yêu'][tier]; o.children[2].textContent = `Gấp ${x.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} lần mức cược`; cover(true);
    await countUp(0, award, ms, v => { o.children[1].textContent = '+' + fmt(v); if (n++ % 6 === 0) { shower(4 + tier * 2); sfx('coin', { vol: .2, pan: rand(-.6, .6) }); } if (n % 4 === 0) sfx('tick', { vol: .2, rate: .8 + v / award }); });
    await wait(900); cover(false);
  } else if (award >= bet) { run([79, 83, 86, 91], .06, .5); for (let i = 0; i < 6; i++) sfx('coin', { vol: .28, delay: i * .06, rate: .95 + i * .04 }); }
  if (award) {
    say(award >= bet ? 'Thắng' : 'Hoàn lại một phần cược', '+' + fmt(award));
    if (x >= 3) { sfx('chirp', { vol: .3 }); document.querySelectorAll('.bird').forEach(b => again(b, 'hop')); }
    const s0 = shown; await countUp(s0, s0 + award, 380, v => { shown = v; $('coins').textContent = fmt(v); });
  } else say(free ? `Quay miễn phí, còn ${left} lượt` : 'Chưa trúng');
  shown = st.coins; st.free = left;

  if (res.freeWon) {
    sfx('gong', { vol: .4, rate: 1.2 }); if (snd && ac.state === 'running') snd.fanfare(0);
    document.body.classList.add('free'); if (snd) snd.setFast(true);
    const birds = cols.flatMap(c => c.tiles).filter(t => t.s === 'scatter');
    await tween(1100, u => birds.forEach(t => { const p = Math.abs(Math.sin(u * TAU * 1.5)); t.glow = u < 1 ? .3 + .6 * p : 0; t.k = 1 + .08 * p * (u < 1); }));
    await overlay(`${res.freeWon} lượt tặng`, `${res.birds} quân Ù`, 'Hệ số nhân gấp đôi trong các lượt này', 2600);
  } else if (free && !left) {
    sfx('gong', { vol: .6 }); run([79, 76, 74, 71, 67], .12, .5);
    st.freeWin = 0; save();
    await overlay('Hết lượt miễn phí', '+' + fmt(freeTotal), 'Tổng thắng trong các lượt miễn phí', 2600);
    document.body.classList.remove('free'); if (snd) snd.setFast(false); lamps(0, false);
  }
  save(); busy = skip = false;
  if (auto && !st.free && st.coins < st.bet) auto = false;
  ui();
  if (st.free) lamps(0, true);
  if (auto || st.free) { await wait(award ? 500 : 260); if (!busy && (auto || st.free)) spin(); }
}

// ---- Nút bấm ----
const tap = (id, fn) => $(id).addEventListener('click', () => { sfx('pop', { vol: .4 }); fn(); });
const step = d => () => { st.bet = BETS[BETS.indexOf(st.bet) + d]; save(); ui(); };
tap('less', step(-1)); tap('more', step(1));
$('go').addEventListener('click', () => { // tia lửa và vòng sáng toả ra từ nút
  again($('wave'), 'go'); sfx('pop', { vol: .5, rate: .7 }); sfx('kick', { vol: .5, rate: 1.4 });
  const b = $('go').getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
  if (!calm) for (let i = 0; i < 18; i++) { const a = i * TAU / 18, v = rand(.18, .42); bits.push({ x: x + Math.cos(a) * b.width * .45, y: y + Math.sin(a) * b.width * .45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1, a: 0, va: 0, life: rand(300, 520), c: pick(['#ffe48a', '#fff6d8', '#ff9a4a']), r: rand(1.5, 3.4) }); }
  spin();
});
tap('auto', () => { auto = !auto; ui(); if (auto && !busy) spin(); });
tap('turbo', () => { st.turbo = !st.turbo; save(); ui(); });
tap('snd', () => { st.snd = (st.snd + 1) % 3; save(); applySnd(); });
tap('help', () => {
  $('pays').innerHTML = [...Object.keys(PAY).map(s => [s, PAY[s].map(p => fmt(p * st.bet / UNIT)).join(' / ')]), ['wild', 'Thay mọi quân trừ quân Ù, ra ở cột 2, 3, 4'], ['scatter', 'Đủ 3 quân ở bất kỳ đâu: 10 lượt quay miễn phí']]
    .map(([s, t]) => `<div><img data-s="${s}" src="${sprites[s].toDataURL()}" alt=""><span><strong>${NAMES[s]}</strong><br>${t}</span></div>`).join('');
  const d = $('info'); d.showModal ? d.showModal() : d.setAttribute('open', '');
});
$('shut').addEventListener('click', () => { const d = $('info'); d.close ? d.close() : d.removeAttribute('open'); });
$('over').addEventListener('click', () => skip = true);
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && !$('info').hasAttribute('open') && e.target.tagName !== 'BUTTON') { e.preventDefault(); spin(); } });

// ---- Dựng cảnh ----
$('ribs').innerHTML = Array.from({ length: 25 }, (_, i) => { const u = i / 24 * 2 - 1; return `<path d="M${320 + u * 146} 22Q${320 + u * 175} 70 ${320 + u * 268} 112"/>`; }).join('');
$('stars').innerHTML = Array.from({ length: 60 }, (_, i) => `<circle cx="${i * 197 % 1200}" cy="${i * 83 % 430}" r="${1 + i % 3 * .7}" fill="#fff3cf"/>`).join('') + [[330, 250], [930, 330], [1090, 210], [110, 370], [220, 440], [1010, 470]].map(([x, y]) => `<path transform="translate(${x} ${y})" fill="#ffab45" d="M-15-20Q0-28 15-20L11 16H-11Z"/><ellipse cx="${x}" cy="${y + 12}" rx="8" ry="4" fill="#fff0b0"/>`).join('');
$('pine').innerHTML = [[60, 62, 1.2], [150, 92, 1], [232, 132, 1.15], [160, 196, .9], [300, 72, .85], [5, 40, 1.3]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-58 10C-60-8-38-12-34-10C-30-30-2-32 6-18C24-28 44-14 42-4C58-4 62 10 54 12C20 18-30 18-58 10Z"/>`).join('');
document.querySelectorAll('.bird').forEach(c => { const q = c.getContext('2d'); q.scale(1.6, 1.6); sparrow(q); });
if (!BETS.includes(st.bet)) st.bet = 500;
document.body.classList.toggle('free', st.free > 0);
lamps(0, st.free > 0); if (st.free) say(`Bạn còn ${st.free} lượt miễn phí`);
applySnd(); ui(); build();
if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(cv.clientWidth - cw * COLS) > .5) build(); }).observe(cv); addEventListener('resize', build);
if (document.fonts) document.fonts.load('19px "Dela Gothic One"').then(build).catch(() => {});
setTimeout(initSound, 300);
requestAnimationFrame(frame);
