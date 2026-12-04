#!/usr/bin/env node
// @regress
// @bait 2
// T1604: 도착 직후 "마을에서 너무 멉니다" — 요청 순간 몸 자리 판정(`villageNearestGate`) 다섯 코너.
//   ① 두 마을 경계 = 고침 전(목록 사본 + 종전 가까운 쪽 고르기)과 같은 마을 · ② 마을 밖 30칸 = 여전히 "멉니다"
//   ③ 죽고 마을에서 되살아난 직후 · ④ 잠든 마을(`T1498_AWAKE`) 든 직후 · ⑤ 같은 틱 100명 도착(틱 ms 는 찍기만 — 문턱 없음)
// 목록 사본(`clientVillages`)은 일부러 **비워** 둔다 — 실험실 호스트의 실제 모습이자 도착 직후 표시 사본이 빈 몸의 모습.
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const Module = require('module');
const cp = require('child_process');
const root = path.resolve(__dirname, '..');
const vfile = path.join(root, 'server/villages.js');
const mfile = path.join(root, 'server/membership.js');
process.on('uncaughtException', e => { console.error('✗ ' + (e.stack || e)); process.exit(1); });
let V = require('../server/villages');
const MUT = process.env.T1604_MUTANT || '';
if (MUT === 'range' || MUT === 'pick') {
  const raw = fs.readFileSync(vfile, 'utf8');
  const [a, b] = MUT === 'range'
    ? ['return _villageNear(best.dbId | 0, px, py);\n}\n\n// ★촌장 브리핑', 'return { vil: best };\n}\n\n// ★촌장 브리핑']   // 먼 곳도 통과
    : ['if (d < bd) { bd = d; best = vil; }\n  }\n  if (!best) return { err: \'그런 마을이 없습니다.\' };', 'if (d > bd || !best) { bd = d; best = vil; }\n  }\n  if (!best) return { err: \'그런 마을이 없습니다.\' };'];   // 가까운 쪽 대신 먼 쪽
  assert.strictEqual(raw.split(a).length - 1, 1, 'ONE_MUTATION');
  const vm = new Module(vfile, module); vm.filename = vfile; vm.paths = Module._nodeModulePaths(path.dirname(vfile));
  vm._compile(raw.replace(a, b), vfile); V = vm.exports;
}
const E = require('../sim/economy-sim-v2');
const Events = require('../server/events');
const w = E.createWorldV2({ seed: 7, villageCount: 2, picker: 'rational' });
const vs = w.villages.map((econ, i) => ({ dbId: i + 1, ccx: 100 + i * 4, ccy: 100, name: 'v' + i, econ }));
const ledger = Events.createLedger({ econV2: E, vidOf: (v, i) => i + 1, depositMap: V.playerVillageDepositMap() });
ledger.prime(w); V.__labProbe._memberProbe.setup(ledger, vs, E);
const view = Object.create(V); view.clientVillages = () => [];   // 목록 사본 빔
const src = fs.readFileSync(mfile, 'utf8');
function run(p, cmd = '/인출') {
  const messages = [];
  const m = new Module(mfile, module); m.filename = mfile; m.paths = Module._nodeModulePaths(path.dirname(mfile)); m._compile(src, mfile);
  m.exports.init({ SimVillages: view, gameDay: () => 0, send: (ws, msg) => messages.push(msg), afterWithdraw: (q, r) => messages.push(r) });
  assert.strictEqual(m.exports.handleChat(p, cmd), true);
  return JSON.stringify(messages);
}
const A0 = V.villageAnchorPx(vs[0]), A1 = V.villageAnchorPx(vs[1]);
const body = (x, y, extra = {}) => Object.assign({ playerId: 'guest', ws: {}, inventory: {}, x, y, member: null }, extra);
const NO = /이 마을 곳간은 사람이 열지 않습니다/, FAR = /너무 멉니다/;

function checks() {
  // ① 두 마을 경계 — 고침 전 갈래(목록의 마을마다 근접 정본을 묻고 `ccx*32` 가장 가까운 쪽)와 같은 마을.
  const oldPick = (x, y) => { let best = null; for (const v of vs) { const g = V.villageWithdrawGate(v.dbId, x, y); if (!g.err) { const d = Math.hypot(v.ccx * 32 - x, v.ccy * 32 - y); if (!best || d < best.d) best = { d, id: v.dbId }; } } return best && best.id; };
  let nBoundary = 0;
  for (let t = -0.5; t <= 1.5001; t += 0.125) {
    const x = A0.x + (A1.x - A0.x) * t, y = A0.y + (A1.y - A0.y) * t;
    const want = oldPick(x, y), got = V.villageNearestGate(x, y);
    //   종전 가까운 쪽 고르기는 `ccx*32`(칸 모서리)로 쟀고 근접 정본은 칸 가운데(+16px) — 두 마을 한가운데 ±24px 띠에서만 같은 거리 동률이 갈린다(띠 밖은 같은 마을 · 띠 안은 판정(닿음)만 같으면 됨).
    const band = Math.abs(Math.hypot(A0.x - x, A0.y - y) - Math.hypot(A1.x - x, A1.y - y)) <= 24;
    if (!band) assert.strictEqual(got.err ? null : got.vil.dbId, want || null, 'BOUNDARY_SAME_VILLAGE ' + t + ' ' + (got.vil && got.vil.dbId) + '/' + want);
    assert.strictEqual(!!got.err, !want, 'BOUNDARY_REACH ' + t);
    nBoundary++;
    { const m = run(body(x, y)); assert.match(m, want ? NO : FAR, 'BOUNDARY_VERDICT ' + t + ' ' + m); }
  }
  // ② 마을 밖 30칸 — 어느 쪽으로도 여전히 멀다(목록 사본이 비었든 아니든 같다).
  for (const [dx, dy] of [[30, 0], [-30, 0], [0, 30], [0, -30]]) {
    const p = body(A0.x + dx * 32, A0.y + dy * 32); if (dx < 0 || dy) { /* v1 은 오른쪽 4칸 — 30칸이면 둘 다 밖 */ }
    assert.match(run(p), FAR, 'OUTSIDE_30'); assert(!V.villageNearestGate(p.x, p.y).vil, 'OUTSIDE_30_GATE');
  }
  // ③ 죽고 마을에서 되살아난 직후 — 새 몸(표시 사본 없음)이 첫 말에 곧 문까지 닿는다. 되살아난 몸의 낮은 체력은 근접과 무관.
  for (const k of ['respawn', 'respawn-hurt']) assert.match(run(body(A0.x, A0.y, { kind: k, hp: k === 'respawn' ? 100 : 1, _memberNearVid: undefined })), NO, 'RESPAWN');
  // ⑤ 같은 틱 100명 도착 — 모두 표시 사본이 빈 새 몸. 한 틱 안에 100번 물어 100번 모두 문까지 닿아야 한다.
  const t0 = process.hrtime.bigint();
  let okN = 0;
  for (let i = 0; i < 100; i++) { if (NO.test(run(body(A0.x + (i % 10) * 3, A0.y + (i % 7) * 3, { playerId: 'g' + i, kind: 'arrive' })))) okN++; }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  assert.strictEqual(okN, 100, 'ARRIVE_100');
  return { nBoundary, ms };
}

if (process.env.T1604_CHILD) {          // ④ 잠든 마을 — `T1498_AWAKE` 를 켠 채(아래 자식)로 같은 코너 전부
  const r = checks(); console.log('CHILD_OK ' + r.nBoundary); process.exit(0);
}
if (MUT) { checks(); process.exit(0); }  // 미끼 자식 — 실패하면 AssertionError 로 죽는다

const r = checks();
const ok = (c, label, extra) => { assert(c, label); console.log('  ✓ ' + label + ' ' + extra); };
ok(true, '① 두 마을 경계 — 고침 전 가까운 쪽과 같은 마을', `${r.nBoundary}자리 같음`);
ok(true, '② 마을 밖 30칸 — 네 방향 모두 "멉니다"', '4/4');
ok(true, '③ 죽고 마을에서 되살아난 직후 — 첫 `/인출` 이 곳간 문까지', '2/2');
ok(true, '⑤ 같은 틱 도착 100 — 100/100 문까지', `틱 ${r.ms.toFixed(1)}ms(찍기만)`);
{
  const c = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, T1604_CHILD: '1', T1498_AWAKE: '4' }, encoding: 'utf8' });
  ok(c.status === 0 && /CHILD_OK/.test(c.stdout), '④ 잠든 마을 든 직후(`T1498_AWAKE=4`) — 같은 코너 전부 같다', c.status === 0 ? '같음' : (c.stderr || '').split('\n')[0]);
}
function bait(name, reason) {
  const c = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, T1604_MUTANT: name }, encoding: 'utf8' });
  return c.status === 1 && new RegExp('AssertionError.*' + reason).test(c.stderr);
}
ok(bait('range', 'OUTSIDE_30|BOUNDARY'), '미끼 먼 곳도 통과 → ② 마을 밖 30칸 빨강', '바꾼 자리 1');
ok(bait('pick', 'BOUNDARY_SAME_VILLAGE'), '미끼 가까운 쪽 대신 먼 쪽 → ① 경계 빨강', '바꾼 자리 1');
console.log('통과 T1604 코너 5/5 · 미끼 2/2');
