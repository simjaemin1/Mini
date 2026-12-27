// [T2424] 판 없이 셈 — ring-hook 이 떨군 마을 지도(땅 + 걸음)에서 칸 말만 따르는 손: 먼 들판(90 ~ 300칸)에서 시작 → 서버 답(`_t2424Way` 제품 글자) → 90칸 안은 화면 안내(`onbLotSpotPick` 제품 글자)
//   node far-sim.js <지도 폴더> [i/n]   HAND=mid(낱말 폭의 가운데)|key(여덟 키 쪽) · STRIDE=칸(답을 새로 듣기까지 걷는 칸 · 0 = 토막 끝까지) · LINE=word|aim(「빈터는 △으로 n걸음」을 낱말로 걷나 목표로 걷나) · OLD=1 종전 글 · K=마을마다 시작 자리
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), F = Math.floor, S = 32;
const DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord, E = process.env, HAND = E.HAND || 'mid', STRIDE = E.STRIDE == null ? 4 : +E.STRIDE, LINE = E.LINE || 'word', OLD = E.OLD === '1', K = +E.K || 24;
const L = fs.readFileSync(path.join(ROOT, 'public/client/70-lobby.js'), 'utf8'), a0 = L.indexOf('function onbLotSpotPick('), a1 = L.indexOf('\n}\n', L.indexOf('function onbLotField(')) + 2;
const XC = vm.createContext({ Math, Set, Map, Infinity, Float64Array, Int8Array }); vm.runInContext(L.slice(a0, a1), XC); const pick = vm.runInContext('onbLotSpotPick', XC);
const Z = fs.readFileSync(path.join(ROOT, 'server/zone.js'), 'utf8'), cut = (n) => { const i = Z.indexOf('function ' + n + '('); return Z.slice(i, Z.indexOf('\n}\n', i) + 2); };
let wall = null; const XS = vm.createContext({ Math, Map, Set, Infinity, ZONE: { zoneWidth: Infinity, zoneHeight: Infinity }, Onboarding: { dirWord: DW }, isTerrainBlockedLocal: (x, y) => wall(x, y), _t2358Bare: () => true, isBlockedByWall: () => false });
XS._t2182KeyVec = (w) => ANG[w].kv; vm.runInContext(/const _T2262_STEP = .*;/.exec(Z)[0].replace('const', 'var') + '\n' + /const T2424_LEG = \d+;/.exec(Z)[0].replace('const', 'var') + cut('_t2424At') + cut('_t2424Way'), XS); const way = vm.runInContext('_t2424Way', XS);
const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
for (const [x, y] of [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]) { ANG[DW(x, y)].k = Math.atan2(y, x); ANG[DW(x, y)].kv = [x, y]; }
const ang = (w) => HAND === 'key' ? ANG[w].k : Math.atan2(ANG[w].y, ANG[w].x);
const [pi, pn] = (process.argv[3] || '0/1').split('/').map(Number), T = { n: 0, bad: 0, turn: 0, flip: 0, walked: 0, best: 0, ms: 0, asks: 0, mx: 0, by: {} };
fs.readdirSync(process.argv[2]).filter((f) => f.endsWith('.json')).sort().forEach((f, vi) => { if (vi % pn !== pi || (E.V && f !== E.V + '.json')) return;
  const M = JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')), D = new Uint16Array(new Uint8Array(fs.readFileSync(path.join(process.argv[2], f.replace('.json', '.bin')))).buffer), N = 2 * M.R + 1, x0 = M.cx - M.R, y0 = M.cy - M.R;
  wall = (x, y) => { const r = M.rows[F(y / S) - y0]; return !(r && r[F(x / S) - x0] === '.'); };
  const dist = new Float64Array(N * N); for (let i = 0; i < D.length; i++) dist[i] = D[i] === 65535 ? Infinity : D[i] / 10;
  const FL = { S: { dist, N, ox: x0, oy: y0 }, z: { x: M.x, y: M.y }, site: new Set(M.sites.map(([x, y]) => x * 131072 + y)), reach: Infinity }, lot = { x: M.x, y: M.y, r: M.r }, bad = (x, y) => wall(x * S + 16, y * S + 16);
  let sd = 11 + vi; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const ST = []; for (let t = 0; t < 4000 && ST.length < K; t++) { const r = 92 + rnd() * 208, a = rnd() * 2 * Math.PI, x = F(M.x / S + Math.cos(a) * r), y = F(M.y / S + Math.sin(a) * r), d = dist[(y - y0) * N + x - x0]; if (d < Infinity && d < 420) ST.push([x * S + 16, y * S + 16, d]); }
  if (E.AT) { const [a, b] = E.AT.split(':').map(Number); ST.length = 0; ST.push([a * S + 16, b * S + 16, dist[(b - y0) * N + a - x0]]); }
  for (const [sx, sy, best] of ST) { let p = { x: sx, y: sy }, ok = false, walked = 0, last = null, turn = 0, flip = 0, prev = null, tr = []; const lim = best * 3 + 200;
    for (let i = 0; i < 1500 && walked < lim; i++) { if (FL.site.has(F(p.x / S) * 131072 + F(p.y / S))) { ok = true; break; }
      const far = Math.hypot(p.x - M.x, p.y - M.y) > M.r * 9; let w, d, aim = null, src; const PK = far ? null : pick(p, lot, S, bad, wall, DW, M.id); if (PK && E.NOCUT) PK.cut = false;
      if (OLD && far) src = 'line'; else if (far || (!OLD && PK && PK.cut)) { const t0 = performance.now(), A = way(FL, p.x, p.y, last); const e = performance.now() - t0; T.ms += e; T.asks++; T.mx = Math.max(T.mx, e); if (!A.ok) break; src = A.line ? 'line' : 'srv'; w = A.dir; d = A.n; }
      else { const A = PK; if (!A) break; src = A.straight ? 'line' : 'cl'; if (!A.straight) { w = DW(A.x - p.x, A.y - p.y); d = A.steps; } }
      if (src === 'line') { w = DW(M.x - p.x, M.y - p.y); d = Math.hypot(M.x - p.x, M.y - p.y) / S; if (LINE === 'aim' || !far) aim = Math.atan2(M.y - p.y, M.x - p.x); }
      if (last && w !== last) turn++; if (prev && src !== prev) flip++; last = w; prev = src; if (E.TR) tr.push(`${src}:${w}${Math.round(d)}`);
      const a = aim != null ? aim : ang(w), go = (STRIDE && far ? Math.min(d, STRIDE) : d) * S; let g = 0;
      for (; g < go; g += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wall(q.x, q.y)) break; p = q; if (aim != null && FL.site.has(F(p.x / S) * 131072 + F(p.y / S))) break; }
      if (g === 0) walked += 1; walked += g / S; }
    T.n++; if (E.TR) console.log(tr.join(' ')); if (!ok) { T.bad++; T.by[M.name] = (T.by[M.name] || 0) + 1; if (E.ROWS) console.log(M.name, F(sx / S), F(sy / S), 'best', best, 'end', F(p.x / S), F(p.y / S)); } else { T.walked += walked; T.best += best; T.turn += turn; T.flip += flip; } } });
const g = T.n - T.bad || 1; console.log(JSON.stringify({ HAND, STRIDE, LINE, OLD, n: T.n, bad: T.bad, ratio: +(T.walked / T.best).toFixed(3), turn: +(T.turn / g).toFixed(1), flip: +(T.flip / g).toFixed(2), wayMs: +(T.ms / T.asks).toFixed(2), mx: +T.mx.toFixed(1), by: T.by }));
