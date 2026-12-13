// T2201 — 임업1 둘레(T2194 멈춘 자리 · 둘째 마디 들머리 ±900 px)의 붙은 줄기 쌍 전수 + 쌍 둘레 ±80 px 의 나무 · 바위 원(쌍 가운데 기준 상대 자리)
//   node --experimental-sqlite pairs.js <base.db 사본> <out.json>
const path = require('path'), fs = require('fs');
const ROOT = path.join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39942', DB_PATH: process.argv[2], ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
const H = Zone.__testBind();
(async () => {
  await new Promise((r) => setTimeout(r, 20000));
  const pts = [[25673, 111147], [26701, 112167]];
  for (const [x, y] of pts) H._t2182Wake(x, y);
  const U = new Map();
  for (const [x0, y0] of pts) for (let dx = -980; dx <= 980; dx += 3) for (let dy = -980; dy <= 980; dy += 3) { const b = H.treeBlockerAt(x0 + dx, y0 + dy); if (b) U.set(b.x + ',' + b.y, b); }
  const L = [...U.values()];
  const inBox = (b) => pts.some(([x0, y0]) => Math.abs(b.x - x0) <= 900 && Math.abs(b.y - y0) <= 900);
  const pairs = [];
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    if (!inBox(L[i]) || !inBox(L[j])) continue;
    const d = Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y); if (!(d < L[i].R + L[j].R)) continue;
    const mx = (L[i].x + L[j].x) / 2, my = (L[i].y + L[j].y) / 2;
    const near = L.filter((b) => Math.abs(b.x - mx) <= 80 && Math.abs(b.y - my) <= 80).map((b) => [+(b.x - mx).toFixed(3), +(b.y - my).toFixed(3), b.R]);
    pairs.push({ d: +d.toFixed(2), near });
  }
  fs.writeFileSync(process.argv[3], JSON.stringify({ at: pts, trunks: L.filter(inBox).length, pairs }));
  _l(JSON.stringify({ trunks: L.filter(inBox).length, pairs: pairs.length }));
  process.exit(0);
})();
