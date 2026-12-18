#!/usr/bin/env node
'use strict';
// [T2273] 씨 장부가 모자란 봄에는 곳간의 같은 곡식 낟알을 씨로(끔 기본 `T2273_SEED_FROM_STORE`) — 팔 셋을 아이로:
//   on   = 켬: ⓐ 씨 0 · 곳간 낟알 넉넉 → 고르기가 그 작물을 고르고, 심으면 곳간 낟알이 한 칸 파종량(SEED_KG ÷ 낱개 kg)만큼만 줆
//              ⓑ 곳간 먹을 것이 오늘 하루치(사람 × 하루 먹는 양) 밑 → 안 꺼냄(고르기 null · 곳간 그대로) · ★PM 12-18 ㉯
//              ⓒ 곳간이 하루치는 넘지만 거둘 날까지 몫에는 못 미침 → 꺼냄(옛 한도가 막던 봄 곳간)
//   off  = 끔: 종전 글자 — 씨 0 이면 곳간 낟알이 넉넉해도 고르기 null
//   bait = 미끼: 켬인데 한도 줄(오늘 하루치 남김)을 지운 자리(`_t2273Draw` 의 keep 줄) → on ⓑ 단언이 빨강이어야 한다
const { spawnSync } = require('child_process');
const ARM = (process.env.T2273_ARM || '').replace(/^arm:/, '');
if (!ARM) {
  let ok = 0, bad = 0;
  for (const [arm, want] of [['on', 0], ['off', 0], ['bait', 1]]) {
    const env = Object.assign({}, process.env, { T2273_ARM: 'arm:' + arm });
    if (arm === 'off') env.T2273_SEED_FROM_STORE = '0'; else env.T2273_SEED_FROM_STORE = '1';
    const r = spawnSync(process.execPath, [__filename], { env, encoding: 'utf8', timeout: 120000 });
    const out = (r.stdout || '') + (r.stderr || '');
    const red = r.status !== 0;
    const good = arm === 'bait' ? red : !red;
    console.log((good ? 'PASS ' : 'FAIL ') + `팔 ${arm}: ${red ? '빨강' : '초록'}(바람 ${want ? '빨강 — 미끼 · 바꾼 자리 = 한도 줄(오늘 하루치 남김)을 지움' : '초록'})`);
    if (!good || process.env.T2273_VERBOSE) console.log(out.split('\n').slice(-15).join('\n'));
    good ? ok++ : bad++;
  }
  console.log(`PASS ${ok} / FAIL ${bad}`);
  process.exit(bad ? 1 : 0);
}
require('./lib-port').noCentral();
process.env.T1243_FARM_ON = '1';
process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
process.env.DB_PATH = require('./lib-tmp').dir('t2273') + '/w.db'; process.env.PORT = String(require('./lib-port').port(47110));
const KEEP_LINE = "if (!(E.storageFoodEquivalent && E.storageFoodEquivalent(ev, { [c]: st[c] }) - fe >= keep) && E.totalFoodEquivalent(ev) - fe < keep) { if (take) _t2273Stat.keep++; return false; }";
if (ARM === 'bait') {   // 미끼: 한도 줄을 지운다(바꾼 자리 = server/villages.js `_t2273Draw` 의 keep 줄)
  const M = require('module'), path = require('path'), file = path.resolve(__dirname, '../server/villages.js'), orig = M.prototype._compile;
  let hit = 0;
  M.prototype._compile = function (src, fn) { if (fn === file) { const s2 = src.replace(KEEP_LINE, ''); hit = s2 !== src; src = s2; } return orig.call(this, src, fn); };
  process.on('exit', () => { if (!hit) console.log('미끼 바꾼 자리를 못 찾음'); });
}
const assert = require('assert'), C = require('../server/crops'), K = require('../server/kcal'), V = require('../server/villages'), B = V.__p3Bind({});
let passed = 0; const check = (s, f) => { f(); passed++; console.log('PASS ' + s); };
const CROP = 'foxtail_millet';
const dayOfMonth = (m) => { for (let d = 1; d <= 400; d++) if (C.monthOf(d) === m) return d + 3; throw new Error('달 ' + m); };
const DAY = dayOfMonth(C.sowMonthsOf(CROP)[0]);
const per = C.SEED_KG / C.kgOf(CROP);   // 한 칸 파종량을 낟알 낱개로
function vil(npcs, grain) {
  const keys = new Set(Array.from({ length: 10 }, (_, i) => i + ',1'));
  const cropFoodEq = {}; for (const id of C.IDS) cropFoodEq[id] = +K.econUnitsOf(id, 1) || 0;
  return { _farmSet: keys, _drySet: keys, _crop: new Map(), npcPids: [], econ: { storage: { [CROP]: grain }, npcs: Array.from({ length: npcs }, () => ({})), _world: { cropFoodEq } } };
}
const E = require('../sim/economy-sim');
check(`전제: ${CROP} 는 날 ${DAY}(${C.monthOf(DAY)}월) 밭 후보 · 낟알 kg ${C.kgOf(CROP)} · 한 칸 씨 = 낟알 ${per.toFixed(4)}`, () => { assert(C.sowableMonth('밭', C.monthOf(DAY)).includes(CROP)); assert(per > 0 && per < 1); assert(C.readyDay(CROP, DAY) > DAY); });
if (ARM === 'on' || ARM === 'bait') {
  check('켬 ⓐ: 씨 0 · 낟알 넉넉 → 고르기가 그 작물 · 심으면 곳간 낟알이 한 칸 파종량만 줆 · 씨 장부 0 그대로', () => {
    const v = vil(10, 10000);
    assert(E.totalFoodEquivalent(v.econ) > 10 * E.DAILY_FOOD_CONSUMPTION, '전제: 곳간이 하루치보다 큼');
    assert.equal(B._t1243Pick(v, '0,1', DAY), CROP);
    B._t1243Sown(v, '0,1', CROP, DAY);
    assert(Math.abs(v.econ.storage[CROP] - (10000 - per)) < 1e-9, `곳간 ${v.econ.storage[CROP]}`);
    assert(Math.abs(v.econ.storage[C.seedOf(CROP)] || 0) < 1e-9, `씨 ${v.econ.storage[C.seedOf(CROP)]}`);
  });
  check('켬 ⓑ: 곳간 먹을 것 < 오늘 하루치 → 안 꺼냄(고르기 null · 곳간 그대로)', () => {
    const v = vil(1000, 50);
    assert(E.totalFoodEquivalent(v.econ) < 1000 * E.DAILY_FOOD_CONSUMPTION, '전제: 곳간이 하루치보다 작음');
    assert.equal(B._t1243Pick(v, '0,1', DAY), null);
    B._t1243Sown(v, '0,1', CROP, DAY);
    assert.equal(v.econ.storage[CROP], 50);
  });
  check('켬 ⓒ: 곳간이 하루치는 넘지만 거둘 날까지 몫엔 못 미침 → 꺼냄(옛 한도가 막던 봄)', () => {
    const v = vil(10, 0); const per1 = E.t368FoodPer(v.econ, CROP) || 1; v.econ.storage[CROP] = 10 * E.DAILY_FOOD_CONSUMPTION * 5 / per1;   // 사람 10 · 5날치
    const fe = E.totalFoodEquivalent(v.econ), days = C.readyDay(CROP, DAY) - DAY;
    assert(fe > 10 * E.DAILY_FOOD_CONSUMPTION && fe < 10 * E.DAILY_FOOD_CONSUMPTION * days, `전제: 하루치 < 곳간 ${fe} < 익기까지 ${days}날치`);
    const g0 = v.econ.storage[CROP]; assert.equal(B._t1243Pick(v, '0,1', DAY), CROP); B._t1243Sown(v, '0,1', CROP, DAY);
    assert(Math.abs(v.econ.storage[CROP] - (g0 - per)) < 1e-9);
  });
  check('켬: 씨 장부가 넉넉하면 낟알을 안 건드림', () => {
    const v = vil(10, 10000); v.econ.storage[C.seedOf(CROP)] = 3;
    assert.equal(B._t1243Pick(v, '0,1', DAY), CROP); B._t1243Sown(v, '0,1', CROP, DAY);
    assert.equal(v.econ.storage[CROP], 10000); assert.equal(v.econ.storage[C.seedOf(CROP)], 2);
  });
} else {
  check('끔: 종전 글자 — 씨 0 이면 낟알이 넉넉해도 고르기 null · 곳간 그대로', () => {
    const v = vil(10, 10000);
    assert.equal(B._t1243Pick(v, '0,1', DAY), null);
    assert.equal(v.econ.storage[CROP], 10000);
  });
}
console.log('PASS ' + passed + ' / FAIL 0');
process.exit(0);
