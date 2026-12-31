// Âm thanh tổng hợp bằng mô hình vật lý đơn giản, không dùng file thu sẵn.
const rand = (a, b) => a + Math.random() * (b - a);
const SYNTH = {
  // Vật cứng va nhau: tổng các mode dao động tắt dần cộng tiếng click
  modes(sr, dur, list, noise = 0, noiseDecay = .002) {
    const out = new Float32Array(sr * dur | 0);
    for (const [f, amp, dec] of list) {
      const p = rand(0, 6.28), w = 6.2832 * f / sr;
      for (let i = 0; i < out.length; i++) out[i] += amp * Math.sin(w * i + p) * Math.exp(-i / sr / dec);
    }
    for (let i = 0; i < out.length; i++) out[i] += noise * rand(-1, 1) * Math.exp(-i / sr / noiseDecay);
    return out;
  },
  mix(sr, dur, parts) { // [mẫu, trễ, âm lượng]
    const out = new Float32Array(sr * dur | 0);
    for (const [b, at, v] of parts) { const o = at * sr | 0; for (let i = 0; i < b.length && i + o < out.length; i++) out[i + o] += b[i] * v; }
    return out;
  },
  clack(sr) { // hai quân nhựa cứng chạm nhau, nảy nhẹ một lần
    const k = rand(.92, 1.08), hit = q => SYNTH.modes(sr, .12, [[1850 * k * q, .5, .014], [2930 * k * q, .75, .011], [4410 * k, .5, .007], [6720 * k, .3, .004], [9100 * k, .15, .002]], .5, .0012);
    return SYNTH.mix(sr, .2, [[hit(1), 0, .8], [hit(1.04), rand(.014, .034), .3]]);
  },
  thunk(sr) { // hàng quân đập xuống mặt bàn gỗ
    const wood = SYNTH.modes(sr, .3, [[128, .9, .05], [247, .6, .035], [412, .4, .022], [780, .2, .012]], .25, .006);
    return SYNTH.mix(sr, .34, [[wood, 0, .9], [SYNTH.clack(sr), .001, .5], [SYNTH.clack(sr), .011, .4], [SYNTH.clack(sr), .024, .25]]);
  },
  shatter(sr) {
    const parts = [[SYNTH.modes(sr, .5, [[95, .8, .07], [210, .4, .04]], .7, .035), 0, .7]];
    for (let i = 0; i < 16; i++) { const t = Math.random() ** 1.8 * .42; parts.push([SYNTH.clack(sr), t, .55 * (1 - t * 1.7)]); }
    return SYNTH.mix(sr, .7, parts);
  },
  pluck(sr, f, dur = 2.4) { // dây đàn tranh, thuật toán Karplus-Strong
    const n = sr / f - .5, len = Math.floor(n), frac = n - len, out = new Float32Array(sr * dur | 0), line = new Float32Array(len + 1);
    let lp = 0;
    for (let i = 0; i <= len; i++) { lp += .72 * (rand(-1, 1) - lp); line[i] = lp; }
    const pick = Math.max(1, len * .13 | 0), raw = line.slice();
    for (let i = 0; i <= len; i++) line[i] = raw[i] - raw[(i + pick) % (len + 1)];
    const loss = Math.pow(.001, 1 / (f * (1.1 + 260 / f)));
    let pos = 0, prev = 0;
    for (let i = 0; i < out.length; i++) {
      const x = line[pos], nx = line[(pos + 1) % (len + 1)], v = x * frac + nx * (1 - frac), y = loss * (.5 * v + .5 * prev);
      prev = v; line[pos] = y; pos = (pos + 1) % (len + 1);
      out[i] = v * Math.min(1, (out.length - i) / (sr * .2));
    }
    return out;
  },
  drum(sr) {
    const out = new Float32Array(sr * .9 | 0); let p = 0, p2 = 0, lp = 0;
    for (let i = 0; i < out.length; i++) {
      const t = i / sr, f = 66 + 70 * Math.exp(-t / .035);
      p += 6.2832 * f / sr; p2 += 6.2832 * f * 1.59 / sr; lp += .12 * (rand(-1, 1) - lp);
      out[i] = Math.sin(p) * Math.exp(-t / .2) + .35 * Math.sin(p2) * Math.exp(-t / .08) + 1.6 * lp * Math.exp(-t / .018);
    }
    return out;
  },
  gong(sr) {
    const out = new Float32Array(sr * 4.5 | 0);
    for (const [m, a, d] of [[1, 1, 1.9], [1.48, .6, 1.6], [2.03, .7, 1.4], [2.71, .5, 1.1], [3.36, .45, .9], [4.17, .4, .75], [5.43, .3, .55], [6.79, .24, .42], [8.21, .18, .3], [10.3, .12, .22]]) {
      const w = 6.2832 * 98 * m / sr, p = rand(0, 6), rise = .004 + m * .009, beat = 6.2832 * rand(.6, 2.2) / sr;
      for (let i = 0; i < out.length; i++) { const t = i / sr; out[i] += a * Math.sin(w * i + p) * (1 + .3 * Math.sin(beat * i)) * (1 - Math.exp(-t / rise)) * Math.exp(-t / d); }
    }
    return out;
  },
  coin(sr) {
    const k = rand(.9, 1.12), hit = SYNTH.modes(sr, .5, [[2540 * k, .5, .1], [4130 * k, .6, .13], [6870 * k, .4, .08], [9340 * k, .25, .05]], .2, .001);
    return SYNTH.mix(sr, .55, [[hit, 0, .7], [hit, rand(.05, .08), .35]]);
  },
  chirp(sr) { // tiếng chim sẻ: các nốt ngắn quét cao độ
    const out = new Float32Array(sr * .95 | 0); let at = 0;
    for (let n = 0; n < 5; n++) {
      const len = rand(.05, .085), hi = rand(4700, 5600), lo = rand(3000, 3500); let p = 0;
      for (let i = 0; i < len * sr; i++) {
        const u = i / (len * sr), f = u < .3 ? lo + (hi - lo) * u / .3 : hi - (hi - lo) * .8 * (u - .3) / .7;
        p += 6.2832 * (f + 140 * Math.sin(u * 40)) / sr;
        out[(at * sr | 0) + i] = Math.sin(Math.PI * u) ** .7 * (Math.sin(p) + .18 * Math.sin(2 * p)) * .7;
      }
      at += len + rand(.05, .13);
    }
    return out;
  },
};

const midi = n => 440 * 2 ** ((n - 69) / 12);
// Giai điệu ngũ cung tự viết: [cao độ MIDI, số phách]; 0 là nghỉ
const TUNE = [[74, 1], [76, 1], [79, 2], [81, 1], [79, 1], [76, 2], [74, 1], [71, 1], [69, 1], [71, 1], [74, 3], [0, 1],
  [76, 1], [79, 1], [81, 2], [83, 1], [81, 1], [79, 2], [81, 1], [79, 1], [76, 1], [74, 1], [76, 3], [0, 1],
  [83, 1.5], [81, .5], [79, 1], [76, 1], [79, 2], [74, 2], [76, 1], [74, 1], [71, 1], [69, 1], [71, 3], [0, 1],
  [69, 1], [71, 1], [74, 2], [76, 1], [79, 1], [76, 2], [74, 1], [71, 1], [69, 1], [67, 1], [67, 3], [0, 1]];
const BASS = [43, 50, 40, 47, 48, 43, 50, 50, 43, 40, 45, 50, 48, 50, 43, 43]; // mỗi nốt bốn phách

function makeSound(ctx) {
  const sr = ctx.sampleRate, bank = {}, strings = {};
  const buf = d => {
    const peak = d.reduce((a, v) => Math.max(a, Math.abs(v)), 0) || 1;
    const b = ctx.createBuffer(1, d.length, sr), o = b.getChannelData(0); d.forEach((v, i) => o[i] = v / peak); return b;
  };
  for (const [k, n] of Object.entries({ clack: 7, thunk: 3, shatter: 3, drum: 1, gong: 1, coin: 4, chirp: 3 })) bank[k] = Array.from({ length: n }, () => buf(SYNTH[k](sr)));

  const out = ctx.createDynamicsCompressor(), sfx = ctx.createGain(), music = ctx.createGain(), room = ctx.createConvolver(), wet = ctx.createGain();
  out.threshold.value = -14; out.ratio.value = 5; music.gain.value = .3; wet.gain.value = .32;
  const ir = ctx.createBuffer(2, sr * 1.5, sr); // phòng gỗ vang khoảng 1,5 giây
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / sr; lp += (.55 * Math.exp(-t * 2) + .06) * (rand(-1, 1) - lp); d[i] = lp * Math.exp(-t / .26); } }
  room.buffer = ir;
  sfx.connect(out); music.connect(out); sfx.connect(room); music.connect(room); room.connect(wet); wet.connect(out); out.connect(ctx.destination);

  function start(b, bus, vol, pan, rate, at) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); // iOS dưới 14.1 không có pan
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; if (p.pan) p.pan.value = pan; s.connect(g); g.connect(p); p.connect(bus); s.start(at); return s;
  }
  const play = (k, { vol = .6, pan = 0, rate = rand(.95, 1.05), delay = 0 } = {}) => start(bank[k][Math.random() * bank[k].length | 0], sfx, vol, pan, rate, ctx.currentTime + delay);
  function note(n, at, vol = .5, bus = sfx, pan = 0) {
    const s = start(strings[n] || (strings[n] = buf(SYNTH.pluck(sr, midi(n)))), bus, vol, pan, 1, at);
    if (vol > .3) for (let i = 0; i < 8; i++) s.playbackRate.linearRampToValueAtTime(1 + (i % 2 ? .006 : -.002), at + .22 + i * .09); // nhấn dây
  }
  const run = (notes, gap = .07, vol = .5) => notes.forEach((n, i) => note(n, ctx.currentTime + i * gap, vol, sfx, i / notes.length - .5));

  let i = 0, bar = 0, tm = 0, tb = 0, fast = false;
  function tick() { // gọi định kỳ, xếp lịch trước 0,3 giây
    const beat = fast ? .36 : .5, now = ctx.currentTime;
    if (tm < now - 1) tm = tb = now + .1, i = bar = 0;
    while (tm < now + .3) { const [n, d] = TUNE[i++ % TUNE.length]; if (n) { note(n, tm, .5, music, .15); if (d >= 2) note(n - 12, tm + .03, .22, music, .1); } tm += d * beat; }
    while (tb < now + .3) {
      const b = BASS[bar++ % BASS.length]; [0, 7, 12, 7].forEach((x, j) => note(b + x, tb + j * beat, j ? .2 : .42, music, -.25));
      if (fast) for (const j of [0, 1.5, 2, 3]) start(bank.drum[0], music, j ? .4 : .8, 0, j ? 1.3 : 1, tb + j * beat);
      tb += 4 * beat;
    }
  }
  return { play, note, run, tick, sfx, music, out, setFast(v) { fast = v; } };
}
if (typeof module !== 'undefined') module.exports = { SYNTH };
