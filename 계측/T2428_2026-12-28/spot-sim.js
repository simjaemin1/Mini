// [T2428] 판 없이 셈(T2426 home-sim 사본 — 목표만 터 · 쉼터) — spot-hook 이 떨군 지도에서 칸 말만 따르는 손(말한 쪽으로 곧게만 걷고 막히면 섬 · 네 칸마다 새 답): 목표에서 R0 ~ R1 칸 밖에서 시작 → 목표 두 칸 안에 들면 됨
//   node spot-sim.js <지도 폴더> [i/n]   KIND=lot|shelter · CAP=상한 걸음(그 밖에서 시작하면 뺌 · 기본 310) · OLD=1 종전 글 · HAND=mid|key · STRIDE=4(0 = 토막 끝까지) · K=마을마다 시작 · R0 · R1 · AT=칸x:칸y V=마을 TR=1 자취
//   답은 제품 글자(`_t2424Way`)를 그대로 떼어 부른다.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..'), F = Math.floor, S = 32, E = process.env;
const DW = require(path.join(ROOT, 'public/dir-word.js')).dirWord, HAND = E.HAND || 'mid', STRIDE = E.STRIDE == null ? 4 : +E.STRIDE, OLD = E.OLD === '1', K = +E.K || 12, KIND = E.KIND || 'lot', CAP = +E.CAP || 310, R0 = +E.R0 || 10, R1 = +E.R1 || 180;
const Z = fs.readFileSync(path.join(ROOT, 'server/zone.js'), 'utf8'), cut = (n) => { const i = Z.indexOf('function ' + n + '('); return Z.slice(i, Z.indexOf('\n}\n', i) + 2); }, con = (n) => new RegExp(`const ${n} = .*`).exec(Z)[0].replace('const', 'var') + '\n';
let wall = null; const ANG = {}; for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, w = DW(Math.cos(a), Math.sin(a)), o = ANG[w] = ANG[w] || { x: 0, y: 0 }; o.x += Math.cos(a); o.y += Math.sin(a); }
for (const [x, y] of [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]) { ANG[DW(x, y)].k = Math.atan2(y, x); ANG[DW(x, y)].kv = [x, y]; }
const X = vm.createContext({ Math, Map, Set, Infinity, ZONE: { zoneWidth: Infinity, zoneHeight: Infinity }, Onboarding: { dirWord: DW }, isTerrainBlockedLocal: (x, y) => wall(x, y), _t2358Bare: () => true, isBlockedByWall: () => false, _t2182KeyVec: (w) => ANG[w].kv });
vm.runInContext(con('_T2262_STEP') + con('T2424_LEG') + cut('_t2424At') + cut('_t2424Way'), X); const way = vm.runInContext('_t2424Way', X), ang = (w) => HAND === 'key' ? ANG[w].k : Math.atan2(ANG[w].y, ANG[w].x);
const [pi, pn] = (process.argv[3] || '0/1').split('/').map(Number), T = { n: 0, bad: 0, line: 0, walked: 0, best: 0, asks: 0, ms: 0, short: 0, by: {} };
fs.readdirSync(process.argv[2]).filter((f) => f.endsWith('.json') && f.includes('-' + KIND)).sort().forEach((f, vi) => { if (vi % pn !== pi || (E.V && !f.startsWith(E.V + '-'))) return;
  const M = JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')), D = new Uint16Array(new Uint8Array(fs.readFileSync(path.join(process.argv[2], f.replace('.json', '.bin')))).buffer), N = 2 * M.R + 1, x0 = M.cx - M.R, y0 = M.cy - M.R;
  wall = (x, y) => { const r = M.rows[F(y / S) - y0]; return !(r && r[F(x / S) - x0] === '.'); };
  const dist = new Float64Array(N * N); for (let i = 0; i < D.length; i++) dist[i] = D[i] === 65535 ? Infinity : D[i] / 10;
  const FL = { S: { dist, N, ox: x0, oy: y0 }, z: { x: M.x, y: M.y }, site: new Set(M.sites.map(([x, y]) => x * 131072 + y)), reach: 1e9, near: 64 }, there = (p) => FL.site.has(F(p.x / S) * 131072 + F(p.y / S));
  let sd = 11 + vi; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ST = [];
  if (E.AT) { const [a, b] = E.AT.split(':').map(Number); ST.push([a * S + 16, b * S + 16, dist[(b - y0) * N + a - x0]]); }
  else for (let t = 0; t < 4000 && ST.length < K; t++) { const r = R0 + rnd() * (R1 - R0), a = rnd() * 2 * Math.PI, x = M.cx + F(Math.cos(a) * r), y = M.cy + F(Math.sin(a) * r), d = dist[(y - y0) * N + x - x0]; if (d <= CAP) ST.push([x * S + 16, y * S + 16, d]); }
  for (const [sx, sy, best] of ST) { let p = { x: sx, y: sy }, walked = 0, last = null, still = 0, tr = [], ok = false; T.n++;
    for (let i = 0; i < 1500 && still < 3 && walked < best * 3 + 200; i++) { if (there(p)) { ok = true; break; }
      let w, d; const A = OLD ? { ok: true, line: true } : way(FL, p.x, p.y, last); T.asks++; if (!A.ok) break;
      if (A.line) { w = DW(M.x - p.x, M.y - p.y); d = Math.hypot(M.x - p.x, M.y - p.y) / S; if (!i) T.line++; } else { w = A.dir; d = A.n; if (d <= 3) T.short++; }
      last = A.line ? null : w; tr.push(`${A.line ? '곧' : '길'}:${w}${Math.round(d)}`);
      const a = ang(w), go = (STRIDE ? Math.min(d, STRIDE) : d) * S; let g = 0; for (; g < go && !there(p); g += 8) { const q = { x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8 }; if (wall(q.x, q.y)) break; p = q; }
      still = g ? 0 : still + 1; walked += g / S; }
    if (E.TR) console.log(tr.join(' ')); if (!ok) { T.bad++; T.by[M.name] = (T.by[M.name] || 0) + 1; if (E.ROWS) console.log(M.name + '-' + M.kind, F(sx / S), F(sy / S), '길', best, '끝', F(p.x / S), F(p.y / S)); } else { T.walked += walked; T.best += best; } } });
console.log(JSON.stringify({ KIND, HAND, STRIDE, OLD, R: [R0, R1], n: T.n, bad: T.bad, ratio: +(T.walked / T.best).toFixed(3), firstLine: T.line, shortLegs: +(T.short / T.asks).toFixed(3), by: T.by }));
