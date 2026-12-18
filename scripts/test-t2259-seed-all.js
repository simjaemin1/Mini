#!/usr/bin/env node
'use strict';
// [T2259] 거둘 때 남기는 씨 = 다음 철 고르기가 그 작물에 줄 몫 전부(끔 기본 `T2259_SEED_ALL`) — 팔 셋을 아이로:
//   on  = 켬: 거둔 뒤 씨 재고 ≥ 그 작물이 심기는 달마다의 고르기 몫(`_t1243Memo` 후보 수 · `T1243_CAP` 'n') 가운데 가장 큰 것 · 곳간 먹을 것은 씨 몫만큼만 줆
//   off = 끔: 종전 글자(지난번 심은 달 하나의 후보 수로 나눈 몫)
//   bait = 미끼: 켬인데 목표 식만 옛 것으로 바꾼 자리(`_t1245SeedTarget` 의 켬 갈래 한 줄을 지움) → on 단언이 빨강이어야 한다
const { spawnSync } = require('child_process');
const ARM = (process.env.T2259_ARM || '').replace(/^arm:/, '');
if (!ARM) {
  let ok = 0, bad = 0;
  for (const [arm, want] of [['on', 0], ['off', 0], ['bait', 1]]) {
    const env = Object.assign({}, process.env, { T2259_ARM: 'arm:' + arm });
    if (arm === 'off') delete env.T2259_SEED_ALL; else env.T2259_SEED_ALL = '1';
    const r = spawnSync(process.execPath, [__filename], { env, encoding: 'utf8', timeout: 120000 });
    const out = (r.stdout || '') + (r.stderr || '');
    const red = r.status !== 0;
    const good = arm === 'bait' ? red : !red;
    console.log((good ? 'PASS ' : 'FAIL ') + `팔 ${arm}: ${red ? '빨강' : '초록'}(바람 ${want ? '빨강 — 미끼 · 바꾼 자리 = 켬 목표 식을 옛 것으로' : '초록'})`);
    if (!good) console.log(out.split('\n').slice(-15).join('\n'));
    good ? ok++ : bad++;
  }
  console.log(`PASS ${ok} / FAIL ${bad}`);
  process.exit(bad ? 1 : 0);
}
require('./lib-port').noCentral();
process.env.T1243_FARM_ON = '1';
process.env.ENABLE_VILLAGES = '0'; process.env.ENABLE_WILDLIFE = '0'; process.env.ENABLE_BANDITS = '0'; process.env.ENABLE_ROADS = '0';
process.env.DB_PATH = require('./lib-tmp').dir('t2259') + '/w.db'; process.env.PORT = String(require('./lib-port').port(47100));
if (ARM === 'bait') {   // 미끼: 켬 갈래 한 줄을 지운다(바꾼 자리 = server/villages.js `_t1245SeedTarget` 첫 줄)
  const M = require('module'), path = require('path'), file = path.resolve(__dirname, '../server/villages.js'), orig = M.prototype._compile;
  let hit = 0;
  M.prototype._compile = function (src, fn) { if (fn === file) { const s2 = src.replace('if (T2259_SEED_ALL) return _t2259SeedTarget(vil, c);', ''); hit = s2 !== src; src = s2; } return orig.call(this, src, fn); };
  process.on('exit', () => { if (!hit) console.log('미끼 바꾼 자리를 못 찾음'); });
}
const assert = require('assert'), C = require('../server/crops'), V = require('../server/villages'), B = V.__p3Bind({});
let passed = 0; const check = (s, f) => { f(); passed++; console.log('PASS ' + s); };
const dayOfMonth = (m) => { for (let d = 1; d <= 400; d++) if (C.monthOf(d) === m) return d + 3; throw new Error('달 ' + m); };
const CROP = 'foxtail_millet';
const months = C.sowMonthsOf(CROP).filter((m) => C.sowableMonth('밭', m).includes(CROP));
function vil(n) { const keys = new Set(Array.from({ length: n }, (_, i) => i + ',1')); return { _farmSet: keys, _drySet: keys, _crop: new Map(), npcPids: [], econ: { storage: {} } }; }
// 고르기가 그 작물에 주는 몫 — 운영 함수 `_t1243Memo`(후보) 그대로 · 몫 식은 `_t1243Pick` 의 `ceil(tot ÷ 후보 수)`
function pickCap(v, m) { const M = B._t1243Memo(v, dayOfMonth(m)); const L = M.cand['밭'].map((x) => x[0]); return L.includes(CROP) ? Math.ceil(M.tot['밭'] / L.length) : 0; }
const N = 100, junDay = dayOfMonth(months[months.length - 1]);
const needAll = Math.max(...months.map((m) => pickCap(vil(N), m)));
const needLast = pickCap(vil(N), months[months.length - 1]);
check(`전제: ${CROP} 심는 달 ${months.join('·')} 의 고르기 몫이 달마다 다름(가장 큼 ${needAll} > 마지막 달 ${needLast})`, () => assert(needAll > needLast));
function reap() { const v = vil(N); v._crop.set('0,1', { c: CROP, p: junDay }); const gross = C.harvestUnits(CROP, { supply: 5, seedFresh: 1 }) * 60, it = { c: CROP, u: gross }; B._t1243Reaped(v, '0,1', CROP, junDay + 90, null, it); return { v, it, gross }; }
if (ARM === 'on' || ARM === 'bait') {
  check(`켬: 거둔 뒤 씨 재고 ≥ 다음 철 고르기 몫 ${needAll}`, () => { const { v } = reap(); assert((v.econ.storage[C.seedOf(CROP)] || 0) >= needAll, `씨 ${v.econ.storage[C.seedOf(CROP)]} < ${needAll}`); });
  check('켬: 목표 = 가장 큰 달 몫(더 남기지 않음)', () => assert.equal(B._t1245SeedTarget(reap().v, CROP, junDay), needAll));
  check('켬: 곳간 먹을 것은 씨 몫만큼만 줆(질량 보존)', () => { const { v, it, gross } = reap(); const sd = v.econ.storage[C.seedOf(CROP)] || 0; assert(Math.abs(gross * C.kgOf(CROP) - it.u * C.kgOf(CROP) - sd * C.SEED_KG) < 1e-9); assert(Math.abs((gross - it.u) - sd * C.SEED_KG / C.kgOf(CROP)) < 1e-9); });
  check('켬: 이미 씨가 넉넉하면 더 안 남김', () => { const v = vil(N); v.econ.storage[C.seedOf(CROP)] = needAll; v._crop.set('0,1', { c: CROP, p: junDay }); const it = { c: CROP, u: 50 }; B._t1243Reaped(v, '0,1', CROP, junDay + 90, null, it); assert.equal(it.u, 50); assert.equal(v.econ.storage[C.seedOf(CROP)], needAll); });
} else {
  check(`끔: 종전 글자 — 목표 = 지난번 심은 달 몫 ${needLast}`, () => assert.equal(B._t1245SeedTarget(reap().v, CROP, junDay), needLast));
}
console.log('PASS ' + passed + ' / FAIL 0');
process.exit(0);
