#!/usr/bin/env node
// @regress
// @bait 5
'use strict';
// T1528 — 몸 먼저 · 일괄은 하루 끝에 "그날 몫 − 몸이 넣은 양 − 손에 든 양"만 · 다섯 직업이 한 함수(`_bodyFirstLeft` / `_bodyFirstOffer`).
//   일꾼(--worker)마다 새 모듈 캐시 · 미끼는 적재되는 제품 파일(server/villages.js)을 한 자리만 바꾼다(바꾼 자리 수를 센다).
//   미끼 5:
//     double — 일괄 몫이 몸이 넣은 양을 안 뺀다(`_bodyFirstOffer` = units)        → "몸 + 일괄 ≤ D" 단언 빨강
//     early  — 어부 일괄이 하루 시작에 그대로 선다(켬 건너뜀이 빠짐)              → "하루 시작엔 어부 일괄 0" 단언 빨강
//     cut    — 사냥꾼 두 갈래(모든 몸 ① 먼저 → 일괄 ②)를 몸마다 차례로 되돌림     → "일괄이 몸 몫을 앞질러 D 를 넘김" 단언 빨강
//     diff   — 한 직업(어부 일괄 문)이 공용 함수를 비켜 econ 문을 직접 부름          → "다섯 직업 한 함수" 구조 단언 빨강
//     offdiff— 끔(빈 값)이 켬으로 읽힘                                              → "끔 = 무동작" 단언 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const VFILE = path.join(ROOT, 'server/villages.js');
const BAITS = {
  double: ['function _bodyFirstOffer(vil, job, units) { return _bodyFirstOn(job) ? Math.min(units, Math.max(0, _bodyFirstLeft(vil, job))) : units; }',
    'function _bodyFirstOffer(vil, job, units) { return units; }'],
  early: ["if (!_bodyFirstOn('fisher') && T1202_BATCH && vil.econ && _lifeEcon().T312_FISH_ACT)",
    'if (T1202_BATCH && vil.econ && _lifeEcon().T312_FISH_ACT)'],
  diff: ["const left = _bodyFirstOn('fisher') ? _bodyFirstLeft(vil, 'fisher') : E.fishDemandLeft(v), B = _t312Day(vil, day)",
    'const left = E.fishDemandLeft(v), B = _t312Day(vil, day)'],
  offdiff: ["s = String(s == null ? '' : s).trim(); if (!s || s === '0') return null;",
    "s = String(s == null ? '' : s).trim(); if (!s || s === '0') s = '1';"],
};
// 'cut' 미끼는 두 갈래를 "몸마다 ①② 차례"(끔 갈래)로 되돌린다.
BAITS.cut = ["  if (_bodyFirstOn('hunter')) {\n    const rs = []; for (const pid of (vil.npcPids || [])) { const r = _A(pl.get(pid)); if (r) rs.push(r); }",
  "  if (false) {\n    const rs = []; for (const pid of (vil.npcPids || [])) { const r = _A(pl.get(pid)); if (r) rs.push(r); }"];
const JOBS = ['farmer', 'fisher', 'lumberjack', 'forager', 'hunter'];

if (process.argv.includes('--worker')) {
  const bait = process.env.T1528_BAIT;
  if (bait) {
    const Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== VFILE) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      const [a, b] = BAITS[bait];
      assert.strictEqual(src.split(a).length - 1, 1, 'exactly one bait site');
      src = src.replace(a, b);
      process.stderr.write('T1528_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const scenario = process.env.T1528_CASE;
  // 구조 — 다섯 직업 일괄 문이 한 함수를 지난다(적재될 원본을 읽는다 · 미끼도 같은 훅으로 바뀐 원본)
  if (scenario === 'map') {
    let src = fs.readFileSync(VFILE, 'utf8'); if (bait) src = src.replace(BAITS[bait][0], BAITS[bait][1]);
    const need = {   // 직업 → 일괄 문 자리(켬 갈래가 공용 함수를 부르는 꼴)
      fisher: ["_bodyFirstOn('fisher') ? _bodyFirstLeft(vil, 'fisher')"],
      lumberjack: ['function _t1516WoodLeft(vil) { return _bodyFirstLeft(vil, \'lumberjack\'); }', "_bodyFirstOn('lumberjack') ? _t1516WoodLeft(vil)"],
      forager: ["_bodyFirstOn('forager') ? _bodyFirstLeft(vil, 'forager')", "_bodyFirstOffer(vil, 'forager', a)", "_bodyFirstOffer(vil, 'forager', u)"],
      hunter: ["_bodyFirstOn('hunter') ? _bodyFirstLeft(vil, 'hunter')"],
    };
    for (const j in need) for (const s of need[j]) assert(src.includes(s), 'one shared gate function per job: ' + j + ' · ' + s);
    for (const j of JOBS) assert(new RegExp('\\n  ' + j + ': \\{ left: ').test(src), 'gate table row ' + j);
    console.log(JSON.stringify({ ok: 1 }));
    return;
  }
  const E = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const V = require('../server/villages'), P = V.__labProbe;
  const DAY = 1440000, now = 20 * DAY + DAY * 0.35;
  const players = new Map();
  const deps = { players, broadcast() {}, moveSpeed: 64, dayPhaseRatio: 0.7, worldPhase: () => 0.35, anyViewerNear: () => false,
    t325TreesAtCell: () => [], t325CutTreeAt: () => null, t325LootOf: () => ({ wood: 6 }), t341Unharvest: () => 0 };
  P._t400Probe.setup({ deps, db: { insertVillageBuilding: () => 1 }, dayMs: DAY, epoch: 0, zoneId: 'hanbando', tickCtx: { now } });
  const world = E2.createWorldV2({ seed: 42, villageCount: 1 });
  E.bindProductionActs(world);
  P._t400Probe.setup({ world });
  const econ = world.villages[0];
  econ.storage = {}; econ.treasury = {};
  const ccx = 400, ccy = 400;
  const vil = { dbId: 7, name: 'b', ccx, ccy, econ, npcPids: [], _terrSet: new Set([ccx + ',' + ccy]), _farmSet: new Set(), _drySet: new Set(), _potSet: new Set(),
    _crop: new Map(), _cropClaim: new Set(), _claim: new Set(), _site: null, _houseCells: [], _granList: [], _maxRPx: 200 };
  const body = (pid, job, extra) => { const p = Object.assign({ pid, isNpc: true, simJob: job, simVillageId: 7, x: ccx * 32, y: ccy * 32, hp: 100, maxHp: 100, npcHomeX: ccx * 32, npcHomeY: ccy * 32, inventory: {}, simLonOff: 0 }, extra); players.set(pid, p); vil.npcPids.push(pid); return p; };
  P._memberProbe.setup({}, [vil]);
  const on = {}; for (const j of JOBS) on[j] = V._bodyFirstOn(j);

  if (scenario === 'off') {
    for (const j of JOBS) { assert.strictEqual(on[j], false, 'off = no-op: ' + j); assert.strictEqual(V._bodyFirstOffer(vil, j, 7), 7, 'off = no-op offer ' + j); }
    assert.strictEqual(V.t1528Src(), null);
    console.log(JSON.stringify({ on })); return;
  }
  if (scenario === 'gate') {
    // 한 마을-날 — D = 12 · 몸이 먼저 5 를 넣고 · 손에 3 을 든 채 · 그다음 일괄이 내미는 몫 = max(0, 12 − 5 − 3) = 4
    econ._fishOutLast = 12; econ._t312Cells = 4; econ._t312InflowToday = 0;
    econ._woodOutLast = 12; econ._t1207Need = 0; econ._t325Cells = 4; econ._t325InflowToday = 0;
    econ._forageOutLast = 12; econ._t347MixShare = 1; econ._t347InflowToday = 0;
    body(1, 'fisherman', { _t312U: 3 });
    body(2, 'lumberjack', { inventory: { wood: 3 }, _t717L: 3 });
    const res = {};
    const put = { fisher: (u) => E.fishToGranary(econ, u), lumberjack: (u) => E.woodToGranary(econ, u) };
    for (const j of ['fisher', 'lumberjack']) {
      assert.strictEqual(on[j], true);
      const D = 12, bodyIn = put[j](5);
      assert.strictEqual(bodyIn, 5, 'body deposit is never cut: ' + j);
      const held = V._BODY_FIRST_GATE[j].held(vil);
      assert.strictEqual(V._bodyFirstLeft(vil, j), V._BODY_FIRST_GATE[j].left(E, econ, held), 'one function: ' + j);
      const offer = V._bodyFirstOffer(vil, j, 100), batchIn = put[j](offer);
      assert(bodyIn + held + batchIn <= D + 1e-9, 'body + held + batch <= D: ' + j + ' ' + JSON.stringify({ bodyIn, held, batchIn }));
      assert.strictEqual(batchIn, Math.max(0, D - bodyIn - held), 'batch fills exactly D - body - held: ' + j);
      assert.strictEqual(V._bodyFirstOffer(vil, j, 100), 0, 'second closing adds nothing: ' + j);
      assert.strictEqual(V._bodyFirstOffer(vil, j, 0.5), 0);
      res[j] = { bodyIn, held, batchIn };
    }
    // 연속 — D 가 조금 움직이면 일괄 몫도 그만큼만(계단 0)
    econ._t312InflowToday = 5; delete players.get(1)._t312U;
    const f = (d) => { econ._fishOutLast = d; return V._bodyFirstOffer(vil, 'fisher', 100); };
    assert.strictEqual(f(5), 0); assert(Math.abs(f(5.25) - 0.25) < 1e-9); assert(Math.abs(f(9.5) - 4.5) < 1e-9);
    // 몸 없는 마을-날 — 일괄이 D 전부
    econ._t312InflowToday = 0; econ._fishOutLast = 12; assert.strictEqual(V._bodyFirstOffer(vil, 'fisher', 100), 12);
    // 농부 — D 문 없음(Infinity · 무동작)
    assert.strictEqual(V._bodyFirstOffer(vil, 'farmer', 9), 9);
    console.log(JSON.stringify(res)); return;
  }
  if (scenario === 'fishDay') {
    // 하루 시작(`_lifeDailySteps`)에는 어부 일괄이 안 선다 — 하루 끝(`_lifeHandsIn`)으로 옮겨 간다(켬)
    econ.counts = { fisherman: 1 }; econ._fishOutLast = 12; econ._t312InflowToday = 0;
    const s0 = V.t1202Stat(), c0 = s0.fishNoSite + s0.fishOff + s0.fishNoRoster;
    P._t717Probe.daily(vil);
    const s1 = V.t1202Stat(), c1 = s1.fishNoSite + s1.fishOff + s1.fishNoRoster;
    if (on.fisher) assert.strictEqual(c1 - c0, 0, 'no fisher batch at day start');
    else assert(c1 - c0 > 0, 'legacy fisher batch at day start');
    P._t717Probe.handsIn(vil);
    const s2 = V.t1202Stat(), c2 = s2.fishNoSite + s2.fishOff + s2.fishNoRoster;
    if (on.fisher) assert(c2 - c1 > 0, 'fisher batch at day end');
    else assert.strictEqual(c2 - c1, 0, 'off = no closing batch');
    console.log(JSON.stringify({ c0, c1, c2 })); return;
  }
  if (scenario === 'hunt') {
    // 사냥꾼 둘 — A 는 장부 몫(일괄 ②) 3 마리 · B 는 뷰 안에서 사슴 한 마리(몸 ①). 그날 몫 = 사슴 한 마리 고기.
    //   켬 = B 의 몸 몫이 먼저 들고 → A 의 일괄 ② 는 0 마리. 끔(종전 차례) = A 가 먼저 받아 몫을 넘긴다.
    const K = require('../server/kcal'), A = require('../server/animals');
    const meat = K.econUnitsOf('meat_game', A.dropsOf('deer', 'hanbando').meat_game);
    econ._t1195Bal = meat; vil._gameRich = new Map([['0,0', 10]]);
    body(11, 'hunter', { _t1195Open: 1, _huntBud: 3, _huntKil: 0, _t1195At: 1, _t1195K: '0,0' });
    body(12, 'hunter', { _t1195Open: 1, _huntBud: 1, _huntKil: 1, _t1195At: 1, _t1195Sp: { deer: 1 }, _t1195K: '0,0' });
    assert(E.huntActOn(econ), 'hunt act bound');
    const s0 = V.t1195Stat(); V._t1195HuntIn(vil); const s1 = V.t1195Stat();
    const reach = s1.reachN - s0.reachN, seen = s1.seenN - s0.seenN, batchU = s1.reachU - s0.reachU, bodyU = s1.seenU - s0.seenU;
    assert.strictEqual(seen, 1, 'body kill always counts');
    if (on.hunter) assert.strictEqual(reach, 0, 'batch does not run ahead of the body share (D already met by the body)');
    console.log(JSON.stringify({ reach, seen, batchU, bodyU, meat })); return;
  }
  throw new Error('unknown case ' + scenario);
}

let pass = 0, fail = 0;
function run(scenario, flag, bait, extra = {}) {
  const env = { ...process.env, ENABLE_VILLAGES: '0', VILLAGE_LIFE: '1', T325_WOOD_ACT: '1', T312_FISH_ACT: '1', T347_FORAGE_ACT: '1', T1195_HUNT_REAL: '1',
    T400_BUILD_ACT: '0', T449_BODY_DAY: '0', T491_BATCH_FROM_BODY: '0', T561_ROSTER_BODY: '1', T374_DEMAND_STOP: '1', T720_LON_DAY: '1', T1528_CASE: scenario, ...extra };
  delete env.T1516_BODY_FIRST; delete env.T1528_BODY_FIRST; delete env.T1528_BAIT; delete env.T1217_MARGIN;
  if (flag !== undefined) env.T1528_BODY_FIRST = flag;
  if (bait) env.T1528_BAIT = bait;
  return spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8' });
}
const last = (r) => JSON.parse(r.stdout.trim().split('\n').at(-1));
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message.split('\n')[0]); } }
const ok = (r) => assert.strictEqual(r.status, 0, r.stderr.split('\n').filter((l) => /Error|assert/i.test(l)).slice(0, 3).join(' | '));

for (const flag of [undefined, '', '0']) check('끔 무동작 ' + JSON.stringify(flag), () => ok(run('off', flag)));
check('켬 파싱 — 한 직업만', () => { const r = run('off', 'fisher'); assert.notStrictEqual(r.status, 0); assert(/off = no-op: fisher/.test(r.stderr)); });
check('구조 — 다섯 직업 한 함수 · 한 표', () => ok(run('map')));
check('문 — 몸 먼저 · 일괄 = D − 몸 − 손(어부 · 나무꾼 · 실제 곳간 입구)', () => { const r = run('gate', '1'); ok(r); const o = last(r); assert.strictEqual(o.fisher.batchIn, 4); assert.strictEqual(o.lumberjack.batchIn, 4); });
check('어부 일괄 — 끔 = 하루 시작', () => ok(run('fishDay', undefined)));
check('어부 일괄 — 켬 = 하루 끝', () => ok(run('fishDay', 'fisher')));
check('사냥 — 켬 = 몸 ① 먼저 · 일괄 ② 0', () => ok(run('hunt', 'hunter')));
check('사냥 — 끔 = 종전 차례(일괄이 앞질러 받는다 · 회부 표의 "두 번" 자리)', () => { const r = run('hunt', undefined); ok(r); assert(last(r).reach > 0, 'legacy order lets batch run ahead'); });
// 나무꾼 — T1516_BODY_FIRST=1 과 T1528_BODY_FIRST=lumberjack 은 같은 답(같은 함수 · T1516 하네스 일꾼 그대로)
check('나무꾼 = T1516 같은 답(flow · held · heldFull · noBodies · boundary · fractional)', () => {
  for (const sc of ['flow', 'held', 'heldFull', 'noBodies', 'boundary', 'fractional']) {
    const base = { ...process.env, ENABLE_VILLAGES: '0', VILLAGE_LIFE: '1', T325_WOOD_ACT: '1', T312_FISH_ACT: '0', T347_FORAGE_ACT: '0', T400_BUILD_ACT: '0', T449_BODY_DAY: '0',
      T491_BATCH_FROM_BODY: '0', T561_ROSTER_BODY: '1', T374_DEMAND_STOP: '1', T720_LON_DAY: '1', T1516_CASE: sc };
    delete base.T1516_BODY_FIRST; delete base.T1528_BODY_FIRST; delete base.T1516_BAIT;
    const w = (e) => spawnSync(process.execPath, [path.join(__dirname, 'test-t1516-body-first.js'), '--worker'], { cwd: ROOT, env: { ...base, ...e }, encoding: 'utf8' });
    const a = w({ T1516_BODY_FIRST: '1' }), b = w({ T1528_BODY_FIRST: 'lumberjack' }), c = w({ T1528_BODY_FIRST: '1' });
    assert.strictEqual(a.status, 0, sc + ' ' + a.stderr); assert.strictEqual(b.status, 0, sc + ' ' + b.stderr);
    assert.strictEqual(b.stdout, a.stdout, sc + ' same answer'); assert.strictEqual(c.stdout, a.stdout, sc + ' all-five same lumberjack answer');
  }
});
// 채집 켬 첫날 — 일괄이 하루 끝으로 갔으니 하루 시작엔 `_t347Dbg` 가 아직 없을 수 있다(없으면 `.grow` 에서 던져 그날 생활층 나머지를 건너뛴다)
check('채집 켬 첫날 — 계측 칸을 먼저 세운다(그 뒤 .grow 를 쓴다)', () => {
  const V = fs.readFileSync(VFILE, 'utf8');
  const i = V.indexOf("if (_bodyFirstOn('forager')) { vil._t1528Gv = _gv; if (!vil._t347Dbg) vil._t347Dbg = "), j = V.indexOf('vil._t347Dbg.grow = ');
  assert(i > 0 && j > i, 'guard before .grow');
});
// 탐침의 순수 접기(보고 표의 "두 번 센 양" · "몸이 깎인 양")
check('탐침 접기 — 두 번 센 양 · 몸 깎임 · 몸 없는 날', () => {
  const S = require('./lib-t1528-share');
  const acc = S.newAcc();
  S.fold(acc, 'fisher', { body: 5, batch: 4, clear: 0, bodyOff: 5, batchOff: 4, D: 12 });    // 만나는 문: 0
  S.fold(acc, 'fisher', { body: 0, batch: 12, clear: 0, bodyOff: 5, batchOff: 12, D: 12 });  // 일괄 먼저 → 몸 5 깎임
  S.fold(acc, 'fisher', { body: 0, batch: 12, clear: 0, bodyOff: 0, batchOff: 12, D: 12 });  // 몸 없는 날
  S.fold(acc, 'hunter', { body: 6, batch: 6, clear: 0, bodyOff: 6, batchOff: 6, D: 8 });     // 넘침 4 → 두 번 4
  assert.deepStrictEqual([acc.fisher.dbl, acc.fisher.bodyCut, acc.fisher.vdNoBody, acc.fisher.noBodyBatch], [0, 5, 1, 12]);
  assert.deepStrictEqual([acc.hunter.dbl, acc.hunter.over], [4, 4]);
  assert(Math.abs(S.shareOf(acc.fisher) - 5 / 33) < 1e-12);
});
const BAIT_CASE = { double: ['gate', '1', 'body + held + batch <= D'], early: ['fishDay', 'fisher', 'no fisher batch at day start'],
  cut: ['hunt', 'hunter', 'batch does not run ahead of the body share'], diff: ['map', undefined, 'one shared gate function per job: fisher'],
  offdiff: ['off', undefined, 'off = no-op'] };
function baitRed(b) {
  const [sc, flag, msg] = BAIT_CASE[b], r = run(sc, flag, b);
  assert.notStrictEqual(r.status, 0, 'bait must turn red');
  if (sc !== 'map') assert(r.stderr.includes('T1528_BAIT_SITES=1'), 'bait really changed one production site');
  assert(r.stderr.includes(msg), 'intended assertion bites: ' + msg + ' / ' + r.stderr.split('\n').filter((l) => /Error/.test(l)).slice(0, 2).join(' | '));
}
check('미끼 double — 바꾼 자리 1곳: 두 번 넣음(일괄이 몸 몫을 안 뺌) → 빨강', () => baitRed('double'));
check('미끼 early — 바꾼 자리 1곳: 일괄 먼저(하루 시작 어부 일괄) → 빨강', () => baitRed('early'));
check('미끼 cut — 바꾼 자리 1곳: 몸 몫 깎임(사냥 차례 되돌림) → 빨강', () => baitRed('cut'));
check('미끼 diff — 바꾼 자리 1곳: 직업마다 다른 함수(어부 문 직접) → 빨강', () => baitRed('diff'));
check('미끼 offdiff — 바꾼 자리 1곳: 끈 판이 다름(빈 값 = 켬) → 빨강', () => baitRed('offdiff'));
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
