// Vẽ quân bài bằng canvas. Mặt quân dùng hệ toạ độ 100 x 128, gốc ở góc trên trái.
const INK = { red: '#b3201f', green: '#11694a', blue: '#1d3f86', dark: '#1c2233' };
const NAMES = { fa: 'Phát', zhong: 'Trung', bai: 'Bạch', wan: 'Bát vạn', dong: 'Đông', tay: 'Tây', tong5: 'Ngũ văn', suo5: 'Ngũ sách', tong2: 'Nhị văn', suo3: 'Tam sách', tong1: 'Nhất văn', wild: 'Wild', scatter: 'Quân Ù' };
const PATHS = Object.fromEntries(Object.entries(GLYPH).map(([k, d]) => [k, new Path2D(d)]));
const TAU = Math.PI * 2;
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { // iOS dưới 16
  r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y);
  this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath();
};

const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, rx, ry, rot, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
const blob = (g, d, c) => { g.fillStyle = c; g.fill(new Path2D(d)); };
const bar = (g, d, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };

function glyph(g, k, x, y, size, c) {
  g.save(); g.translate(x, y); g.scale(size / 100, size / 100); g.fillStyle = c; g.fill(PATHS[k]); g.restore();
}
function coin(g, x, y, r, c, core) {
  disc(g, x, y, r, c); disc(g, x, y, r * .84, '#f8efd9'); disc(g, x, y, r * .74, c);
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; oval(g, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .19, r * .1, a, '#f8efd9'); }
  disc(g, x, y, r * .27, '#f8efd9'); disc(g, x, y, r * .18, core);
}
function stick(g, x, y, h, c) {
  const w = h * .2;
  for (const s of [-1, 1]) {
    g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y + (s < 0 ? -h / 2 : 1), w, h / 2 - 1, w * .42); g.fill();
    g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.roundRect(x - w * .24, y + (s < 0 ? -h / 2 + 4 : 5), w * .2, h / 2 - 9, w * .1); g.fill();
  }
  for (const yy of [-h / 2 + 1.5, 0, h / 2 - 1.5]) { g.fillStyle = c; g.beginPath(); g.roundRect(x - w * .72, y + yy - 2.4, w * 1.44, 4.8, 2.4); g.fill(); }
}
function sparrow(g) { // khung 100 x 100, quay mặt sang trái
  blob(g, 'M66 56 C80 62 92 72 99 86 L91 90 C82 82 72 76 60 72Z', '#4a2a18');
  bar(g, 'M70 64 C80 70 88 78 94 87', '#8d5a34', 1.6);
  bar(g, 'M46 76 L43 90 M57 76 L56 90 M38 90 L47 90 M51 90 L60 90', '#a5653a', 2.4);
  blob(g, 'M20 44 C20 66 32 80 50 80 C68 80 78 68 74 56 C68 42 50 34 36 30Z', '#e6d2ae');
  blob(g, 'M22 50 C24 66 34 78 50 79 C42 70 38 58 38 46Z', '#fbf3e0');
  blob(g, 'M42 44 C54 38 70 46 80 66 C70 70 56 70 47 62 C42 57 40 50 42 44Z', '#94512a');
  bar(g, 'M50 48 C60 52 68 58 74 65 M48 54 C56 59 62 63 68 67 M56 45 C64 49 70 54 75 60', '#3f2213', 2.4);
  bar(g, 'M46 47 C46 54 50 60 57 64', '#fff6e2', 3);
  disc(g, 33, 34, 18, '#fbf3e0');
  blob(g, 'M15 33 C15 18 26 12 36 13 C47 14 54 24 53 37 C51 43 47 46 43 46 C46 38 42 30 32 29 C26 29 20 30 15 33Z', '#8c3f1f');
  blob(g, 'M16 38 C19 41 25 43 28 47 C28 53 24 56 20 54 C16 50 14 43 16 38Z', '#231a18');
  oval(g, 38, 40, 4.6, 5.4, .3, '#231a18');
  blob(g, 'M17 32 L3 38 L17 42Z', '#2e2624'); bar(g, 'M5 38 L16 37.4', '#75655a', 1);
  bar(g, 'M17 33 L26 32', '#231a18', 2.6);
  disc(g, 27, 32, 3.5, '#120d0c'); disc(g, 26, 31, 1.2, '#fff');
}
function blossom(g, x, y, r) {
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 - Math.PI / 2, px = x + Math.cos(a) * r * .56, py = y + Math.sin(a) * r * .56;
    disc(g, px, py, r * .47, '#9c1a22'); disc(g, px, py, r * .42, i % 2 ? '#e2453f' : '#d63638');
    disc(g, px - r * .1, py - r * .12, r * .2, 'rgba(255,190,170,.5)');
  }
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10, px = x + Math.cos(a) * r * .36, py = y + Math.sin(a) * r * .36;
    bar(g, `M${x} ${y} L${px} ${py}`, '#ffe08a', r * .035); disc(g, px, py, r * .055, '#fff0b8');
  }
  disc(g, x, y, r * .13, '#ffe08a');
}
function label(g, text, c) {
  g.font = '19px "Dela Gothic One", "Arial Black", sans-serif'; g.textAlign = 'center'; g.fillStyle = c; g.fillText(text, 50, 119);
}
const FACE = {
  fa: (g, c) => glyph(g, 'fa', 50, 64, 86, c || INK.green),
  zhong: (g, c) => glyph(g, 'zhong', 50, 64, 92, c || INK.red),
  wan: (g, c) => { glyph(g, 'ba', 50, 32, 54, c || INK.dark); glyph(g, 'wan', 50, 87, 62, c || INK.red); },
  dong: g => glyph(g, 'dong', 50, 64, 86, INK.dark),
  tay: g => glyph(g, 'tay', 50, 64, 84, INK.blue),
  bai: g => {
    const box = (x, y, w, h, r, lw) => { g.strokeStyle = INK.blue; g.lineWidth = lw; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
    box(15, 17, 70, 94, 7, 6.5); box(27, 29, 46, 70, 3, 2.6);
    for (const [x, y] of [[27, 29], [73, 29], [27, 99], [73, 99]]) { disc(g, x, y, 7, INK.blue); disc(g, x, y, 3.2, '#f8efd9'); }
    for (const [x, y] of [[50, 17], [50, 111], [15, 64], [85, 64]]) { disc(g, x, y, 6, INK.blue); disc(g, x, y, 2.6, '#f8efd9'); }
  },
  tong1: g => {
    disc(g, 50, 64, 39, INK.green); disc(g, 50, 64, 35, '#f8efd9'); disc(g, 50, 64, 32, INK.green);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; oval(g, 50 + Math.cos(a) * 24, 64 + Math.sin(a) * 24, 6, 3.6, a, '#f8efd9'); }
    disc(g, 50, 64, 16.5, '#f8efd9'); disc(g, 50, 64, 14, INK.red);
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; oval(g, 50 + Math.cos(a) * 7, 64 + Math.sin(a) * 7, 4, 2.2, a, '#f8efd9'); }
  },
  tong2: g => { coin(g, 50, 36, 23, INK.green, INK.red); coin(g, 50, 92, 23, INK.blue, INK.red); },
  tong5: g => { coin(g, 27, 32, 17, INK.blue, INK.red); coin(g, 73, 32, 17, INK.green, INK.red); coin(g, 50, 64, 17, INK.red, INK.green); coin(g, 27, 96, 17, INK.green, INK.red); coin(g, 73, 96, 17, INK.blue, INK.red); },
  suo3: g => { stick(g, 50, 36, 46, INK.blue); stick(g, 28, 91, 46, INK.green); stick(g, 72, 91, 46, INK.green); },
  suo5: g => { stick(g, 24, 36, 46, INK.green); stick(g, 76, 36, 46, INK.blue); stick(g, 50, 64, 46, INK.red); stick(g, 24, 92, 46, INK.blue); stick(g, 76, 92, 46, INK.green); },
  wild: g => { blossom(g, 50, 51, 43); label(g, 'WILD', '#7c1218'); },
  scatter: g => { // chữ Hồ (Ù) mạ vàng trên huy hiệu sơn đỏ
    const gold = g.createLinearGradient(0, 6, 0, 122); [[0, '#fffbd6'], [.38, '#ffd84f'], [.56, '#e8971f'], [.74, '#ffe27a'], [1, '#c9701a']].forEach(c => gold.addColorStop(...c));
    const halo = g.createRadialGradient(50, 64, 6, 50, 64, 64); halo.addColorStop(0, '#ffb03a'); halo.addColorStop(.55, '#e2451f'); halo.addColorStop(1, 'rgba(178,24,24,0)');
    disc(g, 50, 64, 64, halo);
    for (let i = 0; i < 18; i++) { // tia sáng dài ngắn xen kẽ
      const a = i * TAU / 18, r = i % 2 ? 52 : 63; g.fillStyle = i % 2 ? 'rgba(255,226,130,.45)' : 'rgba(255,205,84,.7)';
      g.beginPath(); g.moveTo(50, 64); g.lineTo(50 + Math.cos(a - .06) * r, 64 + Math.sin(a - .06) * r); g.lineTo(50 + Math.cos(a + .06) * r, 64 + Math.sin(a + .06) * r); g.fill();
    }
    disc(g, 50, 64, 44, 'rgba(150,14,20,.72)');
    g.save(); g.translate(50, 64); g.scale(1.16, 1.16); g.lineJoin = 'round';
    g.lineWidth = 13; g.strokeStyle = '#5c0a10'; g.stroke(PATHS.hu); g.lineWidth = 7; g.strokeStyle = '#ffeeb0'; g.stroke(PATHS.hu); g.lineWidth = 3.5; g.strokeStyle = '#a8260f'; g.stroke(PATHS.hu); g.restore();
    glyph(g, 'hu', 50, 64, 116, gold);
    for (const [x, y, r] of [[-6, 20, 7], [106, 30, 5], [101, 108, 7], [2, 112, 4.5]]) blob(g, `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, '#fffbe0');
  },
};
const SKIN = { // mặt sáng, mặt tối, cạnh trên, lưng
  base: ['#fffaec', '#ecdcb8', '#cdb788', '#0f6a50', '#07382c'],
  wild: ['#fff1b4', '#e9b244', '#b67a1e', '#a3211f', '#5d0f14'],
  scatter: ['#e8402c', '#8e1118', '#ffd257', '#d98a1f', '#6d3a08'],
};

// Quân nằm trên bàn, nhìn hơi từ phía dưới: mặt ngà, cạnh ngà, rồi lưng ngọc.
function paintTile(g, s, w, h) {
  const [hi, lo, side, back, deep] = SKIN[s] || SKIN.base, r = w * .13, t = h * .115, f = h - t;
  const box = (y, hh, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(0, y, w, hh, r); g.fill(); };
  const grad = (x1, y1, ...st) => { const q = g.createLinearGradient(0, 0, x1, y1); st.forEach((c, i) => q.addColorStop(i / (st.length - 1), c)); return q; };
  g.save(); g.shadowColor = 'rgba(0,20,14,.6)'; g.shadowBlur = w * .09; g.shadowOffsetY = h * .035; box(t, f, deep); g.restore();
  box(t, f, grad(w, 0, back, back, deep));
  box(t * .5, f, side);
  box(0, f, grad(w * .7, f, hi, hi, lo));
  g.save(); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(1, w * .018); g.beginPath(); g.roundRect(w * .02, w * .02, w * .96, f - w * .04, r * .9); g.stroke(); g.restore();
  // khắc chìm: vệt sáng ở mép dưới nét
  const art = document.createElement('canvas'); art.width = Math.ceil(w); art.height = Math.ceil(f);
  const a = art.getContext('2d'), k = Math.min(w * .86 / 100, f * .92 / 128);
  a.translate((w - 100 * k) / 2, (f - 128 * k) / 2); a.scale(k, k); FACE[s](a);
  g.save(); g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowOffsetY = Math.max(1, w * .014); g.drawImage(art, 0, 0); g.restore();
  g.save(); g.beginPath(); g.roundRect(0, 0, w, f, r); g.clip();
  g.fillStyle = grad(w, f * .6, 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)'); g.fillRect(0, 0, w, f); g.restore();
}
