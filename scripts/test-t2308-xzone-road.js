#!/usr/bin/env node
// @regress unit
// @bait 1
'use strict';
// T2308 — 두 존 걸음표 일꾼(`server/xzone-geo.js`)이 길 규칙(`T1440_ROAD_RULE` · 켬 기본 · T1974) 부팅을 거친다.
//   T2305: 존 본 스레드는 부팅(`_t1440Boot`)이 `RoadRule.bindRoutes` 를 묶지만 일꾼(워커 · 하네스 프로세스)은 존 부팅을 안 거쳐
//   길 끝 고치기(`RoadRule.fixRoute` → `clearLine(R.cellsOf …)`)가 `cellsOf is not a function` 으로 쌍마다 죽었다(e2e-xzone-caravan 시한 · `fetch failed`).
//   ⓐ 켬 — 막힌 담을 돌아가는 작은 격자에서 걸음표(`bfsMatrix`) 뒤 교역로(`_routeProbe.pts`)가 던지지 않고 길을 낸다 · 길 칸은 막힌 칸을 안 밟는다
//   ⓑ 끔(`T1440_ROAD_RULE=0`) — 같은 길(이 격자엔 구조물이 없어 길 규칙이 비킬 것이 없다 — 켬 ↔ 끔 같은 점 줄)
//   미끼 하나: 일꾼의 부팅 줄(`V.__t1440.fresh(ZONE); `)을 지운 사본 → ⓐ 빨강(`cellsOf`).
const assert = require('assert'), cp = require('child_process'), path = require('path');
if (process.argv[2] === '--child') {
  if (process.env.__T2308_BAIT === '1') {
    const Module = require('module'), _c = Module.prototype._compile, ZP = path.join('server', 'xzone-geo.js'), FROM = 'V.__t1440.fresh(ZONE); ';
    Module.prototype._compile = function (content, filename) {
      if (filename.endsWith(ZP)) { const n = content.split(FROM).length - 1; content = content.split(FROM).join(''); process.stderr.write(`BAIT ${n}\n`); }
      return _c.call(this, content, filename);
    };
  }
  const G = require(path.join(__dirname, '..', 'server', 'xzone-geo.js'));
  const { P, SZ } = G._mods();
  const W = 60, H = 40, blk = (x, y) => x < 0 || y < 0 || x >= W || y >= H || (x === 30 && y < 30);   // 가운데 담(아래 10칸만 트임)
  const ta = { isBlocked: blk, isWater: () => false, isBridgeCell: () => false };
  const M = G.bfsMatrix(ta, { zoneWidth: W * SZ, zoneHeight: H * SZ }, [{ x: 5 * 2.5, y: 5 * 2.5 }, { x: 55 * 2.5, y: 5 * 2.5 }]);
  let pts = null, err = null;
  try { pts = P._routeProbe.pts(5.5 * SZ, 5.5 * SZ, 55.5 * SZ, 5.5 * SZ); } catch (e) { err = e.message; }
  process.stdout.write(JSON.stringify({ d: M[0][1], pts, err, SZ }));
  process.exit(0);
}
let bad = 0;
function check(name, fn) { try { fn(); console.log('✓ ' + name); } catch (e) { bad++; console.log('✗ ' + name + '  ' + String(e && e.message || e).split('\n')[0]); } }
function run(road, bait) {
  const env = { ...process.env, __T2308_BAIT: bait ? '1' : '' };
  if (road === undefined) delete env.T1440_ROAD_RULE; else env.T1440_ROAD_RULE = road;
  const r = cp.spawnSync(process.execPath, [__filename, '--child'], { env, encoding: 'utf8', timeout: 120000, maxBuffer: 1e7 });
  assert.strictEqual(r.status, 0, r.stderr);
  const b = /BAIT (\d+)/.exec(r.stderr || '');
  return Object.assign(JSON.parse(r.stdout), { baitN: b ? +b[1] : 0 });
}
function routed(a) {
  assert.strictEqual(a.err, null, 'ROUTE: 던짐 ' + a.err);
  assert(Array.isArray(a.pts) && a.pts.length > 2, 'ROUTE: 길 없음');
  assert(isFinite(a.d) && a.d > 0, 'ROUTE: 걸음표 거리');
  for (const p of a.pts) assert(!(Math.floor(p.x / a.SZ) === 30 && Math.floor(p.y / a.SZ) < 30), 'ROUTE: 담을 지남');
}
const on = run(undefined), off = run('0');
check('ⓐ 켬(미설정) — 일꾼 걸음표 뒤 교역로가 던지지 않고 담을 돌아간다', () => routed(on));
check('ⓑ 끔 — 같은 격자 같은 점 줄(구조물 0 · 길 규칙이 비킬 것 없음)', () => { routed(off); assert.deepStrictEqual(on.pts, off.pts); assert.strictEqual(on.d, off.d); });
console.log(`  길 점 ${on.pts ? on.pts.length : '없음'} · 걸음표 거리 ${on.d}`);
check('미끼 · 바꾼 자리: 일꾼 부팅 줄을 지운 사본 = ⓐ 빨강(cellsOf)', () => { const b = run(undefined, true); assert.strictEqual(b.baitN, 1, '바꾼 자리 1'); assert.throws(() => routed(b), (e) => e instanceof assert.AssertionError && /cellsOf/.test(e.message)); });
if (bad) { console.log(`T2308 xzone-road: 빨강 ${bad}`); process.exit(1); }
console.log('T2308 xzone-road: 통과');
