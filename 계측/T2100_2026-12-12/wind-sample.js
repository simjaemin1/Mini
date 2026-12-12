// T2100 덧: 마을 밖 땅 자리의 바람 노출(가림 0) 나눔 — 날 338(첫 겨울 가장 추운 밤) · 무작위 땅 자리 N · 계측 · 제품 0
const path = require('path'), ROOT = path.join(__dirname, '../..');
const Wind = require(path.join(ROOT, 'server/wind')), Terr = require(path.join(ROOT, 'server/terrain'));
Wind.bindTerrain({
  isRock: (x, y) => { if (x < 0 || y < 0 || x >= 70016 || y >= 130016) return false; const tx = Math.floor(x / 32), ty = Math.floor(y / 32); return Terr.isRockCellLocal('hanbando', tx * 32 + 16, ty * 32 + 16); },
  forestMult: (x, y) => { try { return Terr.getForestMultiplier('hanbando', x, y); } catch (e) { return 1; } },
});
let s = 12345; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const D = +(process.argv[2] || 338), N = +(process.argv[3] || 3000), xs = [];
for (let i = 0; xs.length < N && i < N * 20; i++) {
  const x = rnd() * 70016, y = rnd() * 130016;
  if (Terr.isWaterCellLocal('hanbando', x, y) || Terr.isRockCellLocal('hanbando', x, y)) continue;
  xs.push(Wind.exposureAt(x, y, D, 0) || 0);
}
xs.sort((a, b) => a - b); const q = (p) => +xs[Math.floor(p * (xs.length - 1))].toFixed(3);
const share = (t) => +(xs.filter((v) => v >= t).length / xs.length * 100).toFixed(1);
console.log(JSON.stringify({ D, n: xs.length, p10: q(0.1), p50: q(0.5), p90: q(0.9), max: q(1), 'ge0.1%': share(0.1), 'ge0.2%': share(0.2), 'ge0.3%': share(0.3), 'ge0.5%': share(0.5) }));
