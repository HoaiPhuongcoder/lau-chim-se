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
const PEEK = .07, FW = 1.3;
let RATIO = 1.12, FH = 1.5; // cao/rộng của ô và của khung ảnh mỗi quân, chỉnh theo chỗ trống trên màn hình
const sheet = new Image();
let cw = 0, ch = 0, dpr = 1, sprites = {}, smears = {}, darks = {}, halo, orb, lite, star;
const solo = s => s === 'wild' || s === 'scatter'; // thỏi vàng và quân Ù đứng riêng, không nằm trên thân quân bài
const tile = s => ({ s, dy: 0, a: 1, k: 1, glow: 0, dim: 0, w: 1, hot: 0 });
const cols = Array.from({ length: COLS }, (_, c) => ({ tiles: Array.from({ length: ROWS }, () => tile(draw(c))), strip: null, pos: 0, blur: 0, hot: 0, peek: [draw(c), draw(c)] }));

function build() {
  if (!(window.CSS && CSS.supports('height', '100svh'))) document.documentElement.style.setProperty('--vh', innerHeight + 'px'); // iOS dưới 15.4
  const w = cv.clientWidth; if (!w || !sheet.naturalWidth) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  cw = w / COLS; ch = cv.clientHeight / (ROWS + PEEK * 2); RATIO = ch / cw; FH = 1.5 * RATIO / 1.12;
  cv.width = Math.round(w * dpr); cv.height = Math.round(ch * (ROWS + PEEK * 2) * dpr);
  const W = Math.round(cw * FW * dpr), H = Math.round(cw * FH * dpr), sw = sheet.width / 7, sh = sheet.height / 4, off = Math.round(ch * .3 * dpr);
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; return [c, q]; };
  ATLAS.forEach((s, i) => {
    const [c, q] = make(W, H); if (solo(s)) { q.shadowColor = 'rgba(0,14,8,.7)'; q.shadowBlur = cw * .07 * dpr; q.shadowOffsetY = cw * .045 * dpr; } q.drawImage(sheet, i % 7 * sw, (i / 7 | 0) * sh, sw, sh, 0, 0, W, H); sprites[s] = c;
    const [d, e] = make(W, H); e.drawImage(c, 0, 0); e.globalCompositeOperation = 'source-atop'; e.fillStyle = 'rgba(8,14,12,.62)'; e.fillRect(0, 0, W, H); darks[s] = d;
    const [m, z] = make(W, H + off * 2); for (let k = 0; k < 13; k++) { z.globalAlpha = 1 / (k + 1); z.drawImage(c, 0, off * k / 6); } smears[s] = m;
  });
  const [hc, h] = make(W, H); h.shadowColor = '#ffc94a'; h.shadowBlur = cw * .13 * dpr; h.fillStyle = '#ffe08a'; h.beginPath();
  h.rect(cw * .2 * dpr, H / 2 - ch * .49 * dpr, cw * .9 * dpr, ch * .98 * dpr); for (let k = 0; k < 3; k++) h.fill(); halo = hc;
  const [oc, o] = make(W, H), z = o.createRadialGradient(W / 2, H / 2, W * .2, W / 2, H / 2, W * .5); z.addColorStop(0, 'rgba(255,240,150,1)'); z.addColorStop(.55, 'rgba(255,196,50,.75)'); z.addColorStop(1, 'rgba(255,150,20,0)'); o.fillStyle = z; o.fillRect(0, 0, W, H); orb = oc;
  // Đốm sáng và sao bốn cánh dùng chung cho mọi hiệu ứng
  const [lc, l] = make(96, 96), y = l.createRadialGradient(48, 48, 0, 48, 48, 48); y.addColorStop(0, '#fff3b0'); y.addColorStop(.25, 'rgba(255,208,64,.95)'); y.addColorStop(.6, 'rgba(255,146,20,.4)'); y.addColorStop(1, 'rgba(255,110,10,0)'); l.fillStyle = y; l.fillRect(0, 0, 96, 96); lite = lc;
  const [sc, v] = make(96, 96); v.translate(48, 48); v.globalAlpha = .55; v.drawImage(lc, -26, -26, 52, 52); v.globalAlpha = 1; v.fillStyle = '#fffbe2'; v.beginPath(); for (let k = 0; k < 4; k++) { const a = k * TAU / 4; v.lineTo(46 * Math.cos(a), 46 * Math.sin(a)); v.quadraticCurveTo(0, 0, 46 * Math.cos(a + TAU / 4), 46 * Math.sin(a + TAU / 4)); } v.fill(); star = sc;
  fx.width = innerWidth * Math.min(dpr, 1.5); fx.height = innerHeight * Math.min(dpr, 1.5);
  // Hình trong bảng thưởng dùng lại đúng quân bài đang chơi
  document.querySelectorAll('#pays img').forEach(i => i.src = face(i.dataset.s));
}

// Cắt riêng quân bài khỏi lề trống để dùng trong bảng thưởng
function face(s) { const c = document.createElement('canvas'), o = sprites[s]; c.width = o.width / FW; c.height = o.height * RATIO / FH; c.getContext('2d').drawImage(o, (c.width - o.width) / 2, (c.height - o.height) / 2); return c.toDataURL(); }

function render() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(0, PEEK * ch); // hé một phần hàng trên và dưới
  const put = (img, cx, cy, h = FH * cw) => g.drawImage(img, cx - cw * FW / 2, cy - h / 2, cw * FW, h);
  const live = [];
  cols.forEach((c, x) => {
    const cx = (x + .5) * cw;
    if (c.strip) {
      const D = c.strip.length - ROWS - 2;
      for (let k = 0; k < c.strip.length; k++) {
        const cy = (k - .5 - D + c.pos) * ch; if (cy < -ch || cy > ch * (ROWS + 1)) continue;
        if (c.blur) put(smears[c.strip[k]], cx, cy, smears[c.strip[k]].height / dpr); else { if (!solo(c.strip[k])) put(sprites.shadow, cx, cy); put(sprites[c.strip[k]], cx, cy); }
      }
    } else [-1, ROWS].forEach((r, i) => { put(sprites[c.peek[i]], cx, (r + .5) * ch); g.globalAlpha = .5; put(darks[c.peek[i]], cx, (r + .5) * ch); g.globalAlpha = 1; });
    if (!c.strip) c.tiles.forEach((t, r) => { if (t.a > 0) live.push([t, cx, (r + .5) * ch + t.dy, x]); });
  });
  for (const [t, cx, cy] of live) if (!solo(t.s)) put(sprites.shadow, cx, cy); // bóng nằm dưới mọi quân
  live.sort((a, b) => (a[0].glow > 0) - (b[0].glow > 0) || a[2] - b[2]);
  cols.forEach((c, x) => { // cột đang chờ: luồng sáng vàng và hai vệt sao chổi chạy dọc mép
    if (!c.hot) return;
    const T = performance.now(), X = x * cw, Y = -PEEK * ch, Z = cv.height / dpr, q = g.createLinearGradient(X, 0, X + cw, 0), a = .5 + .5 * Math.sin(T / 110);
    [[0, .95], [.1, .5], [.35, .08], [.65, .08], [.9, .5], [1, .95]].forEach(([p, o]) => q.addColorStop(p, `rgba(255,${p % 1 ? 190 : 214},${p % 1 ? 40 : 70},${o * (.65 + .35 * a)})`));
    g.save(); g.fillStyle = q; g.fillRect(X, Y, cw, Z); g.globalCompositeOperation = 'lighter';
    for (const k of [0, .5]) for (const s of [0, 1]) { const y = Y + Z * (1.2 - 1.4 * ((T / 900 + k + s * .25) % 1)); g.drawImage(lite, X + s * cw - cw * .16, y - ch * .75, cw * .32, ch * 1.5); g.drawImage(lite, X + s * cw - cw * .22, y - ch * .85, cw * .44, cw * .44); }
    g.restore(); g.lineWidth = 2.5; g.strokeStyle = '#fff3b8'; g.strokeRect(X + 1.5, Y + 1.5, cw - 3, Z - 3);
  });
  for (const [t, cx, cy, x] of live) {
    g.save(); g.translate(cx, cy); g.scale(t.k * t.w, t.k);
    if (t.s === 'scatter' && !calm) { // quân Ù luôn toả sáng nhịp nhàng
      const T = performance.now() + x * 370, p = .5 + .5 * Math.sin(T / 260), u = T / 1500 % 1;
      g.globalAlpha = .5 + .45 * p; put(orb, 0, 0); // quầng sáng thở và vòng sáng lan ra
      g.globalAlpha = (1 - u) * .8; g.lineWidth = cw * .045 * (1 - u) + .5; g.strokeStyle = '#ffe27a'; g.beginPath(); g.arc(0, 0, cw * (.46 + .2 * u), 0, TAU); g.stroke();
      g.globalAlpha = 1; g.scale(1.03 + .04 * p, 1.03 + .04 * p);
    }
    if (t.glow) { g.globalAlpha = Math.min(1, t.glow); put(solo(t.s) ? orb : halo, 0, 0); g.globalAlpha = 1; }
    put(sprites[t.s], 0, 0);
    if (t.hot) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = t.hot; put(sprites[t.s], 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; } // loé trắng trước khi nổ
    if (t.s === 'scatter' && !calm && !t.dim) { // vệt bóng quét ngang mặt đĩa, sao lấp lánh quanh viền
      const T = performance.now() + x * 370, X = cw * (-1.1 + 3.4 * (T / 2100 % 1)), q = g.createLinearGradient(X - cw * .2, 0, X + cw * .2, cw * .12);
      q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)');
      g.save(); g.beginPath(); g.arc(0, 0, cw * .47, 0, TAU); g.clip(); g.fillStyle = q; g.fillRect(-cw / 2, -cw / 2, cw, cw); g.restore();
      for (let k = 0; k < 4; k++) { const n = T / 900 + k * .27, a = (k * 2.4 + (n | 0) * 1.9), z = cw * .34 * Math.sin(Math.PI * (n % 1)); g.drawImage(star, Math.cos(a) * cw * .45 - z / 2, Math.sin(a) * cw * .45 - z / 2, z, z); }
    }
    if (t.dim) { g.globalAlpha = t.dim; put(darks[t.s], 0, 0); }
    g.restore();
  }
}

// ---- Mảnh vỡ và xu ----
let bits = [];
const at = (c, r) => { const b = cv.getBoundingClientRect(); return [b.left + (c + .5) * cw, b.top + (r + PEEK + .5) * ch]; };
function burst(c, r, s) {
  if (calm) return;
  const [x, y] = at(c, r), n = 7, hx = cw * .47, hy = ch * .47, ox = rand(-.15, .15) * cw, oy = rand(-.15, .15) * cw, turn = rand(0, 1);
  const edge = a => { const X = Math.cos(a), Y = Math.sin(a), k = Math.min(hx / Math.abs(X || 1e-6), hy / Math.abs(Y || 1e-6)); return [X * k, Y * k]; };
  for (let i = 0; i < n; i++) { // nứt từ một điểm ra mép, mỗi mảnh giữ đúng phần hình của quân
    const a0 = (i + turn) * TAU / n, a1 = (i + 1 + turn) * TAU / n, m = (a0 + a1) / 2, p = [[ox, oy], edge(a0), edge(m), edge(a1)];
    const X = p.reduce((q, v) => q + v[0], 0) / 4, Y = p.reduce((q, v) => q + v[1], 0) / 4, v = rand(.12, .4) * cw / 60;
    bits.push({ x: x + X, y: y + Y, X, Y, img: sprites[s], vx: Math.cos(m) * v, vy: Math.sin(m) * v - .22, a: 0, va: rand(-.011, .011), life: rand(520, 860), max: 860, p: p.map(([q, w]) => [q - X, w - Y]) });
  }
  puff(x, y, cw * .95, '#ffce3a', 6, 2);
}
// Loé sáng, vòng xung kích, tia lửa kéo đuôi và sao lấp lánh
function puff(x, y, R, c, rays, stars) {
  const add = (k, life, o) => bits.push(Object.assign({ x, y, vx: 0, vy: 0, a: 0, va: 0, g: 0, k, life, max: life, c }, o));
  add('lite', 300, { r: R }); add('ring', 420, { r: R * .62 });
  for (let i = 0; i < rays; i++) { const a = rand(0, TAU), v = rand(.25, .75) * cw / 60; add('ray', rand(260, 520), { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: .5, r: rand(1.4, 2.8), c: pick(['#fff6c8', '#ffd23c', '#ff9a1e']) }); }
  for (let i = 0; i < stars; i++) { const a = rand(0, TAU), v = rand(.03, .12); add('star', rand(450, 900), { x: x + Math.cos(a) * R * rand(.2, .7), y: y + Math.sin(a) * R * rand(.2, .7), vx: Math.cos(a) * v, vy: Math.sin(a) * v, va: rand(-.003, .003), r: cw * rand(.16, .34) }); }
}
function sparks(c, r) { // tia vàng khi quân Ù dừng
  if (calm) return;
  const [x, y] = at(c, r);
  puff(x, y, cw * 1.25, '#ffd84a', 22, 7);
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
    b.vy += .0011 * dt * (b.g === undefined ? 1 : b.g); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
    f.setTransform(z, 0, 0, z, b.x * z, b.y * z); f.globalAlpha = Math.min(1, b.life / 250);
    if (b.k) {
      const u = 1 - b.life / b.max, o = 1 - u; f.globalCompositeOperation = 'lighter'; f.globalAlpha = o;
      if (b.k === 'ring') { f.lineWidth = b.r * .3 * o * o + .5; f.strokeStyle = b.c; f.beginPath(); f.arc(0, 0, b.r * (.35 + 1.15 * (1 - o * o)), 0, TAU); f.stroke(); }
      else if (b.k === 'ray') { f.lineWidth = b.r; f.lineCap = 'round'; f.strokeStyle = b.c; f.beginPath(); f.moveTo(0, 0); f.lineTo(-b.vx * 42 * o, -b.vy * 42 * o); f.stroke(); }
      else { if (b.k === 'lite') f.globalAlpha = o * o; const R = b.k === 'star' ? b.r * Math.sin(Math.PI * Math.min(1, u * 1.1)) : b.r * (.55 + .7 * u); if (b.k === 'star') { f.globalAlpha = 1; f.rotate(b.a); } f.drawImage(b.k === 'star' ? star : lite, -R, -R, R * 2, R * 2); }
      f.globalCompositeOperation = 'source-over';
    } else if (b.coin) { // đồng xu lỗ vuông xoay quanh trục đứng
      const k = Math.cos(b.a), R = b.coin, w = Math.max(.12, Math.abs(k)); f.scale(w, 1);
      disc(f, 0, 0, R, '#96591a'); disc(f, 0, -1, R * .93, k > 0 ? '#ffd257' : '#e3a02f'); disc(f, 0, -1, R * .7, k > 0 ? '#eeb03a' : '#c98422');
      f.fillStyle = '#6b3a10'; f.fillRect(-R * .24, -R * .24 - 1, R * .48, R * .48);
    } else if (b.r) disc(f, 0, 0, b.r, b.c);
    else { f.save(); f.rotate(b.a); f.beginPath(); b.p.forEach(([x, y]) => f.lineTo(x, y)); f.clip(); const h = Math.max(0, (b.life - b.max + 420) / 420), w = [b.img, -b.X - cw * FW / 2, -b.Y - cw * FH / 2, cw * FW, cw * FH]; f.drawImage(...w); if (h) { f.globalCompositeOperation = 'lighter'; f.globalAlpha = h * .8; f.drawImage(...w); } f.restore(); } // mảnh vừa vỡ còn sáng nóng
  }
  f.globalAlpha = 1;
}

let last = 0;
function frame(now) {
  const dt = Math.min(40, now - last); last = now;
  const sp = (st.turbo ? 1.8 : 1) * (skip ? 3.5 : 1);
  for (const j of [...jobs]) { j.t += dt * sp; const u = Math.min(1, j.t / j.ms); j.fn(u, j.t); if (u === 1) { jobs.delete(j); j.done(); } }
  if (halo) render(); stepBits(dt); requestAnimationFrame(frame);
}

// ---- Giao diện ----
const again = (el, c) => { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const say = (t, w = '') => { const o = $('won'); $('say').textContent = t; if (w && w !== o.textContent) again(o, 'pop'); o.textContent = w; };
const lamps = (i, free) => $('eave').innerHTML = (free ? FREE_MULT : MULT).map((m, k) => `<span class="lamp${k === i ? ' on' : ''}"><i>x${m}</i></span>`).join('');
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
// Có 2 quân Ù rồi thì các cột sau dừng lần lượt, quay lâu và chậm dần; kết quả đã chốt từ trước, hiệu ứng không đổi được.
async function spinCols(grid) {
  const V = .026, A = 140, plan = []; let birds = 0, stop = 0;
  for (let c = 0; c < COLS; c++) {
    const hot = birds >= 2 && !calm, run = hot ? (birds === 2 ? 2300 : 1300) : 0;
    stop = hot ? stop + run : 460 + c * 150; plan.push({ hot, end: stop, run }); birds += grid[c].filter(s => s === 'scatter').length;
  }
  let lastTick = 0, seen = 0;
  await Promise.all(cols.map(async (c, x) => {
    const { hot, end, run } = plan[x];
    if (calm) { await wait(80 + x * 60); c.tiles = grid[x].map(tile); }
    else {
      const slow = hot ? 900 : 0, L = Math.round(V * (end - A / 2 - slow / 2)); // đoạn cuối giảm tốc đều về gần 0
      const next = [draw(x), draw(x)];
      c.strip = [next[0], ...grid[x], next[1], ...Array.from({ length: L - ROWS - 2 }, () => draw(x)), c.peek[0], ...c.tiles.map(t => t.s), c.peek[1]];
      let cell = 0, tense = false, beat = 0;
      const v = L / (end - A / 2 - slow / 2);
      await tween(end, (u, t) => {
        const q = slow && Math.max(0, Math.min(slow, t - end + slow));
        c.pos = u === 1 ? L : t < A ? v * t * t / 2 / A : v * (t - A / 2) - (slow ? v * q * q / 2 / slow : 0);
        c.blur = t > A * .7 && u < 1 && q < slow * .45; c.hot = hot && t > end - run && u < 1;
        if (cell !== (cell = c.pos | 0) && (c.hot || performance.now() - lastTick > 42)) { lastTick = performance.now(); sfx('tick', { vol: q ? .3 : .13, pan: (x - 2) * .3, rate: q ? 1.3 - .4 * q / slow : rand(.9, 1.15) }); }
        if (c.hot) {
          if (Math.random() < .5) { const [px, py] = at(x, ROWS - .6), life = rand(500, 1000); bits.push({ x: px + pick([-.5, .5]) * cw + rand(-3, 3), y: py - rand(0, ch * 4), vx: rand(-.02, .02), vy: -rand(.08, .22), g: 0, a: 0, va: rand(-.004, .004), k: 'star', life, max: life, r: cw * rand(.08, .2) }); }
          if (!tense) { tense = true; $('well').classList.add('tease'); say(birds > 2 && seen > 2 ? 'Thêm nữa' : 'Chờ quân Ù thứ 3'); if (snd) snd.hush(run / 1000); sfx('riser', { vol: .5, rate: 1500 / run }); cols.forEach((o, k) => k < x && o.tiles.forEach(m => { if (m.s !== 'scatter') m.dim = .75; })); }
          const n = (t - end + run) / 380 | 0; if (n >= beat) { beat = n + 1; sfx('kick', { vol: .8, rate: .8 }); sfx('kick', { vol: .5, rate: .7, delay: .14 }); } // nhịp tim
        }
      });
      sfx('thunk', { vol: .5, pan: (x - 2) * .3 }); sfx('kick', { vol: .5, rate: 1.25 }); tone('marimba', [67, 69, 71, 74, 76][x], { vol: .42, pan: (x - 2) * .3 });
      const n = grid[x].filter(s => s === 'scatter').length;
      if (n) {
        seen += n; sfx('gong', { vol: .3, rate: 1.5 + seen * .15 }); sfx('drum', { vol: .7 }); run && seen > 2 && again($('house'), 'quake');
        tone('bell', 79 + seen * 3, { vol: .5 }); [0, 4, 7].forEach((k, i) => tone('bell', 74 + seen * 3 + k, { vol: .35, delay: .05 + i * .06 }));
        grid[x].forEach((s, r) => s === 'scatter' && sparks(x, r));
      }
      await tween(210, u => c.pos = L + .13 * Math.sin(Math.PI * u) * (1 - u));
      c.tiles = grid[x].map(s => Object.assign(tile(s), { dim: hot && s !== 'scatter' ? .75 : 0 })); c.peek = next; c.strip = null; c.hot = 0;
      if (n) tween(420, u => c.tiles.forEach(t => { if (t.s === 'scatter') t.k = 1 + .3 * Math.sin(Math.PI * u) * (1 - u); })); // quân Ù nảy lên khi dừng
    }
  }));
  $('well').classList.remove('tease'); cols.forEach(c => c.tiles.forEach(t => t.dim = 0));
}

async function cascade(step, i, before) {
  const cells = s => [...s].map(k => k.split(',').map(Number)), gone = cells(step.gone), gold = cells(step.gold), lost = gone.map(([c, r]) => cols[c].tiles[r]), turn = gold.map(([c, r]) => cols[c].tiles[r]), hit = [...lost, ...turn];
  const rest = cols.flatMap(c => c.tiles).filter(t => !hit.includes(t));
  lamps(i, st.playFree); run([0, 4, 7, 12, 16].map(n => n + 67 + [0, 2, 4, 5, 7, 9, 11, 12][Math.min(i, 7)]), .06, .55);
  const win = step.win * st.bet / UNIT;
  say('Thắng', fmt(before + win));
  await tween(620, u => { const p = Math.abs(Math.sin(u * TAU)); hit.forEach(t => { t.glow = .35 + .6 * p; t.k = 1 + .05 * p; }); rest.forEach(t => t.dim = Math.min(1, u * 4)); });
  await tween(130, u => hit.forEach(t => { t.hot = u; t.k = 1 + .12 * u; }));
  hit.forEach(t => { t.hot = 0; t.k = 1; t.glow = 0; });
  sfx('boom', { vol: Math.min(1, .7 + i * .1), rate: 1 + i * .04 }); again($('house'), i > 1 ? 'quake' : 'shake');
  const wave = Promise.all(gone.map(([c, r], k) => wait(calm ? 0 : c * 55).then(() => { const t = lost[k]; burst(c, r, t.s); t.a = 0; if (c && (!k || gone[k - 1][0] !== c)) sfx('pop', { vol: .35, rate: .7 + c * .12, pan: (c - 2) * .3 }); }))); // nổ lan từ trái sang phải
  if (turn.length) { // quân vàng không vỡ: lật tại chỗ thành thỏi vàng Wild
    gold.forEach(([c, r], k) => { sparks(c, r); tone('bell', 81 + k * 2, { vol: .45, delay: .16 + k * .05 }); }); sfx('gong', { vol: .3, rate: 1.7 }); sfx('coin', { vol: .4, delay: .18 });
    await tween(460, u => turn.forEach(t => { if (u >= .4) t.s = 'wild'; t.w = u < 1 ? Math.max(.04, Math.abs(Math.cos(Math.min(1, u / .8) * Math.PI))) : 1; t.k = 1 + .28 * Math.sin(Math.PI * u); t.glow = 1 - u; }));
    turn.forEach(t => { t.k = 1; t.glow = 0; });
  }
  await wave; await tween(170, u => rest.forEach(t => t.dim = 1 - u));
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
  cv.setAttribute('aria-label', 'Các cột: ' + cols.map(c => c.tiles.map(t => NAMES[plain(t.s)] + (isGold(t.s) ? ' vàng' : '')).join(', ')).join('; '));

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
    say('Thắng', fmt(award));
    const s0 = shown; await countUp(s0, s0 + award, 380, v => { shown = v; $('coins').textContent = fmt(v); });
  } else say(free ? `Quay miễn phí, còn ${left} lượt` : 'Chưa trúng');
  shown = st.coins; st.free = left;

  if (res.freeWon) {
    sfx('gong', { vol: .4, rate: 1.2 }); if (snd && ac.state === 'running') snd.fanfare(0);
    document.body.classList.add('free'); if (snd) snd.setFast(true);
    const birds = cols.flatMap(c => c.tiles).filter(t => t.s === 'scatter');
    const all = cols.flatMap((c, x) => c.tiles.map((t, r) => [t, x, r])), boom = () => all.forEach(([t, x, r]) => birds.includes(t) && sparks(x, r));
    boom(); shower(26); // các quân Ù lật vòng như đồng xu, phóng to rồi nổ sáng
    await tween(1500, u => all.forEach(([t]) => { if (!birds.includes(t)) { t.dim = Math.min(.85, u * 5); return; } t.w = Math.max(.05, Math.abs(Math.cos(3 * Math.PI * (1 - (1 - u) * (1 - u))))); t.k = 1 + .32 * Math.sin(Math.PI * Math.min(1, u * 1.15) / 1.15); t.glow = .9; }));
    birds.forEach(t => { t.w = 1; t.k = 1; t.glow = 0; }); boom(); again($('house'), 'quake'); sfx('boom', { vol: .7, rate: 1.2 }); await wait(420); all.forEach(([t]) => t.dim = 0);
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
  $('pays').innerHTML = [...Object.keys(PAY).map(s => [s, PAY[s].map(p => fmt(p * st.bet / UNIT)).join(' / ')]), ['wild', 'Thay mọi quân trừ quân Ù, ra ở cột 2, 3, 4'], ['Gfa', 'Có ở cột 2, 3, 4. Trúng thưởng thì hoá thành Wild tại chỗ'], ['scatter', 'Đủ 3 quân ở bất kỳ đâu: 10 lượt quay miễn phí']]
    .map(([s, t]) => `<div><img data-s="${s}" src="${face(s)}" alt=""><span><strong>${isGold(s) ? 'Quân vàng' : NAMES[s]}</strong><br>${t}</span></div>`).join('');
  const d = $('info'); d.showModal ? d.showModal() : d.setAttribute('open', '');
});
$('shut').addEventListener('click', () => { const d = $('info'); d.close ? d.close() : d.removeAttribute('open'); });
$('over').addEventListener('click', () => skip = true);
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && !$('info').hasAttribute('open') && e.target.tagName !== 'BUTTON') { e.preventDefault(); spin(); } });

// ---- Dựng cảnh ----
if (!BETS.includes(st.bet)) st.bet = 500;
document.body.classList.toggle('free', st.free > 0);
lamps(0, st.free > 0); if (st.free) say(`Bạn còn ${st.free} lượt miễn phí`);
applySnd(); ui(); sheet.onload = build; sheet.src = 'img/tiles.webp';
if (window.ResizeObserver) new ResizeObserver(() => { if (Math.abs(cv.clientWidth - cw * COLS) + Math.abs(cv.clientHeight - ch * (ROWS + PEEK * 2)) > .5) build(); }).observe(cv); addEventListener('resize', build);
setTimeout(initSound, 300);
requestAnimationFrame(frame);
