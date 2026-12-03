#!/usr/bin/env node
// @regress
// @bait 2
'use strict';
if (require.main === module) require('./lib-port').noCentral();   // [T1288] central 없이 존을 띄운다 — 존이 기본 localhost:3010(나란히 돌면 남의 central)에 붙지 않게
// === scripts/test-t1565-fire-fuel.js — T1565 플레이어의 불도 땔감을 먹는다: 넣은 만큼 타고 다 타면 꺼진다 · 불 곁 따뜻함은 거리에 따라 이어서 ===
//   손잡이 `T1565_FIRE_FUEL`(끔 기본 · `'1'` 만 켬). 판(일꾼)마다 새 모듈 캐시 · 손잡이 · 미끼는 자식 프로세스 env 로(규약 ⑨). 날짜 · 벽시계는 박지 않는다(게임 날은 일꾼이 주입).
//   ⓐ 넣은 만큼 타고 꺼진다 — 꺼지는 때 = 하루치 시드 + 넣은 통나무 한 개를 그날그날 식(econ `t1518FuelPC` × 한랭 `coldStressAt`)으로 곧게 태운 때(독립 적분과 같다)
//   ⓑ 꺼진 불 곁 추위 = 불 없는 자리와 같다(타는 불 곁은 0.05) — 꺼지면 목록에서 난다 · 불 곁 판정이 거짓
//   ⓒ 거리에 따라 이어서 — 0 ~ 6.4 R 을 0.25 m(8 px) 걸음으로 훑어 걸음마다 값 차 ≤ 그 걸음 몫(|dφ/dd| ≤ 2/R) · d ≤ R 은 0.05 그대로 · 마름도 같은 φ
//   ⓓ 꺼진 불에서 조리 안 됨("불이 꺼져 있습니다") · 다시 넣으면 된다
//   ⓔ 껐다 켜도 남은 땔감이 같다(건물 저장 → 되살림 · 되살린다고 다시 하루치가 들지 않는다)
//   ⓕ 끔 = 종전 글자(불 곁 100 px 참/거짓 · 조리 · 마름 값 · 건물 칸 불변)
//   미끼 둘(제품 한 곳씩 · 바뀐 자리 1곳을 센다 · 어느 단언이 빨강인지 못 박는다):
//     fuel0 땔감이 0 이어도 타는 사본(`_ffSetBase` 의 lit 판정을 늘 참으로)   → ⓐ "다 타면 꺼진다"
//     step  100 px 계단을 남긴 사본(`phi` 가 R 밖에서 0)                       → ⓒ "걸음마다 값 차 ≤ 그 걸음 몫"
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');

const BAITS = {
  fuel0: { file: 'server/zone.js', from: "const lit = pk.fuel > 0 && t < b._ffOut;", to: "const lit = true;" },
  step: { file: 'server/fire-fuel.js', from: "  const q = r / d;\n  return q * q;", to: "  return 0;" },
};

if (process.argv.includes('--worker')) {
  const bait = process.env.T1565_BAIT;
  if (bait) {
    const B = BAITS[bait], Module = require('module'), original = Module._extensions['.js'];
    Module._extensions['.js'] = function (m, file) {
      if (file !== path.join(ROOT, B.file)) return original(m, file);
      let src = fs.readFileSync(file, 'utf8');
      assert.strictEqual(src.split(B.from).length - 1, 1, 'exactly one bait site');
      src = src.replace(B.from, B.to);
      process.stderr.write('T1565_BAIT_SITES=1\n');
      m._compile(src, file);
    };
  }
  (async () => {
    const TMP = `/tmp/test-t1565-${process.pid}.db`;
    const rmTmp = () => { for (const f of [TMP, TMP + '-wal', TMP + '-shm']) { try { fs.unlinkSync(f); } catch (e) {} } };
    rmTmp(); process.on('exit', rmTmp);
    Object.assign(process.env, { ZONE_ID: 'hanbando', PORT: String(require('./lib-port').port(38650)), DB_PATH: TMP, ENABLE_VILLAGES: '0', ENABLE_WILDLIFE: '0',
      ENABLE_BANDITS: '0', ENABLE_ROADS: '0', CRAFT_COOK_MS: '300' });
    const _l = console.log; console.log = () => {}; console.warn = () => {}; console.error = () => {};
    const Body = require('../server/body');
    const E1 = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
    const Zone = require(path.join(ROOT, 'server', 'zone.js'));
    const H = Object.assign({}, Zone.__testBind(), Zone.__t1565Bind());
    const out = { on: H.T1565_FIRE_FUEL };
    let GT = 320.9, NOW = 1000;
    H._ffSetT(() => GT); H._ffSetNow(() => ++NOW);
    const rate = (day) => E1.t1518FuelPC({ _coldStress: E2.coldStressAt(day, 0) });   // 독립 식(econ 두 함수 그대로 — 존이 부르는 그 함수)
    const mkFire = (id, x, y, data) => { const b = { id, dbId: null, type: 'campfire', ownerId: 'tc_own', ownerName: 'tc_own', x, y, floor: 0, data: data || {} }; H.buildings.set(id, b); return b; };
    const mkP = (x, y, inv) => { const msgs = []; return { pid: 'p_own', playerId: 'tc_own', name: 'own', persistent: false,
      ws: { readyState: 1, send: (s) => { try { msgs.push(JSON.parse(s)); } catch (e) {} } }, _msgs: msgs, x, y, vx: 0, vy: 0, floor: 0, hp: 100, maxHp: 100,
      hunger: 100, thirst: 100, inventory: Object.assign({}, inv), equipment: [], equipSlots: {}, craftSkill: {}, dishes: [] }; };
    const note = (p) => (p._msgs.filter((m) => m.type === 'notice').map((m) => m.text).slice(-1)[0] || '');
    const base = { day: 320, night: true, warmth: 0 };     // 겨울밤 들판 · 맨몸(몸 쪽 식은 게임 날 값만 본다)
    out.noFire = Body.coldTarget(base);
    out.hot = Body.coldTarget(Object.assign({}, base, { nearFire: true }));
    out.dry = { none: Body._dryFactor({}), indoor: Body._dryFactor({ indoor: true }), fire: Body._dryFactor({ nearFire: true }) };
    const FX = 6400, FY = 6400;
    const f1 = mkFire('ff1', FX, FY);
    const p = mkP(FX + 40, FY, { wood: 5, berry: 6 });
    if (!H.T1565_FIRE_FUEL) {
      // ── ⓕ 끔 — 종전 글자: 불 곁 참/거짓 · 건물 칸 불변 · 조리 · 마름
      out.off = {
        touch: H._ffTouch(f1, 1), data: JSON.stringify(f1.data), lit: H._ffLit(f1, 1),
        near99: H.isNearCampfire(mkP(FX + 99, FY, {})), near101: H.isNearCampfire(mkP(FX + 101, FY, {})), near0: H.isNearCampfire(mkP(FX, FY, {})),
      };
      H.doCook(p, 'berry_jam');
      out.off.cook = { berry: p.inventory.berry, note: note(p) };
      const fe = H.doFireFeed(p, 'ff1'); out.off.feed = { ret: fe, wood: p.inventory.wood };
      process.stdout.write('\n@@T1565@@' + JSON.stringify(out)); process.exit(0);
    }
    // ── ⓐ 놓은 불 = 하루치 · 한 개 넣으면 그만큼 더
    H._ffTouch(f1, 1);
    out.seed = { fuel: f1.data.fire.fuel, rate: rate(320), at: f1.data.fire.at, lit: f1.data.fire.lit, seeded: H._ffStat.seeded };
    const sv0 = H._ffStat.saved;
    const feed = H.doFireFeed(p, 'ff1');
    out.feed = { ret: feed, wood: p.inventory.wood, fuel: f1.data.fire.fuel, hrs: f1.data.fire.hrs, at: f1.data.fire.at, saved: H._ffStat.saved > sv0 };
    // 독립 적분 — 날 걸음(Δ = 1e-5 날)으로 곧게 태운 꺼지는 때
    { let fu = rate(320) + 1, t = 320.9; const dt = 1e-5; while (fu > 0 && t < 360) { fu -= rate(Math.floor(t)) * dt; t += dt; } out.expOut = t; }
    out.hrsAt = f1.data.fire.at + f1.data.fire.hrs / 24;
    const tNear = out.expOut - 0.01, tPast = out.expOut + 0.01;
    GT = tNear; out.litBefore = { lit: H._ffLit(f1, 2), near: H.isNearCampfire(p), phi: H._t1565Phi(p, ++NOW), view: H._ffView(f1, 3) };
    // ── ⓔ 저장 → 되살림(같은 게임 시각 · 서버가 꺼진 동안은 안 탄다)
    const snap = JSON.stringify(f1.data); out.snapHasFire = !!snap && !!JSON.parse(snap).fire;
    { const b2 = { id: 'ff1r', dbId: null, type: 'campfire', ownerId: 'tc_own', ownerName: 'tc_own', x: FX + 3000, y: FY, floor: 0, data: JSON.parse(snap) };
      H.buildings.set('ff1r', b2); const seeded0 = H._ffStat.seeded;
      const v2 = H._ffTouch(b2, 4) && H._ffView(b2, 5), v1 = H._ffView(f1, 6);
      out.reload = { v1, v2, seededSame: H._ffStat.seeded === seeded0, fuelSnap: JSON.parse(snap).fire.fuel, fuelNow: b2.data.fire.fuel };
      H.buildings.delete('ff1r'); H._ffSet.delete('ff1r'); }
    // ── 꺼진다
    GT = tPast; H._ffSweep();
    out.afterOut = { lit: f1.data.fire.lit, fuel: f1.data.fire.fuel, near: H.isNearCampfire(p), phi: H._t1565Phi(p, ++NOW), inSet: H._ffSet.has('ff1'), out: H._ffStat.out };
    out.cold = { unlit: Body.coldTarget(Object.assign({}, base, (out.afterOut.phi > 0 ? { fireF: out.afterOut.phi } : {}), { nearFire: out.afterOut.near })), lit: out.hot };
    // ── ⓓ 꺼진 불에서 조리 안 됨
    H.doCook(p, 'berry_jam'); out.cookOut = { berry: p.inventory.berry, note: note(p), unlitNear: H._ffUnlitNear(p), fac: !!H.facilityFor(p, 'cook') };
    // 다시 넣으면 붙는다
    const re = H.doFireFeed(p, 'ff1'); out.refeed = { ret: re, lit: f1.data.fire.lit, near: H.isNearCampfire(p), hrs: f1.data.fire.hrs, wood: p.inventory.wood };
    H.doCook(p, 'berry_jam'); out.cookIn = { berry: p.inventory.berry, note: note(p) };
    // ── 땔감 없이 넣기 · 먼 데서 넣기
    { const q = mkP(FX + 40, FY, { wood: 0 }); out.noWood = { ret: H.doFireFeed(q, 'ff1'), note: note(q) }; const r = mkP(FX + 400, FY, { wood: 3 }); out.far = { ret: H.doFireFeed(r, 'ff1'), wood: r.inventory.wood }; }
    // ── ⓒ 거리 훑기 — 타는 불 하나 · 0.25 m = 8 px 걸음 · 0 ~ 640 px
    H._ffSet.delete('ff1'); GT = 320.9; H.doFireFeed(mkP(FX + 10, FY, { wood: 1 }), 'ff1');   // 다시 붙인다(하루치 아닌 한 개 — 불 하나만 목록에)
    for (const [id, b] of H.buildings) if (b.type === 'campfire' && id !== 'ff1') { H.buildings.delete(id); H._ffSet.delete(id); }
    const sweep = [];
    for (let i = 0; i <= 80; i++) {
      const d = i * 8, q = mkP(FX + d, FY, {});
      const near = H.isNearCampfire(q), phi = near ? 0 : H._t1565Phi(q, ++NOW);
      const ctx = Object.assign({}, base, { nearFire: near }, phi > 0 ? { fireF: phi, fireDryF: phi } : null);
      sweep.push({ d, near, phi: near ? 1 : phi, t: Body.coldTarget(ctx), dry: Body._dryFactor(Object.assign({}, ctx, { nearFire: near })) });
    }
    out.sweep = sweep;
    out.R = 100; out.stepPx = 8;
    // 불이 둘이면 더하지 않는다(가장 가까운 것 하나)
    { const f2 = mkFire('ff2', FX + 400, FY); f2.dbId = null; H._ffTouch(f2, 7);
      const q = mkP(FX + 200, FY, {}); out.two = { phi: H._t1565Phi(q, ++NOW), phi1: 1 * (100 / 200) * (100 / 200) };
      H.buildings.delete('ff2'); H._ffSet.delete('ff2'); }
    // 옮김 — 이미 놓인 불(칸 없음) 셋이 첫 만남에 하루치를 받는다
    { const s0 = H._ffStat.seeded; const ids = ['m1', 'm2', 'm3'].map((k, i) => mkFire(k, FX + 2000 + i * 300, FY + 2000, {}));
      ids.forEach((b) => H._ffTouch(b, 8));
      out.migrate = { n: H._ffStat.seeded - s0, fuels: ids.map((b) => b.data.fire.fuel), rate: rate(320) }; ids.forEach((b) => { H.buildings.delete(b.id); H._ffSet.delete(b.id); }); }
    // 마을 화덕 · 은거지 불 · 이미 놓인 불의 종류 — 관리 대상이 아니다(늘 탄다)
    { const den = mkFire('den1', FX + 5000, FY, { _camp1079: 1 }); const hth = mkFire('hth1', FX + 5200, FY, {}); hth.hearth = 'yard'; out.unmanaged = { den: H._ffLit(den, 9), denData: JSON.stringify(den.data), hth: H._ffLit(hth, 9), hthData: JSON.stringify(hth.data) }; }
    process.stdout.write('\n@@T1565@@' + JSON.stringify(out));
    process.exit(0);
  })().catch((e) => { process.stderr.write('WORKER_ERR ' + (e && e.stack || e) + '\n'); process.exit(2); });
  return;
}

// ── 표 모드: 계절별 불 하나 하루 땔감 · 겨울 하룻밤(있는 낮/밤 모형) 통나무 · 얻는 시간
if (process.argv.includes('--table')) {
  const E1 = require('../sim/economy-sim'), E2 = require('../sim/economy-sim-v2');
  const { WORLD } = require('../server/zone-config');
  const Ev = require('../server/events');
  const night = 1 - WORLD.dayPhaseRatio;   // 하루 가운데 밤(해 질 녘 ~ 해 뜰 녘) 몫 — 있는 낮/밤 모형(`isNight`: worldPhase > dayPhaseRatio)
  const out = {};
  for (const [lab, day] of [['봄(4월 중순)', 45], ['여름(7월 중순)', 137], ['가을(10월 중순)', 229], ['겨울(1월 중순)', 320]]) {
    const cs = E2.coldStressAt(day, 0), d = E1.t1518FuelPC({ _coldStress: cs });
    out[lab] = { season: Ev.seasonOf(day), cs: +cs.toFixed(3), perDay: +d.toFixed(4), perNight: +(d * night).toFixed(4), daysPerLog: +(1 / d).toFixed(2) };
  }
  process.stdout.write(JSON.stringify({ T1135: process.env.T1135_FUEL_EQ === '1', nightFrac: +night.toFixed(4), dayMin: WORLD.dayLengthMs / 60000, rows: out }) + '\n');
  process.exit(0);
}

let pass = 0, fail = 0;
function check(name, fn) { try { fn(); pass++; console.log('  ✓ ' + name); } catch (e) { fail++; console.log('  ✗ ' + name + ' — ' + (e && e.message)); } }
function run(flag, bait) {
  const env = Object.assign({}, process.env);
  delete env.T1565_FIRE_FUEL; delete env.T1565_BAIT;
  if (flag) env.T1565_FIRE_FUEL = flag;
  if (bait) env.T1565_BAIT = bait;
  const r = spawnSync(process.execPath, [__filename, '--worker'], { cwd: ROOT, env, encoding: 'utf8', maxBuffer: 1 << 26, timeout: 240000 });
  let o = null; try { const s = r.stdout || '', i = s.lastIndexOf('@@T1565@@'); o = i >= 0 ? JSON.parse(s.slice(i + 9)) : null; } catch (e) { o = null; }
  return { o, stderr: r.stderr || '', status: r.status };
}
// 단언 묶음 — 켬 판 결과(on) · 끔 판 결과(off). 미끼는 이 묶음을 그대로 다시 돌려 "그 이름"이 빨강인지 본다.
const A = {
  'ⓐ 놓은 불 = 하루치(그날 식 값) · 한 개 넣으면 그만큼 더': (on) => {
    assert(on.seed.lit && Math.abs(on.seed.fuel - on.seed.rate) < 1e-8, `시드 ${on.seed.fuel} = 그날 하루 땔감 ${on.seed.rate}`);
    assert.strictEqual(on.feed.ret, true); assert.strictEqual(on.feed.wood, 4, '통나무 한 개가 나갔다'); assert(on.feed.saved, '넣을 때 건물 저장');
    assert(Math.abs(on.feed.fuel - (on.seed.rate + 1)) < 1e-8, `넣은 뒤 ${on.feed.fuel} = 하루치 + 1`);
  },
  'ⓐ 다 타면 꺼진다 — 꺼지는 때 = 독립 적분(그날그날 식)과 같다': (on) => {
    assert(Math.abs(on.hrsAt - on.expOut) < 5e-4, `서버 꺼지는 때 ${on.hrsAt} ≈ 독립 적분 ${on.expOut}`);
    assert(on.litBefore.near && on.litBefore.phi === 1 && on.litBefore.view.lit, '꺼지기 직전 = 타는 불(불 곁 참 · φ 1)');
    assert.strictEqual(on.afterOut.lit, false, '꺼진 뒤 lit 거짓'); assert.strictEqual(on.afterOut.fuel, 0, '꺼진 뒤 땔감 0');
    assert.strictEqual(on.afterOut.inSet, false, '꺼진 불은 타는 목록에서 난다'); assert(on.afterOut.out >= 1, '꺼짐을 센다');
  },
  'ⓑ 꺼진 불 곁 추위 = 불 없는 자리와 같다(타는 불 곁은 0.05)': (on) => {
    assert.strictEqual(on.afterOut.near, false, '꺼진 불은 불 곁이 아니다'); assert.strictEqual(on.afterOut.phi, 0, 'φ 0');
    assert.strictEqual(on.cold.unlit, on.noFire, `꺼진 불 곁 ${on.cold.unlit} = 불 없는 자리 ${on.noFire}`);
    assert(on.cold.lit === 0.05 && on.noFire > 0.2, `타는 불 곁 ${on.cold.lit} · 불 없는 겨울밤 ${on.noFire}`);
  },
  'ⓒ 거리에 따라 이어서 — 걸음마다 값 차 ≤ 그 걸음 몫(|dφ/dd| ≤ 2/R) · 계단 0': (on) => {
    const S = on.sweep, span = on.noFire - on.hot, bound = 2 * on.stepPx / on.R;   // φ 걸음 상한
    for (let i = 1; i < S.length; i++) {
      assert(Math.abs(S[i].phi - S[i - 1].phi) <= bound + 1e-9, `φ 걸음 ${S[i - 1].d} → ${S[i].d}: ${S[i - 1].phi} → ${S[i].phi}`);
      assert(Math.abs(S[i].t - S[i - 1].t) <= bound * span + 3e-4, `추위 걸음 ${S[i - 1].d} → ${S[i].d}: ${S[i - 1].t} → ${S[i].t} (몫 ${(bound * span).toFixed(4)})`);
      assert(Math.abs(S[i].dry - S[i - 1].dry) <= bound * (1 - 0.05) + 1e-9, `마름 걸음 ${S[i - 1].d} → ${S[i].d}: ${S[i - 1].dry} → ${S[i].dry}`);
    }
  },
  'ⓒ 불 자리 · 100 px 안 = 0.05 그대로 · 멀수록 단조로 불 없는 값에 닿는다 · 불끼리 안 더한다': (on) => {
    const S = on.sweep;
    for (const s of S) if (s.d < on.R) assert.strictEqual(s.t, 0.05, `d ${s.d} px 추위 ${s.t}`);
    assert.strictEqual(S.find((s) => s.d === 96).t, 0.05);
    for (let i = 1; i < S.length; i++) { assert(S[i].t >= S[i - 1].t - 1e-12, `단조 ${S[i].d}`); assert(S[i].dry >= S[i - 1].dry - 1e-12, `마름 단조 ${S[i].d}`); }
    const far = S[S.length - 1]; assert(far.t > 0.05 + 0.5 * (on.noFire - 0.05) && far.t < on.noFire, `640 px 은 불 없는 값 쪽(${far.t} / ${on.noFire})`);
    assert(Math.abs(on.two.phi - on.two.phi1) < 1e-12, `불 둘 = 가까운 하나의 φ(${on.two.phi} = ${on.two.phi1})`);
    assert(on.sweep.find((s) => s.d === 104).phi > 0.9 && on.sweep.find((s) => s.d === 104).phi < 1, 'R 바로 밖은 1 에서 조금만 엷다');
  },
  'ⓓ 꺼진 불에서 조리 안 됨 · 다시 넣으면 된다': (on) => {
    assert.strictEqual(on.cookOut.berry, 6, '재료 그대로'); assert(/불이 꺼져 있습니다/.test(on.cookOut.note), on.cookOut.note); assert(on.cookOut.unlitNear && !on.cookOut.fac);
    assert(on.refeed.ret && on.refeed.lit && on.refeed.near && on.refeed.hrs > 0, '다시 넣으면 붙는다');
    assert(on.cookIn.berry < 6, '다시 붙은 불에서 조리된다');
  },
  'ⓔ 껐다 켜도 남은 땔감이 같다 · 되살려도 하루치가 또 들지 않는다': (on) => {
    assert(on.snapHasFire, '저장된 건물 data 에 불 칸이 있다');
    assert(on.reload.v2 && Math.abs(on.reload.v1.fuel - on.reload.v2.fuel) < 1e-6 && Math.abs(on.reload.v1.hrs - on.reload.v2.hrs) < 1e-6 && on.reload.v2.lit, `되살림 ${JSON.stringify(on.reload.v2)} = 지금 ${JSON.stringify(on.reload.v1)}`);
    assert(on.reload.seededSame, '되살림이 시드를 안 다시 준다');
  },
  '넣기 틈 — 통나무 없으면 안 되고 먼 데서도 안 된다 · 놓인 불 셋은 하루치로 옮겨진다 · 마을 화덕 · 은거지 불은 늘 탄다 · 칸을 안 단다': (on) => {
    assert.strictEqual(on.noWood.ret, false); assert.strictEqual(on.far.ret, false); assert.strictEqual(on.far.wood, 3);
    assert.strictEqual(on.migrate.n, 3); for (const f of on.migrate.fuels) assert(Math.abs(f - on.migrate.rate) < 1e-8, `옮김 ${f} = ${on.migrate.rate}`);
    assert.strictEqual(on.unmanaged.den, true); assert.strictEqual(on.unmanaged.hth, true);
    assert.strictEqual(on.unmanaged.denData, '{"_camp1079":1}'); assert.strictEqual(on.unmanaged.hthData, '{}');
  },
  'ⓕ 끔 = 종전 글자 — 불 곁 100 px 참/거짓 · 건물 칸 불변 · 조리 · 넣기 무동작 · 마름 값': (on, off) => {
    assert.strictEqual(off.on, false);
    assert.strictEqual(off.off.touch, null); assert.strictEqual(off.off.data, '{}'); assert.strictEqual(off.off.lit, true);
    assert.strictEqual(off.off.near99, true); assert.strictEqual(off.off.near101, false); assert.strictEqual(off.off.near0, true);
    assert.strictEqual(off.off.cook.berry, 3, '끔: 불 곁에서 그냥 조리'); assert(!/꺼져/.test(off.off.cook.note));
    assert.strictEqual(off.off.feed.ret, false); assert.strictEqual(off.off.feed.wood, 5, '끔: 넣기가 통나무를 안 먹는다');
    assert.deepStrictEqual(off.dry, { none: 1, indoor: 0.3, fire: 0.05 });
    assert.strictEqual(off.hot, 0.05); assert(off.noFire > 0.2);
  },
};
const ON = run('1'), OFF = run(null);
check('일꾼 둘 rc 0', () => { assert(ON.o && OFF.o, 'worker 출력: ' + (ON.stderr + OFF.stderr).slice(-600)); assert.strictEqual(ON.o.on, true); });
if (ON.o && OFF.o) for (const k of Object.keys(A)) check(k, () => A[k](ON.o, OFF.o));
// 미끼 — 바꾼 자리 1곳 · 그 이름의 단언이 빨강
const BAIT_EXPECT = {
  fuel0: 'ⓐ 다 타면 꺼진다 — 꺼지는 때 = 독립 적분(그날그날 식)과 같다',
  step: 'ⓒ 거리에 따라 이어서 — 걸음마다 값 차 ≤ 그 걸음 몫(|dφ/dd| ≤ 2/R) · 계단 0',
};
function baitRed(bait) {
  const r1 = run('1', bait), r0 = run(null, bait);
  assert(r1.stderr.includes('T1565_BAIT_SITES=1'), '미끼가 제품 한 곳을 바꿨다');
  assert(r1.o && !r1.stderr.includes('WORKER_ERR'), '미끼 일꾼이 문법 오류로 죽지 않았다: ' + r1.stderr.slice(-300));
  let red = false; try { A[BAIT_EXPECT[bait]](r1.o, r0.o); } catch (e) { red = true; }
  assert(red, '그 단언이 빨강이어야 한다: ' + BAIT_EXPECT[bait]);
}
check('미끼 fuel0 — 바꾼 자리 1곳(땔감 0 이어도 타는 사본): "다 타면 꺼진다" 빨강', () => baitRed('fuel0'));
check('미끼 step — 바꾼 자리 1곳(100 px 계단 사본): "걸음마다 값 차 ≤ 그 걸음 몫" 빨강', () => baitRed('step'));
console.log(`\n=== test-t1565-fire-fuel: ${pass} 통과 / ${fail} 실패 ===`);
process.exit(fail ? 1 : 0);
