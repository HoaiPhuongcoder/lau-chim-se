// Luật chơi thuần, không đụng giao diện. Chạy `node engine.js` để tự kiểm tra và đo tỉ lệ trả thưởng.
const COLS = 5, ROWS = 4, UNIT = 100; // tiền thưởng = điểm * cược / UNIT
const PAY = { // điểm cho 3, 4, 5 cột liền nhau
  fa: [34, 110, 320], zhong: [27, 84, 230], bai: [20, 60, 150], wan: [15, 44, 110],
  tong5: [11, 30, 76], suo5: [10, 26, 65], tong2: [7, 20, 50], suo3: [6, 17, 40], tong1: [5, 12, 30],
};
const WEIGHT = { fa: 8, zhong: 9, bai: 10, wan: 11, tong5: 12, suo5: 12, tong2: 13, suo3: 13, tong1: 13, scatter: 2, wild: 2 };
const MULT = [1, 2, 3, 5], FREE_MULT = [2, 4, 6, 10];

// Wild chỉ ra ở cột 2, 3, 4
const BAG = [0, 1, 2, 3, 4].map(c => Object.entries(WEIGHT).filter(([s]) => s !== 'wild' || (c > 0 && c < 4)));
const SUM = BAG.map(b => b.reduce((a, [, w]) => a + w, 0));
function draw(col, rnd = Math.random) {
  let x = rnd() * SUM[col];
  for (const [s, w] of BAG[col]) if ((x -= w) < 0) return s;
  return BAG[col][0][0];
}

// grid[cột][hàng]
function findWins(grid) {
  const wins = [];
  for (const s in PAY) {
    const cells = [];
    let ways = 1, n = 0;
    for (; n < COLS; n++) {
      const hit = [...grid[n].keys()].filter(r => grid[n][r] === s || grid[n][r] === 'wild');
      if (!hit.length) break;
      ways *= hit.length;
      hit.forEach(r => cells.push([n, r]));
    }
    if (n >= 3) wins.push({ s, n, ways, cells, pay: PAY[s][n - 3] * ways });
  }
  return wins;
}

function playSpin(free = false, rnd = Math.random) {
  const mults = free ? FREE_MULT : MULT;
  let grid = Array.from({ length: COLS }, (_, c) => Array.from({ length: ROWS }, () => draw(c, rnd)));
  const start = grid, steps = [];
  let points = 0;
  for (let wins; (wins = findWins(grid)).length;) {
    const mult = mults[Math.min(steps.length, mults.length - 1)];
    const win = mult * wins.reduce((a, w) => a + w.pay, 0);
    const gone = new Set(wins.flatMap(w => w.cells.map(([c, r]) => c + ',' + r)));
    grid = grid.map((col, c) => {
      const keep = col.filter((_, r) => !gone.has(c + ',' + r));
      return [...Array.from({ length: ROWS - keep.length }, () => draw(c, rnd)), ...keep];
    });
    points += win;
    steps.push({ wins, mult, win, gone, next: grid });
  }
  const birds = grid.flat().filter(s => s === 'scatter').length;
  return { start, steps, points, birds, freeWon: birds >= 3 ? 10 + 2 * (birds - 3) : 0 };
}

if (typeof module !== 'undefined' && require.main === module) {
  const assert = require('assert');
  const g = [['fa', 'fa', 'bai', 'wan'], ['wild', 'fa', 'suo3', 'suo3'], ['fa', 'bai', 'suo3', 'suo3'], ['tong2', 'tong2', 'tong2', 'tong2'], ['fa', 'fa', 'fa', 'fa']];
  const w = findWins(g);
  assert.deepEqual(w.map(x => [x.s, x.n, x.ways, x.pay]), [['fa', 3, 4, 4 * PAY.fa[0]], ['bai', 3, 1, PAY.bai[0]]]);
  assert.equal(findWins([['scatter'], ['scatter'], ['scatter'], ['scatter'], ['scatter']]).length, 0);
  const N = +process.argv[2] || 3e5; let base = 0, freeP = 0, trig = 0, hit = 0, max = 0;
  for (let i = 0; i < N; i++) {
    let r = playSpin(), t = r.points, left = r.freeWon;
    base += r.points; if (r.points) hit++; if (left) trig++;
    while (left-- > 0) { const f = playSpin(true); freeP += f.points; t += f.points; left += f.freeWon; }
    max = Math.max(max, t);
  }
  const rtp = (base + freeP) / N / UNIT;
  console.log({ rtp, base: base / N / UNIT, free: freeP / N / UNIT, hit: hit / N, trigger: '1/' + (N / trig).toFixed(0), maxX: max / UNIT });
  assert(rtp > .93 && rtp < .99, 'RTP lệch mục tiêu 96-97%');
}
