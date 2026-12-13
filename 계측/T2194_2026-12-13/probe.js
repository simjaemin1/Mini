// 임업1 멈춘 자리 둘레 줄기 · 그 자리에서 키 W 걸음(서버 덩이 그대로는 아니고 H 술어로) 보기
const ROOT = require('path').join(__dirname, '..', '..');
Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: '39941', DB_PATH: process.argv[2], ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
require(ROOT + '/scripts/lib-port').noCentral();
const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
const Zone = require(ROOT + '/server/zone.js'); console.log = _l;
const H = Zone.__testBind();
(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(20000); const pts = [[25673, 111147], [26701, 112167]];
  for (const [x, y] of pts) { try { _l('wake', H._t2182Wake(x, y), H.resourcesSize()); } catch (e) { _l('wake err', String(e).slice(0, 100)); } }
  const [X, Y] = pts[0]; const seen = new Map();
  for (let dx = -60; dx <= 60; dx += 1) for (let dy = -60; dy <= 60; dy += 1) { const b = H.treeBlockerAt(X + dx, Y + dy); if (b) seen.set(b.x + ',' + b.y, b); }
  _l(JSON.stringify({ res: H.resourcesSize(), trees: [...seen.values()].map((b) => [Math.round((b.x - X) * 100) / 100, Math.round((b.y - Y) * 100) / 100, b.R]) }));
  // 붙은 줄기 쌍(중심 사이 < 두 콜라이더 합 = 몸이 못 지나는 덩이) — 둘레 네모 안 나무 전수
  const T = []; for (const [x0, y0] of pts) for (let dx = -900; dx <= 900; dx += 3) for (let dy = -900; dy <= 900; dy += 3) { const b = H.treeBlockerAt(x0 + dx, y0 + dy); if (b) T.push(b); }
  const U = new Map(); for (const b of T) U.set(b.x + ',' + b.y, b); const L = [...U.values()];
  let fused = 0, inFused = new Set();
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const d = Math.hypot(L[i].x - L[j].x, L[i].y - L[j].y); if (d < L[i].R + L[j].R) { fused++; inFused.add(i); inFused.add(j); } }
  _l(JSON.stringify({ trunks: L.length, fusedPairs: fused, trunksInFused: inFused.size }));
  process.exit(0);
})();
