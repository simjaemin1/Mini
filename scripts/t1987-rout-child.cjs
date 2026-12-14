// @harness-only
'use strict';
// T1987 작은 판 — 두 마을(fixture) · 공격 마을 중심 둘레에 벽(우리 · 서쪽만 트임). 돌격(A) 쪽 몸 8 이 궤주 중이고 우리 동쪽 벽에 붙어 있다(집 = 우리 안 · 곧게 달아남).
//   W7 임업2→광산5(날 384 ~) 꼴: 대형에 남은 셋(싸우는 몸 · ctl)은 제 슬롯에 섰고, "모였나" 문(`_warGroupReady`)이 궤주 몸의 슬롯을 기다린다.
//   T1987_CASE=rout(기본) — 위 판 · =none — 궤주 몸을 안 넣은 같은 판(궤주 없는 교전 = 켬 · 끔 같은 바이트)
//   T1987_RE=1 — 대치 한 번 뒤 다시 붙은 돌격(`engagedOnce` · contacts 1 · standoffs 1)으로 둔다(W7 날 387 상태)
// env: T1987_SOURCE_REF(그 커밋의 villages.js 로) · T1987_BAIT(제품 한 줄 바꾼 미끼)
const Module = require('module'), path = require('path'), cp = require('child_process'), assert = require('assert');
const root = path.join(__dirname, '..'), VF = path.join(root, 'server/villages.js');
const compile = Module.prototype._compile;
Module.prototype._compile = function (src, file) {
  if (file === VF) {
    if (process.env.T1987_SOURCE_REF) { const r = cp.spawnSync('git', ['show', process.env.T1987_SOURCE_REF + ':server/villages.js'], { cwd: root, encoding: 'utf8', maxBuffer: 1e8 }); assert.strictEqual(r.status, 0, r.stderr); src = r.stdout; }
    if (process.env.T1987_BAIT === 'noflee') { const from = 'if (T2003_FLEE_WALK && h) {'; assert.strictEqual(src.split(from).length, 2, 'one product mutation'); src = src.replace(from, 'if (false && h) {'); }
    if (process.env.T1987_BAIT === 'nogate') { const from = 'if (T1987_ROUT_HOME && u.bu && u.bu.routing) return true; '; assert.strictEqual(src.split(from).length, 2, 'one product mutation'); src = src.replace(from, ''); }
  }
  return compile.call(this, src, file);
};
const b = require(path.join(root, 'scripts/lib-war-snap-fixture')).create(42), H = b.H, S = H.state, WL = b.live;
// ★[T2003] T1987_FIX=wall — 공격 마을 중심 (100,100) = fixture 마을 건물(8×8 · 칸 96 ~ 103) 안(W7 임업2 꼴 · 집 점이 건물 안) · 건물 동쪽 벽(칸 x 106 · y 97 ~ 103)이 궤주 몸과 집 사이 · 벽 두 끝은 열림.
const WALL = process.env.T1987_FIX === 'wall';
const pen = WALL ? ((cx, cy) => cx === 106 && cy >= 97 && cy <= 103)
  : ((cx, cy) => Math.max(Math.abs(cx - 100), Math.abs(cy - 100)) === 3 && !(cx === 97 && cy === 100));   // 공격 마을 중심 (100,100) 둘레 벽 · 서쪽 한 칸만 트임
b.deps.isTerrainBlockedLocal = (px, py) => pen(Math.floor(px / 32), Math.floor(py / 32));
S._warNoCollide = false;
if (WALL) { const fs = require('fs'), zs = fs.readFileSync(path.join(root, 'server/zone.js'), 'utf8'), i0 = zs.indexOf('function _standCellNear('), i1 = zs.indexOf('\n}\n', i0) + 2;   // 존 정본 "설 칸 찾기"(T1805 하네스와 같은 꼴)
  const stand = require('vm').runInNewContext('(' + zs.slice(i0, i1) + ')', { ZONE: { zoneWidth: 400 * 32, zoneHeight: 400 * 32 }, Math, _BLOCKED_STAND: () => false });
  b.deps.standCellNear = (x, y, blocked, ...a) => stand(x, y, blocked, ...a); }
b.at(() => H._warBuildRectIndex(true));
const w = b.mobilize();
const eg = H._warEngage; H._warEngage = (ww, d) => { ww._sortie = false; return eg(ww, d, 'assault'); };   // 돌격(A 전진 · B 지킴) — W7 꼴(fixture 의 응전 출격 결단은 끔)
b.day();
let body; const both = (bd) => bd.fight.ctx.units.some((u) => u.side === 'A' && u.hp > 0) && bd.fight.ctx.units.some((u) => u.side === 'B' && u.hp > 0);
for (let t = 0; t < 3000; t++) { b.tick(); body = S.warBodies.get(w.id); if (body && body.fight && body.defGroup && body.defGroup.units.length && both(body)) break; }
const f = body.fight, g = body.atkGroup;
assert.strictEqual(f.adv && f.adv.side, 'A', 'fixture: A advance');
if (process.env.T1987_RE === '1') { f.engagedOnce = true; f.contacts = 1; f.standoffs = 1; }
const R = [];
if ((process.env.T1987_CASE || 'rout') === 'rout') {
  const s0 = g.units[1];
  for (let i = 0; i < 8; i++) {
    const pid = 'r' + i, p = { pid, x: (108 + (i % 3)) * 32, y: (99 + ((i / 3) | 0)) * 32, vx: 0, vy: 0, hp: 100, maxHp: 100, isNpc: true, inventory: {} };
    b.deps.players.set(pid, p); b.deps.npcs.add(pid);
    const gu = { pid, type: s0.type, x: 0, y: 0, slx: s0.slx + 1 + i, sly: s0.sly, jx: 0, jy: 0 };
    WL.bindGroupUnit(gu, p); g.units.push(gu);
    const u = WL.enlist(f, 'A', gu, p); u.ctl = false; u.routing = true; u.mrl = 0; R.push(gu);
  }
}
const T = 18000;   // 10분(존 30Hz)
let end = null, maxStill = 0, formedAt = -1;
// ★[T2003] (T1987_FIX=wall 만) 궤주 몸마다 집 중심 거리 · 붙어 떪(끝날 때 앞 300틱 동안 0.3 m 밑으로 움직였고 집 중심에서 6 m 넘게 = 건물 반 폭 4 + 2)
const hist = R.map(() => []), minD = R.map(() => Infinity), dHome = (gu) => Math.hypot(gu.x - 100.5, gu.y - 100.5);
for (let t = 0; t < T; t++) {
  b.tick();
  if (formedAt < 0 && f.adv && f.adv.formed) formedAt = t;
  if (body.ended || w.phase !== 'battle') { end = { t, why: body.ended && body.ended.why, winner: body.ended && body.ended.winner, phase: w.phase }; break; }
  maxStill = Math.max(maxStill, f.t - Math.max(f.contactT, f.gapT));
  if (WALL) R.forEach((gu, i) => { const Hh = hist[i]; Hh.push([gu.x, gu.y]); if (Hh.length > 300) Hh.shift(); minD[i] = Math.min(minD[i], dHome(gu)); });
}
const stuck = R.filter((gu, i) => { const Hh = hist[i]; if (Hh.length < 300 || !gu.bu || !(gu.bu.hp > 0) || !gu.bu.routing) return false; let m = 0; for (const p of Hh) m = Math.max(m, Math.hypot(p[0] - Hh[0][0], p[1] - Hh[0][1])); return m < 0.3 && dHome(gu) > 6; }).length;
const fleeAt = WALL ? { stuck, minD: minD.map((d) => +d.toFixed(2)), dead: R.filter((gu) => !(gu.bu && gu.bu.hp > 0)).length } : undefined;
// 끝난 뒤 — 궤주 몸이 집에 닿는가 = 귀환(도보 · `_warSetupReturn` → `_warPaceReturn`)이 끝나 전쟁 몸이 풀림(`_warReleasePid` · simWar 끔 · 제 직업 자리로)
//   날 넷까지 · 날마다 존 틱 1,800 뒤 하루 경계.
const home = (gu) => { const p = b.deps.players.get(gu.pid); return !!p && !p.simWar && !(p.hp <= 0); };
let bodyGone = -1;
if (end) for (let d = 1; d <= 4 && bodyGone < 0; d++) {
  for (let t = 0; t < 1800; t++) b.tick();
  if (!S.warBodies.get(w.id)) bodyGone = d;
  b.day();
}
const ss = (side) => f.ctx.units.filter((u) => u.side === side).map((u) => [u.hp > 0 ? 1 : 0, +Math.max(0, u.hp).toFixed(3), u.routing ? 1 : 0]);
const answer = { end, formedAt, fleeAt, bodyGone, homeN: bodyGone > 0 ? R.filter(home).length : 0, maxStill: +maxStill.toFixed(3), standoffSec: +WL.standoffSec(f).toFixed(3), stat: { engage: S._warStat.engage, standoff: S._warStat.standoff, rout: S._warStat.rout },
  routers: R.map((u) => [u.bu.routing ? 1 : 0, +u.x.toFixed(2), +u.y.toFixed(2)]), A: ss('A'), B: ss('B') };
process.stdout.write('T1987JSON ' + JSON.stringify({ answer, bytes: JSON.stringify(answer) }) + '\n');
