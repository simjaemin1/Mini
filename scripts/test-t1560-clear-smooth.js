#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
// T1606 clear-smooth: with T1560_CLEAR_WHEN=1 and T1606_CLEAR_SMOOTH=1 the two stepped clearing gates (food glut step · land-target step)
// become two continuous factors on the new-cell value: gFood = max(0, 1 - food/(npcs x 120)) · gHand = max(0, 1 - farmCells/(farmers x 16)).
// One worker process per line (a red line names itself); baits rewrite the loaded server/villages.js (exactly one site each).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const FOOD_SITE = 'const food = n > 0 ? Math.max(0, 1 - _lifeEcon().t1260FoodOf(e) / (n * T1606_GLUT_DAYS)) : 0;';
const HAND_SITE = 'const hand = T1683_HAND_HOURS ? _t1683Hand(vil, f) : K > 0 ? Math.max(0, 1 - vil._farmSet.size / K) : 0;';
// T1683: with T1683_HAND_HOURS=1 (inside T1606) gHand = 1 - (sowing-season minutes the current fields need per day) / (farmers x body work day).
const HOURS_SITE = 'const hand = T1683_HAND_HOURS ? _t1683Hand(vil, f) :';

if (process.argv.includes('--worker')) {
  const bait = process.env.T1606_BAIT;
  if (bait) {
    const Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, 'server/villages.js')) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      const site = bait === 'glutStep' ? FOOD_SITE : bait === 'hours16' ? HOURS_SITE : HAND_SITE;
      assert.strictEqual(src.split(site).length - 1, 1, 'exactly one bait site');
      const repl = bait === 'glutStep' ? 'const food = n > 0 ? (_lifeEcon().t1260FoodOf(e) >= n * T1606_GLUT_DAYS ? 0 : 1) : 0;'   // food gate stays a step
        : bait === 'hours16' ? 'const hand = T1683_HAND_HOURS ? (K > 0 ? Math.max(0, 1 - vil._farmSet.size / K) : 0) :'   // cap back to farmers x 16
        : 'const hand = T1683_HAND_HOURS ? 1 : K > 0 ? 1 : 0;';   // hands ignored
      src = src.replace(site, repl);
      process.stderr.write('BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const E = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const V = require('../server/villages'), P = V.__labProbe, K = P._t1560Probe, J = P._t1606Probe;
  const scenario = process.env.T1606_CASE;
  const DAY = 1440000, D = 20, now = D * DAY + DAY * 0.06;
  const ccx = 400, ccy = 400, players = new Map(), NP = 12;
  const deps = { players, broadcast() {}, moveSpeed: 64, dayPhaseRatio: 0.7, worldPhase: () => 0.06, anyViewerNear: () => false };
  P._t400Probe.setup({ deps, db: { insertVillageBuilding: () => 1 }, dayMs: DAY, epoch: 0, zoneId: 't1606', tickCtx: { now } });
  const world = E2.createWorldV2({ seed: 42, villageCount: 1 });
  E.bindProductionActs(world);
  P._t400Probe.setup({ world });
  // A village of NP people, F farmers, `cells` farm cells (all claimed by another body = nothing calling the field), `food` in the granary.
  function mk(cells, F, food, id) {
    const econ = world.villages[0];
    econ.storage = { food }; econ.treasury = {}; econ.counts = { farmer: F };
    econ.npcs = Array.from({ length: NP }, () => ({ currentJob: 'farmer' }));
    const farm = new Set(), crop = new Map(), claim = new Set(), pot = new Set();
    for (let i = 0; i < cells; i++) { const k = (ccx + 30 + i) + ',' + ccy; farm.add(k); crop.set(k, { c: 'wheat', p: -5000, q: 1 }); claim.add(k); }
    for (let i = 0; i < 40; i++) pot.add((ccx + 30 + i) + ',' + (ccy + 1));
    return { dbId: id, name: 'v' + id, ccx, ccy, econ, npcPids: [], _terrSet: new Set([ccx + ',' + ccy]),
      _farmSet: farm, _drySet: new Set(), _potSet: pot, _crop: crop, _cropClaim: claim, _claim: new Set(), _clearCrew: 0, _buildCrew: 0,
      _site: null, _houseCells: [], _granList: [], _maxRPx: 200 };
  }
  let seq = 100;
  const gate = (cells, F, food) => {   // a real farmer body walks the real npcLifeTick gate
    const vil = mk(cells, F, food, ++seq);
    const npc = { pid: 1, isNpc: true, simJob: 'farmer', simVillageId: vil.dbId, x: ccx * 32 + 16, y: ccy * 32 + 16, hp: 100, maxHp: 100,
      npcHomeX: ccx * 32, npcHomeY: ccy * 32, inventory: {}, simLonOff: 0 };
    players.set(1, npc); vil.npcPids.push(1);
    P._memberProbe.setup({}, [vil]);
    const q0 = J.stat.q;
    V.npcLifeTick(npc, now);
    return { task: npc._lifeTask ? npc._lifeTask.k : null, dq: J.stat.q - q0, vil };
  };
  const gain = (cells, F, food) => J.gain(mk(cells, F, food, ++seq));
  const GL = NP * J.GLUT;
  const out = {};
  if (scenario === 'off') {
    assert.strictEqual(K.ON, true, '[1] T1560 on');
    assert.strictEqual(J.ON, false, '[1] T1606 knob is off');
    const q0 = J.stat.q;
    const st = gate(3, 2, 0);   // starving, few cells: old gate clears
    assert.strictEqual(st.task, 'clear', '[1] off: starving village = old gate result (clears)');
    const gl = gate(3, 2, GL + 10);   // glut: old food gate says no
    assert.notStrictEqual(gl.task, 'clear', '[1] off: glut village = old gate result (no clearing)');
    assert.strictEqual(J.stat.q, q0, '[1] off: _t1606Gain never called');
    assert.strictEqual(st.dq + gl.dq, 0, '[1] off: no new-cell gain asked');
    assert.strictEqual(K.vals(mk(3, 2, 0, ++seq), now + 5, D).gFood, undefined, '[1] off: vals carries no gain fields');
    Object.assign(out, { q: J.stat.q });
  } else if (scenario === 'glut') {
    assert.strictEqual(J.ON, true, '[2] T1606 knob is on');
    const src = fs.readFileSync(path.join(ROOT, 'server/villages.js'), 'utf8');
    assert(src.includes('t1260FoodOf(e) > e.npcs.length * 120) return false;'), '[2] old food gate literal is "* 120"');
    assert.strictEqual(J.GLUT, 120, '[2] GLUT equals the literal 120 of _lifeNeedClear');
    const lab = fs.readFileSync(path.join(ROOT, 'lab/마을실험실.html'), 'latin1');
    assert(lab.includes('if(s.food>s.pop*120)return false;'), '[2] lab needLand glut line s.pop*120');
    // at the glut line: nothing clears even when nothing calls the field
    const g0 = gate(3, 2, GL);
    assert.strictEqual(g0.dq >= 1, true, '[2] on: gate asks the gain');
    assert.notStrictEqual(g0.task, 'clear', '[2] glut (food >= npcs x 120): gFood 0 -> no clearing');
    assert.strictEqual(gain(3, 2, GL + 500).food, 0, '[2] glut: gFood = 0');
    assert.strictEqual(gain(3, 2, 0).food, 1, '[2] no food: gFood = 1');
    // continuity: food 0 -> GL in unit steps: gFood falls by <= 1/GL per unit, never jumps, never rises
    let prev = 1, big = 0;
    for (let f = 0; f <= GL + 2; f++) {
      const g = gain(3, 2, f).food;
      assert(g <= prev + 1e-12, '[2] gFood never rises with food');
      big = Math.max(big, prev - g); prev = g;
    }
    assert(big <= 1 / GL + 1e-9, '[2] gFood step per unit food <= 1/(npcs x 120): ' + big);
    assert.strictEqual(prev, 0, '[2] gFood reaches 0 at the glut line');
    const mid = gain(3, 2, GL / 2).food; assert(mid > 0.49 && mid < 0.51, '[2] half glut -> gFood 0.5: ' + mid);
    Object.assign(out, { bigStep: big });
  } else if (scenario === 'hands') {
    assert.strictEqual(J.ON, true, '[3] T1606 knob is on');
    const F = 2, Kc = gain(0, F, 0).K;
    assert.strictEqual(Kc, F * 16, '[3] K = farmers x 16 cells (LAND_NEED 12 / share 0.75)');
    const nh = gate(Kc, F, 0);   // hungry village (gFood 1), every hand taken: nothing calling, no hands for a new cell
    assert(nh.dq >= 1, '[3] on: gate asks the gain');
    assert.notStrictEqual(nh.task, 'clear', '[3] cells >= farmers x 16: gHand 0 -> no clearing');
    assert.strictEqual(gain(Kc + 7, F, 0).hand, 0, '[3] above K: gHand = 0');
    assert.strictEqual(gain(0, F, 0).hand, 1, '[3] no cells: gHand = 1');
    let prev = 1, big = 0;
    for (let c = 0; c <= Kc + 2; c++) {
      const g = gain(c, F, 0).hand;
      assert(g <= prev + 1e-12, '[3] gHand never rises with cells');
      big = Math.max(big, prev - g); prev = g;
    }
    assert(big <= 1 / Kc + 1e-9, '[3] gHand step per cell <= 1/K: ' + big);
    assert.strictEqual(gain(Kc, F, 0).hand, 0, '[3] gHand 0 exactly at K');
    Object.assign(out, { bigStep: big });
  } else if (scenario === 'hours') {
    assert.strictEqual(J.ON, true, '[5] T1606 knob is on');
    assert.strictEqual(J.HH, true, '[5] T1683 knob is on');
    const W = J.t1683.win();
    assert.strictEqual(W['밭'], 122, '[5] dry-field sowing window = 122 days (crops.js sowableMonth, summer crops)');
    assert.strictEqual(W['논'], 61, '[5] paddy sowing window = 61 days');
    const one = mk(1, 1, 0, ++seq), c = J.t1683.load(one) * W['논'];
    assert(Math.abs(c - 570) < 1e-9, '[5] one paddy cell = prep + sow 380 h/ha = 570 min: ' + c);
    // a hungry village above the old cap (farmers x 16) still clears: hands come from hours, not from 16
    const F = 2, over = gate(F * 16 + 8, F, 0);
    assert(over.dq >= 1, '[5] on: gate asks the gain');
    assert.strictEqual(over.task, 'clear', '[5] cells > farmers x 16 but sowing hours to spare: still clears');
    const g = gain(F * 16 + 8, F, 0), exp = 1 - (F * 16 + 8) * 570 / 61 / (F * 1010);
    assert(Math.abs(g.hand - exp) < 1e-9, '[5] gHand = 1 - load / (farmers x 1010): ' + g.hand + ' vs ' + exp);
    // the cap sits where the season's hours run out: paddy 108 cells / farmer, dry field 216
    assert(gain(108, 1, 0).hand > 0, '[5] 108 paddy cells, 1 farmer: hands left');
    assert.strictEqual(gain(109, 1, 0).hand, 0, '[5] 109 paddy cells, 1 farmer: gHand 0');
    const dry = (n) => { const v = mk(n, 1, 0, ++seq); v._drySet = new Set(v._farmSet); return J.gain(v).hand; };
    assert(dry(216) > 0, '[5] 216 dry cells, 1 farmer: hands left');
    assert.strictEqual(dry(217), 0, '[5] 217 dry cells, 1 farmer: gHand 0');
    let prev = 1;
    for (let n = 0; n <= 120; n++) { const h = gain(n, 1, 0).hand; assert(h <= prev + 1e-12, '[5] gHand never rises with cells'); prev = h; }
    Object.assign(out, { hand: g.hand });
  } else if (scenario === 'starve') {
    assert.strictEqual(J.ON, true, '[4] T1606 knob is on');
    const g = gain(3, 2, 0);
    assert.strictEqual(g.food, 1, '[4] starving (granary 0): gFood = 1');
    assert(g.hand > 0.9, '[4] few cells: gHand near 1');
    const st = gate(3, 2, 0);
    assert(st.dq >= 1, '[4] on: gate asks the gain');
    assert.strictEqual(st.task, 'clear', '[4] starving village with hands to spare clears as T1560 alone');
  } else throw new Error('case?');
  console.log(JSON.stringify(out));
  return;
}

let pass = 0, fail = 0;
function run(scenario, on, bait, hh) {
  const env = { ...process.env, ENABLE_VILLAGES: '0', VILLAGE_LIFE: '1', T400_BUILD_ACT: '0', T1294_LIFE_MEMO: '0', T1221_FARM_LABOR: '0', T1260_FOOD_READS: '0', T1606_CASE: scenario, T1560_CLEAR_WHEN: '1', T1422_SIDE_WORK: '0' };   // ★[T2119] 곁일 켬 기본 — 이 하네스는 T1606 개간 문만 잰다(곁일 개간 끔)
  delete env.T1606_CLEAR_SMOOTH; delete env.T1606_BAIT; delete env.T1683_HAND_HOURS;
  if (hh) env.T1683_HAND_HOURS = hh;
  if (on !== undefined) env.T1606_CLEAR_SMOOTH = on;
  if (bait) env.T1606_BAIT = bait;
  return spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8' });
}
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }
const mustPass = (r) => assert.strictEqual(r.status, 0, (r.stderr || '').slice(-1500));
for (const flag of [undefined, '0', '']) check('1 off (' + String(flag) + ') — _t1606Gain never called · old gate result', () => mustPass(run('off', flag)));
check('2 glut — food >= npcs x 120: gFood 0 · no clearing · falls continuously · 120 = old gate = lab', () => mustPass(run('glut', '1')));
check('3 no hands — farm cells >= farmers x 16: gHand 0 · no clearing · falls continuously', () => mustPass(run('hands', '1')));
check('4 starving — granary 0: gFood 1 · clears as T1560 alone', () => mustPass(run('starve', '1')));
check('5 T1683 hours — gHand = 1 - sowing-season load / (farmers x 1010) · above farmers x 16 still clears', () => mustPass(run('hours', '1', undefined, '1')));
check('5b T1683 knob without T1606 — stays off', () => { const r = run('off', undefined, undefined, '1'); mustPass(r); });
function assertBait(bait, scenario, line, hh) {
  const r = run(scenario, '1', bait, hh);
  assert.notStrictEqual(r.status, 0, 'bait must turn red');
  assert(r.stderr.includes('BAIT_SITES=1'), 'bait really changed one production site');
  assert(r.stderr.includes('AssertionError'), r.stderr.slice(-800));
  assert(r.stderr.includes(line), 'red on the intended line ' + line + ': ' + r.stderr.slice(-800));
  for (const [sc, other] of [['glut', '[2]'], ['hands', '[3]'], ['starve', '[4]']]) {   // exactly one named line red: the other two stay green
    if (sc === scenario) continue;
    const o = run(sc, '1', bait, hh); assert.strictEqual(o.status, 0, 'only the intended line turns red; ' + other + ' red too: ' + (o.stderr || '').slice(-400));
  }
}
check('미끼 glutStep — 바꾼 자리 1곳: food gate stays a step (gFood 1 below glut) -> check 2 red', () => assertBait('glutStep', 'glut', '[2] gFood step per unit food'));
check('미끼 hours16 — 바꾼 자리 1곳: T1683 켬인데 상한이 농부 x 16 으로 돌아감 -> check 5 red', () => assertBait('hours16', 'hours', '[5] cells > farmers x 16', '1'));
check('미끼 handIgnored — 바꾼 자리 1곳: gHand forced 1 -> check 3 red', () => assertBait('handIgnored', 'hands', '[3] cells >= farmers x 16'));
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
