'use strict';
// T1825 작은 판 — W49 꼴(OFF-d926 날 945): 대형 원점 곁 건물 한 채가 슬롯 43 을 막는다.
//   T1805 켬(곧은 줄 앞 점) = 막힌 슬롯 표적이 건물 서쪽 벽 앞 몇 점에 겹친다 → 몸 겹침 해소가 밀어내 못 모임.
//   T1825 켬 = 대형이 표적을 나눔(ⓐ 원점과 이어진 열린 칸 ⓑ 같은 대형 다른 표적과 슬롯 간격 밖 ⓒ 슬롯에서 나선 차례).
// env: T1825_CASE = w49(건물) | w49o(건물이 원점 칸까지 덮음 · T1830 덧붙임) | open(막힘 0) · T1805_MUSTER_REACH · T1805_SOURCE_REF(그 커밋의 villages.js) · T1825_BAIT(제품 한 줄 바꾼 미끼: nogap · noseed)
// ★건물 = 막힘 술어의 지형 칸으로 둔다(`_warBlockedCell` 은 렉트 · 지형 · 나무를 한 답으로 본다 — 표적 고르는 길은 셋을 가르지 않는다).
const Module = require('module'), path = require('path'), fs = require('fs'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..'), VF = path.join(root, 'server/villages.js');
const compile = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === VF) {
    if (process.env.T1805_SOURCE_REF) { const r = cp.spawnSync('git', ['show', process.env.T1805_SOURCE_REF + ':server/villages.js'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); assert.strictEqual(r.status, 0, r.stderr); src = r.stdout; }
    if (process.env.T1825_BAIT === 'noseed') { const from = 'let c0 = null; if (f0) {'; assert.strictEqual(src.split(from).length, 2, 'one product mutation'); src = src.replace(from, 'let c0 = null; if (false) {'); }
    if (process.env.T1825_BAIT === 'nogap') { const from = ' || !inR(cx, cy) || near(cx, cy);'; assert.strictEqual(src.split(from).length, 2, 'one product mutation'); src = src.replace(from, ' || !inR(cx, cy);'); }
  }
  return compile.call(this, src, file);
};
const base = require(path.join(root, 'scripts/lib-war-snap-fixture')).create(42), WL = base.live, H = base.H, S = H.state, MU = WL.MU;
const CASE = process.env.T1825_CASE || 'w49';
const BX = CASE === 'w49o' ? 60 : +(process.env.T1825_BX || 63), W = 120, bldg = (cx, cy) => (CASE === 'w49' || CASE === 'w49o') && cx >= BX && cx <= 80 && cy >= 40 && cy <= (CASE === 'w49o' ? 61 : +(process.env.T1825_BY || 59));
const blk = (cx, cy) => cx < 0 || cy < 0 || cx >= W || cy >= W || bldg(cx, cy);
S._warNoCollide = false;
base.deps.isTerrainBlockedLocal = (px, py) => blk(Math.floor(px / 32), Math.floor(py / 32));
base.deps.isWaterTileLocal = () => false;
const zs = fs.readFileSync(path.join(root, 'server/zone.js'), 'utf8'), i0 = zs.indexOf('function _standCellNear('), i1 = zs.indexOf('\n}\n', i0) + 2;
const stand = require('vm').runInNewContext('(' + zs.slice(i0, i1) + ')', { ZONE: { zoneWidth: W * 32, zoneHeight: W * 32 }, Math, _BLOCKED_STAND: () => false });
base.deps.standCellNear = (x, y, blocked, ...a) => stand(x, y, blocked, ...a);
base.at(() => H._warBuildRectIndex(true));
const w = { id: 49, born: 945 }, f = WL.makeFight(w, null); f.physical = true; f.state = 'advance'; f.adv = { side: 'A', released: false };
// 대형 60: 지휘 창 1 · 창 29 · 궁 30 · 원점 (60.5, 60.5) · 머리 서쪽(heading π) — 뒤 줄(동쪽)이 건물 안
const U = [{ pid: 'c', type: 'spear' }]; for (let i = 0; i < 29; i++) U.push({ pid: 's' + i, type: 'spear' }); for (let i = 0; i < 30; i++) U.push({ pid: 'a' + i, type: 'archer' });
const g = WL.buildGroup(U.map((u, i) => Object.assign({ x: 60.5 - 3 - (i % 6), y: 55 + (i / 6 | 0) }, u)), 'line', { cx: 60.5, cy: 60.5 }, Math.PI, 3);
const body = { w, fight: f, atkGroup: g, pts: [{ x: 60.5 * 32, y: 60.5 * 32 }, { x: 30 * 32, y: 60.5 * 32 }] };
g.detour = H._warDetourFor(body); H._t790Mark(g);
for (const u of g.units) { const p = { pid: u.pid, x: u.x * 32, y: u.y * 32, hp: 100, inventory: {} }; base.deps.players.set(p.pid, p); WL.bindGroupUnit(u, p); WL.enlist(f, 'A', u, p); }
const slotOf = (u) => u.cmd ? [g.cmd.cx, g.cmd.cy] : WL._muSlotXY(g, u).map((v, i) => v + (i ? u.jy || 0 : u.jx || 0));
const TICKS = 3000; let ready = -1;
for (let t = 0; t < TICKS; t++) { if (H._warGroupReady(g)) { ready = t; break; } WL._muStepFollow(g, H._warWalkCap ? H._warWalkCap(g) : 1.9 / 30); }
// 원점 칸과 4방으로 이어진 열린 칸(하네스 따로 셈 · 판 전체)
const reach = new Set([Math.floor(g.cmd.cx) + ',' + Math.floor(g.cmd.cy)]), q = [[Math.floor(g.cmd.cx), Math.floor(g.cmd.cy)]];
while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = nx + ',' + ny; if (reach.has(k) || blk(nx, ny)) continue; reach.add(k); q.push([nx, ny]); } }
const tg = {}, moved = [];
for (const u of g.units) { const s = slotOf(u), b = blk(Math.floor(s[0]), Math.floor(s[1])), t = g.detour.target(s[0], s[1]);
  const tt = t ? [t.x, t.y] : s; tg[u.pid] = { slot: s.map((v) => +v.toFixed(4)), blk: b, tgt: tt.map((v) => +v.toFixed(4)), at: [+u.x.toFixed(4), +u.y.toFixed(4)] };
  if (b) moved.push({ pid: u.pid, s, t: tt, conn: reach.has(Math.floor(tt[0]) + ',' + Math.floor(tt[1])), d: Math.hypot(tt[0] - s[0], tt[1] - s[1]) }); }
const all = g.units.filter((u) => !u.dead).map((u) => tg[u.pid].tgt);
const pairs = (r, A, B) => { let n = 0; for (let i = 0; i < A.length; i++) for (let j = B === A ? i + 1 : 0; j < B.length; j++) if (Math.hypot(A[i][0] - B[j][0], A[i][1] - B[j][1]) < r) n++; return n; };
const mv = moved.map((m) => m.t), rest = g.units.filter((u) => !u.dead && !tg[u.pid].blk).map((u) => tg[u.pid].tgt);
const ds = moved.map((m) => m.d).sort((a, b) => a - b);
const stat = {
  blocked: moved.length, distinct: new Set(all.map((t) => t.join(','))).size, units: all.length,
  movedPairs: { sep: pairs(MU.SEP_R, mv, mv), gap: pairs(MU.SLOT_GAP, mv, mv), form: pairs(MU.FORM_R, mv, mv) },
  movedVsRest: { sep: pairs(MU.SEP_R, mv, rest), gap: pairs(MU.SLOT_GAP, mv, rest) },
  unconn: moved.filter((m) => !m.conn).length, miss: H._t1825Stat ? H._t1825Stat.miss : null,
  dMed: ds.length ? +ds[ds.length >> 1].toFixed(3) : 0, dMax: ds.length ? +ds[ds.length - 1].toFixed(3) : 0,
  notReady: g.units.filter((u) => { if (u.dead) return false; const t = u.cmd ? [g.cmd.cx, g.cmd.cy] : tg[u.pid].tgt; return Math.hypot(t[0] - u.x, t[1] - u.y) > (u.cmd ? MU.FOLLOW_SNAP : MU.FORM_R); }).length,
};
const answer = { ready, tg };
process.stdout.write(JSON.stringify({ answer, stat, bytes: JSON.stringify(answer) }));
