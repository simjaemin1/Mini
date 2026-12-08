'use strict';
// T1805 작은 판 — 대형 원점은 호수 동쪽 뭍, 슬롯 몇은 호수 안. 호수 서쪽 뭍은 동쪽과 안 이어진다(판 테두리 = 막힘).
//   끔: 막힌 슬롯 표적 = 가장 가까운 설 칸(나선) → 먼 슬롯은 서쪽 뭍 → 길 없음 → 끝내 못 모임.
//   켬: 원점에서 슬롯 쪽 곧은 줄의 처음 막히기 앞 점 → 동쪽 물가 → 모임.
// env: T1805_SOURCE_REF(그 커밋의 villages.js 로) · T1805_BAIT(제품 한 줄 바꾼 미끼)
const Module = require('module'), path = require('path'), fs = require('fs'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..'), VF = path.join(root, 'server/villages.js');
const compile = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === VF) {
    if (process.env.T1805_SOURCE_REF) { const r = cp.spawnSync('git', ['show', process.env.T1805_SOURCE_REF + ':server/villages.js'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); assert.strictEqual(r.status, 0, r.stderr); src = r.stdout; }
    const bait = process.env.T1805_BAIT;
    if (bait) { const from = bait === 'noray' ? 'if (r) return r; }   // ★[T1805]' : "process.env.T1805_MUSTER_REACH !== '0'"; const to = bait === 'noray' ? '}   // ★[T1805]' : "process.env.T1805_MUSTER_REACH === '1'"; assert.strictEqual(src.split(from).length, 2, 'one product mutation'); src = src.replace(from, to); }
  }
  return compile.call(this, src, file);
};
const base = require(path.join(root, 'scripts/lib-war-snap-fixture')).create(42), WL = base.live, H = base.H, S = H.state;
// 판: 칸 0 ~ 79 · 테두리 밖 막힘 · 호수 x 20 ~ 40(모든 y)
const W = 80, lake = (cx, cy) => cx < 0 || cy < 0 || cx >= W || cy >= W || (cx >= 20 && cx <= 40);
S._warNoCollide = false;
base.deps.isTerrainBlockedLocal = (px, py) => lake(Math.floor(px / 32), Math.floor(py / 32));
base.deps.isWaterTileLocal = base.deps.isTerrainBlockedLocal;
const zs = fs.readFileSync(path.join(root, 'server/zone.js'), 'utf8'), i0 = zs.indexOf('function _standCellNear('), i1 = zs.indexOf('\n}\n', i0) + 2;
const stand = require('vm').runInNewContext('(' + zs.slice(i0, i1) + ')', { ZONE: { zoneWidth: W * 32, zoneHeight: W * 32 }, Math, _BLOCKED_STAND: () => false });
base.deps.standCellNear = (x, y, blocked, ...a) => stand(x, y, blocked, ...a);
base.at(() => H._warBuildRectIndex(true));
const w = { id: 5, born: 900 }, f = WL.makeFight(w, null); f.physical = true; f.state = 'advance'; f.adv = { side: 'A', released: false };
// 대형: 원점 (50, 40) · 머리 서쪽(heading π) — 슬롯 x = 50 − slx
const U = [{ pid: 'c', type: 'archer', x: 50, y: 40 }, { pid: 'n', type: 'spear', x: 50, y: 42 }, { pid: 'm', type: 'spear', x: 52, y: 40 }, { pid: 'far', type: 'spear', x: 54, y: 41 }];
const g = WL.buildGroup(U.map((u) => Object.assign({}, u)), 'line', { cx: 50, cy: 40 }, Math.PI, 3);
const SL = { c: [0, 0], n: [4, 1], m: [13, -1], far: [26, 1] };   // 뭍 · 동쪽 물가 가까운 호수(37) · 서쪽 물가 가까운 호수(24)
for (const u of g.units) { u.cmd = u.pid === 'c'; [u.slx, u.sly] = SL[u.pid]; u.jx = 0; u.jy = 0; }
g.commander = g.units[0];
const body = { w, fight: f, atkGroup: g, pts: [{ x: 50 * 32, y: 40 * 32 }, { x: 70 * 32, y: 40 * 32 }] };
g.detour = H._warDetourFor(body); H._t790Mark(g);
for (const u of g.units) { const p = { pid: u.pid, x: u.x * 32, y: u.y * 32, hp: 100, inventory: {} }; base.deps.players.set(p.pid, p); WL.bindGroupUnit(u, p); WL.enlist(f, 'A', u, p); }
let ready = -1; const tg = {};
for (let t = 0; t < 3000; t++) { if (H._warGroupReady(g)) { ready = t; break; } WL._muStepFollow(g, H._warWalkCap ? H._warWalkCap(g) : 1.9 / 30); }
for (const u of g.units) { const s = WL._muSlotXY(g, u); const q = g.detour.target(s[0], s[1]); tg[u.pid] = { slot: s.map((v) => +v.toFixed(3)), tgt: q ? [+q.x.toFixed(3), +q.y.toFixed(3)] : null, at: [+u.x.toFixed(3), +u.y.toFixed(3)], f: u._t804f != null ? [u._t804f >> 16, u._t804f & 65535] : null }; }
const answer = { ready, tg };
process.stdout.write(JSON.stringify({ answer, bytes: JSON.stringify(answer) }));
