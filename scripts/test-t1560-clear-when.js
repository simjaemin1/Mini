#!/usr/bin/env node
// @regress
// @bait 3
'use strict';
// T1560 clear-when: a farmer body clears new land only when new-land value beats that day's field-work value.
// Worker = fresh module cache; baits rewrite the loaded server/villages.js (exactly one site each).
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const GATE = '&& (!T1560_CLEAR_WHEN || _t1560Clear(vil, now, day))';
const DIRTY = '_t1682Dirty(vil, k);   // ★[T1682 ⓑ]';   // [T1682] the cell-done event in _lifeDoTask0 that tells the call-count memory   // body farmer gate in npcLifeTick (the wake mirror has no leading &&)

if (process.argv.includes('--worker')) {
  const bait = process.env.T1560_BAIT;
  if (bait) {
    const Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, 'server/villages.js')) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      const site = bait === 'staleCell' ? DIRTY : GATE;
      assert.strictEqual(src.split(site).length - 1, 1, 'exactly one bait site');
      const repl = bait === 'ignoreField' ? '&& (!T1560_CLEAR_WHEN || (_t1560Stat.q++, _t1560Vals(vil, now, day).vC >= 0))'   // clearing ignores the field value
        : bait === 'staleCell' ? '// T1682 bait: cell event not told to the call-count memory · '   // a done cell keeps its old answer
        : '&& (_t1560Clear(vil, now, day) || !T1560_CLEAR_WHEN)';   // consults the knob even when off
      src = src.replace(site, repl);
      process.stderr.write('BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  const E = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const V = require('../server/villages'), P = V.__labProbe, K = P._t1560Probe;
  const scenario = process.env.T1560_CASE;
  const DAY = 1440000, D = 20, now = D * DAY + DAY * 0.06;   // morning: inside the farmer start window
  const ccx = 400, ccy = 400, players = new Map();
  const deps = { players, broadcast() {}, moveSpeed: 64, dayPhaseRatio: 0.7, worldPhase: () => 0.06, anyViewerNear: () => false };
  P._t400Probe.setup({ deps, db: { insertVillageBuilding: () => 1 }, dayMs: DAY, epoch: 0, zoneId: 't1560', tickCtx: { now } });
  const world = E2.createWorldV2({ seed: 42, villageCount: 1 });
  E.bindProductionActs(world);
  P._t400Probe.setup({ world });
  // A village with `nCall` unclaimed ripe cells (calling every season: a ripe crop is harvested even in dormancy)
  // and `nQuiet` cells another body already holds (claimed = not calling), `F` farmers, 12 people.
  function mk(nCall, nQuiet, F, id) {
    const econ = world.villages[0];
    econ.storage = {}; econ.treasury = {}; econ.counts = { farmer: F };
    econ.npcs = Array.from({ length: 12 }, () => ({ currentJob: 'farmer' }));
    const farm = new Set(), crop = new Map(), claim = new Set(), pot = new Set();
    for (let i = 0; i < nCall + nQuiet; i++) { const k = (ccx + 30 + i) + ',' + ccy; farm.add(k); crop.set(k, { c: 'wheat', p: -5000, q: 1 }); if (i >= nCall) claim.add(k); }
    for (let i = 0; i < 40; i++) pot.add((ccx + 30 + i) + ',' + (ccy + 1));
    return { dbId: id, name: 'v' + id, ccx, ccy, econ, npcPids: [], _terrSet: new Set([ccx + ',' + ccy]),
      _farmSet: farm, _drySet: new Set(), _potSet: pot, _crop: crop, _cropClaim: claim, _claim: new Set(), _clearCrew: 0, _buildCrew: 0,
      _site: null, _houseCells: [], _granList: [], _maxRPx: 200 };
  }
  let seq = 100;
  const vals = (nCall, F) => K.vals(mk(nCall, 3, F, ++seq), now + seq, D);
  const gate = (nCall, F) => {   // a real farmer body walks the real npcLifeTick gate
    const vil = mk(nCall, 3, F, ++seq);
    const npc = { pid: 1, isNpc: true, simJob: 'farmer', simVillageId: vil.dbId, x: ccx * 32 + 16, y: ccy * 32 + 16, hp: 100, maxHp: 100,
      npcHomeX: ccx * 32, npcHomeY: ccy * 32, inventory: {}, simLonOff: 0 };
    players.set(1, npc); vil.npcPids.push(1);
    P._memberProbe.setup({}, [vil]);
    const before = { q: K.stat.q, clear: K.stat.clear, field: K.stat.field };
    V.npcLifeTick(npc, now);
    return { task: npc._lifeTask ? npc._lifeTask.k : null, dq: K.stat.q - before.q, dclear: K.stat.clear - before.clear, dfield: K.stat.field - before.field, vil };
  };
  const out = {};
  if (scenario === 'off') {
    const r = gate(6, 2);   // field calling: old code clears anyway (clearing first) and never asks the new function
    assert.strictEqual(K.ON, false, '[1] knob is off');
    assert.strictEqual(r.dq, 0, '[1] off: _t1560Clear never consulted');
    assert.strictEqual(r.task, 'clear', '[1] off: gate result = old behaviour (clearing first)');
    Object.assign(out, { task: r.task, q: K.stat.q });
  } else if (scenario === 'on') {
    assert.strictEqual(K.ON, true, 'knob is on');
    const sp = gate(6, 2);   // spring-like: calling cells, few farmers
    assert.strictEqual(sp.dq, 1, '[2] on: gate asks the value');
    assert.notStrictEqual(sp.task, 'clear', '[2] field calling: no clearing');
    assert.strictEqual(sp.dfield, 1, '[2] chosen = field');
    const wi = gate(0, 2);   // winter-like: nothing calling
    assert.strictEqual(wi.dq, 1, '[3] on: gate asks the value');
    assert.strictEqual(wi.task, 'clear', '[3] nothing calling: clearing');
    assert.strictEqual(wi.dclear, 1, '[3] chosen = clear');
    { const v = vals(0, 2); assert(v.vC > v.vF && v.vF === 0, '[3] v_c > v_f = 0'); }
    // [4] continuity: calling cells per farmer 0 -> large in small steps
    const F = 4, LQW = K.L_QW; let prev = null, flip = 0, wasClear = null, sw = null;
    for (let c = 0; c <= 60; c++) {
      const v = vals(c, F), cl = v.vC > v.vF;
      if (prev) {
        const dv = v.vF - prev.vF;
        assert(dv >= -1e-12, '[4] v_f never drops as calling cells grow');
        assert(dv <= LQW * (1 / F) + 1e-12, '[4] v_f step <= L_QW x step (' + dv + ')');
      }
      if (wasClear !== null && cl !== wasClear) { flip++; sw = { at: c, below: prev, above: v }; }
      wasClear = cl; prev = v;
    }
    assert.strictEqual(flip, 1, '[4] exactly one switch point');
    assert(sw.below.vF < sw.below.vC && sw.above.vF >= sw.above.vC, '[4] switch where v_f crosses v_c');
    assert(vals(0, F).vF === 0 && vals(60, F).vF > vals(0, F).vC, '[4] both sides of the switch exist');
    // [5] T1682 call-count memory: after a real cell event (headless farm day harvests ripe cells) a new tick's count = a fresh full count
    {
      const vil = mk(6, 3, 2, ++seq), t1 = now + 7001;
      const a = K.vals(vil, t1, D).call;
      assert.strictEqual(a, 6, '[5] six unclaimed ripe cells call');
      assert(K.t1682, '[5] the call-count memory exists (T1682)');
      const ask0 = K.t1682.ask, a2 = K.vals(vil, t1 + 0.5, D).call;   // a new tick, no cell event: no cell is asked again
      assert.strictEqual(a2, a, '[5] same count on a new tick without events');
      assert.strictEqual(K.t1682.ask - ask0, 0, '[5] a new tick without events asks no cell again');
      const did = V.__farmBind().lifeFarmDay(vil, D, 1);
      assert(did > 0, '[5] the farm day did real cell work (' + did + ')');
      const b = K.vals(vil, t1 + 1, D).call, fresh = K.vals(Object.assign({}, vil), t1 + 2, D).call;   // a copied village = no memory = the old full count
      assert.notStrictEqual(fresh, a, '[5] the event changed the true count');
      assert.strictEqual(b, fresh, '[5] remembered count = fresh full count after a cell event');
      out.t1682 = { a, b, fresh, did };
    }
    Object.assign(out, { switchAt: sw.at, vC: sw.below.vC });
  } else throw new Error('case?');
  console.log(JSON.stringify(out));
  return;
}

let pass = 0, fail = 0;
function run(scenario, on, bait) {
  const env = { ...process.env, ENABLE_VILLAGES: '0', VILLAGE_LIFE: '1', T400_BUILD_ACT: '0', T1294_LIFE_MEMO: '0', T1221_FARM_LABOR: '0', T1560_CASE: scenario };
  delete env.T1560_CLEAR_WHEN; delete env.T1560_BAIT;
  if (on !== undefined) env.T1560_CLEAR_WHEN = on;
  if (bait) env.T1560_BAIT = bait;
  return spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8' });
}
function check(name, fn) { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ': ' + e.message); } }
const mustPass = (r) => assert.strictEqual(r.status, 0, (r.stderr || '').slice(-1500));
for (const flag of [undefined, '0', '']) check('1 off (' + String(flag) + ') — _t1560Clear never consulted · old gate result', () => mustPass(run('off', flag)));
const ON = run('on', '1');   // one worker walks lines 2 · 3 · 4 (a red line names its number)
const lineOk = (n) => { assert.notStrictEqual(ON.status, null); const m = (ON.stderr || '').match(/\[(\d)\][^\n]*/); assert(ON.status === 0 || !m || +m[1] > n, (ON.stderr || '').slice(-1200)); if (ON.status !== 0 && !m) assert.fail((ON.stderr || '').slice(-1200)); };
check('2 on, field calling — no clearing', () => lineOk(2));
check('3 on, nothing calling — clearing', () => lineOk(3));
check('4 continuity — v_f steps <= L_QW x step · one switch where v_f crosses v_c', () => lineOk(4));
check('5 T1682 call-count memory — a cell event is seen at the next tick', () => { lineOk(5); assert.strictEqual(ON.status, 0, (ON.stderr || '').slice(-1200)); });
function assertBait(bait, scenario, on, line) {
  const r = run(scenario, on, bait);
  assert.notStrictEqual(r.status, 0, 'bait must turn red');
  assert(r.stderr.includes('BAIT_SITES=1'), 'bait really changed one production site');
  assert(r.stderr.includes('AssertionError'), r.stderr.slice(-800));
  assert(r.stderr.includes(line), 'red on the intended line ' + line + ': ' + r.stderr.slice(-800));
}
check('미끼 ignoreField — 바꾼 자리 1곳: clearing ignores v_f -> check 2 red', () => assertBait('ignoreField', 'on', '1', '[2] field calling: no clearing'));
check('미끼 staleCell — 바꾼 자리 1곳: cell event not told to the memory -> check 5 red', () => assertBait('staleCell', 'on', '1', '[5] remembered count = fresh full count after a cell event'));
check('미끼 consultsOff — 바꾼 자리 1곳: knob off still asks -> check 1 red', () => assertBait('consultsOff', 'off', undefined, '[1] off: _t1560Clear never consulted'));
console.log(`PASS ${pass} FAIL ${fail}`);
process.exitCode = fail ? 1 : 0;
