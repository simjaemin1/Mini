#!/usr/bin/env node
// @regress
// @bait 1
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게
// === scripts/test-t1647-fire-out-cast.js — T1647: 다 탄 모닥불의 꺼짐이 길(쓸기 · 불의 창 셈 · 땔감 넣기)과 무관하게 남들에게 간다
//   손잡이 `T1565_FIRE_FUEL`(끔 기본 · `'1'` 만 켬). 판마다 새 프로세스(일꾼) · 날짜 · 벽시계 0(게임 날 · 시계는 주입).
//   두 사람: 하나는 불 곁(40 px)에서 창을 연다(= 매 걸음 `_ffView`) · 하나는 먼 데(3000 px)에서 방송만 받는다 · 관측자 하나는 이웃 존 쪽(`observers`).
//   ⓐ 길 둘(쓸기만 · 창을 연 채 쓸기) 모두 먼 사람 · 관측자에게 꺼짐 방송이 간다 · 길마다 꺼짐 방송 걸음이 같다(차 0 ms) · 저장된 꺼진 때(at)도 같다
//   ⓑ 꺼진 뒤 서버 따뜻함 φ = 0 · 불 곁 아님 · 타는 목록에서 났다(꺼지기 전엔 φ > 0)
//   ⓒ 코너: 꺼지는 순간(−1e-9 · 0 · +1e-9 게임 날)에 창을 연 채 땔감을 넣어도 먼 사람이 마지막에 받은 불 상태 = 서버의 불 상태(lit · 타는 목록 · φ)
//   ⓓ 코너: 되살림(저장 글로 새 건물 · `b._ffS` 없음) · 새로 들어온 사람 — 꺼진 불이 켜져 오지 않는다 · 첫 땔감을 또 안 준다
//   ⓕ 끔 = 종전 — 창 셈 null · 방송 0 · 건물 칸 불변
//   미끼 하나(제품 한 곳 · 바뀐 곳 정확히 1곳을 센다 · 어느 단언이 빨강인지 못 박는다):
//     A 불의 창 셈(`_ffView`)이 꺼짐을 한 길(`_ffOutIfDry`)로 안 내고 종전처럼 조용히 끄는 사본 → "ⓐ 창을 연 길" 빨강
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

const BAITS = {
  A: { file: 'server/zone.js', from: "_ffAdvance(b, t); if (!_ffOutIfDry(b, t)) _ffCommit(b, t);", to: "_ffAdvance(b, t); _ffCommit(b, t);" },
};

if (process.argv.includes('--worker')) {
  const bait = process.env.T1647_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      const n = src.split(B.from).length - 1;
      process.stderr.write('T1647_BAIT_SITES=' + n + '\n');
      if (n !== 1) throw new Error('bait sites ' + n);
      m._compile(src.replace(B.from, B.to), file);
    };
  }
  (async () => {
    const TMP = `/tmp/test-t1647-${process.pid}.db`;
    const rmTmp = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
    rmTmp(); process.on('exit', rmTmp);
    Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38690)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0', ENABLE_BANDITS: '0', ENABLE_ROADS: '0' });
    const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
    const Zone = require(path.join(ROOT, 'server', 'zone.js'));
    const H = Object.assign({}, Zone.__testBind(), Zone.__t1565Bind());
    const out = { on: H.T1565_FIRE_FUEL };
    let GT = 320.25, NOW = 1000000, PLAYERS = [];
    H._ffSetT(() => GT); H._ffSetNow(() => NOW); H._ffSetRoof(() => 0); H._ffSetPlayers(() => PLAYERS);
    const FX = 6400, FY = 6400, STEP_D = 1 / 1440, STEP_MS = 1000;          // 한 걸음 = 게임 1 분 = 서버 1 초
    const mkWs = (log) => ({ readyState: 1, send: (s) => { try { log.push(JSON.parse(s)); } catch (e) {} } });
    const mkP = (id, x, y, inv, log) => ({ pid: id, playerId: id, name: id, persistent: false, ws: mkWs(log), x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100, hunger: 100, thirst: 100, inventory: Object.assign({}, inv), equipment: [], equipSlots: {}, craftSkill: {}, dishes: [] });
    let PAD = 0;
    const mkFire = (id, data) => { H.buildings.set('pad' + (++PAD), { id: 'pad' + PAD, dbId: null, type: 'wall', ownerId: 'o', x: 1000 + PAD * 40, y: 100, floor: 0, data: {} }); const b = { id, dbId: null, type: 'campfire', ownerId: 'o', ownerName: 'o', x: FX, y: FY, floor: 0, data: data || {} }; H.buildings.set(id, b); return b; };
    const drop = (b) => { H.buildings.delete(b.id); H._ffSet.delete(b.id); };
    const lumpData = (lumps) => ({ fire: { v: 2, lumps, at: GT, lit: lumps.length > 0 } });
    const ONE_WOOD = 3 * 14.7 * 0.4;   // 꺼지는 때만 본다 — 정확한 열은 제품이 `_ffTouch` 로 주는 첫 땔감을 쓴다(아래)
    const reset = () => { for (const [id] of Array.from(H._ffSet)) H._ffSet.delete(id); H.players.clear(); for (const k of Array.from(H.observers.keys())) H.observers.delete(k); };
    const fireMsgs = (log, id) => log.filter((m) => m.type === 'building_updated' && m.building && m.building.id === id);

    // 한 길 돌리기 — mode: 'sweep'(창 없음 · 쓸기만) · 'window'(창을 연 채: 매 걸음 창 셈 → 쓸기). 불 하나 · 먼 사람 · 관측자.
    const runPath = (mode, id) => {
      reset(); GT = 320.25; PLAYERS = [];
      const near = [], far = [], obs = [];
      const pn = mkP('pn', FX + 40, FY, { wood: 5 }, near), pf = mkP('pf', FX + 3000, FY, {}, far);
      H.players.set('pn', pn); H.players.set('pf', pf); PLAYERS = [pn]; H.observers.set(mkWs(obs), { viewerX: FX + 5000, viewerY: FY, lastSeen: 0 });
      const b = mkFire(id, {}); H._ffTouch(b, NOW);                      // 첫 땔감(모닥불 레시피 통나무 셋)
      const t0 = GT; let outStep = null, k = 0;
      for (; k < 3000; k++) {
        GT += STEP_D; NOW += STEP_MS;
        if (mode === 'window') H._ffView(b, NOW);
        H._ffSweep();
        if (!b.data.fire.lit) break;
      }
      const fm = fireMsgs(far, id), om = fireMsgs(obs, id);
      const first = (ms) => { const i = ms.findIndex((m) => m.building.data.fire && m.building.data.fire.lit === false); return i; };
      const r = { mode, stepsToOut: k + 1, at: b.data.fire.at, outH: (b.data.fire.at - t0) * 24, serverLit: b.data.fire.lit,
        farGotOut: first(fm) >= 0, obsGotOut: first(om) >= 0, farOutCount: fm.filter((m) => m.building.data.fire.lit === false).length,
        phiNear: H._t1565Phi(pn, NOW), phiFar: H._t1565Phi(pf, NOW), inSet: H._ffSet.has(id), nearIsNear: H.isNearCampfire(pn), saved: H._ffStat.saved, out: H._ffStat.out,
        lastFar: fm.length ? fm[fm.length - 1].building.data.fire.lit : null };
      // 꺼지기 전 φ — 같은 불을 다시 만들어 한 걸음 전에서 잰다
      drop(b);
      reset(); GT = t0; PLAYERS = [pn]; H.players.set('pn', pn);
      const b2 = mkFire(id + 'p', {}); H._ffTouch(b2, NOW); r.phiBefore = H._t1565Phi(pn, NOW); drop(b2);
      return r;
    };
    if (H.T1565_FIRE_FUEL) { out.sweep = runPath('sweep', 'fs1'); out.window = runPath('window', 'fw1'); }
    // ── ⓒ 꺼지는 순간 창을 연 채 땔감을 넣는다(−1e-9 · 0 · +1e-9)
    out.edge = [];
    for (const off of (H.T1565_FIRE_FUEL ? [-1e-9, 0, 1e-9] : [])) {
      reset(); GT = 320.25; const near = [], far = [];
      const pn = mkP('pn', FX + 40, FY, { wood: 5 }, near), pf = mkP('pf', FX + 3000, FY, {}, far);
      H.players.set('pn', pn); H.players.set('pf', pf); PLAYERS = [pn];
      const id = 'ed' + out.edge.length, b = mkFire(id, {}); H._ffTouch(b, NOW); H._ffSweep();
      const outT = GT + (H._ffView(b, NOW).hrs) / 24;                     // 창이 알려 주는 꺼질 때(게임 날)
      GT = outT + off; NOW += 1000; H._ffView(b, NOW);                    // 창을 연 채 그 순간까지 와서
      const ret = H.doFireFeed(pn, id, 'wood');                           // 넣는다
      const v = H._ffView(b, NOW); H._ffSweep();
      const fm = fireMsgs(far, id), last = fm.length ? fm[fm.length - 1].building.data.fire : null;
      out.edge.push({ off, ret, serverLit: b.data.fire.lit, inSet: H._ffSet.has(id), lastFarLit: last ? last.lit : null, lastFarLumps: last ? last.lumps.length : null, serverLumps: b.data.fire.lumps.length,
        phi: H._t1565Phi(pn, NOW), wood: pn.inventory.wood, viewLit: v.lit, hrs: b.data.fire.hrs });
      drop(b);
    }
    // ── ⓓ 되살림 · 새로 들어온 사람 — 꺼진 불은 꺼진 채
    if (H.T1565_FIRE_FUEL) { reset(); GT = 320.25; const near = [], far = [];
      const pn = mkP('pn', FX + 40, FY, {}, near); H.players.set('pn', pn); PLAYERS = [pn];
      const b = mkFire('rv1', {}); H._ffTouch(b, NOW);
      for (let k = 0; k < 3000 && b.data.fire.lit; k++) { GT += STEP_D; NOW += STEP_MS; H._ffView(b, NOW); }     // 창을 연 채 다 태운다(저장 전 `_ffSweep` 없음)
      const snap = JSON.stringify(b.data), seeded0 = H._ffStat.seeded;
      drop(b); GT += 0.5; NOW += 5000;
      const b2 = mkFire('rv1', JSON.parse(snap)); const ret = H._ffTouch(b2, NOW);                                // 되살림 — `_ffS` 없는 새 건물
      const join = []; const pj = mkP('pj', FX + 60, FY, {}, join); H.players.set('pj', pj); PLAYERS = [pn, pj];
      out.revive = { snapLit: JSON.parse(snap).fire.lit, snapLumps: JSON.parse(snap).fire.lumps.length, lit: b2.data.fire.lit, retLit: ret && ret.lit, inSet: H._ffSet.has('rv1'), seeded: H._ffStat.seeded - seeded0,
        phi: H._t1565Phi(pj, NOW), near: H.isNearCampfire(pj), unlit: H._ffUnlitNear(pj), facility: !!H.facilityFor(pj, 'cook') };
      drop(b2); }
    // ── ⓕ 끔 — 창 셈 null · 방송 0 · 건물 칸 불변
    if (!H.T1565_FIRE_FUEL) { reset(); const far = []; H.players.set('pf', mkP('pf', FX + 3000, FY, {}, far)); const b = mkFire('of1', {}); out.off = { view: H._ffView(b, NOW), data: JSON.stringify(b.data), msgs: far.length, lit: H._ffLit(b, NOW) }; }
    process.stdout.write('\n@@T1647@@' + JSON.stringify(out)); process.exit(0);
  })().catch((e) => { process.stderr.write('WORKER_ERR ' + (e && e.stack) + '\n'); process.exit(3); });
  return;
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1565_FIRE_FUEL; delete env.T1647_BAIT;
  if (flag) env.T1565_FIRE_FUEL = flag;
  if (bait) env.T1647_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 280000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1647@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
const A = {
  'ⓐ 쓸기만 도는 길 — 먼 사람 · 관측자에게 꺼짐 방송 한 번': (on) => {
    const s = on.sweep; assert.strictEqual(s.serverLit, false, '서버 꺼짐'); assert(s.farGotOut, '먼 사람이 꺼짐을 받는다'); assert(s.obsGotOut, '관측자(이웃 존)가 꺼짐을 받는다'); assert.strictEqual(s.farOutCount, 1, '꺼짐 방송 한 번');
  },
  'ⓐ 창을 연 길 — 불 곁 사람이 창을 연 채 다 타도 먼 사람 · 관측자에게 꺼짐 방송이 간다': (on) => {
    const w = on.window; assert.strictEqual(w.serverLit, false, '서버 꺼짐'); assert(w.farGotOut, `먼 사람이 꺼짐을 못 받았다(마지막으로 받은 불 상태 lit=${w.lastFar})`); assert(w.obsGotOut, '관측자가 꺼짐을 못 받았다'); assert.strictEqual(w.farOutCount, 1, '꺼짐 방송 한 번');
  },
  'ⓐ 길마다 꺼지는 때가 같다 — 방송 걸음 차 0 ms · 저장된 꺼진 때(at)도 같다 · 창을 연 길이 더 일찍 끄지 않는다': (on) => {
    assert.strictEqual(on.window.stepsToOut, on.sweep.stepsToOut, `꺼진 걸음 ${on.sweep.stepsToOut} vs ${on.window.stepsToOut}`);
    assert.strictEqual(on.window.at, on.sweep.at, '저장된 꺼진 때'); assert(on.sweep.outH > 2.0 && on.sweep.outH < 8, `불 곁 사람이 있어도 한데 통나무 셋은 몇 시간(${on.sweep.outH} h)`);
  },
  'ⓑ 꺼진 뒤 서버 따뜻함 φ = 0 · 불 곁 아님 · 타는 목록에서 난다 · 꺼지기 전엔 φ > 0': (on) => {
    for (const r of [on.sweep, on.window]) { assert.strictEqual(r.phiNear, 0, `${r.mode} φ`); assert.strictEqual(r.phiFar, 0); assert.strictEqual(r.nearIsNear, false); assert.strictEqual(r.inSet, false); assert(r.phiBefore > 0.5, `꺼지기 전 φ ${r.phiBefore}`); assert(r.out >= 1 && r.saved >= 1, '꺼짐을 센다 · 저장한다'); }
  },
  'ⓒ 코너 — 꺼지는 순간(−1e-9 · 0 · +1e-9)에 창을 연 채 땔감을 넣어도 먼 사람이 마지막에 받은 불 = 서버의 불(켜짐 · 목록 · φ)': (on) => {
    assert.strictEqual(on.edge.length, 3);
    for (const e of on.edge) { assert(e.ret, `넣기 ${e.off}`); assert.strictEqual(e.serverLit, true, `서버 켜짐 ${e.off}`); assert.strictEqual(e.inSet, true, '타는 목록'); assert.strictEqual(e.lastFarLit, true, `먼 사람의 마지막 상태 ${e.off}`);
      assert.strictEqual(e.lastFarLumps, e.serverLumps, '먼 사람이 받은 땔감 = 서버'); assert(e.phi > 0.5, 'φ'); assert.strictEqual(e.wood, 4, '통나무 한 개만 나갔다'); assert.strictEqual(e.viewLit, true); assert(e.hrs > 0.1); }
  },
  'ⓓ 코너 — 되살림 · 새로 들어온 사람: 꺼진 불은 꺼진 채(목록 밖 · φ 0 · 조리 시설 아님 · 첫 땔감 또 안 줌)': (on) => {
    const r = on.revive; assert.strictEqual(r.snapLit, false, '창으로 끈 불이 저장 글에 꺼짐으로 적혔다'); assert.strictEqual(r.snapLumps, 0); assert.strictEqual(r.lit, false); assert(!r.retLit); assert.strictEqual(r.inSet, false); assert.strictEqual(r.seeded, 0);
    assert.strictEqual(r.phi, 0); assert.strictEqual(r.near, false); assert.strictEqual(r.unlit, true); assert.strictEqual(r.facility, false);
  },
  'ⓕ 끔 = 종전 — 창 셈 null · 방송 0 · 건물 칸 불변': (on, off) => {
    assert.strictEqual(off.on, false); assert.strictEqual(off.off.view, null); assert.strictEqual(off.off.data, '{}'); assert.strictEqual(off.off.msgs, 0); assert.strictEqual(off.off.lit, true);
  },
};
const ON = run('1'), OFF = run('0');   // ★[T2113] 켬 기본 — 끔 팔은 '0'
check('일꾼 둘 rc 0', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o));
if (ON.o) console.log(`  길마다 꺼진 걸음(1 걸음 = 1000 ms): 쓸기만 ${ON.o.sweep.stepsToOut} · 창을 연 길 ${ON.o.window.stepsToOut} · 차 ${(ON.o.window.stepsToOut - ON.o.sweep.stepsToOut) * 1000} ms · 먼 사람 꺼짐 받음 쓸기 ${ON.o.sweep.farGotOut} 창 ${ON.o.window.farGotOut} · φ(창 길) ${ON.o.window.phiNear}`);
const BAIT_EXPECT = { A: 'ⓐ 창을 연 길 — 불 곁 사람이 창을 연 채 다 타도 먼 사람 · 관측자에게 꺼짐 방송이 간다' };
function baitRed(bait) {
  const r1 = run('1', bait);
  assert(r1.stderr.includes('T1647_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다(1곳)');
  assert(r1.o && !r1.stderr.includes('WORKER_ERR'), '미끼 일꾼이 문법 오류로 죽지 않았다: ' + r1.stderr.slice(-300));
  let red = false; try { A[BAIT_EXPECT[bait]](r1.o, ON.o ? OFF.o : null); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + BAIT_EXPECT[bait]);
}
check('미끼 A — 바꾼 자리 1곳(창 셈이 꺼짐을 한 길로 안 낸다): "ⓐ 창을 연 길" 빨강', () => baitRed('A'));
console.log(`\n=== test-t1647-fire-out-cast: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
